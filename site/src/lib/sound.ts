// Every sound is made here, from nothing. Silent until the visitor asks for sound.
let on = false, ctx: AudioContext | undefined, out: GainNode, noise: AudioBuffer, purring: { g: GainNode } | undefined
const heard = new Set<() => void>()
export const soundOn = () => on
export const onSound = (f: () => void) => { heard.add(f); return () => { heard.delete(f) } }

export function setSound(v: boolean) {
  on = v
  if (v && !ctx) {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  if (ctx) void (v ? ctx.resume() : ctx.suspend())
  for (const f of heard) f()
}

function tone(type: OscillatorType, from: number, to: number, long: number, loud: number, wait = 0) {
  if (!on || !ctx) return
  const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + long)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long)
  o.connect(g).connect(out); o.start(t); o.stop(t + long + 0.05)
}
function hush(from: number, to: number, long: number, loud: number, q = 1.5) {
  if (!on || !ctx) return
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = noise; s.loop = true; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + long)
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + long + 0.05)
}
export const play = {
  pop: (n = 0) => tone("sine", 320 + n * 60, 620 + n * 90, 0.09, 0.16),
  bonk: (hard = 1) => tone("triangle", 190 + Math.random() * 160, 90, 0.08, 0.1 * hard),
  gulp: () => { tone("sine", 420, 90, 0.18, 0.3); tone("sine", 140, 300, 0.12, 0.2, 0.17) },
  scratch: () => hush(5200, 1400, 0.16, 0.5, 0.8),
  hiss: () => hush(3800, 6400, 0.7, 0.5, 0.7),
  knock: () => { for (const w of [0, 0.17, 0.34]) { tone("triangle", 170, 70, 0.1, 0.5, w); tone("square", 90, 50, 0.05, 0.12, w) } },
  creak: () => { for (let i = 0; i < 9; i++) tone("sawtooth", 150 + i * 14, 120 + i * 16, 0.07, 0.05, i * 0.06) },
  ding: () => { tone("sine", 1320, 1318, 0.7, 0.18); tone("sine", 1980, 1976, 0.5, 0.09, 0.02) },
  buzz: () => tone("sawtooth", 130, 70, 0.28, 0.2),
  zap: () => tone("sawtooth", 1500, 60, 0.35, 0.14),
  meow() {
    if (!on || !ctx) return
    const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), k = 0.9 + Math.random() * 0.25
    o.type = "sawtooth"; f.type = "bandpass"; f.Q.value = 3.2
    o.frequency.setValueAtTime(430 * k, t); o.frequency.linearRampToValueAtTime(690 * k, t + 0.16); o.frequency.linearRampToValueAtTime(400 * k, t + 0.62)
    f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1900, t + 0.2); f.frequency.linearRampToValueAtTime(800, t + 0.62)
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.09); g.gain.linearRampToValueAtTime(0.32, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.68)
    o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + 0.7)
  },
  /** Purrs for as long as it is told to. */
  purr(v: boolean) {
    if (!ctx) return
    if (!purring) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), beat = ctx.createOscillator(), depth = ctx.createGain(), am = ctx.createGain(), g = ctx.createGain()
      s.buffer = noise; s.loop = true; f.type = "lowpass"; f.frequency.value = 170; beat.type = "sawtooth"; beat.frequency.value = 24; depth.gain.value = 0.6; am.gain.value = 0.6; g.gain.value = 0
      s.connect(f).connect(am).connect(g).connect(out); beat.connect(depth).connect(am.gain); s.start(); beat.start(); purring = { g }
    }
    purring.g.gain.setTargetAtTime(v ? 1.6 : 0, ctx.currentTime, 0.15)
  },
}
