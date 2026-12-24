// A pretend recent-messages.robotty.de on EARLIER_PORT. Like the real one it reads the pretend Twitch's
// chat itself, from its start on, and logs every question. It also makes up AGED messages for each
// channel (default 60) from the hour before, one of them removed and one a sub.
//
//   /try?down=1    answers nothing until down=0      /try?status=500   answers with that until status=200
//   /try?slow=MS   takes that long                   /try?forget=1     no longer has what it had
import net from 'node:net';
import http from 'node:http';

const rooms = new Map(), set = { down: 0, slow: 0, status: 200 };
const aged = +(process.env.AGED ?? 60), names = ['gro', 'hilde', 'ivar'];
const words = 'before you came we were talking about the boss fight and who had to pay for the pizza'.split(' ');
const tag = (raw, name) => new RegExp(`[@;]${name}=([^; ]*)`).exec(raw)?.[1] ?? '';
const kept = room => {
  if (!rooms.has(room)) {
    const all = [], from = Date.now() - 3600000;
    for (let i = 0; i < aged; i++) {
      const at = from + i * Math.floor(3500000 / aged), n = i % 3, name = names[n];
      const tags = `badge-info;badges;color=${['#ff69b4', '', '#1e90ff'][n]};display-name=${name[0].toUpperCase() + name.slice(1)};emotes;id=${room}-aged-${i};room-id=1;tmi-sent-ts=${at};user-id=${7000 + n}`;
      const text = `${i + 1} ${words.slice(i % 5, i % 5 + 3 + i % 9).join(' ')}`;
      all.push({ at, deleted: i === aged - 4, raw: i === aged - 7 ? `@${tags};login=${name};msg-id=resub;system-msg=${name}\\ssubscribed\\sfor\\s9\\smonths. :tmi.twitch.tv USERNOTICE #${room} :${text}` : `@${tags} :${name}!${name}@${name} PRIVMSG #${room} :${text}` });
    }
    rooms.set(room, all);
  }
  return rooms.get(room);
};

function listen() {
  const sock = net.connect(+process.env.IRC_PORT, 'localhost', () => sock.write('NICK justinfan1\r\nJOIN #modded,#other,#coventester\r\n'));
  let buf = '';
  sock.on('data', d => {
    buf += d;
    for (let i; (i = buf.indexOf('\r\n')) >= 0; buf = buf.slice(i + 2)) {
      const raw = buf.slice(0, i), [, kind, room] = /^@\S+ :\S+ (PRIVMSG|USERNOTICE|CLEARCHAT|CLEARMSG) #(\w+)/.exec(raw) ?? [];
      if (!kind) continue;
      const all = kept(room), who = tag(raw, 'target-user-id'), id = tag(raw, 'target-msg-id');
      if (kind.startsWith('CLEAR')) for (const m of all) if (kind === 'CLEARMSG' ? tag(m.raw, 'id') === id : !who || tag(m.raw, 'user-id') === who) m.deleted = true;
      all.push({ at: Date.now(), raw });
      if (all.length > 800) all.shift();
    }
  });
  sock.on('error', () => {}); sock.on('close', () => setTimeout(listen, 200));
}
listen();

http.createServer((q, s) => {
  const u = new URL(q.url, 'http://x'), P = u.searchParams;
  if (u.pathname === '/try') { if (P.has('forget')) for (const all of rooms.values()) all.length = 0; for (const k in set) if (P.has(k)) set[k] = +P.get(k); return s.end(JSON.stringify(set)); }
  console.log(new Date().toISOString(), q.headers['user-agent'], q.url, set.down ? 'down' : set.status);
  if (set.down) return q.socket.destroy();
  const room = /^\/api\/v2\/recent-messages\/(\w+)$/.exec(u.pathname)?.[1];
  setTimeout(() => {
    s.writeHead(room ? set.status : 404, { 'content-type': 'application/json' });
    const after = +(P.get('after') ?? 0), some = room ? kept(room).filter(m => m.at > after).slice(-(P.get('limit') ?? 800)) : [];
    s.end(JSON.stringify({ messages: some.map(m => `@historical=1;rm-received-ts=${m.at};${m.deleted ? 'rm-deleted=1;' : ''}${m.raw.slice(1)}`), error: null, error_code: null }));
  }, set.slow);
}).listen(+process.env.EARLIER_PORT);
