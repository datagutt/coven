// The pretend Twitch's EventSub over WebSockets, and AutoMod. It is as strict as Twitch: whoever
// sends anything but pongs, or doesn't subscribe within 10 seconds, is cut off.
//
// To make things happen, ask the API port for /try/hold?user=ada&text=...&why=swearing (or
// why=blocked_term), /try/flood?n=60, /try/decide (another moderator denies the oldest),
// /try/expire (forgets all without a word, as Twitch does), /try/move (asks clients to reconnect),
// /try/drop, /try/revoke, and /try/old (the login lacks AutoMod's scope from the next check on).
// /try/mod?what=timeout&who=ada&seconds=600&why=... has another moderator act in `modded` (or ban, delete, clear, with
// `first=1` before chat says so, and what=delete with id=MESSAGE).
// /try/whisper?who=ada&text=... has somebody whisper to the user.
// /try/follow?who=ada has somebody follow `home()`.
// /try/charity?who=ada&amount=2500&charity=Alveus%20Sanctuary sends a Twitch charity donation. It and
// the two below are about `coventester`, as Twitch tells them only to the owner of a channel.
// /try/charity-stop ends the running charity campaign.
// /try/redemption?who=ada&title=Hydrate&cost=500 sends a non-text channel point redemption.
import crypto from 'crypto';
export function eventsub({ port, home, find, users, say, allowed }) {
  const socks = new Map(), held = new Map(), ends = new Map(); let n = 0; let campaign = null;
  const frame = (op, data) => { const b = Buffer.from(data); const h = b.length < 126 ? Buffer.from([0x80 | op, b.length]) : Buffer.from([0x80 | op, 126, b.length >> 8, b.length & 255]); return Buffer.concat([h, b]); };
  const send = (c, type, payload, extra = {}) => { c.quiet = Date.now(); c.sock.write(frame(1, JSON.stringify({ metadata: { message_id: crypto.randomUUID(), message_type: type, message_timestamp: new Date().toISOString(), ...extra }, payload }))); };
  const close = (c, code) => { console.log('ES close', c.id, code); c.sock.end(frame(8, Buffer.from([code >> 8, code & 255]))); };
  const about = s => ({ id: s.id, status: s.status || 'enabled', type: s.type, version: s.version, cost: 0, condition: s.condition, transport: { method: 'websocket', session_id: s.session } });
  const tell = (type, event) => { for (const c of socks.values()) for (const s of c.subs) if (s.type === type && s.condition.broadcaster_user_id === event.broadcaster_user_id) for (let i = 0; i < 2; i++) send(c, 'notification', { subscription: about(s), event }, { subscription_type: type, subscription_version: s.version }); };
  const whisper = (from, text) => { const to = users.me, event = { from_user_id: from.id, from_user_login: from.login, from_user_name: from.display_name, to_user_id: to.id, to_user_login: to.login, to_user_name: to.display_name, whisper_id: crypto.randomUUID(), whisper: { text } }; for (const c of socks.values()) for (const s of c.subs) if (s.type === 'user.whisper.message' && s.condition.user_id === to.id) for (let i = 0; i < 2; i++) send(c, 'notification', { subscription: about(s), event }, { subscription_type: s.type, subscription_version: s.version }); };
  const hold = (login, text, why) => {
    const u = users[login] ??= { id: String(9000 + ++n), login, display_name: login }, term = why.startsWith('blocked');
    const e = { broadcaster_user_id: '2000', broadcaster_user_login: home(), broadcaster_user_name: home(), user_id: u.id, user_login: u.login, user_name: u.display_name, message_id: crypto.randomUUID(), message: { text, fragments: [{ type: 'text', text, cheermote: null, emote: null }] }, held_at: new Date().toISOString(), reason: term ? why : 'automod', automod: term ? null : { category: why, level: 1 + ++n % 4, boundaries: [{ start_pos: 0, end_pos: 3 }] }, blocked_term: term ? { terms_found: [] } : null };
    held.set(e.message_id, e); tell('automod.message.hold', e);
  };
  const decide = (e, status, by) => { held.delete(e.message_id); tell('automod.message.update', { ...e, status, moderator_user_id: by.id, moderator_user_login: by.login, moderator_user_name: by.display_name }); if (status === 'approved') say(home(), find(e.user_id), e.message.text); };
  // What channel.moderate says. The rest of its fields are null.
  const acted = (what, who, by, more = {}) => tell('channel.moderate', { broadcaster_user_id: '2000', broadcaster_user_login: home(), broadcaster_user_name: home(), source_broadcaster_user_id: null, source_broadcaster_user_login: null, source_broadcaster_user_name: null, moderator_user_id: by.id, moderator_user_login: by.login, moderator_user_name: by.display_name, followers: null, slow: null, warn: null, unban: null, ban: null, timeout: null, delete: null, action: what, ...(who ? { [what]: { user_id: who.id, user_login: who.login, user_name: who.display_name, ...more } } : {}) });
  return {
    hold, acted, tell,
    upgrade(q, sock) {
      const u = new URL(q.url, 'http://x'); const old = socks.get(u.searchParams.get('from'));
      const c = { id: old ? old.id : crypto.randomUUID(), sock, subs: old ? old.subs : [], every: +u.searchParams.get('keepalive_timeout_seconds') || 10, quiet: Date.now(), asked: 0 };
      console.log('ES open', q.url, c.id);
      sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
      if (old) { clearTimeout(ends.get(old.id)); old.subs = []; }
      socks.set(c.id, c);
      send(c, 'session_welcome', { session: { id: c.id, status: 'connected', keepalive_timeout_seconds: c.every, reconnect_url: null, connected_at: new Date().toISOString() } });
      const unused = setTimeout(() => { if (!c.subs.length) close(c, 4003); }, 10000);
      const beat = setInterval(() => { if (c.asked && Date.now() - c.asked > 8000) return close(c, 4002); if (!c.asked) c.asked = Date.now(); sock.write(frame(9, 'x')); if (Date.now() - c.quiet > c.every * 900) send(c, 'session_keepalive', {}); }, 3000);
      sock.on('data', d => { const op = d[0] & 15; if (op === 10) { c.asked = 0; if (!c.ponged) { c.ponged = true; console.log('ES pong', c.id); } } else if (op !== 8) { console.log('!!! ES client spoke', op); close(c, 4001); } });
      sock.on('close', () => { console.log('ES closed', c.id); clearTimeout(unused); clearInterval(beat); if (socks.get(c.id) === c) socks.delete(c.id); }); sock.on('error', () => {});
    },
    // Answers what is about EventSub or AutoMod; false when it isn't.
    answer(p, P, body, out) {
      if (p === '/try/hold') { hold(P.get('user') || 'ada', P.get('text') || 'something rude', P.get('why') || 'swearing'); return out(200, {}), true; }
      if (p === '/try/whisper') { whisper(users[P.get('who') || 'ada'], P.get('text') || 'hello'); return out(200, {}), true; }
      if (p === '/try/follow') { const u = users[P.get('who') || 'ada'] ?? { id: String(9000 + ++n), login: P.get('who') || 'ada', display_name: P.get('who') || 'Ada' }; tell('channel.follow', { broadcaster_user_id: '2000', broadcaster_user_login: home(), broadcaster_user_name: home(), user_id: u.id, user_login: u.login, user_name: u.display_name, followed_at: new Date().toISOString() }); return out(200, {}), true; }
      if (p === '/try/charity') { const u = users[P.get('who') || 'ada'] ?? { id: String(9000 + ++n), login: P.get('who') || 'ada', display_name: P.get('who') || 'Ada' }, value = +(P.get('amount') || 2500), name = P.get('charity') || 'Alveus Sanctuary', currency = P.get('currency') || 'USD'; if (!campaign) { campaign = { id: 'camp-1', broadcaster_id: '1000', charity_name: name, charity_description: 'Supporting wildlife education.', charity_website: 'https://www.alveussanctuary.org', current_amount: { value: 0, decimal_places: 2, currency }, target_amount: { value: 1000000, decimal_places: 2, currency } }; tell('channel.charity_campaign.start', { ...campaign, broadcaster_user_id: '1000', broadcaster_user_login: 'coventester', broadcaster_user_name: 'coventester' }); } campaign.current_amount.value += value; tell('channel.charity_campaign.donate', { id: crypto.randomUUID(), campaign_id: campaign.id, broadcaster_user_id: '1000', broadcaster_user_login: 'coventester', broadcaster_user_name: 'coventester', user_id: u.id, user_login: u.login, user_name: u.display_name, charity_name: campaign.charity_name, charity_description: campaign.charity_description, charity_website: campaign.charity_website, amount: { value, decimal_places: 2, currency } }); tell('channel.charity_campaign.progress', { ...campaign, broadcaster_user_id: '1000', broadcaster_user_login: 'coventester', broadcaster_user_name: 'coventester' }); return out(200, {}), true; }
      if (p === '/try/charity-stop') { if (campaign) { tell('channel.charity_campaign.stop', { ...campaign, broadcaster_user_id: '1000', broadcaster_user_login: 'coventester', broadcaster_user_name: 'coventester' }); campaign = null; } return out(200, {}), true; }
      if (p === '/try/redemption') { const u = users[P.get('who') || 'ada'] ?? { id: String(9000 + ++n), login: P.get('who') || 'ada', display_name: P.get('who') || 'Ada' }, title = P.get('title') || 'Hydrate', cost = +(P.get('cost') || 500); tell('channel.channel_points_custom_reward_redemption.add', { id: crypto.randomUUID(), broadcaster_user_id: '1000', user_id: u.id, user_login: u.login, user_name: u.display_name, user_input: '', reward: { id: 'rw-1', title, cost }, redeemed_at: new Date().toISOString() }); return out(200, {}), true; }
      if (p === '/helix/charity/campaigns') { return out(200, { data: campaign ? [campaign] : [] }), true; }
      if (p === '/try/flood') { for (let i = 0; i < +(P.get('n') || 60); i++) hold(['ada', 'bertil', 'cleo'][i % 3], `flood ${i} ` + 'spam '.repeat(i % 40), 'swearing'); return out(200, {}), true; }
      if (p === '/try/decide') { const e = held.values().next().value; if (e) decide(e, 'denied', users.bertil); return out(200, {}), true; }
      if (p === '/try/expire') { held.clear(); return out(200, {}), true; }
      if (p === '/try/move') { for (const c of socks.values()) { send(c, 'session_reconnect', { session: { id: c.id, status: 'reconnecting', keepalive_timeout_seconds: null, reconnect_url: `ws://localhost:${port}/moved?from=${c.id}&keepalive_timeout_seconds=10`, connected_at: '' } }); ends.set(c.id, setTimeout(() => close(c, 4004), 30000)); } return out(200, {}), true; }
      if (p === '/try/drop') { for (const c of socks.values()) c.sock.destroy(); return out(200, {}), true; }
      if (p === '/try/revoke') { for (const c of socks.values()) for (const s of c.subs.splice(0)) send(c, 'revocation', { subscription: about({ ...s, status: 'authorization_revoked' }) }, { subscription_type: s.type, subscription_version: s.version }); return out(200, {}), true; }
      if (p === '/helix/eventsub/subscriptions') {
        const s = JSON.parse(body), c = socks.get(s.transport.session_id);
        if (!allowed(s.type)) return out(403, { message: 'subscription missing proper authorization' }), true;
        if (!c) return out(400, { message: 'websocket transport session does not exist or has already disconnected' }), true;
        if (c.subs.some(x => x.type === s.type && JSON.stringify(x.condition) === JSON.stringify(s.condition))) return out(409, { message: 'subscription already exists' }), true;
        const sub = { ...s, id: crypto.randomUUID(), session: c.id }; c.subs.push(sub); return out(202, { data: [about(sub)], total: 1, total_cost: 0, max_total_cost: 10 }), true;
      }
      if (p === '/helix/moderation/automod/message') {
        const d = JSON.parse(body), e = held.get(d.msg_id);
        if (!allowed()) return out(401, { message: 'Missing scope: moderator:manage:automod' }), true;
        if (!e) return out(404, { message: 'The message was not found.' }), true;
        out(204); decide(e, d.action === 'ALLOW' ? 'approved' : 'denied', users.me); return true;
      }
      return false;
    },
  };
}
