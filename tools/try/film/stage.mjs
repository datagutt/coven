// The pretend evening and the camera; film.mjs says how it works.
import fs from 'fs'; import http from 'http'; import net from 'net'; import path from 'path'; import crypto from 'crypto'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
import { emotes, badges, drawAll } from '../../../brand/draw.mjs'; import { people, troll } from './chat.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]);
export const FPS = 60, sleep = ms => new Promise(r => setTimeout(r, ms));
const base = +fs.readFileSync(dir + '/port', 'utf8'), [irc, api, port, kickApi, tubePort, kickChat, sevenPort, , art, door] = Array.from({ length: 10 }, (_, i) => base + i);
if (!fs.existsSync(dir + '/art/covJam.webp')) await drawAll(dir + '/art');
Object.assign(process.env, { RATE: '0', PACE: '1000', IRC_PORT: irc, API_PORT: api, KICK_PORT: kickChat, TUBE_PORT: tubePort, SEVEN_PORT: sevenPort });
export const log = console.log; console.log = (...a) => fs.appendFileSync(dir + '/pretend.log', a.join(' ') + '\n');
export const twitch = await import('../twitch.mjs'); const kick = await import('../kick_chat.mjs'), tube = await import('../youtube.mjs'), seven = await import('../seven.mjs');

// The pretend evening. The user is MoonCrumb, who moderates witchofsoup.
export const ME = 'MoonCrumb', HOME = 'witchofsoup';
Object.assign(twitch.users.me, { login: 'mooncrumb', display_name: ME });
for (const k of Object.keys(twitch.rooms)) delete twitch.rooms[k];
for (const k of Object.keys(twitch.byRoom)) delete twitch.byRoom[k];
for (const [name, id] of Object.entries({ witchofsoup: '2000', grumblecrypt: '3000', nattkatta: '3001', lutegremlin: '3002', moss_and_bones: '3003' })) { twitch.rooms[name] = id; twitch.byRoom[id] = name; twitch.users[name] = { id, login: name, display_name: name, created_at: '2016-02-03T10:00:00Z' }; }
for (const [name, p] of Object.entries(people)) twitch.users[p.login] = p;
twitch.users[troll.login] = troll;
kick.kick.slug = 'witchofsoup'; kick.kick.badges = [{ id: 7, months: 1 }]; tube.tube.handle = 'witchofsoup';
const stops = (...c) => c.map((x, i) => ({ at: i / (c.length - 1), color: (x * 256 + 255) | 0 }));
const paint = (n, f, ...s) => ({ id: ('01COVEN' + n).toUpperCase().padEnd(26, '0'), function: f, repeat: false, angle: 90, stops: stops(...s) });
Object.assign(seven.paints, {
  lava: paint('lava', 'LINEAR_GRADIENT', 0xffd21f, 0xff5a1f, 0xff2d6f), toxic: paint('toxic', 'LINEAR_GRADIENT', 0xb6ff3c, 0x1fd6c1, 0x59b8ff), aurora: paint('aurora', 'LINEAR_GRADIENT', 0x1fd6c1, 0x7ea6ff, 0xd48cff, 0xff8ad0),
  gold: paint('gold', 'LINEAR_GRADIENT', 0xfff3b0, 0xffd21f, 0xff9d2e, 0xfff3b0), candy: { ...paint('candy', 'LINEAR_GRADIENT'), repeat: true, angle: 135, stops: [[0, 0xff4c93], [.12, 0xff4c93], [.12, 0xffe3f0], [.24, 0xffe3f0]].map(([at, c]) => ({ at, color: (c * 256 + 255) | 0 })) },
  ghost: paint('ghost', 'LINEAR_GRADIENT', 0xffffff, 0xb9a6ff, 0xffffff), uv: paint('uv', 'LINEAR_GRADIENT', 0xff4c93, 0xb46bff, 0x4fd9ff),
});
seven.badges.sub = { id: 'worn'.padEnd(26, '_'), name: 'Star sticker', tooltip: 'Star sticker' };
seven.worn.clear(); Object.values(people).forEach((p, i) => { if (p.paint) seven.worn.set(p.id, [p.paint, i % 3 ? '' : 'sub']); });

// The pictures and lists of 7TV, Twitch, Kick and YouTube.
const uuid = name => crypto.createHash('sha1').update(name).digest('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12}).*/, '$1-$2-$3-$4-$5');
const badgeList = [['broadcaster/1', 'broadcaster', 'Broadcaster'], ['moderator/1', 'moderator', 'Moderator'], ['vip/1', 'vip', 'VIP'], ['artist/1', 'artist', 'Artist'], ['founder/0', 'founder', 'Founder'], ...[1, 3, 12, 24].map(n => [`subscriber/${n}`, 'sub' + n, `${n}-Month Subscriber`])];
const badgeTag = b => ({ mod: 'moderator/1', vip: 'vip/1', artist: 'artist/1', founder: 'founder/0', broadcaster: 'broadcaster/1' })[b] || 'subscriber/' + b.slice(3);
const pics = http.createServer((q, s) => { q.resume(); q.on('end', () => {
  const [, host, ...rest] = q.url.split('?')[0].split('/'), p = rest.join('/'), json = o => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  const file = name => { const f = `${dir}/art/${name}.webp`; if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': 'image/webp' }); s.end(fs.readFileSync(f)); };
  if (host === '7tv.io' && p === 'v3/emote-sets/global') return json({ emotes: Object.entries(emotes).map(([name, [, , , wide = 1, over]]) => ({ id: name.padEnd(26, '_'), name, flags: over ? 1 : 0, data: { flags: over ? 256 : 0, host: { files: [{ name: '1x.webp', width: 32 * wide, height: 32 }] } } })) });
  if (host === 'gql.twitch.tv') return json({ data: { badges: badgeList.map(([k, art, title]) => ({ setID: k.split('/')[0], version: k.split('/')[1], title, imageURL: `https://static-cdn.jtvnw.net/badges/v1/${uuid(art)}/2` })), user: null } });
  if (host === 'cdn.7tv.app') return file((rest[0] === 'badge' ? 'badge-' : '') + rest[1].replace(/_+$/, ''));
  if (host === 'static-cdn.jtvnw.net') return file('badge-' + badgeList.find(b => uuid(b[1]) === rest[2])?.[1]);
  if (host === 'files.kick.com') return file('badge-fish');
  if (host === 'yt3.ggpht.com') return file(p.split(/[_=]/)[0]);
  if (host === 'api.betterttv.net' && p.endsWith('global')) return json([]);
  if (host === 'api.frankerfacez.com' && p.endsWith('global')) return json({ default_sets: [], sets: {} });
  s.writeHead(404); s.end();
}); }).listen(art);

// The app reaches the server through this, so that it can lose it while the server goes on.
let shut = false; const through = new Set();
net.createServer(a => { if (shut) return a.destroy(); const b = net.connect(port, 'localhost'); through.add(a); for (const [x, y] of [[a, b], [b, a]]) { x.on('data', d => y.write(d)); x.on('close', () => { y.destroy(); through.delete(a); }); x.on('error', () => {}); } }).listen(door);

/// 21:47 today, moved on with the film.
const evening = new Date(); evening.setHours(21, 47, 0, 0);

export class Stage {
  constructor(name, opts) { Object.assign(this, { name, w: 1440, h: 810, prefs: {}, themes: null, rules: [], tabs: null, ...opts }); this.home = `${dir}/home-${name}`; this.sent = 0; this.heard = 0; this.frame = -1; this.first = 0; this.wall = evening.getTime(); this.notes = []; this.kids = []; this.queues = {}; this.later = []; }
  now() { return this.wall + Math.max(0, this.frame) * 1000 / FPS; }
  note(what, more = {}) { this.notes.push({ frame: Math.max(0, this.frame - this.first), what, ...more }); }

  async up() {
    const { home } = this; for (const k of ['chat.db', 'chat.db-wal', 'chat.db-shm']) fs.rmSync(`${dir}/${k}`, { force: true }); fs.rmSync(dir + '/pictures', { recursive: true, force: true });
    fs.rmSync(home, { recursive: true, force: true }); fs.mkdirSync(home); fs.writeFileSync(home + '/clock', Buffer.alloc(8)); this.clock = fs.openSync(home + '/clock', 'r+');
    const run = (cmd, env, to) => { const f = fs.openSync(`${dir}/${to}`, 'w'), k = spawn(cmd, [], { cwd: dir, env: { ...process.env, ...env }, stdio: ['ignore', f, f] }); this.kids.push(k); return k; };
    run('./server', { COVEN_PORT: port, COVEN_DB: 'chat.db', COVEN_TWITCH_ID: 'fakeid', COVEN_TWITCH_SECRET: 'fakesecret', COVEN_KICK_ID: 'kickid', COVEN_KICK_SECRET: 'kicksecret', COVEN_GOOGLE_ID: '', COVEN_GOOGLE_SECRET: '' }, 'server.log');
    let code; for (let i = 0; i < 80 && !code; i++) { await sleep(100); code = /\/i\/([^ \n]*)/.exec(fs.readFileSync(dir + '/server.log', 'utf8'))?.[1]; }
    const token = this.token = await this.settle(code);
    fs.writeFileSync(home + '/account.json', JSON.stringify({ host: 'localhost', port: door, tls: false, token }), { mode: 0o600 });
    fs.writeFileSync(home + '/look.json', JSON.stringify({ size: 28, icons: true, alerts: false, ...this.prefs, ...(this.themes ? { themes: this.themes } : {}), ...(this.translate ? { translate: this.translate.map(n => this.ids[n].id) } : {}) }));
    fs.writeFileSync(home + '/full', ''); // As in full screen: no room is kept for the window's buttons, which nobody draws here.
    run('./app', { COVEN_HOME: home }, 'app.log');
    await sleep(1200); await this.do(`size ${this.w} ${this.h}`); await sleep(800);
  }

  /// Makes the account, the channels, the tabs and the login, as another device of the user's would.
  settle(code) {
    const version = +/VERSION: u64 = (\d+)/.exec(fs.readFileSync(here + '/../../../libs/protocol/protocol.blood', 'utf8'))[1];
    const all = ['twitch witchofsoup', 'kick kick.com/witchofsoup', 'youtube @witchofsoup', 'twitch grumblecrypt', 'twitch nattkatta', 'twitch lutegremlin', 'twitch moss_and_bones'];
    return new Promise((ok, bad) => {
      const ws = new WebSocket(`ws://localhost:${port}/v1/socket`), say = o => ws.send(JSON.stringify(o)); let token, arranged = false;
      const over = setTimeout(() => bad(new Error('the server did not settle')), 40000);
      ws.onopen = () => say({ Claim: { version, code, user: 'mooncrumb', device: 'Mac' } });
      ws.onmessage = e => {
        const m = JSON.parse(e.data), k = typeof m === 'string' ? m : Object.keys(m)[0], v = m[k];
        if (k === 'Claimed') token = v.token;
        if (k === 'Welcome') for (const c of all) { const [platform, name] = c.split(' '); say({ Add: { platform, name } }); }
        if (k === 'Channels') this.ids = Object.fromEntries(v.channels.map(c => [`${c.platform[0]} ${c.name.replace('@', '')}`, c]));
        if (k === 'Channels' && v.channels.length === all.length && !arranged) {
          arranged = true; const id = s => this.ids[s].id, one = (...s) => ({ channel: id(s[0]), also: s.slice(1).map(id) });
          const tabs = this.tabs || [[['t witchofsoup']], [['t grumblecrypt']], [['t nattkatta'], ['t lutegremlin']], [['t moss_and_bones']]];
          say({ Arrange: { tabs: tabs.map((t, i) => ({ id: i + 1, columns: t.map(c => ({ splits: [one(...c)] })) })) } });
          if (this.rules.length) say({ SetRules: { rules: this.rules } });
          if (this.themes) say({ SetThemes: { themes: this.themes } });
          say({ Login: { platform: 'twitch' } });
        }
        if (k === 'Failed' || k === 'Refused') bad(new Error(JSON.stringify(m)));
        if (k === 'Accounts' && v.accounts.length && arranged) setTimeout(() => { clearTimeout(over); ws.close(); ok(token); }, 500);
      };
    });
  }

  down() { this.other?.close(); for (const k of this.kids) k.kill(); if (this.ff) this.ff.stdin.end(); }

  /// Gives the app commands (see try.sh) and waits until it took them.
  async do(cmds) { const f = this.home + '/cmd'; fs.writeFileSync(f + '.t', cmds); fs.renameSync(f + '.t', f); for (let i = 0; fs.existsSync(f); i++) { if (i > 60000) throw new Error('the app does not answer: ' + cmds); await sleep(1); } }

  // One message, in the platform's own form. `who` is a name from chat.mjs, or anything on Kick and YouTube.
  person(who) { return people[who] || (who === troll.display_name ? troll : who === ME ? { ...twitch.users.me, color: '#ffd21f', badges: ['mod', 'sub12'] } : { id: String(8000 + [...who].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1000, 7)), login: who.toLowerCase(), display_name: who, color: ['#ff4c93', '#ffd21f', '#1fd6c1', '#b08cff'][who.length % 4], badges: [] }); }
  twitchLine(room, who, text, ts, { reply, id = crypto.randomUUID() } = {}) {
    const p = this.person(who), esc = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\:').replace(/ /g, '\\s');
    twitch.msgs.set(id, { room, u: p, text });
    const to = reply ? `;reply-parent-msg-id=x;reply-parent-user-login=${reply[0].toLowerCase()};reply-parent-display-name=${reply[0]};reply-parent-user-id=1;reply-parent-msg-body=${esc(reply[1])}` : '';
    return `@badges=${p.badges.map(badgeTag).join(',')};color=${p.color};display-name=${p.display_name};emotes=;id=${id};room-id=${twitch.rooms[room]};tmi-sent-ts=${Math.round(ts)};user-id=${p.id}${to} :${p.login}!${p.login}@x PRIVMSG #${room} :${text}`;
  }
  notice(room, kind, words, ts) { return `@badges=;color=;display-name=GrumbleCrypt;emotes=;id=${crypto.randomUUID()};login=grumblecrypt;msg-id=${kind};room-id=${twitch.rooms[room]};system-msg=${words.replace(/ /g, '\\s')};tmi-sent-ts=${Math.round(ts)};user-id=3000 :tmi.twitch.tv USERNOTICE #${room}`; }
  send(on, who, text, ts, more = {}) {
    if (on === 'k') { const p = this.person(who); kick.tell('chatrooms.11.v2', 'App\\Events\\ChatMessageEvent', { id: crypto.randomUUID(), chatroom_id: 11, content: text, type: 'message', created_at: new Date(ts).toISOString().replace(/\.\d+Z/, '+00:00'), sender: { id: +p.id, username: who, slug: p.login, identity: { color: p.color, badges: p.badges.map(b => b === 'mod' ? { type: 'moderator', text: 'Moderator' } : b === 'vip' ? { type: 'vip', text: 'VIP' } : { type: 'subscriber', text: 'Subscriber', count: +b.slice(3) || 1 }), badges_v2: [] } }, metadata: { message_ref: 'x' } }); }
    else if (on === 'y') tube.said.push({ addChatItemAction: { item: { liveChatTextMessageRenderer: { id: crypto.randomUUID(), authorName: { simpleText: '@' + who }, authorExternalChannelId: 'UC' + who.padEnd(22, 'x'), timestampUsec: String(Math.round(ts * 1000)), authorBadges: [], message: { runs: [{ text }] } } } } });
    else twitch.all(on, more.raw || this.twitchLine(on, who, text, ts, more));
  }

  /// Before the film: says things and waits until the app has them.
  async before(list, step = 9000) {
    const from = this.wall - list.length * step;
    for (const [i, m] of list.entries()) { const [on, who, text, more] = m; this.send(on, who, text, from + i * step, more); if (i % 40 === 39 || on === 'y') await sleep(on === 'y' ? 60 : 130); }
    await sleep(2500); await this.shoot(null); this.sent = this.heard;
  }

  /// At the frame being filmed, someone says something. The server collects what a platform sends for a tenth of a second.
  say(on, who, text, more = {}) { const key = on.length > 1 ? 't' : on; (this.queues[key] ??= { last: -99, wait: [] }).wait.push([on, who, text, this.now(), more]); }
  post() { for (const q of Object.values(this.queues)) if (q.wait.length && this.frame - q.last > 6) { for (const m of q.wait) { this.send(...m); if (this.sees(m[0])) this.sent++; } q.wait = []; q.last = this.frame; } }
  /// Whether the app hears of a channel's messages. It does of all of the user's.
  sees() { return true; }

  /// Has the app draw, and returns the picture.
  async shoot(cmds, wait = 0) {
    const f = this.home + '/shot.png', ack = this.home + '/ack'; fs.rmSync(ack, { force: true });
    await this.do(`await ${wait}\n${cmds ? cmds + '\n' : ''}shot ${f}`);
    for (let i = 0; !fs.existsSync(ack) || fs.statSync(ack).size === 0; i++) { if (i > 20000) throw new Error('no picture'); await sleep(0.5); }
    this.heard = +fs.readFileSync(ack, 'utf8'); return fs.readFileSync(f);
  }

  tick(ns) { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(ns)); fs.writeSync(this.clock, b, 0, 8, 0); }

  /// Films `frames` frames, going on from the clip before when there was one. `each(i)` makes things
  /// happen and returns commands for the app.
  async film(frames, each, name = this.name) {
    this.first = this.frame + 1; this.notes = [];
    const W = this.w * 2, H = this.h * 2, file = `${out}/${name}.mp4`; frames = Math.min(frames, +process.env.MAX || frames);
    this.ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-', '-vf', `crop=${W}:${H}:0:0,scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv444p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '10', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-r', String(FPS), `${file}.part.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((ok, bad) => this.ff.on('close', c => c ? bad(new Error('ffmpeg ' + c)) : ok())), began = Date.now();
    if (process.env.KEEP) fs.mkdirSync(`${out}/${name}`, { recursive: true });
    for (let i = 0; i < frames; i++) {
      this.frame = this.first + i; this.tick(1000000000 + Math.round(this.frame * 1e9 / FPS));
      const cmds = await each(i) || ''; this.post();
      const png = await this.shoot(cmds, this.sent);
      if (process.env.KEEP) fs.writeFileSync(`${out}/${name}/${String(i).padStart(4, '0')}.png`, png);
      if (!this.ff.stdin.write(png)) await new Promise(r => this.ff.stdin.once('drain', r));
    }
    this.ff.stdin.end(); await done; this.ff = null; fs.renameSync(`${file}.part.mp4`, file);
    fs.writeFileSync(`${out}/${name}.json`, JSON.stringify({ clip: name, width: W, height: H, fps: FPS, frames, seconds: frames / FPS, notes: this.notes }, null, 1));
    log(name, frames, 'frames in', Math.round((Date.now() - began) / 1000), 's', fs.statSync(file).size);
  }
  /// Does something as another device of the user's.
  async elsewhere(request) {
    if (!this.other) {
      const version = +/VERSION: u64 = (\d+)/.exec(fs.readFileSync(here + '/../../../libs/protocol/protocol.blood', 'utf8'))[1];
      this.other = new WebSocket(`ws://localhost:${port}/v1/socket`);
      await new Promise(ok => { this.other.onopen = () => this.other.send(JSON.stringify({ Hello: { version, token: this.token } })); this.other.onmessage = e => { if (e.data.includes('Welcome')) ok(); }; });
    }
    this.other.send(JSON.stringify(request)); await sleep(150);
  }
  /// The app loses the server, which goes on; and finds it again.
  cut() { shut = true; for (const s of through) s.destroy(); }
  mend() { shut = false; }
}
