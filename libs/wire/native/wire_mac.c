// Streams over Apple's Network framework, which checks certificates against the system's trust
// store. It calls back on a queue; these functions block the caller until it does.
#include "wire.h"

#include <Network/Network.h>
#include <Security/SecProtocolOptions.h>
#include <pthread.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>

#define RX_CAP (256 * 1024)
#define RX_CHUNK (64 * 1024)

typedef struct {
    pthread_mutex_t lock;
    pthread_cond_t changed;
    // The caller's handle, the state handler until it reports `cancelled`, `wake` until it is
    // cancelled, and each pending callback hold one each.
    int refs;
    nw_connection_t nw;
    dispatch_source_t wake; // or NULL
    bool ready, ended, receiving, woken;
    uint32_t why; // the status once `ended`
    uint8_t *rx;
    size_t rx_at, rx_len;
    uint64_t sent, acked;
} Conn;

static void drop(Conn *c) { // with the lock held; unlocks
    bool last = --c->refs == 0;
    pthread_mutex_unlock(&c->lock);
    if (!last) return;
    nw_release(c->nw);
    if (c->wake) dispatch_release(c->wake);
    pthread_cond_destroy(&c->changed);
    pthread_mutex_destroy(&c->lock);
    free(c->rx);
    free(c);
}

static void end(Conn *c, uint32_t why) {
    if (!c->ended) { c->ended = true; c->why = why; }
    pthread_cond_broadcast(&c->changed);
}

static uint32_t status_of(nw_error_t e) {
    if (!e) return WIRE_CLOSED;
    switch (nw_error_get_error_domain(e)) {
    case nw_error_domain_dns: return WIRE_NO_ADDRESS;
    case nw_error_domain_tls: return WIRE_UNTRUSTED;
    default: return WIRE_CLOSED;
    }
}

// False once the deadline has passed.
static bool wait_until(Conn *c, const struct timespec *deadline) {
    return pthread_cond_timedwait(&c->changed, &c->lock, deadline) == 0;
}

static struct timespec after_ms(uint64_t ms) {
    struct timespec t;
    clock_gettime(CLOCK_REALTIME, &t);
    t.tv_sec += (time_t)(ms / 1000);
    t.tv_nsec += (long)(ms % 1000) * 1000000;
    if (t.tv_nsec >= 1000000000) { t.tv_nsec -= 1000000000; t.tv_sec++; }
    return t;
}

// Lets bytes on `fd` end a read early. The source watches a copy, so the caller may close its own.
static void watch(Conn *c, int fd, dispatch_queue_t queue) {
    int own = fd < 0 ? -1 : dup(fd);
    if (own < 0) return;
    dispatch_source_t s = dispatch_source_create(DISPATCH_SOURCE_TYPE_READ, (uintptr_t)own, 0, queue);
    if (!s) { close(own); return; }
    c->wake = s;
    c->refs++;
    dispatch_source_set_event_handler(s, ^{
        char junk[256];
        ssize_t n;
        while ((n = read(own, junk, sizeof junk)) > 0) {}
        if (n == 0) dispatch_source_cancel(s);
        pthread_mutex_lock(&c->lock);
        c->woken = true;
        pthread_cond_broadcast(&c->changed);
        pthread_mutex_unlock(&c->lock);
    });
    dispatch_source_set_cancel_handler(s, ^{
        close(own);
        pthread_mutex_lock(&c->lock);
        drop(c);
    });
    dispatch_resume(s);
}

// Asks for more bytes while there is room for them. With the lock held.
static void receive(Conn *c) {
    if (c->receiving || c->ended || c->rx_len + RX_CHUNK > RX_CAP) return;
    c->receiving = true;
    c->refs++;
    nw_connection_receive(c->nw, 1, RX_CHUNK, ^(dispatch_data_t data, nw_content_context_t ctx, bool complete, nw_error_t error) {
        (void)ctx;
        pthread_mutex_lock(&c->lock);
        c->receiving = false;
        if (data) {
            if (c->rx_at > 0) {
                memmove(c->rx, c->rx + c->rx_at, c->rx_len);
                c->rx_at = 0;
            }
            dispatch_data_apply(data, ^bool(dispatch_data_t region, size_t offset, const void *bytes, size_t size) {
                (void)region; (void)offset;
                memcpy(c->rx + c->rx_len, bytes, size);
                c->rx_len += size;
                return true;
            });
        }
        if (error || complete) end(c, error ? status_of(error) : WIRE_CLOSED);
        else receive(c);
        pthread_cond_broadcast(&c->changed);
        drop(c);
    });
}

uint64_t coven_wire_open(const uint8_t *host, uint64_t host_len, const uint8_t *name, uint64_t name_len, uint64_t port, uint32_t tls, int32_t wake, uint64_t timeout_ms, uint32_t *status) {
    char where[256], service[8];
    struct { char s[256]; } whom; // a struct, so that the block below gets a copy
    *status = WIRE_FAILED;
    if (host_len == 0 || host_len >= sizeof where || name_len >= sizeof whom.s || port == 0 || port > 65535) return 0;
    memcpy(where, host, host_len);
    where[host_len] = 0;
    memcpy(whom.s, name, name_len);
    whom.s[name_len] = 0;
    if (strlen(where) != host_len || strlen(whom.s) != name_len) return 0;
    snprintf(service, sizeof service, "%u", (unsigned)port);

    Conn *c = calloc(1, sizeof *c);
    uint8_t *rx = malloc(RX_CAP);
    if (!c || !rx) { free(c); free(rx); return 0; }
    c->rx = rx;
    c->refs = 2;
    pthread_mutex_init(&c->lock, NULL);
    pthread_cond_init(&c->changed, NULL);

    nw_endpoint_t to = nw_endpoint_create_host(where, service);
    nw_parameters_t how = nw_parameters_create_secure_tcp(
        tls ? ^(nw_protocol_options_t o) {
            sec_protocol_options_t sec = nw_tls_copy_sec_protocol_options(o);
            sec_protocol_options_set_min_tls_protocol_version(sec, tls_protocol_version_TLSv12);
            if (whom.s[0]) sec_protocol_options_set_tls_server_name(sec, whom.s);
            sec_release(sec);
        } : NW_PARAMETERS_DISABLE_PROTOCOL,
        ^(nw_protocol_options_t o) {
            nw_tcp_options_set_no_delay(o, true);
            nw_tcp_options_set_enable_keepalive(o, true);
        });
    c->nw = nw_connection_create(to, how);
    nw_release(to);
    nw_release(how);
    dispatch_queue_t queue = dispatch_queue_create("coven.wire", DISPATCH_QUEUE_SERIAL);
    nw_connection_set_queue(c->nw, queue);
    watch(c, wake, queue);
    dispatch_release(queue);
    nw_connection_set_state_changed_handler(c->nw, ^(nw_connection_state_t state, nw_error_t error) {
        pthread_mutex_lock(&c->lock);
        if (state == nw_connection_state_ready) {
            c->ready = true;
            pthread_cond_broadcast(&c->changed);
        } else if (state == nw_connection_state_waiting || state == nw_connection_state_failed) {
            // "Waiting" would retry by itself; the caller has its own backoff and wants to say why.
            end(c, status_of(error));
        } else if (state == nw_connection_state_cancelled) {
            end(c, WIRE_CLOSED);
            drop(c);
            return;
        }
        pthread_mutex_unlock(&c->lock);
    });

    struct timespec deadline = after_ms(timeout_ms);
    pthread_mutex_lock(&c->lock);
    nw_connection_start(c->nw);
    while (!c->ready && !c->ended && wait_until(c, &deadline)) {}
    if (c->ready && !c->ended) {
        receive(c);
        pthread_mutex_unlock(&c->lock);
        *status = WIRE_OK;
        return (uint64_t)(uintptr_t)c;
    }
    *status = c->ended ? c->why : WIRE_TIMEOUT;
    nw_connection_force_cancel(c->nw);
    if (c->wake) dispatch_source_cancel(c->wake);
    drop(c);
    return 0;
}

uint32_t coven_wire_write(uint64_t conn, const uint8_t *bytes, uint64_t len, uint64_t timeout_ms) {
    Conn *c = (Conn *)(uintptr_t)conn;
    if (!c) return WIRE_FAILED;
    if (len == 0) return WIRE_OK;
    struct timespec deadline = after_ms(timeout_ms);
    dispatch_data_t data = dispatch_data_create(bytes, len, NULL, DISPATCH_DATA_DESTRUCTOR_DEFAULT);
    pthread_mutex_lock(&c->lock);
    if (c->ended) {
        uint32_t why = c->why;
        pthread_mutex_unlock(&c->lock);
        dispatch_release(data);
        return why;
    }
    uint64_t mine = ++c->sent;
    c->refs++;
    nw_connection_send(c->nw, data, NW_CONNECTION_DEFAULT_STREAM_CONTEXT, false, ^(nw_error_t error) {
        pthread_mutex_lock(&c->lock);
        if (error) end(c, status_of(error));
        else c->acked = mine;
        pthread_cond_broadcast(&c->changed);
        drop(c);
    });
    dispatch_release(data);
    while (c->acked < mine && !c->ended && wait_until(c, &deadline)) {}
    uint32_t out = c->acked >= mine ? WIRE_OK : c->ended ? c->why : WIRE_TIMEOUT;
    pthread_mutex_unlock(&c->lock);
    return out;
}

uint64_t coven_wire_read(uint64_t conn, uint8_t *out, uint64_t cap, uint64_t timeout_ms, uint32_t *status) {
    Conn *c = (Conn *)(uintptr_t)conn;
    *status = WIRE_FAILED;
    if (!c || cap == 0) return 0;
    struct timespec deadline = after_ms(timeout_ms);
    pthread_mutex_lock(&c->lock);
    while (c->rx_len == 0 && !c->ended && !c->woken && wait_until(c, &deadline)) {}
    c->woken = false;
    size_t n = c->rx_len < cap ? c->rx_len : (size_t)cap;
    if (n > 0) {
        memcpy(out, c->rx + c->rx_at, n);
        c->rx_at += n;
        c->rx_len -= n;
        if (c->rx_len == 0) c->rx_at = 0;
        receive(c);
    }
    *status = n > 0 ? WIRE_OK : c->ended ? c->why : WIRE_TIMEOUT;
    pthread_mutex_unlock(&c->lock);
    return n;
}

void coven_wire_close(uint64_t conn) {
    Conn *c = (Conn *)(uintptr_t)conn;
    if (!c) return;
    pthread_mutex_lock(&c->lock);
    nw_connection_cancel(c->nw);
    if (c->wake) dispatch_source_cancel(c->wake);
    drop(c);
}
