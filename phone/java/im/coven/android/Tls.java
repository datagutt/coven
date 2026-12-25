package im.coven.android;

import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.security.cert.CertificateException;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLEngine;
import javax.net.ssl.SSLEngineResult;
import javax.net.ssl.SSLException;
import javax.net.ssl.SSLParameters;

/**
 * Android's own TLS for a socket that wire_android.c has: bytes go in and come out here. With an
 * SSLSocket the reader couldn't be woken, because Java waits for only one thing.
 */
final class Tls {
    // The numbers of wire.h.
    private static final int OK = 0, CLOSED = 2, UNTRUSTED = 4, FAILED = 5;

    private final SSLEngine engine;
    /** What came from the network and isn't a whole record yet. */
    private ByteBuffer coming = ByteBuffer.allocate(32768);
    private final ByteArrayOutputStream going = new ByteArrayOutputStream(), said = new ByteArrayOutputStream();
    private final ByteBuffer room;
    private int status = OK;
    private boolean open;

    private Tls(SSLEngine e) {
        engine = e;
        room = ByteBuffer.allocate(Math.max(e.getSession().getPacketBufferSize(), e.getSession().getApplicationBufferSize()) + 1024);
    }

    /** `name` is who the certificate must be for. Android's own list says whom to trust. */
    static Tls open(byte[] name, int port) {
        try {
            SSLContext context = SSLContext.getInstance("TLS");
            context.init(null, null, null);
            SSLEngine e = context.createSSLEngine(new String(name, "UTF-8"), port);
            e.setUseClientMode(true);
            SSLParameters p = e.getSSLParameters();
            // Without this the certificate may be anybody's.
            p.setEndpointIdentificationAlgorithm("HTTPS");
            p.setProtocols(new String[] { "TLSv1.2", "TLSv1.3" });
            e.setSSLParameters(p);
            e.beginHandshake();
            return new Tls(e);
        } catch (Exception wrong) {
            return null;
        }
    }

    /** Takes what arrived and what to send; `take`, `read`, `state` and `ready` then say what came of it. */
    void step(byte[] arrived, byte[] send) {
        if (status != OK) return;
        try {
            if (arrived != null) {
                if (coming.remaining() < arrived.length) {
                    ByteBuffer more = ByteBuffer.allocate(coming.position() + arrived.length + 32768);
                    coming.flip();
                    more.put(coming);
                    coming = more;
                }
                coming.put(arrived);
            }
            ByteBuffer out = ByteBuffer.wrap(send == null ? new byte[0] : send);
            for (;;) {
                SSLEngineResult.HandshakeStatus now = engine.getHandshakeStatus();
                if (now == SSLEngineResult.HandshakeStatus.NEED_TASK) {
                    for (Runnable r; (r = engine.getDelegatedTask()) != null; ) r.run();
                    continue;
                }
                boolean idle = now == SSLEngineResult.HandshakeStatus.NOT_HANDSHAKING;
                if (idle) open = true;
                if (now == SSLEngineResult.HandshakeStatus.NEED_WRAP || (idle && out.hasRemaining())) {
                    if (!wrap(out)) return;
                    continue;
                }
                if (coming.position() == 0 || !unwrap()) return;
            }
        } catch (SSLException wrong) {
            status = FAILED;
            for (Throwable t = wrong; t != null; t = t.getCause()) if (t instanceof CertificateException) status = UNTRUSTED;
            // As the desktop does, a handshake that fails counts as one that can't be trusted.
            if (!open) status = UNTRUSTED;
        }
    }

    private boolean wrap(ByteBuffer out) throws SSLException {
        room.clear();
        SSLEngineResult r = engine.wrap(out, room);
        going.write(room.array(), 0, room.position());
        if (r.getStatus() == SSLEngineResult.Status.CLOSED) { status = CLOSED; return false; }
        return true;
    }

    /** False when the rest of a record has to come first. */
    private boolean unwrap() throws SSLException {
        coming.flip();
        room.clear();
        SSLEngineResult r;
        try {
            r = engine.unwrap(coming, room);
        } finally {
            coming.compact();
        }
        said.write(room.array(), 0, room.position());
        if (r.getStatus() == SSLEngineResult.Status.CLOSED) { status = CLOSED; return false; }
        return r.getStatus() == SSLEngineResult.Status.OK;
    }

    private static byte[] all(ByteArrayOutputStream from) {
        byte[] b = from.toByteArray();
        from.reset();
        return b;
    }

    byte[] take() { return all(going); }
    byte[] read() { return all(said); }
    int state() { return status; }
    boolean ready() { return open; }

    byte[] bye() {
        engine.closeOutbound();
        try { wrap(ByteBuffer.allocate(0)); } catch (SSLException gone) { return new byte[0]; }
        return take();
    }
}
