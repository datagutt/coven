// The poster behind the title: a cat, its hat and COVEN, with bands of colour echoing out from them.
import { field } from "../lib/field.ts"
import { calm, clamp, pick, spot } from "../lib/stage.ts"
import { play } from "../lib/sound.ts"
import { PAINT } from "./poster.glsl.ts"

type Word = { text: string; x: number; y: number; eye: number; age: number; life: number; mine: boolean; color: string; turn: number; w24: number; out?: { vx: number; vy: number } }
export type Mood = "eat" | "hiss" | "purr" | "spit"
const SAID = ["first", "gg", "hello from Oslo", "song name?", "LET’S GO", "clip it", "hydrate", "what a save", "hi chat", "meow", "W", "lol", "is this live?", "raid!", "wait what", "one more game", "who is this cat"]
const UNIFORMS = ["S", "R", "T", "s", "G", "B", "hop", "E", "L", "Z", "M", "N"] as const

export class Poster {
  private W = 0; private H = 0; private dpr = 1
  private place = { s: 1, ox: 0, oy: 0, x: 0, eyeY: 0 }
  private look = { x: 0, y: 0, tx: 0, ty: 0 }
  private words: Word[] = []
  private t = 6; private gulp = 0; private blink = 0; private hop = 0; private near = false; private slit = 0; private angry = 0; private happy = 0
  private ripple: [number, number, number] = [0, 0, -9]
  private gl: WebGL2RenderingContext | null = null
  private inkCtx: CanvasRenderingContext2D | null = null
  private purring = false
  private u = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>
  private off = { y: 0, vy: 0, r: 0, gone: false, back: 0 }
  private knocks = 0; private still = 0; private stared = false
  dive = 0
  onHat = () => {}; onStare = () => {}

  constructor(private hero: HTMLElement, private sky: HTMLCanvasElement, private ink: HTMLCanvasElement, private chest: HTMLElement) { this.inkCtx = ink.getContext("2d"); this.setup() }

  // The cat, in the units of the app's icon.
  private cat(g: CanvasRenderingContext2D) {
    g.beginPath()
    g.moveTo(232, 640); g.bezierCurveTo(214, 540, 212, 440, 226, 372); g.quadraticCurveTo(232, 350, 252, 364); g.lineTo(392, 470); g.lineTo(632, 470); g.lineTo(772, 364); g.quadraticCurveTo(792, 350, 798, 372); g.bezierCurveTo(812, 440, 810, 540, 792, 640)
    g.bezierCurveTo(796, 700, 780, 760, 830, 800); g.bezierCurveTo(1000, 880, 1500, 830, 2600, 1010); g.lineTo(2600, 2400); g.lineTo(-1600, 2400); g.lineTo(-1600, 1010); g.bezierCurveTo(-500, 830, 20, 880, 194, 800); g.bezierCurveTo(244, 760, 228, 700, 232, 640)
    g.fill()
  }
  private hat(g: CanvasRenderingContext2D) {
    g.save(); g.translate(516, 498); g.scale(1.06, 1.02); g.rotate(-0.122)
    g.beginPath(); g.moveTo(-158, 0); g.bezierCurveTo(-112, -104, -84, -220, -18, -308); g.bezierCurveTo(6, -338, 48, -346, 90, -328); g.lineTo(166, -292); g.quadraticCurveTo(182, -282, 162, -276); g.lineTo(84, -262); g.bezierCurveTo(94, -170, 126, -84, 162, 0); g.fill()
    g.beginPath(); g.ellipse(0, 12, 268, 46, 0, 0, 7); g.fill(); g.restore()
  }

  fit() {
    const W = this.hero.clientWidth, H = this.hero.clientHeight
    if (!W || !H || (W === this.W && H === this.H)) return
    this.W = W; this.H = H; this.dpr = Math.min(2, devicePixelRatio || 1)
    this.ink.width = Math.round(W * this.dpr); this.ink.height = Math.round(H * this.dpr)
    const sharp = Math.min(this.dpr, 1.5); this.sky.width = Math.round(W * sharp); this.sky.height = Math.round(H * sharp)
    const room = this.chest.offsetTop, s = Math.min(W / 760, room / 890), ox = W / 2 - 512 * s, oy = room - 878 * s
    this.place = { s, ox, oy, x: W / 2, eyeY: oy + 640 * s }
    const k = Math.min(1, 640 / W), w = Math.round(W * k), h = Math.round(H * k)
    const make = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })!] as const }
    const paint = (g: CanvasRenderingContext2D, what: (g: CanvasRenderingContext2D) => void) => { g.save(); g.scale(k, k); g.translate(ox, oy); g.scale(s, s); what(g); g.restore() }
    const [bodyC, bodyG] = make(), [hatC, hatG] = make(), [bothC, bothG] = make(), [textC, textG] = make()
    paint(bodyG, (g) => this.cat(g)); paint(hatG, (g) => this.hat(g)); bothG.drawImage(bodyC, 0, 0); bothG.drawImage(hatC, 0, 0)
    const px = bothG.getImageData(0, 0, w, h).data
    const roof = (x: number) => { let y = 0; while (y < h && px[(y * w + x) * 4 + 3] < 128) y++; return y }
    textG.imageSmoothingQuality = "high"
    const type = document.createElement("canvas"), tg = type.getContext("2d", { willReadFrequently: true })!
    type.width = 460; type.height = 420; tg.font = "400 300px Chango, Impact, sans-serif"
    // Two letters on each side of the head, and the hat standing in the V. Narrow screens get one row above the hat.
    const headL = ox + 226 * s, headR = ox + 798 * s, beside = headL > 200, mar = beside ? Math.max(30, W * 0.034) : 14, gap = beside ? 24 : 9, top = beside ? 34 : 22
    const slots: [number, number][] = []
    if (beside) { const e = 26, a = (headL - e - mar - gap) / 2; slots.push([mar, a], [mar + a + gap, a], [headL + 4, headR - headL - 8], [headR + e, a], [headR + e + a + gap, a]) }
    else { const a = (W - 2 * mar - 4 * gap) / 5; for (let i = 0; i < 5; i++) slots.push([mar + i * (a + gap), a]) }
    ;[..."COVEN"].forEach((c, i) => {
      tg.clearRect(0, 0, 460, 420); tg.fillText(c, 30, 330)
      const td = tg.getImageData(0, 0, 460, 420).data; let x0 = 460, x1 = 0, y0 = 420, y1 = 0
      for (let y = 0; y < 420; y++) {
        const row = y * 460
        for (let x = 0; x < 460; x++) if (td[(row + x) * 4 + 3] > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
      }
      const X = slots[i][0] * k, tw = Math.round(slots[i][1] * k)
      for (let x = 0; x < tw; x++) {
        const at = clamp(Math.round(X + x), 0, w - 1), bow = Math.sin((at / w) * Math.PI), t0 = (top + (1 - bow) * (beside ? 40 : 12)) * k
        const low = !beside ? (oy + (150 + bow * 30) * s) * k : i === 2 ? (oy + 470 * s) * k : Math.min(roof(at) - 34 * k, H * k * 0.8)
        textG.drawImage(type, x0 + (x / tw) * (x1 - x0), y0, Math.max(1, (x1 - x0) / tw), y1 - y0 + 1, X + x, t0, 1.6, Math.max(8, low - t0))
      }
    })
    const fb = field(bodyC), fh = field(hatC), ft = field(textC), inv = 1 / k, total = w * h, data = new Float32Array(total * 4)
    for (let i = 0, j = 0; i < total; i++, j += 4) {
      const db = fb[i] * inv, dh = fh[i] * inv, dt = ft[i] * inv
      data[j] = db < dh ? (db < dt ? db : dt) : (dh < dt ? dh : dt)
      data[j + 1] = db; data[j + 2] = dh; data[j + 3] = dt
    }
    if (this.gl) this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA16F, w, h, 0, this.gl.RGBA, this.gl.FLOAT, data)
    this.draw(0)
  }

  private setup() {
    const gl = (this.gl = this.sky.getContext("webgl2", { antialias: false, alpha: false }))
    if (!gl) { this.hero.style.background = "#ff5a1f"; return }
    const pr = gl.createProgram()!
    const add = (kind: number, src: string) => { const x = gl.createShader(kind)!; gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x) }
    add(gl.VERTEX_SHADER, "#version 300 es\nin vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }"); add(gl.FRAGMENT_SHADER, PAINT)
    gl.linkProgram(pr); gl.useProgram(pr)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const p = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    for (const k of UNIFORMS) this.u[k] = gl.getUniformLocation(pr, k)
  }

  move(e: PointerEvent) {
    const m = spot(this.hero, e), c = this.place
    this.look.tx = clamp((m.x - c.x) / 420, -1, 1); this.look.ty = clamp((m.y - c.eyeY) / 320, -1, 1)
    const was = this.near
    this.near = Math.hypot(m.x - c.x, m.y - c.eyeY) < 220 * c.s; this.still = 0
    // Under the chin.
    const chin = Math.abs(m.x - c.x) < 150 * c.s && m.y > c.eyeY + 90 * c.s && m.y < c.eyeY + 230 * c.s
    if (chin) this.happy = Math.min(1.4, this.happy + 0.05)
    if (was && !this.near) this.stared = false
  }
  leave() { this.near = false; this.still = 0 }
  press(e: PointerEvent) {
    const m = spot(this.hero, e), c = this.place
    if (Math.abs(m.x - c.x) < 230 * c.s && Math.abs(m.y - c.eyeY) < 110 * c.s) { this.blink = 1; play.pop() }
    else if (Math.abs(m.x - c.x) < 170 * c.s && m.y < c.eyeY && m.y > c.eyeY - 480 * c.s && !this.off.gone) {
      this.hop = 1; play.pop(++this.knocks); this.spill(7)
      if (this.knocks >= 5) { this.knocks = 0; this.off = { y: 0, vy: -900, r: 0, gone: true, back: 0 }; this.spill(30); play.meow(); this.onHat() }
    } else { this.ripple = [m.x, m.y, this.t]; this.say(undefined, m.x, m.y); play.pop() }
  }
  private spill(n: number) { const p = this.place; for (let i = 0; i < n; i++) this.say(undefined, p.x + (Math.random() - 0.5) * 80, p.oy + 160 * p.s, true) }

  /** Something said by nobody in particular, or by the visitor. */
  say(text?: string, x?: number, y?: number, thrown = false) {
    const mine = text !== undefined, side = Math.random() < 0.5, label = text ?? pick(SAID)
    let w24 = label.length * 14
    if (this.inkCtx) { this.inkCtx.font = '700 24px "Familjen Grotesk", Arial, sans-serif'; w24 = this.inkCtx.measureText(label).width }
    this.words.push({ text: label, x: x ?? (mine ? this.W / 2 : side ? -60 : this.W + 60), y: y ?? (mine ? this.chest.offsetTop - 24 : this.H * (0.15 + Math.random() * 0.5)), eye: Math.random() < 0.5 ? -1 : 1, age: 0, life: mine ? 1.7 : 3 + Math.random() * 1.4, mine, color: mine ? "#fff4d8" : pick(["#c9a2ff", "#7dff4f", "#ff7b7b"]), turn: (Math.random() - 0.5) * 2, w24, out: thrown ? { vx: (Math.random() - 0.5) * 900, vy: -300 - Math.random() * 600 } : undefined })
    if (this.words.length > 90) this.words.splice(0, this.words.length - 90)
  }
  flood(n: number) { for (let i = 0; i < n; i++) setTimeout(() => this.say(), i * 45) }
  feel(mood: Mood) {
    if (mood === "hiss") { this.angry = 1.8; play.hiss() }
    if (mood === "purr") { this.happy = 3; play.meow() }
    if (mood === "spit") setTimeout(() => { this.angry = 0.7; for (let i = 0; i < 9; i++) this.say("bleh", this.place.x, this.place.eyeY + 190 * this.place.s, true); play.buzz() }, 1750)
  }

  draw(dt: number) {
    if (!this.W) return
    const p = this.place, L = this.look, d = this.dive
    this.t += dt
    const T = this.t, ease = (k: number) => Math.min(1, dt * k)
    L.x += (L.tx * (1 - d) - L.x) * ease(7); L.y += (L.ty * (1 - d) - L.y) * ease(7)
    this.angry = Math.max(0, this.angry - dt); this.happy = Math.max(0, this.happy - dt)
    this.slit += ((this.angry > 0 ? 1 : 0) - this.slit) * ease(9)
    this.gulp += ((this.near ? 0.75 : 0.08) - this.gulp) * ease(3); this.blink = Math.max(0, this.blink - dt * 5); this.hop = Math.max(0, this.hop - dt * 1.7)
    if (dt) {
      if (!this.near && Math.random() < dt * 0.18) this.blink = 1
      if (d < 0.2 && Math.random() < dt * 1.5 && this.words.length < 9) this.say()
      if (this.near && !this.stared) { this.still += dt; if (this.still > 9) { this.stared = true; this.blink = 1; this.onStare() } }
      if (this.off.gone) {
        const o = this.off; o.vy += 1500 * dt; o.y += o.vy * dt; o.r += dt * 5; o.back += dt
        // It fell off the page. A spare comes down.
        if (o.back > 3.2) { o.y = -900 * p.s + (o.back - 3.2) * 1500 * p.s; o.r = 0; o.vy = 0; if (o.y >= 0) { this.off = { y: 0, vy: 0, r: 0, gone: false, back: 0 }; this.hop = 0.25; play.bonk(2) } }
      }
    }
    const wantPurr = this.happy > 0
    if (wantPurr !== this.purring) { this.purring = wantPurr; play.purr(wantPurr) }
    const lid = Math.max(Math.sin(Math.min(1, this.blink) * Math.PI), this.happy > 0.3 && this.angry <= 0 ? 0.62 : 0)
    const lift = this.off.gone ? -this.off.y / (70 * p.s) : Math.sin(this.hop * Math.PI)
    // Diving goes into the pupil on the right, and ends in the dark inside it.
    const zoom = Math.exp(d * d * (3 - 2 * d) * Math.log(64)), zx = p.x + 122 * p.s, zy = p.eyeY + 6 * p.s
    if (this.gl) {
      const gl = this.gl, u = this.u
      gl.viewport(0, 0, this.sky.width, this.sky.height)
      if (zoom >= 47) { gl.clearColor(0.043, 0.035, 0.051, 1); gl.clear(gl.COLOR_BUFFER_BIT) }
      else {
        gl.uniform2f(u.S, this.W, this.H); gl.uniform1f(u.R, this.sky.width / this.W); gl.uniform1f(u.T, T); gl.uniform1f(u.s, p.s); gl.uniform1f(u.G, Math.max(this.gulp, d)); gl.uniform1f(u.B, lid); gl.uniform1f(u.N, this.slit * (1 - d))
        gl.uniform1f(u.hop, lift); gl.uniform2f(u.E, p.ox + 512 * p.s, p.oy + 640 * p.s); gl.uniform2f(u.L, L.x, L.y); gl.uniform3f(u.Z, ...this.ripple); gl.uniform3f(u.M, zx, zy, zoom)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
    }
    const g = this.inkCtx!, q = this.dpr
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.ink.width, this.ink.height)
    if (zoom > 9) return
    g.setTransform(q * zoom, 0, 0, q * zoom, q * zx * (1 - zoom), q * zy * (1 - zoom))
    g.save(); g.translate(p.ox, p.oy); g.scale(p.s, p.s); g.lineCap = "round"; g.lineJoin = "round"
    g.strokeStyle = "#ffe3bd"; g.lineWidth = 5
    const back = this.slit * 40
    for (const m of [-1, 1]) for (let i = 0; i < 3; i++) { const wag = Math.sin(T * (this.happy > 0 ? 9 : 1.3) + i) * 7; g.beginPath(); g.moveTo(512 + m * 118, 752 + i * 13); g.quadraticCurveTo(512 + m * 260, 738 + i * 22 + wag - back, 512 + m * 390, 716 + i * 48 + wag * 2 - back * 2.4); g.stroke() }
    g.fillStyle = "#ff5a1f"; g.beginPath(); g.moveTo(484, 752); g.lineTo(540, 752); g.quadraticCurveTo(552, 754, 543, 764); g.lineTo(520, 785); g.quadraticCurveTo(512, 792, 504, 785); g.lineTo(481, 764); g.quadraticCurveTo(472, 754, 484, 752); g.fill()
    if (this.slit > 0.3) {
      g.fillStyle = "#ff4c93"; g.beginPath(); g.ellipse(512, 822, 58 * this.slit, 34 * this.slit, 0, 0, 7); g.fill()
      g.fillStyle = "#ffe3bd"; for (const x of [-34, 34]) { g.beginPath(); g.moveTo(512 + x - 11, 796); g.lineTo(512 + x, 828); g.lineTo(512 + x + 11, 796); g.fill() }
    } else {
      const open = Math.max(0, this.gulp - 0.5) * 26
      g.lineWidth = 12; g.beginPath(); g.moveTo(512, 790); g.quadraticCurveTo(510, 828 + open, 466, 824 + open * 0.4); g.moveTo(512, 790); g.quadraticCurveTo(514, 828 + open, 558, 824 + open * 0.4); g.stroke()
      g.fillStyle = "#ffe3bd"; g.beginPath(); g.moveTo(530, 824 + open * 0.4); g.lineTo(543, 852 + open * 0.4); g.lineTo(555, 822 + open * 0.4); g.fill()
    }
    g.restore()
    for (const w of this.words) {
      w.age += dt
      if (w.out) { w.x += w.out.vx * dt; w.y += w.out.vy * dt; w.out.vy += 1300 * dt; if (w.age > 0.75) w.out = undefined, w.age = 0.4 }
      const n = Math.min(1, w.age / w.life), e = w.out ? 0 : n * n * (3 - 2 * n), ex = p.x + w.eye * 122 * p.s + L.x * 30 * p.s, ey = p.eyeY + 6 * p.s + L.y * 24 * p.s
      const x = w.x + (ex - w.x) * e, y = w.y + (ey - w.y) * e + Math.sin(e * Math.PI) * 130 * w.turn, size = (w.mine ? 34 : 24) * (1 - n ** 5 * 0.94)
      g.save(); g.translate(x, y); g.rotate(w.turn * 0.25 * Math.sin(n * 5) + n ** 6 * 4 * w.eye)
      g.font = `700 ${size}px "Familjen Grotesk", Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"
      const wide = w.w24 * (size / 24) + size
      g.fillStyle = "#0b090d"; g.beginPath(); g.roundRect(-wide / 2, -size * 0.8, wide, size * 1.6, size * 0.8); g.fill(); g.fillStyle = w.color; g.fillText(w.text, 0, size * 0.04); g.restore()
      if (n >= 1) { this.gulp = Math.min(1.1, this.gulp + (w.mine ? 0.9 : 0.35)); if (w.mine) { this.blink = 1; play.gulp() } }
    }
    this.words = this.words.filter((w) => w.age < w.life)
  }
  stop() { play.purr(false); this.gl?.getExtension("WEBGL_lose_context")?.loseContext() }
}
export const divable = () => !calm()
