// Three chats rain down on the words and run into one.
import { useEffect, useRef, useState } from "react"
import { field } from "../lib/field.ts"
import { play } from "../lib/sound.ts"
import { calm, clamp, pick, spot, whileSeen } from "../lib/stage.ts"
import { COLOR, MARK, NAME, line, first, type From, type Line } from "../lib/talk.ts"

type Ball = { x: number; y: number; vx: number; vy: number; r: number; a: number; from: From; face: string; stuck: number }
const FACES = ["gg", "W", "?!", "lol", "hi", "F", "<3", "!!", "ok", "no", ":3", "L"]
const PIPES: From[] = ["twitch", "kick", "youtube"]

const Mark = ({ of }: { of: From }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={MARK[of]} /></svg>

export function Rain() {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), pour = useRef((_: From, __: number) => {})
  const [lines, setLines] = useState<Line[]>(() => first(4))
  useEffect(() => {
    const el = box.current!, c = canvas.current!, g = c.getContext("2d")!
    let W = 0, H = 0, dpr = 1, k = 0.5, w = 0, h = 0, D: Float32Array = new Float32Array(0), walls: HTMLCanvasElement, neck = 60, over = false, ready = false, soon = 0, mouse = { x: -999, y: -999, vx: 0, vy: 0 }
    let balls: Ball[] = []
    const marks = Object.fromEntries(PIPES.map((p) => [p, new Path2D(MARK[p])])) as Record<From, Path2D>
    const mouths = () => PIPES.map((_, i) => W * [0.17, 0.5, 0.83][i])
    const shape = () => {
      W = el.clientWidth; H = el.clientHeight; if (!W || !H) return
      dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr)
      k = Math.min(0.5, 620 / W); w = Math.ceil(W * k); h = Math.ceil(H * k); neck = Math.max(46, Math.min(70, W * 0.05))
      const m = document.createElement("canvas"); m.width = w; m.height = h
      const paint = (g: CanvasRenderingContext2D, rings: boolean) => {
        const slim = W < 760, rows = slim ? ["Three", "chats,", "one cat"] : ["Three chats,", "one cat"], room = W - (slim ? 108 : 150)
        g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round"
        g.font = "100px Chango, Impact, sans-serif"
        const size = Math.min((room / Math.max(...rows.map((r) => g.measureText(r).width))) * 100, (H * 0.6) / rows.length / 1.02)
        g.font = `${size}px Chango, Impact, sans-serif`
        const top = H * (slim ? 0.2 : 0.2) + size * 0.8
        for (const [col, wide] of rings ? ([["#0b090d", 0.13], ["#ff4c93", 0.075]] as const) : ([["#000", 0.13]] as const)) { g.strokeStyle = col; g.lineWidth = size * wide; rows.forEach((r, i) => g.strokeText(r, W / 2, top + i * size * 1.03)) }
        g.fillStyle = "#0b090d"; rows.forEach((r, i) => g.fillText(r, W / 2, top + i * size * 1.03))
        // The floor runs to a hole in the middle.
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + s * neck, H + 9); g.lineTo(W / 2 + s * neck, H - 34); g.quadraticCurveTo(W / 2 + s * (neck + 10), H - 58, W / 2 + s * (neck + 60), H - 66); g.lineTo(W / 2 + s * (W / 2 + 30), H - Math.min(170, W * 0.13)); g.lineTo(W / 2 + s * (W / 2 + 30), H + 9); g.fill() }
      }
      const mg = m.getContext("2d", { willReadFrequently: true })!; mg.scale(k, k); paint(mg, false); D = field(m)
      walls = document.createElement("canvas"); walls.width = Math.round(W * dpr); walls.height = Math.round(H * dpr); const wg = walls.getContext("2d")!; wg.scale(dpr, dpr); paint(wg, true)
      balls = balls.filter((b) => b.x < W)
    }
    const dist = (x: number, y: number) => D[clamp(Math.round(y * k), 0, h - 1) * w + clamp(Math.round(x * k), 0, w - 1)] / k
    const drop = (from: From) => { if (balls.length > 110) return; const x = mouths()[PIPES.indexOf(from)]; balls.push({ x: x + (Math.random() - 0.5) * 20, y: -26, vx: (Math.random() - 0.5) * 160, vy: 120, r: W < 760 ? 15 + Math.random() * 4 : 19 + Math.random() * 7, a: 0, from, face: Math.random() < 0.5 ? "" : pick(FACES), stuck: 0 }) }
    pour.current = (from, n) => { for (let i = 0; i < n; i++) setTimeout(() => { if (!over) drop(from) }, i * 70); play.pop(PIPES.indexOf(from) * 2) }
    const step = (dt: number) => {
      for (const b of balls) {
        b.vy += 1050 * dt; b.vx *= 0.999
        const mx = b.x - mouse.x, my = b.y - mouse.y, md = Math.hypot(mx, my)
        if (md < 80 && md > 1) { const f = (80 - md) * 26 * dt; b.vx += (mx / md) * f * 6 + mouse.vx * 0.12; b.vy += (my / md) * f * 6 + mouse.vy * 0.12 }
        b.x += b.vx * dt; b.y += b.vy * dt; b.a += (b.vx / b.r) * dt
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.5 } if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.5 }
        const d = b.y > 0 ? dist(b.x, b.y) : 99
        if (d < b.r) {
          let nx = dist(b.x + 3, b.y) - dist(b.x - 3, b.y), ny = dist(b.x, b.y + 3) - dist(b.x, b.y - 3); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l
          b.x += nx * (b.r - d); b.y += ny * (b.r - d)
          const v = b.vx * nx + b.vy * ny
          if (v < 0) { if (v < -320) play.bonk(Math.min(1, -v / 900)); b.vx -= 1.42 * v * nx; b.vy -= 1.42 * v * ny; b.vx += (Math.random() - 0.5) * 24 }
          b.stuck = Math.hypot(b.vx, b.vy) < 34 ? b.stuck + dt : 0
          // Letters have places to get stuck in.
          if (b.stuck > 1.2) { b.vy = -330 - Math.random() * 160; b.vx = (Math.random() - 0.5) * 420; b.stuck = 0 }
        }
      }
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, r = a.r + b.r, q = dx * dx + dy * dy
        if (q < r * r && q > 0.01) { const d = Math.sqrt(q), nx = dx / d, ny = dy / d, f = (r - d) / 2, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; a.x -= nx * f; a.y -= ny * f; b.x += nx * f; b.y += ny * f; if (v < 0) { a.vx += nx * v * 0.6; a.vy += ny * v * 0.6; b.vx -= nx * v * 0.6; b.vy -= ny * v * 0.6 } }
      }
      const through = balls.filter((b) => b.y > H + b.r)
      if (through.length) { balls = balls.filter((b) => b.y <= H + b.r); setLines((s) => [...s, ...through.map((b) => { let l = line(); while (l.from !== b.from) l = line(); return l })].slice(-9)) }
      mouse.vx *= 0.8; mouse.vy *= 0.8
    }
    const paint = () => {
      if (!W || !walls) return
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      for (const b of balls) {
        g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = "#0b090d"; g.beginPath(); g.arc(0, 0, b.r, 0, 7); g.moveTo(-b.r * 0.9, b.r * 0.3); g.lineTo(-b.r * 1.05, b.r * 1.05); g.lineTo(-b.r * 0.1, b.r * 0.95); g.fill()
        g.fillStyle = COLOR[b.from]; g.beginPath(); g.arc(0, 0, b.r - 3.5, 0, 7); g.fill()
        g.fillStyle = "#0b090d"; if (!b.face) { const s = (b.r * 1.08) / 24; g.scale(s, s); g.translate(-12, -12); g.fill(marks[b.from], "evenodd"); g.restore(); continue }
        g.font = `700 ${b.r * 0.86}px "Familjen Grotesk", Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(b.face, 0, 1); g.restore()
      }
      g.drawImage(walls, 0, 0, W, H)
    }
    let seen = () => {}, resizeTimer = 0
    const size = new ResizeObserver(() => {
      if (!ready || (el.clientWidth === W && el.clientHeight === H)) return
      clearTimeout(resizeTimer); resizeTimer = window.setTimeout(shape, 120)
    })
    const boot = () => {
      if (ready || over) return
      ready = true
      void document.fonts.load("100px Chango", "Thre").catch(() => {}).then(() => {
        if (over) return
        shape(); size.observe(el)
        if (calm()) { for (let i = 0; i < 24; i++) drop(PIPES[i % 3]); for (let i = 0; i < 90; i++) step(0.016) }
        seen = whileSeen(el, (dt) => { if (dt) { soon -= dt; if (soon < 0) { drop(pick(PIPES)); soon = 0.06 + Math.random() * 0.16 } step(dt / 2); step(dt / 2) } paint() })
      })
    }
    const near = new IntersectionObserver((all) => { if (all.some((e) => e.isIntersecting)) { near.disconnect(); boot() } }, { rootMargin: "400px" })
    near.observe(el)
    const move = (e: PointerEvent) => { const m = spot(el, e); mouse = { ...m, vx: (m.x - mouse.x) * 6, vy: (m.y - mouse.y) * 6 }; if (Math.abs(mouse.vx) > 900) mouse.vx = 0 }, leave = () => { mouse = { x: -999, y: -999, vx: 0, vy: 0 } }
    const press = (e: PointerEvent) => { const m = spot(el, e); for (const b of balls) { const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy); if (d < 260) { b.vx += (dx / d) * (300 - d) * 4; b.vy += (dy / d) * (300 - d) * 4 - 240 } } play.bonk(2) }
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave); el.addEventListener("pointerdown", press)
    return () => { over = true; clearTimeout(resizeTimer); near.disconnect(); seen(); size.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); el.removeEventListener("pointerdown", press) }
  }, [])
  return (
    <section className="rain">
      <div className="pipes">{PIPES.map((p) => <button key={p} type="button" onClick={() => pour.current(p, 9)} style={{ "--c": COLOR[p] } as React.CSSProperties}><Mark of={p} /><span>{NAME[p]}</span></button>)}</div>
      <h2 className="unseen">Three chats, one cat</h2>
      <div className="sluice" ref={box}><canvas ref={canvas} aria-hidden="true" /></div>
      <div className="pool">
        <div className="eared">
          <div className="chat" aria-label="The merged chat">{lines.map((l) => <p key={l.id}><i style={{ background: COLOR[l.from] }} title={NAME[l.from]}><Mark of={l.from} /></i><b style={{ color: COLOR[l.from] }}>{l.name}</b> {l.text}</p>)}</div>
        </div>
        <p>Live in three places at once? Merge the chats into one. Answer anyone, and your reply goes back to where they wrote. Or keep them apart in tabs and splits, as many as fit your screen.</p>
      </div>
    </section>
  )
}
