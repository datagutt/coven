// Things that happen to the whole page: spells, and what the secrets do.
import { calm, pick, sharpen } from "./stage.ts"
import { play } from "./sound.ts"

type Bit = { x: number; y: number; vx: number; vy: number; r: number; vr: number; s: number; kind: number; c: string }
let bits: Bit[] = [], raf = 0, canvas: HTMLCanvasElement | null = null
const COLORS = ["#ff5a1f", "#ff4c93", "#ffd21f", "#009e8f", "#ffe3bd", "#8a4fd0"]
export const setSkyline = (c: HTMLCanvasElement | null) => { canvas = c }

const cat = () => new Path2D("M-28 0C-30 -10 -30 -20 -29 -27Q-28 -29 -26 -27L-12 -17H12L26 -27Q28 -29 29 -27C30 -20 30 -10 28 0C29 14 17 21 0 21C-17 21 -29 14 -28 0Z")
const hat = () => new Path2D("M-34 12Q0 2 34 12Q36 18 30 18H-30Q-36 18 -34 12ZM-20 8C-10 -8 -8 -24 2 -32C8 -36 16 -34 26 -28L14 -25C15 -12 18 0 22 8Z")
const fish = () => new Path2D("M-26 0C-14 -16 10 -14 18 -2L30 -12V12L18 2C10 14 -14 16 -26 0Z")
let shapes: Path2D[] | undefined

function frame() {
  if (!canvas) return
  const { g, w, h } = sharpen(canvas, 1.5)
  shapes ??= [cat(), hat(), fish()]
  g.clearRect(0, 0, w, h)
  for (const b of bits) {
    b.vy += 0.16; b.x += b.vx; b.y += b.vy; b.r += b.vr
    g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(b.s, b.s); g.fillStyle = b.c; g.strokeStyle = "#0b090d"; g.lineWidth = 5; g.lineJoin = "round"
    if (b.kind < 3) { g.stroke(shapes[b.kind]); g.fill(shapes[b.kind]) } else g.fillRect(-9, -5, 18, 10)
    if (b.kind === 0) { g.fillStyle = "#0b090d"; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * 11, 0, 3, 6, 0, 0, 7); g.fill() } }
    g.restore()
  }
  bits = bits.filter((b) => b.y < h + 90)
  raf = bits.length ? requestAnimationFrame(frame) : 0
}
const go = () => { if (!raf) raf = requestAnimationFrame(frame) }

/** Rains `kinds` (0 cats, 1 hats, 2 fish, 3 confetti) from above. */
export function rain(kinds: number[], n = 70) {
  if (calm()) n = 0
  for (let i = 0; i < n; i++) bits.push({ x: Math.random() * innerWidth, y: -60 - Math.random() * innerHeight * 1.3, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.14, s: 0.7 + Math.random() * 0.8, kind: pick(kinds), c: pick(COLORS) })
  go()
}
/** Throws confetti from a point on the screen. */
export function burst(x: number, y: number, n = 40, kinds = [3]) {
  if (calm()) return
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 3 + Math.random() * 9; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: a, vr: (Math.random() - 0.5) * 0.4, s: 0.5 + Math.random() * 0.6, kind: pick(kinds), c: pick(COLORS) }) }
  go()
}

/** Puts a class on the page for a while, which page.css gives a meaning. */
export function charm(name: string, ms: number) {
  const page = document.getElementById("page")!
  if (page.dataset.charm) return
  page.style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`
  page.dataset.charm = name
  setTimeout(() => { delete page.dataset.charm; page.style.transformOrigin = "" }, calm() ? Math.min(ms, 1500) : ms)
}
export function shake() { if (!calm()) charm("shake", 500); play.hiss() }
