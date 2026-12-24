// join.mjs PORT CODE CHANNEL...: signs in with an invite code, adds channels, by Twitch name,
// Kick link or YouTube @NAME, in one tab side by side, merged with MERGE=1, or each in a tab of its own
// with TABS=1, and writes the token to ./token.
import fs from 'fs';
const [port, code, ...names] = process.argv.slice(2);
const version = +/VERSION: u64 = (\d+)/.exec(fs.readFileSync(new URL('../../libs/protocol/protocol.blood', import.meta.url), 'utf8'))[1];
const ws = new WebSocket(`ws://localhost:${port}/v1/socket`);
const say = o => ws.send(JSON.stringify(o));
ws.onopen = () => say({ Claim: { version, code, user: 'tester', device: 'test' } });
ws.onmessage = e => {
  const m = JSON.parse(e.data), k = typeof m === 'string' ? m : Object.keys(m)[0], v = m[k];
  if (k === 'Claimed') fs.writeFileSync('token', v.token);
  if (k === 'Welcome') for (const name of names) say({ Add: { platform: name.includes('kick.com/') ? 'kick' : name[0] === '@' ? 'youtube' : 'twitch', name } });
  if (k === 'Channels' && v.channels.length === names.length) {
    if (!process.env.TABS) say({ Arrange: { tabs: [{ id: 1, columns: process.env.MERGE ? [{ splits: [{ channel: v.channels[0].id, also: v.channels.slice(1).map(c => c.id) }] }] : v.channels.map(c => ({ splits: [{ channel: c.id }] })) }] } });
    setTimeout(() => process.exit(0), 300);
  }
  if (k === 'Refused' || k === 'Failed') { console.error(k, v); process.exit(1); }
};
setTimeout(() => { console.error('no answer'); process.exit(1); }, 10000);
