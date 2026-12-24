// A pretend 7TV EventAPI on SEVEN_PORT. It logs what it is asked. Pictures still come from the real
// cdn.7tv.app. Ada, Bertil, Cleo and Dorthe wear something as soon as a channel is followed.
// `curl 'localhost:SEVEN_PORT/wear?who=5004&paint=star&badge=sub'` dresses a chatter; without
// `paint` and `badge` they take everything off. /drop cuts the connections.
// `/set?id=2000&add=NEW,OTHER` adds emotes to the channel with that number, `&remove=N` takes away the
// Nth of its list in emotes.mjs, `&rename=N&to=NAME` renames it, and `by` says who did. `/switch?id=2000`
// has the streamer choose another set, for which emotes.mjs must be told too. `/own?who=5000&add=MINE`
// gives a chatter emotes of their own. On /ws it is BetterTTV: `/bttv?id=2000&add=NEW` or `&remove=ID`,
// and `/pro?who=5002` for its badge.
import http from 'http'; import crypto from 'crypto'; import * as emotes from './emotes.mjs';
const stops = (...s) => s.map(([at, color]) => ({ at, color: color | 0 }));
export const paints = {
  star: { id: '01HGHA0FA0000A0RAV1AFV8A9Q', function: 'LINEAR_GRADIENT', repeat: true, angle: 135, stops: stops([0, 0xfec939ff], [0.15, 0xfec939ff], [0.15, 0xffed94ff], [0.3, 0xffed94ff]) },
  tape: { id: '01M3QBE8ZZAC1WF3CR4RNGGQVX', function: 'LINEAR_GRADIENT', repeat: false, angle: 90, stops: stops([0, 0xf5e9d0ff], [0.28, 0xf34b1fff], [0.56, 0xa010b0ff], [0.8, 0x2030f0ff], [1, 0x10f0e0ff]) },
  snow: { id: '01KDP2BCYQH80NJRS84B0CV4DF', function: 'RADIAL_GRADIENT', repeat: false, angle: 0, stops: stops([0.3, 0xffffffff], [0.4, 0xb8ffffff], [0.65, 0x6577ffff], [1, 0x4686a7ff]) },
  picture: { id: '01MA0HMV8FBGH87CBCG4EHGNJF', function: 'URL', repeat: false, angle: 0, stops: [], image_url: 'https://cdn.7tv.app/paint/01MA0HMV8FBGH87CBCG4EHGNJF/layer/01MA0HMV8FCM3BK0DM92HEBAZY/1x.webp' },
};
export const badges = { sub: { id: '01H85D5AM800020G66EN3RFP9A', name: '7TV Subscriber - 2 Years, 3 Months', tooltip: '7TV Subscriber - 2 Years, 3 Months' },
  moving: { id: '01TRYPICTUREm02802800042', name: '7TV Subscriber - 1 Year', tooltip: '7TV Subscriber - 1 Year', host: { files: [{ name: '2x.webp', frame_count: 8 }] } } };
export const worn = new Map([['5000', ['star', 'sub']], ['5001', ['tape', '']], ['5002', ['snow', 'moving']], ['5003', ['picture', '']]]);
const socks = new Set(), better = new Set();
const frame = (op, s) => { const b = Buffer.from(s); return Buffer.concat([b.length < 126 ? Buffer.from([0x80 | op, b.length]) : Buffer.from([0x80 | op, 126, b.length >> 8, b.length & 255]), b]); };
const send = (sock, op, d) => sock.write(frame(1, JSON.stringify({ op, d, t: Date.now() })));
const tell = (sock, type, object) => send(sock, 0, { type, body: { id: object.id, kind: 10, object } });
function dress(sock, who) {
  const [paint, badge] = worn.get(who);
  if (paint) tell(sock, 'cosmetic.create', { id: paints[paint].id, kind: 'PAINT', data: { name: paint, color: null, shadows: [], image_url: '', ...paints[paint] } });
  if (badge) tell(sock, 'cosmetic.create', { id: badges[badge].id, kind: 'BADGE', data: badges[badge] });
  const style = { color: 0, paint_id: paint ? paints[paint].id : null, badge_id: badge ? badges[badge].id : null };
  tell(sock, 'entitlement.create', { id: '0', kind: 'PAINT', ref_id: style.paint_id || '', user: { id: 'x', username: who, style, connections: [{ id: who, platform: 'TWITCH', username: who }, { id: who, platform: 'KICK', username: who }] } });
}
http.createServer((q, s) => {
  const u = new URL(q.url, 'http://x'), P = u.searchParams;
  if (u.pathname === '/wear') { worn.set(P.get('who'), [P.get('paint') || '', P.get('badge') || '']); for (const k of socks) dress(k, P.get('who')); }
  const by = P.get('by') || 'Bertil', all = (type, body) => { for (const k of socks) send(k, 0, { type, body }); }, list = k => (P.get(k) || '').split(',').filter(Boolean);
  const diff = (key, value, old) => ({ key: 'emotes', index: 0, type: 'object', ...(value && { value }), ...(old && { old_value: old }) }), made = name => ({ ...emotes.seven(70000 + [...name].reduce((n, c) => n * 7 + c.charCodeAt(0), 0) % 9000, ''), name });
  if (u.pathname === '/set') { const n = P.get('remove') ?? P.get('rename'), old = n && emotes.seven(+n, '');
    all('emote_set.update', { id: emotes.setOf(P.get('id')), kind: 3, actor: { id: 'x', username: by.toLowerCase(), display_name: by }, ...(P.has('add') && { pushed: list('add').map(x => diff('emotes', made(x))) }), ...(P.has('remove') && { pulled: [diff('emotes', null, old)] }), ...(P.has('rename') && { updated: [diff('emotes', { ...old, name: P.get('to') }, old)] }) }); }
  if (u.pathname === '/switch') all('user.update', { id: emotes.ownerOf(P.get('id')), kind: 1, actor: { display_name: by }, updated: [{ key: 'connections', index: 0, nested: true, value: [{ key: 'emote_set', value: { id: emotes.setOf(P.get('id')), name: 'Christmas' } }] }] });
  if (u.pathname === '/own') { const who = P.get('who'), id = emotes.setOf('9' + who); all('emote_set.create', { id, kind: 3, object: { id, name: 'Personal', flags: 4 } }); all('emote_set.update', { id, kind: 3, pushed: list('add').map(x => diff('emotes', made(x))) });
    all('entitlement.create', { id: 'x', kind: 5, object: { id: 'x', kind: 'EMOTE_SET', ref_id: id, user: { id: 'x', username: who, connections: [{ id: who, platform: 'TWITCH', username: who }] } } }); }
  const tellBetter = (name, data) => { for (const k of better) k.write(frame(1, JSON.stringify({ name, data }))); }, channel = `twitch:${P.get('id')}`;
  if (u.pathname === '/bttv') { for (const x of list('add')) tellBetter('emote_create', { channel, emote: { ...emotes.bttv(600, ''), code: x } }); if (P.has('remove')) tellBetter('emote_delete', { channel, emoteId: P.get('remove') }); }
  if (u.pathname === '/pro') tellBetter('lookup_user', { name: 'x', providerId: P.get('who'), pro: true, badge: { url: 'https://cdn.betterttv.net/badges/pro/0260f418-9f27-405e-bd03-422b36d818a7.webp' } });
  if (u.pathname === '/drop') for (const k of better) k.destroy();
  if (u.pathname === '/drop') for (const k of socks) k.destroy();
  s.end();
}).on('upgrade', (q, sock) => {
  console.log('open', q.url);
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
  const isBetter = q.url === '/ws'; (isBetter ? better : socks).add(sock); if (!isBetter) send(sock, 1, { heartbeat_interval: 25000, session_id: 'x', subscription_limit: 500 });
  const beat = setInterval(() => isBetter || send(sock, 2, { count: 1 }), 25000);
  let buf = Buffer.alloc(0), dressed = false;
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    while (buf.length >= 6) {
      const long = (buf[1] & 127) === 126, n = long ? buf.readUInt16BE(2) : buf[1] & 127, at = long ? 4 : 2;
      if (buf.length < at + 4 + n) break;
      const key = buf.subarray(at, at + 4), op = buf[0] & 15, text = Buffer.from(buf.subarray(at + 4, at + 4 + n)).map((b, i) => b ^ key[i % 4]).toString();
      buf = buf.subarray(at + 4 + n);
      if (op !== 1) continue;
      console.log(isBetter ? 'BTTV ' + text : text); if (isBetter) continue; send(sock, 5, { command: 'SUBSCRIBE' });
      if (!dressed && text.includes('entitlement.create')) { dressed = true; for (const who of worn.keys()) dress(sock, who); }
    }
  });
  sock.on('close', () => { socks.delete(sock); better.delete(sock); clearInterval(beat); console.log('closed'); }); sock.on('error', () => {});
}).listen(+process.env.SEVEN_PORT);
