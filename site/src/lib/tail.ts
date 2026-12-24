// The cat's tail, which is also the cable. A chain of points with some stiffness.
import { calm, clamp, spot, whileSeen } from "./stage.ts"

type P = { x: number; y: number; px: number; py: number }
type Parts = { box: HTMLElement; canvas: HTMLCanvasElement; plug: HTMLElement; win: HTMLElement; on: () => boolean; set: (on: boolean) => void }

export function growTail({ box, canvas, plug, win, on, set }: Parts) {
  const N = 26, g = canvas.getContext("2d")!
  let P: P[] = [], W = 0, H = 0, dpr = 1, slim = false, seg = 10, time = 0, flick = false, from = { x: 0, y: 0 }, to = { x: 0, y: 0 }, lastPx = NaN, lastPy = NaN
  let held: { x: number; y: number; sx: number; sy: number; far: number } | null = null
  const near = (i: number, k: number, least: number, give: number) => {
    const a = P[i], b = P[i + k], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1
    if (d < least) { const f = ((d - least) / d) * give; a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f }
  }
  const move = () => {
    const last = P[N - 1], fixed = on() && !held
    time += 0.016
    if (flick) { last.px = last.x - 16; last.py = last.y + 10; flick = false }
    P.forEach((p, i) => {
      const vx = (p.x - p.px) * 0.97, vy = (p.y - p.py) * 0.97, q = i / N, free = !fixed && !held
      p.px = p.x; p.py = p.y; p.x += vx + (free ? Math.sin(time * 2.1 - q * 4) * 0.9 * q * q : 0); p.y += vy + (free ? 0.4 - q * 0.42 : 0.4)
    })
    for (let k = 0; k < 12; k++) {
      P[0].x = from.x; P[0].y = from.y; P[1].x = from.x - (slim ? seg : 0); P[1].y = from.y + (slim ? 0 : seg)
      if (fixed) { last.x = to.x; last.y = to.y; P[N - 2].x = to.x + seg; P[N - 2].y = to.y } else if (held) { last.x = held.x; last.y = held.y }
      for (let i = 0; i < N - 1; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d / 2; a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f }
      for (let i = 0; i < N - 2; i++) near(i, 2, seg * 1.94, 0.4)
      for (let i = 0; i < N - 5; i++) near(i, 5, seg * 3.6, 0.3)
      for (let i = 4; i < N; i++) { P[i].x = clamp(P[i].x, 22, W - 24); P[i].y = Math.min(H - 24, P[i].y) }
    }
  }
  const paint = () => {
    if (!W || !H) return
    const last = P[N - 1]
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = "round"
    g.beginPath(); g.moveTo(P[0].x, P[0].y)
    for (let i = 1; i < N - 1; i++) g.quadraticCurveTo(P[i].x, P[i].y, (P[i].x + P[i + 1].x) / 2, (P[i].y + P[i + 1].y) / 2)
    g.lineTo(last.x, last.y)
    for (const [c, w] of [["#0b090d", 50], ["#ff5a1f", 40], ["#ff4c93", 30], ["#ffd21f", 20], ["#0b090d", 10]] as const) { g.strokeStyle = c; g.lineWidth = w; g.stroke() }
    const px = last.x - 32, py = last.y - 32
    if (Math.abs(px - lastPx) > 0.1 || Math.abs(py - lastPy) > 0.1) { lastPx = px; lastPy = py; plug.style.transform = `translate(${px}px,${py}px)` }
  }
  const settle = () => { if (calm()) { for (let i = 0; i < 200; i++) move(); paint() } }
  const measure = () => {
    W = box.clientWidth; H = box.clientHeight; if (!W || !H) return
    dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    slim = W < 860
    let x = 0, y = 0
    for (let e: HTMLElement | null = win; e && e !== box; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop }
    to = { x: x + win.offsetWidth + 6, y: y + win.offsetHeight * 0.62 }
    from = slim ? { x: W + 40, y: y - 40 } : { x: Math.min(W - 60, to.x + 130), y: -24 }
    seg = (Math.hypot(from.x - to.x, from.y - to.y) + (slim ? 60 : 80)) / (N - 1)
    if (!P.length) P = Array.from({ length: N }, (_, i) => { const t = i / (N - 1), a = from.x + (to.x - from.x) * t + Math.sin(t * Math.PI) * 120, b = from.y + (to.y - from.y) * t; return { x: a, y: b, px: a, py: b } })
    for (let i = 0; i < 200; i++) move()
    paint()
  }
  const drag = (e: PointerEvent) => {
    if (!held) return
    const m = spot(box, e), d = Math.hypot(m.x - to.x, m.y - to.y)
    held.x = m.x; held.y = m.y; held.far = Math.max(held.far, Math.hypot(m.x - held.sx, m.y - held.sy))
    if (on() && d > 80) set(false)
    else if (!on() && held.far > 70 && d < 36) { held = null; set(true) }
    settle()
  }
  const grab = (e: PointerEvent) => { const m = spot(box, e); held = { ...m, sx: m.x, sy: m.y, far: 0 }; plug.setPointerCapture(e.pointerId) }
  const drop = () => {
    if (!held) return
    const h = held; held = null
    if (h.far < 6) { flick = on(); set(!on()) } else if (!on() && Math.hypot(h.x - to.x, h.y - to.y) < 90) set(true)
    settle()
  }
  const lose = () => { held = null }
  box.addEventListener("pointermove", drag); plug.addEventListener("pointerdown", grab); plug.addEventListener("pointerup", drop); plug.addEventListener("pointercancel", lose)
  const size = new ResizeObserver(measure); size.observe(box); measure()
  const seen = whileSeen(box, (dt) => { if (dt) { move(); paint() } })
  return {
    flick() { flick = true; setTimeout(settle) }, settle: () => setTimeout(settle),
    stop() { size.disconnect(); seen(); box.removeEventListener("pointermove", drag); plug.removeEventListener("pointerdown", grab); plug.removeEventListener("pointerup", drop); plug.removeEventListener("pointercancel", lose) },
  }
}
