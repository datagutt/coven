// Client byte streams, plain or over the operating system's TLS. The C side of `extern service
// NativeWire` in wire.blood; keep the numbers in step with it.
#ifndef COVEN_WIRE_H
#define COVEN_WIRE_H
#include <stdint.h>

enum {
    WIRE_OK = 0,
    WIRE_TIMEOUT = 1,
    WIRE_CLOSED = 2,
    WIRE_NO_ADDRESS = 3,
    WIRE_UNTRUSTED = 4, // handshake or certificate check failed
    WIRE_FAILED = 5,
};

// Connects. With `tls`, completes a TLS 1.2+ handshake whose certificate is checked for `name`, or
// for `host` when `name` is empty.
// Returns a handle, or 0 with *status saying why. One thread at a time may use a handle.
// Bytes arriving on `wake`, a non-blocking descriptor or -1, are thrown away and end a read early.
uint64_t coven_wire_open(const uint8_t *host, uint64_t host_len, const uint8_t *name, uint64_t name_len, uint64_t port, uint32_t tls, int32_t wake, uint64_t timeout_ms, uint32_t *status);
// Writes all of `bytes`; returns a status.
uint32_t coven_wire_write(uint64_t conn, const uint8_t *bytes, uint64_t len, uint64_t timeout_ms);
// Returns bytes read; 0 with *status set. A TIMEOUT, or being woken, leaves
// the connection usable.
uint64_t coven_wire_read(uint64_t conn, uint8_t *out, uint64_t cap, uint64_t timeout_ms, uint32_t *status);
// Closes and frees. The handle must not be used again.
void coven_wire_close(uint64_t conn);
#endif
