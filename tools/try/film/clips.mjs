// What happens in each clip: options for the Stage, and what to do on it. See film.mjs.
import { HOME, ME, FPS, sleep, twitch } from './stage.mjs'; import * as chat from './chat.mjs'; import { emotes } from '../../../brand/draw.mjs';
/// The same every time.
function dice(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
const named = Object.keys(chat.people), some = (roll, list) => list[Math.floor(roll() * list.length)];
/// Shows every emote and badge once, so that the app has them, then lets them scroll away.
const hello = dice(3);
const props = on => [...Object.keys(emotes).map((e, i) => [on, named[i], e]), ...named.slice(25).map((n, i) => [on, n, some(hello, ['evening', 'hi chat', 'soup time', 'hello hello', 'made it', 'hei hei', 'evening everyone', 'what did i miss', 'hello soup', 'is it on yet', 'got my bowl ready', 'hi moon'])])];
/// A crowd that doesn't repeat itself: each line once, in a mixed order, and never the same person twice in a row.
function crowd(seed) {
  const roll = dice(seed); let pile = [], last = [], rounds = 0;
  return () => {
    if (!pile.length) { const l = [...chat.flood]; while (l.length) { const i = Math.min(l.length - 1, Math.floor(rounds ? roll() * l.length : roll() ** 1.6 * 24)); pile.push(...l.splice(i, 1)); } rounds++; }
    // Now and then a wall of emotes.
    const walls = ['covJam', 'catScream', 'skullLol', 'pawSlam', 'batFlap', 'hexHeart', 'ghostBoo', 'hatPop', 'catRage', 'catNope', 'catLove', 'NOPE'], wall = roll();
    const [who, text] = wall < .13 ? ['', Array(4 + Math.floor(roll() * 9)).fill(some(roll, walls)).join(' ')] : wall < .19 ? ['', Array.from({ length: 5 + Math.floor(roll() * 6) }, () => some(roll, walls)).join(' ')] : pile.shift(); let w = who; while (!w || last.includes(w)) w = some(roll, named); last = [...last, w].slice(-9); return [w, text];
  };
}

const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, mix = (a, b, t) => a + (b - a) * t;
const own = (name, c, more = {}) => ({ theme: { version: 1, name, colors: Object.fromEntries('background panels tabs buttons lines text faint accent on_accent highlight'.split(' ').map((k, i) => [k, '#' + c.split(' ')[i]])), ...more }, shared: false });
/// Made in the app's theme settings, as anybody could.
const wardrobe = [
  own('Blacklight', '1b0730 120420 0b090d 3a1266 6b2fa0 ffe3bd c79bff ff4c93 0b090d ffd21f', { stripes: true }), own('Pumpkin tax', 'ff5a1f e0430c ff8a4a ff7a45 a83408 0b090d 3d1200 0b090d ffd21f 4a1270', { corners: 2 }),
  own('Toad', '10301a 0b2413 071a0d 1c4a29 2f7a45 d8ff8a 8fcf7c b6ff3c 071a0d ff4c93', { dividers: true }), own('Bubblegum grave', 'ff9ac6 ff7ab2 ff6fae ffb8d8 e0508f 2a0a3a 6a1f5c 4a1270 ffd21f 6b2fa0', { corners: 2 }),
  own('Cauldron', '009e8f 00857a 00b8a6 1fb8a9 04635a 05211e 04403a ffd21f 05211e 4a1270', { stripes: true }), own('Banana peril', 'ffd21f f0bd00 ffe97a ffe05c c79a00 1a1200 5c4600 6b2fa0 ffffff ff4c93'),
  own('Bad moon', '2a0008 1c0005 0b090d 5a0a18 8f1226 ffd9d0 ff8a7a ff2d3f 0b090d ffd21f', { dividers: true }),
];
const picked = theme => ({ own: wardrobe, channels: [], picked: { theme, light: 'Light', follow: false } });
const small = { w: 960, h: 540 }, before = (on, list) => list.map(([w, t, more]) => [on, w || 'the_other_dave', t, more]);

export const clips = {
  // Films `raid`, and `hold` where that ends.
  raid: [{}, async s => {
    await s.before([...props(HOME), ...before(HOME, chat.calm.slice(0, 11))]);
    const next = crowd(7), late = chat.calm.slice(11), at = { 20: late[0], 62: late[1], 104: late[2] }; let owed = 0, i2 = 0, n = 0;
    const rush = rate => { owed += rate / FPS; while (owed >= 1) { owed--; n++; s.say(HOME, ...(i2 < chat.arriving.length ? chat.arriving[i2++] : next())); } };
    await s.film(600, i => {
      if (i === 0) s.note('a calm chat, one message now and then');
      if (at[i]) s.say(HOME, ...at[i]);
      if (i === 90) s.say('nattkatta', 'fjordfairy', 'god kveld');
      if (i === 210) s.say('grumblecrypt', 'NeinDankeBob', 'he sent us where??');
      if (i === 150) { s.say(HOME, '', '', { raw: s.notice(HOME, 'raid', '1313 raiders from GrumbleCrypt have joined!', s.now()) }); s.note('the raid notice arrives'); }
      if (i > 165) rush(3 + 82 * Math.min(1, (i - 165) / 300) ** 1.7);
      if (i === 465) s.note('full speed from here: 85 messages a second', { messagesSinceTheRaid: n });
      if (i === 599) s.note('the end', { messagesSinceTheRaid: n });
    });
    const path = [], from = [1500, 640], to = [820, 400]; let was = 0;
    await s.film(300, i => {
      rush(85);
      if (i === 0) s.note('goes on right after the last frame of raid');
      if (i >= 22 && i <= 36) { const t = 1 - (1 - (i - 22) / 14) ** 3, x = Math.round(mix(from[0], to[0], t)), y = Math.round(mix(from[1], to[1], t)); if (x < s.w) { path.push([i, x * 2, y * 2]); if (path.length === 1) { s.note('the pointer comes in over the chat, which stands still from here'); was = n; } return `move ${x} ${y}`; } }
      if (i === 120) { path.push([i, to[0] * 2 + 2, to[1] * 2]); return `move ${to[0] + 1} ${to[1]}`; }
      if (i === 37) s.note('the pointer is at rest', { x: to[0] * 2, y: to[1] * 2 });
      if (i === 241) s.note('2 s after the pointer last moved the chat lets go and jumps to the newest', { messagesMeanwhile: n - was });
      if (i === 299) s.note('the end', { pointer: path });
    }, 'hold');
  }],

  merged: [{ tabs: [[['t witchofsoup', 'k witchofsoup', 'y witchofsoup']], [['t grumblecrypt']], [['t nattkatta'], ['t lutegremlin']], [['t moss_and_bones']]] }, async s => {
    const on = { t: HOME, k: 'k', y: 'y' }, all = chat.merged.map(m => [on[m.on], m.who, m.text]);
    await s.before([...props(HOME).slice(0, 25), ...all.slice(0, 13)], 1500); let k = 13; const seen = {};
    await s.film(360, i => { if (i % 17 === 8 && k < all.length) { const m = all[k++]; s.say(...m); seen[m[0]] = (seen[m[0]] || 0) + 1; } if (i === 359) s.note('the end', { messages: seen }); });
  }],

  slider: [{ ...small, prefs: { size: 19 }, themes: { own: [{ theme: { version: 1, name: 'Mine', deleted: 'struck' }, shared: false }], channels: [], picked: { theme: 'Mine', light: 'Light', follow: false } } }, async s => {
    await s.before([...props(HOME), ...before(HOME, chat.trolling)]);
    const Y = +process.env.Y || 437, from = 330, far = 345, path = []; let by = 0;
    const talk = { 12: ['SoupHater3000', 'and biscuit is a DOG in a hat'], 34: ['bogwitch_brit', 'he said WHAT catScream'], 250: ['TinyCauldron', 'thank you moon catLove'], 274: ['nattugle', 'biscuit saw everything catStare'] };
    await s.film(300, async i => {
      if (talk[i]) s.say(HOME, ...talk[i]);
      const go = (x, what = 'move') => { path.push([i, x * 2, Y * 2]); return `${what} ${x} ${Y}`; };
      if (i >= 48 && i < 66) return go(Math.round(mix(520, from, ease((i - 48) / 18))));
      if (i === 72) { s.note('presses on the troll’s newest message', { x: from * 2, y: Y * 2 }); return go(from, 'press'); }
      if (i > 78 && i <= 156) { by = Math.round(far * ease((i - 78) / 78)); for (const [at, what] of [[48, 'Delete'], [100, 'Time out 1 min'], [144, 'Time out 10 min'], [188, 'Time out 1 hour'], [232, 'Time out 1 day'], [276, 'Time out 1 week'], [320, 'Hold to ban']]) if (by >= at && !s.notes.some(n => n.what === `“${what}”`)) s.note(`“${what}”`); return go(from + by); }
      if (i === 180) s.note('“Ban” (it has been held at the far end for 0.4 s)');
      if (i === 210) { s.note('lets go: banned'); return go(from + by, 'release'); }
      if (i === 214) await sleep(400);
      if (i === 299) s.note('the end', { pointer: path });
    });
  }],

  catchup: [{ ...small, prefs: { size: 19 } }, async s => {
    await s.before([...props(HOME), ...before(HOME, chat.calm)]);
    const roll = dice(5), crowded = crowd(11), missed = 847, named2 = () => some(roll, named), tail = chat.nightly.slice(-9), body = chat.nightly.slice(0, -9);
    // Scrolled up a little, so that the chat stays where the user was.
    await s.shoot('wheel 480 300 -70'); s.cut(); await sleep(600);
    // From 21:47 to 23:52, while the app is away.
    const gap = 125 * 60000 / missed; for (let i = 0; i < missed; i++) { const left = missed - i, [w, t] = left <= tail.length ? tail[tail.length - left] : i % 17 === 0 && body.length > i / 17 ? body[i / 17] : crowded(); s.send(HOME, w || named2(), t, s.wall + i * gap); if (i % 40 === 39) await sleep(130); }
    await sleep(1500); s.wall += 125 * 60000;
    // The whole way down in two seconds, in frames 100 to 220.
    const deep = +process.env.DEEP || 31500, way = i => deep * ease(Math.max(0, Math.min(1, (i - 100) / 120)));
    await s.film(300, async i => {
      if (i === 0) s.note('offline: the banner says so, and the chat ends at 21:46');
      if (i === 40) { s.mend(); s.sent += missed; s.note('back: the banner goes, everything missed arrives at once, and the button at the bottom counts it', { missed }); }
      if (i === 100) s.note('scrolls down through all of it'); if (i === 221) s.note('at the newest, 23:52');
      if (i === 250) s.say(HOME, 'nattugle', 'there you are @MoonCrumb'); if (i === 276) s.say(HOME, 'the_other_dave', 'you missed NOTHING skullLol');
      if (i > 100 && i <= 220) return `wheel 480 300 ${(way(i) - way(i - 1)).toFixed(1)}`;
    });
  }],

  themes: [{ ...small, prefs: { size: 19 }, themes: picked('Dark') }, async s => {
    const next = crowd(23), order = ['Dark', 'Light', 'High contrast', ...wardrobe.map(o => o.theme.name)];
    await s.before([...props(HOME), ...before(HOME, chat.arriving)]);
    await s.film(300, async i => {
      if (i % 30 === 0) { if (i) await s.elsewhere({ SetThemes: { themes: picked(order[i / 30]) } }); s.note(order[i / 30] === 'Dark' ? 'Dark, Coven’s own' : order[i / 30]); }
      if (i % 15 === 7) s.say(HOME, ...next());
    });
  }],

  translate: [{ ...small, prefs: { size: 19, language: 'en' }, translate: ['t witchofsoup'] }, async s => {
    await s.before([...props(HOME), ...before(HOME, chat.calm.slice(0, 11))]);
    await s.film(240, async i => { if (i === 0) s.note('a chat'); const k = (i - 10) / 24; if (Number.isInteger(k) && k >= 0 && k < chat.foreign.length) s.say(HOME, ...chat.foreign[k]); });
  }],

  automod: [{ ...small, prefs: { size: 19 } }, async s => {
    const deny = [928, 411], allow = [883, 463], path = [], calm = chat.calm.slice(11);
    await s.before([...props(HOME), ...before(HOME, chat.calm.slice(0, 11))]);
    twitch.hooks.say = (room, u, text) => s.say(HOME, u.display_name, text);
    await s.film(240, async i => {
      if (i === 20) { twitch.events.hold('souphater3000', 'this soup is a crime and so is your hat', 'bullying'); await sleep(500); s.note('AutoMod holds a message back; it waits above the message box'); }
      if (i === 60) { twitch.events.hold('pickledeyeball', 'the onions are making me cry like a little baby', 'aggression'); await sleep(500); s.note('and another'); }
      if (i % 50 === 5 && calm.length) s.say(HOME, ...calm.shift());
      const go = (x, y, what = 'move') => { path.push([i, x * 2, y * 2]); return `${what} ${x} ${y}`; };
      const glide = (from, to, t) => go(...[0, 1].map(k => Math.round(mix(from[k], to[k], ease(t)))));
      if (i >= 90 && i < 112) return glide([700, 300], deny, (i - 90) / 21);
      if (i === 120) { s.note('clicks Deny on the troll’s', { x: deny[0] * 2, y: deny[1] * 2 }); return go(...deny, 'click'); }
      if (i >= 140 && i < 156) return glide(deny, allow, (i - 140) / 15);
      if (i === 164) { s.note('clicks Allow on the other, which then appears in the chat', { x: allow[0] * 2, y: allow[1] * 2 }); return go(...allow, 'click'); }
      if (i === 122 || i === 166) await sleep(400);
      if (i === 239) s.note('the end', { pointer: path });
    });
  }],

  search: [{ ...small, prefs: { size: 19 } }, async s => {
    const next = crowd(31); await s.before([...props(HOME), ...Array.from({ length: 260 }, () => [HOME, ...next()])], 4000);
    const word = 'biscuit';
    await s.film(180, async i => {
      if (i === 15) { s.note('⌘F opens the search'); return 'cmd f'; }
      const k = (i - 27) / 6; if (Number.isInteger(k) && k >= 0 && k < word.length) { if (!k) s.note(`types “${word}”`); return `text ${word[k]}`; }
      if (i === 78) { s.note('Enter'); return 'enter'; }
      if (i === 80) { await sleep(500); s.note('the hits'); }
    });
  }],
};
