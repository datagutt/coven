// Streams over Winsock and Schannel, the system's TLS, which checks certificates and their names
// against the system's store.
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#define SECURITY_WIN32
#define SCHANNEL_USE_BLACKLISTS
#include "wire.h"

#include <winsock2.h>
#include <ws2tcpip.h>
#include <mstcpip.h>
#include <windows.h>
#include <winternl.h>
#include <wincrypt.h>
#include <security.h>
#include <schannel.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define FLAGS (ISC_REQ_SEQUENCE_DETECT | ISC_REQ_REPLAY_DETECT | ISC_REQ_CONFIDENTIALITY | ISC_REQ_ALLOCATE_MEMORY | ISC_REQ_STREAM)
// A record is 16 KB and a bit. Only a long chain of certificates needs more.
#define RX_FIRST (18 * 1024)
#define RX_MOST (256 * 1024)

typedef struct {
    SOCKET fd, wake; // `wake` is the caller's, or INVALID_SOCKET
    bool tls, begun;
    CtxtHandle ctx;
    SecPkgContext_StreamSizes sizes;
    wchar_t whom[256];
    // What came in: first `plain` bytes at `at` that are decrypted and not yet read, and at the end
    // `len` bytes at `raw` that aren't decrypted.
    uint8_t *rx, *tx;
    size_t cap, at, plain, raw, len;
} Conn;

static INIT_ONCE once = INIT_ONCE_STATIC_INIT;
static CredHandle cred;
static bool has_cred;

static BOOL CALLBACK start(PINIT_ONCE o, PVOID p, PVOID *q) {
    (void)o; (void)p; (void)q;
    WSADATA d;
    if (WSAStartup(MAKEWORD(2, 2), &d) != 0) return TRUE;
    DWORD flags = SCH_CRED_AUTO_CRED_VALIDATION | SCH_CRED_NO_DEFAULT_CREDS | SCH_USE_STRONG_CRYPTO;
    // TLS 1.2 and newer. Windows before 10 1809 knows only the older structure, and TLS 1.2.
    TLS_PARAMETERS older = {.grbitDisabledProtocols = (DWORD)~(SP_PROT_TLS1_2_CLIENT | SP_PROT_TLS1_3_CLIENT)};
    SCH_CREDENTIALS c = {.dwVersion = SCH_CREDENTIALS_VERSION, .dwFlags = flags, .cTlsParameters = 1, .pTlsParameters = &older};
    SCHANNEL_CRED old = {.dwVersion = SCHANNEL_CRED_VERSION, .dwFlags = flags, .grbitEnabledProtocols = SP_PROT_TLS1_2_CLIENT};
    wchar_t name[] = UNISP_NAME_W;
    has_cred = AcquireCredentialsHandleW(NULL, name, SECPKG_CRED_OUTBOUND, NULL, &c, NULL, NULL, &cred, NULL) == SEC_E_OK
        || AcquireCredentialsHandleW(NULL, name, SECPKG_CRED_OUTBOUND, NULL, &old, NULL, NULL, &cred, NULL) == SEC_E_OK;
    return TRUE;
}

static int64_t now_ms(void) { return (int64_t)GetTickCount64(); }

// 1 when ready, 0 on timeout or when bytes arrive on `wake`, -1 on error.
static int wait_fd(SOCKET fd, bool to_write, SOCKET wake, int64_t deadline) {
    int64_t left = deadline - now_ms();
    if (left < 0) left = 0;
    fd_set r, w, x;
    FD_ZERO(&r); FD_ZERO(&w); FD_ZERO(&x);
    if (to_write) FD_SET(fd, &w); else FD_SET(fd, &r);
    // Where a connection that failed shows up.
    FD_SET(fd, &x);
    if (wake != INVALID_SOCKET) FD_SET(wake, &r);
    struct timeval t = {.tv_sec = (long)(left / 1000), .tv_usec = (long)(left % 1000) * 1000};
    int n = select(0, &r, &w, &x, &t);
    if (n <= 0) return n;
    if (FD_ISSET(fd, &r) || FD_ISSET(fd, &w) || FD_ISSET(fd, &x)) return 1;
    char junk[256];
    while (recv(wake, junk, sizeof junk, 0) > 0) {}
    return 0;
}

// What a failed send or recv means, or WIRE_OK when it should be tried again.
static uint32_t settle(Conn *c, bool to_write, SOCKET wake, int64_t deadline) {
    if (WSAGetLastError() != WSAEWOULDBLOCK) return WIRE_CLOSED;
    int r = wait_fd(c->fd, to_write, wake, deadline);
    return r > 0 ? WIRE_OK : r == 0 ? WIRE_TIMEOUT : WIRE_FAILED;
}

static uint32_t send_all(Conn *c, const uint8_t *bytes, size_t len, int64_t deadline) {
    for (size_t at = 0; at < len;) {
        size_t most = len - at < 1 << 20 ? len - at : 1 << 20;
        int sent = send(c->fd, (const char *)bytes + at, (int)most, 0);
        if (sent > 0) { at += (size_t)sent; continue; }
        uint32_t s = settle(c, true, INVALID_SOCKET, deadline);
        if (s != WIRE_OK) return s;
    }
    return WIRE_OK;
}

// Reads more behind what isn't decrypted yet, once everything before that was read.
static uint32_t fill(Conn *c, SOCKET wake, int64_t deadline) {
    if (c->raw > 0) { memmove(c->rx, c->rx + c->raw, c->len); c->raw = 0; }
    if (c->len == c->cap) {
        if (c->cap >= RX_MOST) return WIRE_FAILED;
        uint8_t *more = realloc(c->rx, c->cap * 2);
        if (!more) return WIRE_FAILED;
        c->rx = more;
        c->cap *= 2;
    }
    for (;;) {
        int got = recv(c->fd, (char *)c->rx + c->len, (int)(c->cap - c->len), 0);
        if (got > 0) { c->len += (size_t)got; return WIRE_OK; }
        uint32_t s = got == 0 ? WIRE_CLOSED : settle(c, false, wake, deadline);
        if (s != WIRE_OK) return s;
    }
}

// Greets the server, or answers when it wants to talk about keys again, which TLS 1.3 does at any time.
static uint32_t shake(Conn *c, int64_t deadline) {
    for (;;) {
        SecBuffer in[2] = {{.BufferType = SECBUFFER_TOKEN, .cbBuffer = (ULONG)c->len, .pvBuffer = c->rx + c->raw}, {.BufferType = SECBUFFER_EMPTY}};
        SecBuffer out[1] = {{.BufferType = SECBUFFER_TOKEN}};
        SecBufferDesc ins = {SECBUFFER_VERSION, 2, in}, outs = {SECBUFFER_VERSION, 1, out};
        ULONG got = 0;
        bool first = !c->begun;
        SECURITY_STATUS st = InitializeSecurityContextW(&cred, first ? NULL : &c->ctx, c->whom, FLAGS, 0, 0, first ? NULL : &ins, 0, first ? &c->ctx : NULL, &outs, &got, NULL);
        if (first && (st == SEC_E_OK || st == SEC_I_CONTINUE_NEEDED)) c->begun = true;
        uint32_t s = WIRE_OK;
        if (out[0].pvBuffer) {
            s = send_all(c, out[0].pvBuffer, out[0].cbBuffer, deadline);
            FreeContextBuffer(out[0].pvBuffer);
        }
        if (s != WIRE_OK) return s;
        // The server would like to know who we are. We go on without saying.
        if (st == SEC_I_INCOMPLETE_CREDENTIALS) continue;
        if (st == SEC_E_OK || st == SEC_I_CONTINUE_NEEDED) {
            size_t rest = !first && in[1].BufferType == SECBUFFER_EXTRA ? in[1].cbBuffer : 0;
            c->raw += c->len - rest;
            c->len = rest;
            if (st == SEC_E_OK) return WIRE_OK;
            if (rest > 0) continue;
        } else if (st != SEC_E_INCOMPLETE_MESSAGE) {
            return WIRE_UNTRUSTED;
        }
        s = fill(c, INVALID_SOCKET, deadline);
        if (s != WIRE_OK) return s;
    }
}

// Whether the certificate is good for `whom` and TLS is new enough. Windows has checked both by now
// and ends the greeting when it doesn't like them; Wine hasn't.
static bool is_trusted(Conn *c) {
    SecPkgContext_ConnectionInfo info;
    PCCERT_CONTEXT cert = NULL;
    PCCERT_CHAIN_CONTEXT chain = NULL;
    if (QueryContextAttributesW(&c->ctx, SECPKG_ATTR_CONNECTION_INFO, &info) != SEC_E_OK || !(info.dwProtocol & (SP_PROT_TLS1_2_CLIENT | SP_PROT_TLS1_3_CLIENT))) return false;
    if (QueryContextAttributesW(&c->ctx, SECPKG_ATTR_REMOTE_CERT_CONTEXT, &cert) != SEC_E_OK || !cert) return false;
    char server[] = szOID_PKIX_KP_SERVER_AUTH;
    LPSTR uses[] = {server};
    CERT_CHAIN_PARA want = {.cbSize = sizeof want, .RequestedUsage = {USAGE_MATCH_TYPE_AND, {1, uses}}};
    bool good = false;
    if (CertGetCertificateChain(NULL, cert, NULL, cert->hCertStore, &want, 0, NULL, &chain)) {
        SSL_EXTRA_CERT_CHAIN_POLICY_PARA who = {.cbSize = sizeof who, .dwAuthType = AUTHTYPE_SERVER, .pwszServerName = c->whom};
        CERT_CHAIN_POLICY_PARA how = {.cbSize = sizeof how, .pvExtraPolicyPara = &who};
        CERT_CHAIN_POLICY_STATUS said = {.cbSize = sizeof said};
        good = CertVerifyCertificateChainPolicy(CERT_CHAIN_POLICY_SSL, chain, &how, &said) && said.dwError == 0;
        CertFreeCertificateChain(chain);
    }
    CertFreeCertificateContext(cert);
    return good;
}

static bool is_here(const struct sockaddr *a) {
    if (a->sa_family == AF_INET) return (ntohl(((const struct sockaddr_in *)a)->sin_addr.s_addr) >> 24) == 127;
    return a->sa_family == AF_INET6 && IN6_IS_ADDR_LOOPBACK(&((const struct sockaddr_in6 *)a)->sin6_addr);
}

static SOCKET dial(const struct addrinfo *a, int64_t deadline) {
    SOCKET fd = WSASocketW(a->ai_family, SOCK_STREAM, IPPROTO_TCP, NULL, 0, WSA_FLAG_OVERLAPPED | WSA_FLAG_NO_HANDLE_INHERIT);
    if (fd == INVALID_SOCKET) return fd;
    BOOL one = TRUE;
    u_long on = 1;
    setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, (const char *)&one, sizeof one);
    if (is_here(a->ai_addr)) {
        // Windows knocks for two seconds on a port of its own that said no.
        TCP_INITIAL_RTO_PARAMETERS p = {.Rtt = TCP_INITIAL_RTO_UNSPECIFIED_RTT, .MaxSynRetransmissions = TCP_INITIAL_RTO_NO_SYN_RETRANSMISSIONS};
        DWORD n = 0;
        WSAIoctl(fd, SIO_TCP_INITIAL_RTO, &p, sizeof p, NULL, 0, &n, NULL, NULL);
    }
    int err = 0, n = sizeof err;
    if (ioctlsocket(fd, FIONBIO, &on) == 0) {
        if (connect(fd, a->ai_addr, (int)a->ai_addrlen) == 0) return fd;
        if (WSAGetLastError() == WSAEWOULDBLOCK && wait_fd(fd, true, INVALID_SOCKET, deadline) > 0 &&
            getsockopt(fd, SOL_SOCKET, SO_ERROR, (char *)&err, &n) == 0 && err == 0) return fd;
    }
    closesocket(fd);
    return INVALID_SOCKET;
}

static void drop(Conn *c) {
    if (c->begun) DeleteSecurityContext(&c->ctx);
    closesocket(c->fd);
    free(c->rx);
    free(c->tx);
    free(c);
}

uint64_t coven_wire_open(const uint8_t *host, uint64_t host_len, const uint8_t *name, uint64_t name_len, uint64_t port, uint32_t tls, int32_t wake, uint64_t timeout_ms, uint32_t *status) {
    char where[256], whom[256], service[8];
    *status = WIRE_FAILED;
    InitOnceExecuteOnce(&once, start, NULL, NULL);
    if ((tls && !has_cred) || host_len == 0 || host_len >= sizeof where || name_len >= sizeof whom || port == 0 || port > 65535) return 0;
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
    SOCKET fd = INVALID_SOCKET;
    for (struct addrinfo *a = list; a && fd == INVALID_SOCKET; a = a->ai_next) {
        // One dead address must not use up the time meant for the others.
        int64_t share = now_ms() + 3000;
        fd = dial(a, share < deadline ? share : deadline);
    }
    freeaddrinfo(list);
    if (fd == INVALID_SOCKET) {
        *status = now_ms() >= deadline ? WIRE_TIMEOUT : WIRE_CLOSED;
        return 0;
    }
    Conn *c = calloc(1, sizeof *c);
    if (!c) { closesocket(fd); return 0; }
    c->fd = fd;
    c->wake = wake < 0 ? INVALID_SOCKET : (SOCKET)wake;
    if (tls) {
        c->tls = true;
        c->cap = RX_FIRST;
        c->rx = malloc(c->cap);
        uint32_t s = c->rx && MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, whom, -1, c->whom, 256) > 0 ? shake(c, deadline) : WIRE_FAILED;
        if (s == WIRE_OK && !is_trusted(c)) s = WIRE_UNTRUSTED;
        if (s == WIRE_OK && QueryContextAttributesW(&c->ctx, SECPKG_ATTR_STREAM_SIZES, &c->sizes) != SEC_E_OK) s = WIRE_FAILED;
        if (s == WIRE_OK && !(c->tx = malloc(c->sizes.cbHeader + c->sizes.cbMaximumMessage + c->sizes.cbTrailer))) s = WIRE_FAILED;
        if (s != WIRE_OK) { *status = s; drop(c); return 0; }
    }
    *status = WIRE_OK;
    return (uint64_t)(uintptr_t)c;
}

uint32_t coven_wire_write(uint64_t conn, const uint8_t *bytes, uint64_t len, uint64_t timeout_ms) {
    Conn *c = (Conn *)(uintptr_t)conn;
    if (!c) return WIRE_FAILED;
    int64_t deadline = now_ms() + (int64_t)timeout_ms;
    if (!c->tls) return send_all(c, bytes, len, deadline);
    for (uint64_t at = 0; at < len;) {
        ULONG n = len - at < c->sizes.cbMaximumMessage ? (ULONG)(len - at) : c->sizes.cbMaximumMessage;
        uint8_t *body = c->tx + c->sizes.cbHeader;
        memcpy(body, bytes + at, n);
        SecBuffer b[4] = {
            {.BufferType = SECBUFFER_STREAM_HEADER, .cbBuffer = c->sizes.cbHeader, .pvBuffer = c->tx},
            {.BufferType = SECBUFFER_DATA, .cbBuffer = n, .pvBuffer = body},
            {.BufferType = SECBUFFER_STREAM_TRAILER, .cbBuffer = c->sizes.cbTrailer, .pvBuffer = body + n},
            {.BufferType = SECBUFFER_EMPTY}};
        SecBufferDesc d = {SECBUFFER_VERSION, 4, b};
        if (EncryptMessage(&c->ctx, 0, &d, 0) != SEC_E_OK) return WIRE_FAILED;
        uint32_t s = send_all(c, c->tx, (size_t)b[0].cbBuffer + b[1].cbBuffer + b[2].cbBuffer, deadline);
        if (s != WIRE_OK) return s;
        at += n;
    }
    return WIRE_OK;
}

// Decrypts the next record, or says that it must have more bytes first.
static SECURITY_STATUS open_record(Conn *c) {
    SecBuffer b[4] = {{.BufferType = SECBUFFER_DATA, .cbBuffer = (ULONG)c->len, .pvBuffer = c->rx + c->raw}, {.BufferType = SECBUFFER_EMPTY}, {.BufferType = SECBUFFER_EMPTY}, {.BufferType = SECBUFFER_EMPTY}};
    SecBufferDesc d = {SECBUFFER_VERSION, 4, b};
    SECURITY_STATUS st = DecryptMessage(&c->ctx, &d, 0, NULL);
    if (st != SEC_E_OK && st != SEC_I_RENEGOTIATE && st != SEC_I_CONTEXT_EXPIRED) return st;
    size_t rest = 0;
    for (int i = 0; i < 4; i++) {
        if (b[i].BufferType == SECBUFFER_DATA && b[i].cbBuffer > 0 && st != SEC_I_CONTEXT_EXPIRED) {
            c->at = (size_t)((uint8_t *)b[i].pvBuffer - c->rx);
            c->plain = b[i].cbBuffer;
        }
        if (b[i].BufferType == SECBUFFER_EXTRA) rest = b[i].cbBuffer;
    }
    c->raw += c->len - rest;
    c->len = rest;
    return st;
}

uint64_t coven_wire_read(uint64_t conn, uint8_t *out, uint64_t cap, uint64_t timeout_ms, uint32_t *status) {
    Conn *c = (Conn *)(uintptr_t)conn;
    *status = WIRE_FAILED;
    if (!c || cap == 0) return 0;
    int64_t deadline = now_ms() + (int64_t)timeout_ms;
    for (;;) {
        uint32_t s = WIRE_OK;
        if (!c->tls) {
            int got = recv(c->fd, (char *)out, cap < 1 << 30 ? (int)cap : 1 << 30, 0);
            if (got > 0) { *status = WIRE_OK; return (uint64_t)got; }
            s = got == 0 ? WIRE_CLOSED : settle(c, false, c->wake, deadline);
        } else if (c->plain > 0) {
            size_t n = c->plain < cap ? c->plain : (size_t)cap;
            memcpy(out, c->rx + c->at, n);
            c->at += n;
            c->plain -= n;
            *status = WIRE_OK;
            return n;
        } else {
            SECURITY_STATUS st = c->len > 0 ? open_record(c) : SEC_E_INCOMPLETE_MESSAGE;
            if (st == SEC_E_INCOMPLETE_MESSAGE) s = fill(c, c->wake, deadline);
            else if (st == SEC_I_RENEGOTIATE) s = shake(c, deadline);
            else if (st == SEC_I_CONTEXT_EXPIRED) s = WIRE_CLOSED;
            else if (st != SEC_E_OK) s = WIRE_FAILED;
        }
        if (s != WIRE_OK) { *status = s; return 0; }
    }
}

void coven_wire_close(uint64_t conn) {
    Conn *c = (Conn *)(uintptr_t)conn;
    if (!c) return;
    if (c->tls) {
        DWORD bye = SCHANNEL_SHUTDOWN;
        SecBuffer b = {.BufferType = SECBUFFER_TOKEN, .cbBuffer = sizeof bye, .pvBuffer = &bye}, out = {.BufferType = SECBUFFER_TOKEN};
        SecBufferDesc d = {SECBUFFER_VERSION, 1, &b}, o = {SECBUFFER_VERSION, 1, &out};
        ULONG got = 0;
        if (ApplyControlToken(&c->ctx, &d) == SEC_E_OK) {
            InitializeSecurityContextW(&cred, &c->ctx, c->whom, FLAGS, 0, 0, NULL, 0, NULL, &o, &got, NULL);
            // Said once and not waited for.
            if (out.pvBuffer) { send(c->fd, out.pvBuffer, (int)out.cbBuffer, 0); FreeContextBuffer(out.pvBuffer); }
        }
    }
    drop(c);
}
