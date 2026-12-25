// Streams over plain sockets, with Android's TLS from Tls.java. The rest is as in wire_linux.c.
#include "../../libs/wire/native/wire.h"
#include "phone.h"

#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <netdb.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <poll.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <time.h>
#include <unistd.h>

// `tls` is NULL on a plain connection. `ahead` is what it decrypted that nobody read yet.
typedef struct { int fd, wake; jobject tls; uint8_t *ahead; uint64_t at, len; } Conn;

static struct { jmethodID open, step, take, read, state, ready, bye; } m;
static pthread_once_t found = PTHREAD_ONCE_INIT;

static void find(void) {
    JNIEnv *env = coven_env();
    jclass c = coven_tls();
    m.open = (*env)->GetStaticMethodID(env, c, "open", "([BI)Lim/coven/android/Tls;");
    m.step = (*env)->GetMethodID(env, c, "step", "([B[B)V");
    m.take = (*env)->GetMethodID(env, c, "take", "()[B");
    m.read = (*env)->GetMethodID(env, c, "read", "()[B");
    m.state = (*env)->GetMethodID(env, c, "state", "()I");
    m.ready = (*env)->GetMethodID(env, c, "ready", "()Z");
    m.bye = (*env)->GetMethodID(env, c, "bye", "()[B");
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
        // Every return wakes the processor, and a phone that rests waits for a quarter of an hour.
        if (left > INT_MAX) left = INT_MAX;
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

static uint32_t send_all(int fd, const uint8_t *bytes, uint64_t len, int64_t deadline) {
    for (uint64_t at = 0; at < len;) {
        ssize_t sent = send(fd, bytes + at, len - at, MSG_NOSIGNAL);
        if (sent > 0) { at += (uint64_t)sent; continue; }
        if (errno == EINTR) continue;
        if (errno != EAGAIN && errno != EWOULDBLOCK) return WIRE_CLOSED;
        int r = wait_fd(fd, POLLOUT, -1, deadline);
        if (r <= 0) return r == 0 ? WIRE_TIMEOUT : WIRE_FAILED;
    }
    return WIRE_OK;
}

static jbyteArray to_java(JNIEnv *env, const uint8_t *bytes, uint64_t len) {
    if (len == 0) return NULL;
    jbyteArray a = (*env)->NewByteArray(env, (jsize)len);
    if (a) (*env)->SetByteArrayRegion(env, a, 0, (jsize)len, (const jbyte *)bytes);
    return a;
}

// Sends what TLS has for the network.
static uint32_t pass_on(JNIEnv *env, Conn *c, jmethodID from, int64_t deadline) {
    jbyteArray out = (*env)->CallObjectMethod(env, c->tls, from);
    if ((*env)->ExceptionCheck(env)) { (*env)->ExceptionClear(env); return WIRE_FAILED; }
    jsize n = out ? (*env)->GetArrayLength(env, out) : 0;
    uint32_t s = WIRE_OK;
    if (n > 0) {
        jbyte *b = (*env)->GetByteArrayElements(env, out, NULL);
        s = b ? send_all(c->fd, (const uint8_t *)b, (uint64_t)n, deadline) : WIRE_FAILED;
        if (b) (*env)->ReleaseByteArrayElements(env, out, b, JNI_ABORT);
    }
    if (out) (*env)->DeleteLocalRef(env, out);
    return s;
}

// Hands TLS what arrived and what is to be said, sends what it answers, and keeps what it decrypted.
static uint32_t step(Conn *c, const uint8_t *arrived, uint64_t n, const uint8_t *say, uint64_t len, int64_t deadline) {
    JNIEnv *env = coven_env();
    if ((*env)->PushLocalFrame(env, 8) != 0) return WIRE_FAILED;
    jbyteArray a = to_java(env, arrived, n), b = to_java(env, say, len);
    (*env)->CallVoidMethod(env, c->tls, m.step, a, b);
    uint32_t s = WIRE_OK;
    if ((*env)->ExceptionCheck(env)) { (*env)->ExceptionClear(env); s = WIRE_FAILED; }
    if (s == WIRE_OK) s = pass_on(env, c, m.take, deadline);
    if (s == WIRE_OK) {
        jbyteArray said = (*env)->CallObjectMethod(env, c->tls, m.read);
        jsize got = said ? (*env)->GetArrayLength(env, said) : 0;
        if (got > 0) {
            uint64_t kept = c->len - c->at;
            uint8_t *all = malloc(kept + (uint64_t)got);
            if (!all) s = WIRE_FAILED;
            else {
                if (kept) memcpy(all, c->ahead + c->at, kept);
                (*env)->GetByteArrayRegion(env, said, 0, got, (jbyte *)all + kept);
                free(c->ahead);
                c->ahead = all; c->at = 0; c->len = kept + (uint64_t)got;
            }
        }
    }
    // What was said before the end is still read first.
    if (s == WIRE_OK && c->at == c->len) s = (uint32_t)(*env)->CallIntMethod(env, c->tls, m.state);
    (*env)->PopLocalFrame(env, NULL);
    return s;
}

// Waits for bytes from the network and gives them to TLS.
static uint32_t hear(Conn *c, int wake, int64_t deadline) {
    uint8_t in[16384];
    for (;;) {
        ssize_t got = recv(c->fd, in, sizeof in, 0);
        if (got > 0) return step(c, in, (uint64_t)got, NULL, 0, deadline);
        if (got == 0) return WIRE_CLOSED;
        if (errno == EINTR) continue;
        if (errno != EAGAIN && errno != EWOULDBLOCK) return WIRE_CLOSED;
        int r = wait_fd(c->fd, POLLIN, wake, deadline);
        if (r <= 0) return r == 0 ? WIRE_TIMEOUT : WIRE_FAILED;
    }
}

static uint32_t shake(Conn *c, const char *whom, uint64_t port, int64_t deadline) {
    pthread_once(&found, find);
    JNIEnv *env = coven_env();
    jbyteArray name = to_java(env, (const uint8_t *)whom, strlen(whom));
    jobject t = (*env)->CallStaticObjectMethod(env, coven_tls(), m.open, name, (jint)port);
    if ((*env)->ExceptionCheck(env)) { (*env)->ExceptionClear(env); t = NULL; }
    if (t) c->tls = (*env)->NewGlobalRef(env, t);
    if (t) (*env)->DeleteLocalRef(env, t);
    if (name) (*env)->DeleteLocalRef(env, name);
    if (!c->tls) return WIRE_FAILED;
    uint32_t s = step(c, NULL, 0, NULL, 0, deadline);
    while (s == WIRE_OK && !(*env)->CallBooleanMethod(env, c->tls, m.ready)) s = hear(c, -1, deadline);
    return s;
}

static void let_go(Conn *c) {
    if (c->tls) { JNIEnv *env = coven_env(); (*env)->DeleteGlobalRef(env, c->tls); }
    if (c->fd >= 0) close(c->fd);
    free(c->ahead);
    free(c);
}

uint64_t coven_wire_open(const uint8_t *host, uint64_t host_len, const uint8_t *name, uint64_t name_len, uint64_t port, uint32_t tls, int32_t wake, uint64_t timeout_ms, uint32_t *status) {
    char where[256], whom[256], service[8];
    *status = WIRE_FAILED;
    if (host_len == 0 || host_len >= sizeof where || name_len >= sizeof whom || port == 0 || port > 65535) return 0;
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
    if (!c) { close(fd); return 0; }
    c->fd = fd;
    c->wake = wake;
    uint32_t s = tls ? shake(c, whom, port, deadline) : WIRE_OK;
    *status = s;
    if (s != WIRE_OK) { let_go(c); return 0; }
    return (uint64_t)(uintptr_t)c;
}

uint32_t coven_wire_write(uint64_t conn, const uint8_t *bytes, uint64_t len, uint64_t timeout_ms) {
    Conn *c = (Conn *)(uintptr_t)conn;
    if (!c) return WIRE_FAILED;
    int64_t deadline = now_ms() + (int64_t)timeout_ms;
    return c->tls ? step(c, NULL, 0, bytes, len, deadline) : send_all(c->fd, bytes, len, deadline);
}

uint64_t coven_wire_read(uint64_t conn, uint8_t *out, uint64_t cap, uint64_t timeout_ms, uint32_t *status) {
    Conn *c = (Conn *)(uintptr_t)conn;
    *status = WIRE_FAILED;
    if (!c || cap == 0) return 0;
    int64_t deadline = now_ms() + (int64_t)timeout_ms;
    for (;;) {
        if (c->at < c->len) {
            uint64_t n = c->len - c->at < cap ? c->len - c->at : cap;
            memcpy(out, c->ahead + c->at, n);
            c->at += n;
            *status = WIRE_OK;
            return n;
        }
        if (c->tls) {
            uint32_t s = hear(c, c->wake, deadline);
            if (s != WIRE_OK) { *status = s; return 0; }
            continue;
        }
        ssize_t got = recv(c->fd, out, cap, 0);
        if (got > 0) { *status = WIRE_OK; return (uint64_t)got; }
        if (got == 0) { *status = WIRE_CLOSED; return 0; }
        if (errno == EINTR) continue;
        if (errno != EAGAIN && errno != EWOULDBLOCK) { *status = WIRE_CLOSED; return 0; }
        int r = wait_fd(c->fd, POLLIN, c->wake, deadline);
        if (r <= 0) { *status = r == 0 ? WIRE_TIMEOUT : WIRE_FAILED; return 0; }
    }
}

void coven_wire_close(uint64_t conn) {
    Conn *c = (Conn *)(uintptr_t)conn;
    if (!c) return;
    if (c->tls) (void)pass_on(coven_env(), c, m.bye, now_ms() + 200);
    let_go(c);
}
