// The pretend web that plugins fetch from, for whatever host they ask. Plain HTTP on WEB_PORT.
//
//   /slow  answers after a minute    /big   goes on for 10 MB, in chunks
//   /late  answers after 3 seconds
//   /away  sends you to /            /gone  is a 404
//   /echo  answers with what was asked, headers and all
//   /short  sends you to /news, which has a title and a picture; /loop sends you round for ever,
//   and /home to the computer itself. /pic.png is a picture
//   /plugins/NAME.js  is one of this repository's example plugins
//
// Over a WebSocket it says each text back. The text `flood` gets 500 texts, `big` one of 40 KB,
// `close` ends it, and /mute never answers anything, pings neither.
import http from 'node:http';
import crypto from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { readFileSync } from 'node:fs';

// A picture of a few stripes, 320 by 180.
const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return ~c >>> 0; };
const part = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), e = Buffer.alloc(4); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l, b, e]); };
const head = Buffer.from([0, 0, 1, 64, 0, 0, 0, 180, 8, 2, 0, 0, 0]), rows = Buffer.concat(Array.from({ length: 180 }, (_, y) => Buffer.concat([Buffer.from([0]), ...Array.from({ length: 320 }, (_, x) => Buffer.from((x + y) % 64 < 32 ? [90, 60, 160] : [240, 170, 60]))])));
const picture = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(rows)), part('IEND', Buffer.alloc(0))]);

http.createServer((q, r) => {
  console.log(q.headers.host, q.url, q.headers['user-agent']);
  const url = new URL(q.url, 'http://x');
  if (url.pathname === '/slow') return setTimeout(() => r.end('late'), 60000);
  if (url.pathname === '/late') return setTimeout(() => r.end('late'), 3000);
  if (url.pathname === '/away') { r.writeHead(302, { location: `https://${q.headers.host}/` }); return r.end(); }
  const sent = { '/short': `https://news.example/news`, '/loop': '/loop', '/home': 'https://127.0.0.1/' }[url.pathname];
  if (sent) { r.writeHead(302, { location: sent }); return r.end(); }
  if (url.pathname === '/pic.png' || url.pathname.startsWith('/vi/')) { r.setHeader('content-type', 'image/png'); return r.end(picture); }
  if (url.pathname === '/news') { r.setHeader('content-type', 'text/html; charset=utf-8'); return r.end('<!doctype html><title>Cat &amp; dog agree on the song name after nine hours of talks, sources say</title><meta property="og:image" content="/pic.png"><p>Hello.'); }
  if (url.pathname === '/gone') { r.writeHead(404); return r.end('gone'); }
  if (url.pathname === '/big') { let n = 0; const more = () => { while (n < 160) { n++; if (!r.write('x'.repeat(65536))) return r.once('drain', more); } r.end(); }; return more(); }
  if (/^\/plugins\/[\w-]+\.js$/.test(url.pathname)) return r.end(readFileSync(new URL(`../..${url.pathname}`, import.meta.url)));
  if (url.pathname === '/echo') { let b = ''; q.on('data', d => b += d); return q.on('end', () => r.end(JSON.stringify({ method: q.method, headers: q.headers, body: b.length > 200 ? b.length : b }))); }
  if (url.pathname === '/oembed') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify({ title: `Video ${url.searchParams.get('url').slice(-11)}`, author_name: 'Somebody' })); }
  r.setHeader('content-type', 'text/html; charset=utf-8');
  r.end(`<!doctype html><title>${q.headers.host} &amp; the page ${url.pathname}</title><p>Hello.`);
}).on('upgrade', (q, sock) => {
  console.log('open', q.headers.host, q.url, q.headers['x-key'] ?? '');
  const frame = (op, data) => { const b = Buffer.from(data), n = b.length; return Buffer.concat([n < 126 ? Buffer.from([0x80 | op, n]) : Buffer.from([0x80 | op, 126, n >> 8, n & 255]), b]); };
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
  let buf = Buffer.alloc(0);
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    while (buf.length >= 6) {
      const long = (buf[1] & 127) === 126, n = long ? buf.readUInt16BE(2) : buf[1] & 127, at = long ? 4 : 2;
      if (buf.length < at + 4 + n) return;
      const op = buf[0] & 15, text = Buffer.from(buf.subarray(at + 4, at + 4 + n)).map((b, i) => b ^ buf[at + i % 4]).toString();
      buf = buf.subarray(at + 4 + n);
      console.log('got', op, n < 100 ? text : n);
      if (q.url === '/mute') continue;
      if (op === 8) sock.end(frame(8, ''));
      else if (op === 9) sock.write(frame(10, text));
      else if (op === 1 && text === 'flood') for (let i = 0; i < 500; i++) sock.write(frame(1, `flood ${i}`));
      else if (op === 1 && text === 'big') sock.write(frame(1, 'x'.repeat(40000)));
      else if (op === 1 && text === 'close') sock.end(frame(8, Buffer.from([3, 232])));
      else if (op === 1) sock.write(frame(1, `you said ${text}`));
    }
  });
  sock.on('end', () => sock.end()); sock.on('close', () => console.log('closed', q.url)); sock.on('error', () => {});
}).listen(Number(process.env.WEB_PORT), '127.0.0.1');
