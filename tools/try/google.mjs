// A pretend Google for youtube.mjs: login and the parts of the YouTube Data API that Coven uses.
// Ids are worked out here once more, apart from the server's code, so a mistake in either shows.
// `google.mjs browse URL [no]` plays the user's browser, as kick.mjs does.
//
// `@streaming` is the owner's; the user has the channels "Tester plays", a moderator there, and
// "Tester sings", which isn't. Each new login takes the next of the two.
import http from 'http'; import crypto from 'crypto'; import { pathToFileURL } from 'url';
const SCOPE = 'https://www.googleapis.com/auth/youtube', post = { method: 'POST' };
if (process.argv[2] === 'browse' && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const q = new URL(process.argv[3]).searchParams, back = new URL(q.get('redirect_uri'));
  if (process.argv[4] === 'no') back.searchParams.set('error', 'access_denied');
  else back.searchParams.set('code', await (await fetch(`http://localhost:${process.env.TUBE_PORT}/allow?${q}`, post)).text());
  back.searchParams.set('state', q.get('state'));
  const show = async r => { const t = await r.text(); console.log(r.status, t.replace(/<style>.*<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()); return t };
  const button = /action="([^"]+)"/.exec(await show(await fetch(back)));
  if (button) await show(await fetch(new URL(button[1].replaceAll('&amp;', '&'), back), post));
  process.exit(0);
}
const field = (n, b) => Buffer.concat([Buffer.from([n << 3 | 2, b.length]), Buffer.from(b)]);
const chat = (channel, video) => Buffer.concat([field(1, field(1, video)), field(5, Buffer.concat([field(1, channel), field(2, video)]))]);
const b64 = b => b.toString('base64url');
/// The website's id for message `i`, and the API's.
export const webId = i => encodeURIComponent(field(1, field(1, 'CJ' + String(i).padStart(24, '0'))).toString('base64'));
const apiId = (c, i) => 'LCC.' + b64(Buffer.concat([field(1, c), field(2, field(1, 'CJ' + String(i).padStart(24, '0')))]));

const apps = { '111-host.apps.googleusercontent.com': 'GOCSPX-host', '222-own.apps.googleusercontent.com': 'GOCSPX-own' };
const mine = [{ id: 'UCtesterplaystesterplays', title: 'Tester plays', at: '@tester.plays', mod: true }, { id: 'UCtestersingstestersings', title: 'Tester sings', at: '@tester.sings', mod: false }];
const COST = { 'POST messages': 20, 'DELETE messages': 20, 'POST bans': 200, 'DELETE bans': 200, 'GET channels': 1 };
const grants = new Map(), codes = new Map(), bans = new Set(), spent = {}; let n = 0, logins = 0;
export let quota = 10000; export const setQuota = q => quota = q;

/// Answers a request, or gives false when it isn't for Google. `world` is what youtube.mjs shows:
/// `{ live, owner, video, say(who, text, mod), drop(i), has(i) }`.
export function google(q, body, s, world) {
  const u = new URL(q.url, 'http://x'), P = u.searchParams, p = u.pathname, f = new URLSearchParams(body);
  const out = (c, o) => { console.log(q.method, p.startsWith('/youtube/') ? q.url : p, c, p.startsWith('/youtube/') ? body : f.get('grant_type') || ''); s.writeHead(c, { 'Content-Type': 'application/json', ...(o ? {} : { 'Content-Length': 0 }) }); s.end(o ? JSON.stringify(o) : ''); return true };
  const no = (c, reason, message = 'See <a href="x">this</a>') => out(c, { error: { code: c, message, errors: [{ message, domain: 'youtube', reason }] } });
  if (p === '/allow') {
    if (!apps[P.get('client_id')] || P.get('scope') !== SCOPE || P.get('access_type') !== 'offline' || P.get('response_type') !== 'code') { s.writeHead(400); s.end('bad'); return true }
    const c = '4/0A' + b64(crypto.randomBytes(24)); codes.set(c, P); s.end(c); return true;
  }
  if (p === '/token') {
    const app = f.get('client_id');
    if (!apps[app] || apps[app] !== f.get('client_secret')) return out(401, { error: 'invalid_client' });
    const fresh = g => { const t = `ya29.${++n}`; grants.set(t, g); return t };
    if (f.get('grant_type') === 'refresh_token') { const g = grants.get(f.get('refresh_token')); return g && g.app === app ? out(200, { access_token: fresh(g), expires_in: 3599, scope: SCOPE, token_type: 'Bearer' }) : out(400, { error: 'invalid_grant' }) }
    const a = codes.get(f.get('code')); codes.delete(f.get('code'));
    const hash = crypto.createHash('sha256').update(f.get('code_verifier') || '').digest('base64url');
    if (!a || a.get('client_id') !== app || a.get('code_challenge') !== hash || a.get('code_challenge_method') !== 'S256' || a.get('redirect_uri') !== f.get('redirect_uri')) return out(400, { error: 'invalid_grant' });
    const g = { app, who: mine[logins++ % 2] }, refresh = `1//${++n}`; grants.set(refresh, g);
    return out(200, { access_token: fresh(g), refresh_token: refresh, expires_in: 3599, scope: SCOPE, token_type: 'Bearer' });
  }
  // As Google does, this ends everything the app has.
  if (p === '/revoke') { const g = grants.get(f.get('token')); if (g) for (const [t, x] of grants) if (x.app === g.app) grants.delete(t); return g ? out(200, {}) : out(400, { error: 'invalid_token' }) }
  if (!p.startsWith('/youtube/v3/')) return false;
  const g = grants.get((q.headers.authorization || '').replace('Bearer ', '')); if (!g) return no(401, 'authError');
  const what = p.split('/').pop(), cost = COST[`${q.method} ${what}`] ?? 1;
  if ((spent[g.app] ?? 0) + cost > quota) return no(403, 'quotaExceeded');
  spent[g.app] = (spent[g.app] ?? 0) + cost; console.log('spent', g.app.split('-')[0], spent[g.app]);
  if (what === 'channels' && P.has('id')) return out(200, { items: [{ id: P.get('id'), snippet: { title: 'x', publishedAt: '2012-05-06T10:00:00Z', thumbnails: { default: { url: 'https://yt3.ggpht.com/ytc/AAAAAAAAAAAAAAAAAAAAAAAA88=s88-c-k-c0x00ffffff-no-rj' } } }, statistics: { subscriberCount: '2710' } }] });
  if (what === 'channels') return P.get('mine') === 'true' ? out(200, { items: [{ id: g.who.id, snippet: { title: g.who.title, customUrl: g.who.at } }] }) : no(400, 'missingRequiredParameter');
  const here = chat(world.owner, world.video), m = body ? JSON.parse(body).snippet : {};
  if (q.method === 'POST' && m.liveChatId !== b64(here)) return no(404, 'liveChatNotFound');
  if (q.method === 'POST' && !world.live) return no(403, 'liveChatEnded');
  if (what === 'messages' && q.method === 'POST') {
    if (m.type !== 'textMessageEvent' || [...m.textMessageDetails.messageText].length > 200) return no(400, 'messageTextInvalid', 'The message is invalid.');
    world.say(g.who, m.textMessageDetails.messageText); return out(200, { kind: 'youtube#liveChatMessage', id: 'x' });
  }
  if (!g.who.mod) return no(403, 'forbidden');
  if (what === 'messages' && q.method === 'DELETE') { const i = world.find(x => apiId(here, x) === P.get('id')); if (i === undefined) return no(404, 'liveChatMessageNotFound'); world.drop(i); return out(204) }
  if (what === 'bans' && q.method === 'POST') {
    if (!/^UC.{22}$/.test(m.bannedUserDetails.channelId) || !['permanent', 'temporary'].includes(m.type) || (m.type === 'temporary') !== !!m.banDurationSeconds || +m.banDurationSeconds > 86400) return no(400, 'invalidParameter', 'Invalid ban.');
    if (m.bannedUserDetails.channelId === world.owner) return no(403, 'liveChatBanInsertionNotAllowed');
    const id = 'ban.' + ++n; if (m.type === 'permanent') bans.add(id); world.clear(m.bannedUserDetails.channelId); return out(200, { kind: 'youtube#liveChatBan', id });
  }
  if (what === 'bans' && q.method === 'DELETE') return bans.delete(P.get('id')) ? out(204) : no(404, 'liveChatBanNotFound', 'Ban not found.');
  return no(404, 'notFound', 'Not found.');
}
