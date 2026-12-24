// The pretend web that plugins fetch from, for whatever host they ask. Plain HTTP on WEB_PORT.
//
//   /slow  answers after a minute    /big   goes on for 10 MB, in chunks
//   /late  answers after 3 seconds
//   /away  sends you to /            /gone  is a 404
//   /plugins/NAME.js  is one of this repository's example plugins
import http from 'node:http';
import { readFileSync } from 'node:fs';

http.createServer((q, r) => {
  console.log(q.headers.host, q.url, q.headers['user-agent']);
  const url = new URL(q.url, 'http://x');
  if (url.pathname === '/slow') return setTimeout(() => r.end('late'), 60000);
  if (url.pathname === '/late') return setTimeout(() => r.end('late'), 3000);
  if (url.pathname === '/away') { r.writeHead(302, { location: `https://${q.headers.host}/` }); return r.end(); }
  if (url.pathname === '/gone') { r.writeHead(404); return r.end('gone'); }
  if (url.pathname === '/big') { let n = 0; const more = () => { while (n < 160) { n++; if (!r.write('x'.repeat(65536))) return r.once('drain', more); } r.end(); }; return more(); }
  if (/^\/plugins\/[\w-]+\.js$/.test(url.pathname)) return r.end(readFileSync(new URL(`../..${url.pathname}`, import.meta.url)));
  if (url.pathname === '/oembed') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify({ title: `Video ${url.searchParams.get('url').slice(-11)}` })); }
  r.setHeader('content-type', 'text/html; charset=utf-8');
  r.end(`<!doctype html><title>${q.headers.host} &amp; the page ${url.pathname}</title><p>Hello.`);
}).listen(Number(process.env.WEB_PORT), '127.0.0.1');
