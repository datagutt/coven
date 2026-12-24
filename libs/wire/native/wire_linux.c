// Streams over plain sockets and the system's OpenSSL.
#ifndef _GNU_SOURCE
#define _GNU_SOURCE
#endif
#include "wire.h"

#include <errno.h>
#include <fcntl.h>
#include <netdb.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <openssl/err.h>
#include <openssl/ssl.h>
#include <poll.h>
#include <pthread.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <time.h>
#include <unistd.h>

// `ssl` is NULL on a plain connection. `wake` is the caller's, or -1.
typedef struct { int fd, wake; SSL *ssl; } Conn;

static pthread_once_t ctx_once = PTHREAD_ONCE_INIT;
static SSL_CTX *ctx;

static void make_ctx(void) {
    // OpenSSL writes with write(2), so a peer that left would otherwise kill the process.
    signal(SIGPIPE, SIG_IGN);
    SSL_CTX *c = SSL_CTX_new(TLS_client_method());
    if (!c) return;
    SSL_CTX_set_verify(c, SSL_VERIFY_PEER, NULL);
    SSL_CTX_set_mode(c, SSL_MODE_ENABLE_PARTIAL_WRITE | SSL_MODE_ACCEPT_MOVING_WRITE_BUFFER);
    if (SSL_CTX_set_min_proto_version(c, TLS1_2_VERSION) != 1 || SSL_CTX_set_default_verify_paths(c) != 1) {
        SSL_CTX_free(c);
        return;
    }
    ctx = c;
}

static int64_t now_ms(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (int64_t)t.tv_sec * 1000 + t.tv_nsec / 1000000;
}

// 1 when ready, 0 on timeout or when bytes arrive on `wake`, -1 on error.
static int wait_fd(int fd, short events, int wake, int64_t deadline) {
    for (;;) {
        int64_t left = deadline - now_ms();
        if (left < 0) left = 0;
        if (left > 60000) left = 60000;
        // poll skips a negative descriptor.
        struct pollfd p[2] = {{.fd = fd, .events = events}, {.fd = wake, .events = POLLIN}};
        int n = poll(p, 2, (int)left);
        if (n > 0 && p[0].revents) return 1;
        if (n > 0) {
            char junk[256];
            while (read(wake, junk, sizeof junk) > 0) {}
            return 0;
        }
        if (n < 0 && errno != EINTR) return -1;
        if (now_ms() >= deadline) return 0;
    }
}

// Turns a failed SSL call into a status, or WIRE_OK when it should be tried again.
static uint32_t settle(Conn *c, int rc, int wake, int64_t deadline) {
    int e = SSL_get_error(c->ssl, rc);
    if (e == SSL_ERROR_WANT_READ || e == SSL_ERROR_WANT_WRITE) {
        int r = wait_fd(c->fd, e == SSL_ERROR_WANT_READ ? POLLIN : POLLOUT, wake, deadline);
        return r > 0 ? WIRE_OK : r == 0 ? WIRE_TIMEOUT : WIRE_FAILED;
    }
    if (e == SSL_ERROR_ZERO_RETURN || e == SSL_ERROR_SYSCALL) return WIRE_CLOSED;
    return WIRE_FAILED;
}

// The same for a plain socket call that set errno, waiting for `events`.
static uint32_t settle_plain(Conn *c, short events, int wake, int64_t deadline) {
    if (errno == EINTR) return WIRE_OK;
    if (errno != EAGAIN && errno != EWOULDBLOCK) return WIRE_CLOSED;
    int r = wait_fd(c->fd, events, wake, deadline);
    return r > 0 ? WIRE_OK : r == 0 ? WIRE_TIMEOUT : WIRE_FAILED;
}

static int dial(const struct addrinfo *a, int64_t deadline) {
    int fd = socket(a->ai_family, SOCK_STREAM | SOCK_NONBLOCK | SOCK_CLOEXEC, 0);
    if (fd < 0) return -1;
    int one = 1;
    setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, &one, sizeof one);
    if (connect(fd, a->ai_addr, a->ai_addrlen) != 0) {
        int err = 0;
        socklen_t n = sizeof err;
        if (errno != EINPROGRESS || wait_fd(fd, POLLOUT, -1, deadline) <= 0 ||
            getsockopt(fd, SOL_SOCKET, SO_ERROR, &err, &n) != 0 || err != 0) {
            close(fd);
            return -1;
        }
    }
    return fd;
}

uint64_t coven_wire_open(const uint8_t *host, uint64_t host_len, const uint8_t *name, uint64_t name_len, uint64_t port, uint32_t tls, int32_t wake, uint64_t timeout_ms, uint32_t *status) {
    char where[256], whom[256], service[8];
    *status = WIRE_FAILED;
    pthread_once(&ctx_once, make_ctx);
    if ((tls && !ctx) || host_len == 0 || host_len >= sizeof where || name_len >= sizeof whom || port == 0 || port > 65535) return 0;
    memcpy(where, host, host_len);
    where[host_len] = 0;
    if (name_len == 0) { name = host; name_len = host_len; }
    memcpy(whom, name, name_len);
    whom[name_len] = 0;
    if (strlen(where) != host_len || strlen(whom) != name_len) return 0;
    snprintf(service, sizeof service, "%u", (unsigned)port);
    int64_t deadline = now_ms() + (int64_t)timeout_ms;

    struct addrinfo hints = {.ai_family = AF_UNSPEC, .ai_socktype = SOCK_STREAM}, *list = NULL;
    if (getaddrinfo(where, service, &hints, &list) != 0) {
        *status = WIRE_NO_ADDRESS;
        return 0;
    }
    int fd = -1;
    for (struct addrinfo *a = list; a && fd < 0; a = a->ai_next) {
        // One dead address must not use up the time meant for the others.
        int64_t share = now_ms() + 3000;
        fd = dial(a, share < deadline ? share : deadline);
    }
    freeaddrinfo(list);
    if (fd < 0) {
        *status = now_ms() >= deadline ? WIRE_TIMEOUT : WIRE_CLOSED;
        return 0;
    }
    Conn *c = calloc(1, sizeof *c);
    if (c) c->wake = wake;
    if (c && !tls) {
        c->fd = fd;
        *status = WIRE_OK;
        return (uint64_t)(uintptr_t)c;
    }
    SSL *ssl = c ? SSL_new(ctx) : NULL;
    if (!ssl || SSL_set_tlsext_host_name(ssl, whom) != 1 || SSL_set1_host(ssl, whom) != 1 || SSL_set_fd(ssl, fd) != 1) {
        SSL_free(ssl);
        free(c);
        close(fd);
        return 0;
    }
    c->fd = fd;
    c->ssl = ssl;
    for (;;) {
        ERR_clear_error();
        int rc = SSL_connect(ssl);
        if (rc == 1) break;
        uint32_t s = settle(c, rc, -1, deadline);
        if (s != WIRE_OK) {
            *status = s == WIRE_FAILED ? WIRE_UNTRUSTED : s;
            SSL_free(ssl);
            close(fd);
            free(c);
            return 0;
        }
    }
    *status = WIRE_OK;
    return (uint64_t)(uintptr_t)c;
}

uint32_t coven_wire_write(uint64_t conn, const uint8_t *bytes, uint64_t len, uint64_t timeout_ms) {
    Conn *c = (Conn *)(uintptr_t)conn;
    if (!c) return WIRE_FAILED;
    int64_t deadline = now_ms() + (int64_t)timeout_ms;
    for (uint64_t at = 0; at < len;) {
        if (!c->ssl) {
            ssize_t sent = send(c->fd, bytes + at, len - at, MSG_NOSIGNAL);
            if (sent > 0) { at += (uint64_t)sent; continue; }
            uint32_t s = settle_plain(c, POLLOUT, -1, deadline);
            if (s != WIRE_OK) return s;
            continue;
        }
        size_t n = 0;
        ERR_clear_error();
        int rc = SSL_write_ex(c->ssl, bytes + at, len - at, &n);
        if (rc == 1) { at += n; continue; }
        uint32_t s = settle(c, rc, -1, deadline);
        if (s != WIRE_OK) return s;
    }
    return WIRE_OK;
}

uint64_t coven_wire_read(uint64_t conn, uint8_t *out, uint64_t cap, uint64_t timeout_ms, uint32_t *status) {
    Conn *c = (Conn *)(uintptr_t)conn;
    *status = WIRE_FAILED;
    if (!c || cap == 0) return 0;
    int64_t deadline = now_ms() + (int64_t)timeout_ms;
    for (;;) {
        if (!c->ssl) {
            ssize_t got = recv(c->fd, out, cap, 0);
            if (got > 0) { *status = WIRE_OK; return (uint64_t)got; }
            uint32_t s = got == 0 ? WIRE_CLOSED : settle_plain(c, POLLIN, c->wake, deadline);
            if (s != WIRE_OK) { *status = s; return 0; }
            continue;
        }
        size_t n = 0;
        ERR_clear_error();
        int rc = SSL_read_ex(c->ssl, out, cap, &n);
        if (rc == 1) { *status = WIRE_OK; return n; }
        uint32_t s = settle(c, rc, c->wake, deadline);
        if (s != WIRE_OK) { *status = s; return 0; }
    }
}

void coven_wire_close(uint64_t conn) {
    Conn *c = (Conn *)(uintptr_t)conn;
    if (!c) return;
    if (c->ssl) SSL_shutdown(c->ssl);
    SSL_free(c->ssl);
    close(c->fd);
    free(c);
}
