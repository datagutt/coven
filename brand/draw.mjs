// Draws Coven's emotes and badges. Not under the MIT licence: see LICENSE beside this file.
// `node brand/draw.mjs [DIR]` writes NAME.webp, and badge-NAME.webp for badges, into DIR or else
// brand/emotes. Needs rsvg-convert, cwebp and img2webp.
import fs from 'fs'; import path from 'path'; import os from 'os'; import { execFile } from 'child_process'; import { promisify } from 'util'; import { fileURLToPath } from 'url';
const run = promisify(execFile);
const INK = '#0b090d', EYE = '#ffe9a8', CREAM = '#ffe3bd', VIOLET = '#6b2fa0', DEEP = '#4a1270', PINK = '#ff4c93', YELLOW = '#ffd21f', ORANGE = '#ff5a1f', TEAL = '#009e8f', LIME = '#b6ff3c';
const tau = Math.PI * 2, sin = x => Math.sin(x * tau), cos = x => Math.cos(x * tau), mix = (a, b, t) => a + (b - a) * t, n = x => +x.toFixed(2);
const at = (x, y, s, inner, r = 0, sy = s) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(r)}) scale(${n(s)} ${n(sy)})">${inner}</g>`;
// Letters drawn with a fat pen, so no font is needed.
const pen = { N: 'M0 24V0L15 24V0', O: 'M8 0Q16 0 16 12Q16 24 8 24Q0 24 0 12Q0 0 8 0Z', P: 'M0 24V0H7Q15 0 15 7Q15 14 7 14H0', E: 'M13 0H0V24H13M0 12H11', z: 'M0 6H13L0 24H13' };
const word = (text, k, ink, y = 0) => [...text].map((c, i) => `<path transform="translate(${n((i - text.length / 2) * 25 * k + 5 * k)} ${n(y - 12 * k)}) scale(${k})" d="${pen[c]}" fill="none" stroke="${ink}" stroke-width="7.5" stroke-linejoin="round" stroke-linecap="round"/>`).join('');

const hat = (band = YELLOW, cloth = VIOLET) => `<path d="M-30 -36C-20 -58 -16 -82 0 -98C8 -106 20 -104 38 -92L18 -88C20 -68 26 -50 32 -38Z" fill="${cloth}"/><path d="M-26 -47Q2 -38 28 -49L32 -38Q2 -30 -30 -36Z" fill="${band}"/><ellipse cy="-35" rx="54" ry="8" fill="${cloth}" transform="rotate(-4 0 -35)"/>`;
const eyes = {
  open: (dx = 0, dy = 0, c = EYE) => `<circle cx="-23" r="14" fill="${c}"/><circle cx="23" r="14" fill="${c}"/><ellipse cx="${n(-23 + dx)}" cy="${n(dy)}" rx="4.8" ry="11" fill="${INK}"/><ellipse cx="${n(23 + dx)}" cy="${n(dy)}" rx="4.8" ry="11" fill="${INK}"/>`,
  wide: () => `<circle cx="-24" r="18" fill="${EYE}"/><circle cx="24" r="18" fill="${EYE}"/><circle cx="-24" r="4" fill="${INK}"/><circle cx="24" r="4" fill="${INK}"/>`,
  big: () => `<circle cx="-24" r="18" fill="${EYE}"/><circle cx="24" r="18" fill="${EYE}"/><circle cx="-24" r="14" fill="${INK}"/><circle cx="24" r="14" fill="${INK}"/><circle cx="-29" cy="-6" r="4.5" fill="#fff"/><circle cx="19" cy="-6" r="4.5" fill="#fff"/>`,
  shut: () => `<path d="M-37 -2q14 11 28 0M9 -2q14 11 28 0" fill="none" stroke="${EYE}" stroke-width="5" stroke-linecap="round"/>`,
  happy: () => `<path d="M-37 5q14 -16 28 0M9 5q14 -16 28 0" fill="none" stroke="${EYE}" stroke-width="5" stroke-linecap="round"/>`,
  angry: () => `<path d="M-40 -12L-9 2A15 15 0 0 1 -40 -12ZM40 -12L9 2A15 15 0 0 0 40 -12Z" fill="${YELLOW}"/><circle cx="-22" cy="0" r="4" fill="${INK}"/><circle cx="22" cy="0" r="4" fill="${INK}"/>`,
  half: () => `<path d="M-37 -2h28a14 14 0 0 1 -28 0ZM9 -2h28a14 14 0 0 1 -28 0Z" fill="${EYE}"/><circle cx="-20" cy="3" r="4.5" fill="${INK}"/><circle cx="26" cy="3" r="4.5" fill="${INK}"/>`,
  hearts: s => at(-24, 2, 0.34 * s, heart()) + at(24, 2, 0.34 * s, heart()),
};
const heart = (c = PINK) => `<path d="M0 44C-60 6 -58 -40 -28 -44C-12 -46 -2 -34 0 -26C2 -34 12 -46 28 -44C58 -40 60 6 0 44Z" fill="${c}"/>`;
const mouth = { smile: `<path d="M-6 16h12l-6 6z" fill="${ORANGE}"/><path d="M0 22q-1 8 -9 7M0 22q1 8 9 7" fill="none" stroke="${EYE}" stroke-width="3" stroke-linecap="round"/>`,
  flat: `<path d="M-6 14h12l-6 6z" fill="${ORANGE}"/><path d="M-10 28h20" stroke="${EYE}" stroke-width="3.5" stroke-linecap="round"/>`,
  sad: `<path d="M-6 14h12l-6 6z" fill="${ORANGE}"/><path d="M-10 32q10 -10 20 0" fill="none" stroke="${EYE}" stroke-width="3.5" stroke-linecap="round"/>`,
  open: (h = 1) => `<path d="M-5 11h10l-5 5z" fill="${ORANGE}"/><path d="M-15 20Q0 14 15 20Q17 ${n(20 + 20 * h)} 0 ${n(20 + 20 * h)}Q-17 ${n(20 + 20 * h)} -15 20Z" fill="${PINK}"/><path d="M-11 19l4 7l4 -8ZM11 19l-4 7l-4 -8Z" fill="#fff"/>` };
const head = (e, m = mouth.smile, fur = INK) => `<path d="M-56 0C-60 -20 -61 -40 -58 -54Q-57 -58 -53 -55L-24 -34H24L53 -55Q57 -58 58 -54C61 -40 60 -20 56 0C58 28 34 42 0 42C-34 42 -58 28 -56 0Z" fill="${fur}"/><path d="M-51 -44L-49 -26L-34 -34ZM51 -44L49 -26L34 -34Z" fill="${PINK}"/>${e}${m}`;
const cat = (e, m, { hatted = true, fur, band, lift = 0, tilt = 0 } = {}) => head(e, m, fur) + (hatted ? at(0, -lift, 1, hat(band), tilt) : '');
const paw = (pads = PINK) => `<path d="M-26 64V6C-44 4 -46 -26 -28 -30C-26 -50 -4 -54 0 -40C6 -54 28 -48 28 -30C46 -26 44 4 26 6V64Z" fill="${INK}"/><ellipse cy="-8" rx="15" ry="12" fill="${pads}"/><circle cx="-24" cy="-19" r="6.5" fill="${pads}"/><circle cx="-9" cy="-33" r="6.5" fill="${pads}"/><circle cx="10" cy="-33" r="6.5" fill="${pads}"/><circle cx="25" cy="-19" r="6.5" fill="${pads}"/>`;
const skull = (drop, c = CREAM) => `<path d="M-46 -8C-46 -44 -24 -56 0 -56C24 -56 46 -44 46 -8C46 8 38 14 32 18V30H-32V18C-38 14 -46 8 -46 -8Z" fill="${c}"/><ellipse cx="-18" cy="-6" rx="13" ry="15" fill="${INK}"/><ellipse cx="18" cy="-6" rx="13" ry="15" fill="${INK}"/><path d="M0 8l-6 11h12z" fill="${INK}"/><path d="M-16 22v8M0 24v6M16 22v8" stroke="${INK}" stroke-width="3"/>` + at(0, drop, 1, `<path d="M-27 34H27V44Q27 56 0 56Q-27 56 -27 44Z" fill="${c}"/><path d="M-13 34v8M0 34v8M13 34v8" stroke="${INK}" stroke-width="3"/>`);
const flask = (c, bubbles) => `<path d="M-14 -52H14V-18L44 34Q50 54 28 54H-28Q-50 54 -44 34L-14 -18Z" fill="#cbb9ff" opacity=".55"/><path d="M-24 0H24L42 34Q47 51 28 51H-28Q-47 51 -42 34Z" fill="${c}"/>${bubbles}<rect x="-20" y="-60" width="40" height="12" rx="5" fill="${ORANGE}"/><path d="M-28 36Q-34 26 -22 8" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`;
const ghost = wave => `<path d="M-40 ${n(52 + wave)}V-8C-40 -40 -22 -54 0 -54C22 -54 40 -40 40 -8V${n(52 - wave)}Q30 ${n(40 - wave)} 20 52Q10 ${n(62 + wave)} 0 50Q-10 ${n(40 + wave)} -20 52Q-30 ${n(62 - wave)} -40 ${n(52 + wave)}Z" fill="#efe6ff"/><ellipse cx="-14" cy="-14" rx="6" ry="9" fill="${INK}"/><ellipse cx="14" cy="-14" rx="6" ry="9" fill="${INK}"/><ellipse cy="8" rx="8" ry="10" fill="${INK}"/><circle cx="-25" cy="2" r="5" fill="${PINK}"/><circle cx="25" cy="2" r="5" fill="${PINK}"/>`;
const bat = f => { const y = n(mix(-34, 24, f)), m = n(mix(-10, 6, f)); return `<path d="M0 -4Q-22 ${m} -60 ${y}Q-56 ${n(+y + 20)} -44 ${n(+y / 2 + 18)}Q-36 ${n(+y / 3 + 12)} -28 24Q-16 14 0 26Q16 14 28 24Q36 ${n(+y / 3 + 12)} 44 ${n(+y / 2 + 18)}Q56 ${n(+y + 20)} 60 ${y}Q22 ${m} 0 -4Z" fill="${VIOLET}"/><path d="M-16 -22L-12 -4H12L16 -22L6 -14H-6Z" fill="${INK}"/><ellipse cy="6" rx="16" ry="19" fill="${INK}"/><circle cx="-6" cy="0" r="4.5" fill="${YELLOW}"/><circle cx="6" cy="0" r="4.5" fill="${YELLOW}"/><path d="M-5 11l2 6l2 -6ZM5 11l-2 6l-2 -6Z" fill="#fff"/>`; };
const loaf = `<path d="M-58 44C-62 4 -38 -10 -8 -8C22 -6 52 4 56 30Q58 44 50 48H-48Q-56 50 -58 44Z" fill="${INK}"/><path d="M44 20Q66 14 58 -8" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`;
const flame = t => at(0, -20, 1, `<path d="M0 -${n(38 + 6 * sin(t))}C${n(20 + 5 * sin(t + .3))} -12 18 12 0 12C-18 12 ${n(-20 + 5 * sin(t + .1))} -12 0 -${n(38 + 6 * sin(t))}Z" fill="${ORANGE}"/><path d="M0 -${n(18 + 5 * sin(t + .5))}C10 -6 9 9 0 9C-9 9 -10 -6 0 -${n(18 + 5 * sin(t + .5))}Z" fill="${YELLOW}"/>`, 5 * sin(t + .2));
const drop = (x, y, s, c = '#59c8ff') => at(x, y, s, `<path d="M0 -12C8 0 8 8 0 9C-8 8 -8 0 0 -12Z" fill="${c}"/>`);

// Each: how many frames, how long one lasts in ms, and what it looks like at t from 0 to 1, on 128 by 128 around 0,0.
export const emotes = {
  covJam: [16, 40, t => at(0, 24 + 4 * Math.abs(sin(t)), .74, cat(eyes.happy(), mouth.open(.6 + .4 * Math.abs(cos(t))), { lift: 5 * Math.abs(cos(t)) }), 13 * sin(t))],
  catNope: [16, 40, t => at(6 * sin(t), 25, .8, cat(eyes.open(9 * sin(t)), mouth.flat, { tilt: -6 * sin(t) }))],
  hatPop: [20, 40, t => { const up = t < .55 ? Math.max(0, sin(t / 1.1)) : 0; return at(0, 32, .66, cat(up > .1 ? eyes.wide() : eyes.open(), up > .1 ? mouth.open(.5) : mouth.smile, { lift: 34 * up, tilt: 22 * up })); }],
  pawSlam: [14, 40, t => { const d = t < .4 ? mix(-34, 6, (t / .4) ** 2) : t < .7 ? 6 : mix(6, -34, (t - .7) / .3), hit = t >= .36 && t < .7; return at(0, d - 6, .92, `<g transform="rotate(180)">${paw()}</g>`) + (hit ? `<path d="M-60 34L-44 40M60 34L44 40M-56 56H-36M56 56H36M-46 14L-38 26M46 14L38 26" stroke="${YELLOW}" stroke-width="7" stroke-linecap="round"/>` : ''); }],
  skullLol: [12, 40, t => at(0, 4 * Math.abs(sin(t)), .98, skull(8 * Math.abs(sin(t))), 7 * sin(t)) + drop(-52, mix(-10, 10, t), 1.1) + drop(52, mix(-10, 10, t), 1.1)],
  brewBubble: [20, 45, t => flask(TEAL, [0, .33, .66].map((o, i) => { const u = (t + o) % 1; return `<circle cx="${[-16, 6, 20][i]}" cy="${n(mix(44, 4, u))}" r="${n(3 + 5 * u)}" fill="${LIME}"/>`; }).join('')) + [0, .5].map((o, i) => { const u = (t + o) % 1; return `<circle cx="${i ? 8 : -7}" cy="${n(mix(-24, -46, u))}" r="${n(5 * (1 - u) + 1)}" fill="${LIME}"/>`; }).join('')],
  hexHeart: [16, 40, t => { const b = 1 + .16 * Math.max(0, sin(t * 2)) * (t < .55 ? 1 : .4); return at(0, 2, 1.12 * b, heart()) + at(0, -2, .5 * b, `<g transform="scale(.9)">${eyes.open(0, 0, YELLOW)}</g>`) + `<path d="M-32 -26q6 -12 16 -10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/>`; }],
  NOPE: [12, 45, t => at(0, 0, 1, `<rect x="-60" y="-30" width="120" height="60" rx="12" fill="${PINK}"/><rect x="-54" y="-24" width="108" height="48" rx="8" fill="none" stroke="${INK}" stroke-width="3"/>${word('NOPE', .98, INK)}`, 9 * sin(t))],
  catStare: [40, 50, t => at(0, 25, .8, cat(t > .9 ? eyes.shut() : eyes.wide(), mouth.flat))],
  catScream: [6, 40, t => at(3 * sin(t * 2), 24 + 2 * cos(t * 3), .76, cat(eyes.wide(), mouth.open(1.15), { lift: 6 }), 3 * sin(t))],
  catSip: [24, 45, t => { const s = Math.max(0, sin(t)); return at(-8, 24, .74, cat(s > .3 ? eyes.shut() : eyes.half(), mouth.smile), -8 * s) + at(mix(38, 22, s), mix(40, 34, s), .4, flask(PINK, ''), mix(0, -48, s)); }],
  ghostBoo: [16, 45, t => at(0, 4 * sin(t), .98, ghost(7 * sin(t)), 5 * sin(t + .25))],
  batFlap: [10, 40, t => at(0, -8 * sin(t) , 1, bat(.5 + .5 * sin(t + .25)))],
  catSleep: [30, 60, t => at(0, 14, 1, loaf) + at(-22, 10 + 2 * sin(t), .56, cat(eyes.shut(), mouth.smile)) + [0, .5].map(o => { const u = (t + o) % 1; return `<g opacity="${n(1 - u)}">${at(mix(20, 48, u), mix(-20, -50, u), mix(.4, 1, u), word('z', .95, YELLOW))}</g>`; }).join('')],
  catLoaf: [1, 0, () => at(0, 14, 1, loaf) + at(-20, 4, .62, cat(eyes.half(), mouth.flat))],
  pawUp: [1, 0, () => at(0, 4, .98, paw(), 12)],
  candleLit: [12, 50, t => `<path d="M-18 4H18V58H-18Z" fill="${CREAM}"/><path d="M-18 4H18V18Q12 30 8 18Q2 12 -4 24Q-10 34 -18 20Z" fill="${PINK}"/><path d="M0 4V-8" stroke="${INK}" stroke-width="4"/>` + flame(t)],
  eyesDark: [32, 50, t => { const x = t < .3 ? -6 : t < .6 ? 6 : 0, s = t > .85 && t < .92; return `<rect x="-62" y="-34" width="124" height="68" rx="30" fill="${INK}"/>` + at(0, 0, 1.15, s ? eyes.shut() : eyes.open(x)); }],
  crystalBall: [24, 45, t => `<path d="M-38 58H38L28 34H-28Z" fill="${ORANGE}"/><circle cy="-8" r="48" fill="${DEEP}"/>` + [0, 1, 2, 3].map(i => { const u = (t + i / 4) % 1; return `<circle cy="-8" r="${n(46 * u)}" fill="none" stroke="${i % 2 ? PINK : TEAL}" stroke-width="6" opacity="${n(1 - u * .7)}"/>`; }).join('') + at(0, -8, .5, eyes.open(8 * sin(t))) + `<path d="M-34 -24q8 -18 24 -22" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>`],
  catCry: [12, 45, t => at(0, 25, .8, cat(eyes.big(), mouth.sad)) + [0, .5].map(o => { const u = (t + o) % 1; return drop(-24 - 3 * u, mix(38, 62, u), 1.2) + drop(24 + 3 * u, mix(38, 62, (u + .3) % 1), 1.2); }).join('')],
  catRage: [6, 35, t => at(3 * sin(t), 25 + 2 * cos(t * 2), .78, cat(eyes.angry(), mouth.open(.7), { fur: '#a3123c', band: ORANGE })) + `<path d="M-58 -46q-6 -8 0 -14M58 -46q6 -8 0 -14" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`],
  catLove: [16, 45, t => at(0, 25, .8, cat(eyes.hearts(1 + .2 * sin(t)), mouth.smile), 4 * sin(t))],
  fishBone: [1, 0, () => at(0, 0, 1, `<path d="M-30 0H36M-14 -18V18M2 -22V22M18 -16V16" stroke="${CREAM}" stroke-width="8" stroke-linecap="round"/><path d="M-26 -22C-56 -20 -62 -4 -62 0C-62 4 -56 20 -26 22Z" fill="${CREAM}"/><circle cx="-44" cy="-5" r="5" fill="${INK}"/><path d="M34 0L58 -20V20Z" fill="${CREAM}"/>`, -14)],
  // Three times as wide as it is high.
  broomZoom: [24, 40, t => { const x = mix(-290, 340, t); return at(x, 4 * sin(t * 4), 1.18, `<path d="M-80 34H70" stroke="#c98a4b" stroke-width="9" stroke-linecap="round"/><path d="M-76 34L-134 12Q-126 34 -136 56Z" fill="${YELLOW}"/><path d="M-76 24V44" stroke="${ORANGE}" stroke-width="10"/><path d="M-40 32C-44 -4 10 -8 34 14V32Z" fill="${INK}"/><path d="M-36 20Q-66 10 -58 -16" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>` + at(30, 2, .56, cat(eyes.open(4), mouth.open(.5)))) + `<path d="M${n(x - 190)} -20h-40M${n(x - 186)} 8h-60M${n(x - 190)} 58h-34" stroke="${TEAL}" stroke-width="6" stroke-linecap="round"/>`; }, 3],
  // Goes on top of the emote before it.
  hatOn: [1, 0, () => at(4, 26, .82, hat(ORANGE, '#009e8f'), 6), 1, true],
};
const tile = (c, inner) => `<rect x="-58" y="-58" width="116" height="116" rx="22" fill="${c}"/>${inner}`;
const moon = k => `<circle r="36" fill="${YELLOW}"/>` + (k >= 1 ? '' : `<circle cx="${n(mix(14, 60, k))}" cy="-6" r="${n(mix(32, 34, k))}" fill="${DEEP}"/>`);
export const badges = {
  broadcaster: () => tile(PINK, at(0, 20, .66, cat(eyes.open(), mouth.smile))),
  moderator: () => tile(TEAL, `<path d="M-34 -34L-6 6M34 -34L6 6" stroke="${CREAM}" stroke-width="0"/>` + [-24, 0, 24].map(x => `<path d="M${x + 14} -40Q${x - 6} 0 ${x - 8} 42" stroke="${CREAM}" stroke-width="13" fill="none" stroke-linecap="round"/>`).join('')),
  vip: () => tile(ORANGE, `<path d="M-40 -10L-22 -32H22L40 -10L0 38Z" fill="${CREAM}"/><path d="M-40 -10H40M-14 -10L0 38L14 -10" stroke="${ORANGE}" stroke-width="5" fill="none"/>`),
  sub1: () => tile(DEEP, moon(0)), sub3: () => tile(DEEP, moon(.28)), sub12: () => tile(DEEP, moon(1) + at(0, 4, .5, eyes.open())), sub24: () => tile(VIOLET, `<circle r="44" fill="${PINK}"/>` + at(0, 16, .6, cat(eyes.happy(), mouth.smile))),
  artist: () => tile(YELLOW, at(0, 0, .8, paw(DEEP))), founder: () => tile('#7a1fd1', at(0, 12, .78, flame(.1)) ),
  worn: () => at(0, 0, .9, `<path d="M0 -58L16 -18L58 -16L24 10L36 52L0 28L-36 52L-24 10L-58 -16L-16 -18Z" fill="${LIME}"/>` + at(0, 2, .42, eyes.open())),
  fish: () => tile('#53fc18', at(0, 0, .78, emotes.fishBone[2]().replaceAll(CREAM, INK).replace(`r="5" fill="${INK}"`, 'r="5" fill="#53fc18"'))),
};
const EDGE = `<filter id="edge" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="b"/><feComponentTransfer in="b" result="f"><feFuncA type="linear" slope="9" intercept="-.6"/></feComponentTransfer><feFlood flood-color="${CREAM}"/><feComposite in2="f" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const svg = (inner, wide = 1, edge = true) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-64 * wide} -64 ${128 * wide} 128" width="${128 * wide}" height="128"><defs>${EDGE}</defs><g ${edge ? 'filter="url(#edge)"' : ''}><g transform="scale(.93)">${inner}</g></g></svg>`;

export async function drawAll(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'coven-art-')), jobs = [];
  const one = async (name, count, ms, draw, wide, edge) => {
    const pngs = await Promise.all(Array.from({ length: count }, async (_, i) => { const f = `${tmp}/${name}-${String(i).padStart(3, '0')}`; fs.writeFileSync(f + '.svg', svg(draw(i / count), wide, edge)); await run('rsvg-convert', [f + '.svg', '-o', f + '.png']); return f + '.png'; }));
    if (count === 1) await run('cwebp', ['-quiet', '-lossless', '-exact', pngs[0], '-o', `${dir}/${name}.webp`]);
    else await run('img2webp', ['-loop', '0', ...pngs.flatMap(p => ['-lossless', '-exact', '-d', String(ms), p]), '-o', `${dir}/${name}.webp`]);
    if (process.env.KEEP) fs.copyFileSync(pngs[Math.floor(count * .3)], `${dir}/${name}.png`);
  };
  for (const [name, [count, ms, draw, wide = 1]] of Object.entries(emotes)) jobs.push([name, count, ms, draw, wide, name !== 'hatOn']);
  for (const [name, draw] of Object.entries(badges)) jobs.push(['badge-' + name, 1, 0, draw, 1, false]);
  for (const j of jobs) await one(...j);
  fs.rmSync(tmp, { recursive: true });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { await drawAll(process.argv[2] ?? fileURLToPath(new URL('emotes', import.meta.url))); console.log(Object.keys(emotes).length, 'emotes', Object.keys(badges).length, 'badges'); }
