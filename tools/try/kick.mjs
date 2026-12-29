// A pretend Kick on KICK_PORT: login and the public API, but no chat. Logs every request it gets.
// `kick.mjs browse URL [no]` plays the user's browser instead: it allows (or refuses) what the
// login page at URL asks for, goes back to the Coven server, prints its page and presses its button.
// COOKIE is what that browser has from the Coven server, for a login that began on the host's pages.
import http from 'http'; import crypto from 'crypto';
const port = +process.env.KICK_PORT, headers = { cookie: process.env.COOKIE ?? '' }, post = { method: 'POST', headers };
if (process.argv[2] === 'browse') {
  const q = new URL(process.argv[3]).searchParams, back = new URL(q.get('redirect_uri'));
  if (process.argv[4] === 'no') back.searchParams.set('error', 'access_denied');
  else back.searchParams.set('code', await (await fetch(`http://localhost:${port}/allow?${q}`, post)).text());
  back.searchParams.set('state', q.get('state'));
  const show = async r => { const t = await r.text(); console.log(r.status, t.replace(/<style>[^]*<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()); return t };
  const button = /action="([^"]+)"/.exec(await show(await fetch(back, { headers })));
  if (button) await show(await fetch(new URL(button[1].replaceAll('&amp;', '&'), back), post));
  process.exit(0);
}
// `kickmod` is where the user is a moderator.
const rooms = { kickmod: 2000, kickother: 3000, kicker: 13 }, grants = new Map(), codes = new Map();
let n = 0, busy = 0, live = true;
const tokens = () => { n++; const t = { access_token: `access.${n}`, refresh_token: `refresh/${n}` }; grants.set(t.access_token, t); grants.set(t.refresh_token, t); return { ...t, token_type: 'Bearer', expires_in: 7200, refresh_expires_in: 2592000, scope: '' } };
const drop = t => { const g = grants.get(t); if (g) { grants.delete(g.access_token); grants.delete(g.refresh_token) } return !!g };
http.createServer((q, s) => { let b = ''; q.on('data', d => b += d); q.on('end', () => {
  const u = new URL(q.url, 'http://x'), P = u.searchParams, p = u.pathname, f = new URLSearchParams(b);
  const out = (c, o) => { console.log(q.method, q.url.split('?state')[0], c, p.startsWith('/public') ? b : f.get('grant_type') || ''); s.writeHead(c, { 'Content-Type': 'application/json', ...(o === undefined ? { 'Content-Length': 0 } : {}) }); s.end(o === undefined ? '' : JSON.stringify(o)) };
  if (p === '/live') { live = !P.has('off'); return out(200, {}) }
  if (p === '/allow') { const c = crypto.randomUUID(); codes.set(c, P); return s.end(c) }
  if (p === '/oauth/token') {
    if (f.get('client_id') !== 'kickid' || f.get('client_secret') !== 'kicksecret') return out(401, { error: 'invalid_client' });
    if (f.get('grant_type') === 'client_credentials') { const { refresh_token, ...t } = tokens(); return out(200, { access_token: t.access_token, token_type: 'Bearer', expires_in: 7200 }) }
    if (f.get('grant_type') === 'refresh_token') return drop(f.get('refresh_token')) ? out(200, tokens()) : out(400, { error: 'invalid_grant' });
    const a = codes.get(f.get('code')); codes.delete(f.get('code'));
    const hash = crypto.createHash('sha256').update(f.get('code_verifier') || '').digest('base64url');
    return a && a.get('code_challenge') === hash && a.get('code_challenge_method') === 'S256' && a.get('redirect_uri') === f.get('redirect_uri') ? out(200, tokens()) : out(401);
  }
  if (p === '/oauth/revoke') return q.headers.authorization === 'Basic ' + btoa('kickid:kicksecret') ? (drop(f.get('token')), out(200)) : out(401, { error: 'invalid_client' });
  if (!grants.has((q.headers.authorization || '').replace('Bearer ', ''))) return out(401, { message: 'Unauthorized' });
  if (Date.now() < busy) return out(429, { message: 'Too Many Requests' });
  const no = m => out(400, { message: m, data: {} }), ok = (o = {}) => out(200, { data: o, message: 'OK' });
  if (p === '/public/v1/users') return ok([{ user_id: 1000, name: 'Coven_Tester', email: 'x@example.com' }]);
  if (p === '/public/v1/channels' && q.method === 'PATCH') return out(403, { message: 'Forbidden' });
  // `kickmod` streams, and so does `kicker` until `/live?off`.
  if (p === '/public/v1/channels') return ok(P.getAll('slug').filter(l => rooms[l]).map(l => ({ broadcaster_user_id: rooms[l], slug: l, stream_title: 'Hello from Kick', category: { id: 1, name: 'Just Chatting' }, stream: { is_live: l === 'kickmod' || (l === 'kicker' && live), viewer_count: 77, start_time: '2026-12-24T01:00:00Z' } })));
  const m = b ? JSON.parse(b) : {};
  if (p === '/public/v1/chat') {
    if (m.type !== 'user' || !Number.isInteger(m.broadcaster_user_id)) return no('Invalid request');
    if (m.content.includes('toomany')) { busy = Date.now() + 3000; return out(429, { message: 'Too Many Requests' }) }
    return m.content.includes('dropme') ? no('Slow mode is on') : ok({ is_sent: true, message_id: crypto.randomUUID() });
  }
  if (p.startsWith('/public/v1/chat/') && q.method === 'DELETE') return p.includes('other') ? out(403, { message: 'Forbidden' }) : out(204);
  if (p === '/public/v1/moderation/bans') {
    if (m.broadcaster_user_id !== rooms.kickmod) return out(403, { message: 'Forbidden' });
    return !Number.isInteger(m.user_id) || (m.duration !== undefined && (m.duration < 1 || m.duration > 10080)) ? no('Invalid request') : ok();
  }
  out(404, { message: 'Not found' });
}) }).listen(port);
console.log('ready');
