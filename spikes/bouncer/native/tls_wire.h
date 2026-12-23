// Verified TLS client streams over the system's OpenSSL. The C side of `extern service
// NativeTls` in wire.blood; keep the numbers in step with it.
#ifndef COVEN_TLS_WIRE_H
#define COVEN_TLS_WIRE_H
#include <stdint.h>

enum {
    COVEN_TLS_OK = 0,
    COVEN_TLS_TIMEOUT = 1,
    COVEN_TLS_CLOSED = 2,
    COVEN_TLS_NO_ADDRESS = 3,
    COVEN_TLS_UNTRUSTED = 4, // handshake or certificate check failed
    COVEN_TLS_FAILED = 5,
};

// Connects and completes a TLS 1.2+ handshake whose certificate is checked for `host`.
// Returns a handle, or 0 with *status saying why.
uint64_t coven_tls_open(const uint8_t *host, uint64_t host_len, uint64_t port, uint64_t timeout_ms, uint32_t *status);
// Writes all of `bytes`; returns a status.
uint32_t coven_tls_write(uint64_t conn, const uint8_t *bytes, uint64_t len, uint64_t timeout_ms);
// Returns bytes read; 0 with *status set. A TIMEOUT leaves the connection usable.
uint64_t coven_tls_read(uint64_t conn, uint8_t *out, uint64_t cap, uint64_t timeout_ms, uint32_t *status);
// Closes and frees. The handle must not be used again.
void coven_tls_close(uint64_t conn);
#endif
