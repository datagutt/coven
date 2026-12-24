// Everything else it does, on stickers that can be picked up and thrown.
import { useEffect, useRef } from "react"
import { play } from "../lib/sound.ts"
import { calm } from "../lib/stage.ts"

const ALL: [string, string, string, number][] = [
  ["AutoMod queue", "burst", "#ffd21f", -8], ["Polls and predictions", "ticket", "#0b090d", 5], ["7TV, BTTV and FFZ emotes", "blob", "#ff4c93", -4], ["Raids and shoutouts", "arrow", "#009e8f", 7],
  ["User cards", "square", "#ffe3bd", -11], ["7TV paints on names", "pill", "#4a1270", 4], ["Replies", "bubble", "#ffd21f", 9], ["Mention alerts", "burst", "#ff4c93", 12],
  ["Splits and tabs", "square", "#009e8f", 6], ["Works in OBS", "circle", "#0b090d", -9], ["Kick badges, all of them", "ticket", "#ffe3bd", -5], ["Unban requests", "pill", "#ffd21f", -3],
  ["Shield Mode", "shield", "#ff4c93", 8], ["Several accounts", "blob", "#ffe3bd", 5], ["Animated emotes", "circle", "#ffd21f", -12], ["Subs, gifts and Kicks", "bubble", "#4a1270", -6],
  ["Its own API, not IRC", "arrow", "#ffe3bd", -7], ["Translation on your Mac", "pill", "#009e8f", 10],
]
const LIGHT = new Set(["#ffd21f", "#ffe3bd", "#ff4c93"])

export function Stickers() {
  const box = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const el = box.current!, off: (() => void)[] = []
    let top = 1
    for (const s of el.querySelectorAll<HTMLElement>("li")) {
      let x = 0, y = 0, r = Number(s.dataset.r), vx = 0, vy = 0, hold: { px: number; py: number; ox: number } | null = null, raf = 0, last = 0
      let minX = -Infinity, maxX = Infinity, minY = -Infinity, maxY = Infinity
      const put = () => { s.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${hold ? 1.12 : 1})` }
      const glide = () => {
        x += vx; y += vy; r += vx * 0.25; vx *= 0.94; vy *= 0.94
        if ((x < minX && vx < 0) || (x > maxX && vx > 0)) { vx *= -0.8; play.bonk(0.6) }
        if ((y < minY && vy < 0) || (y > maxY && vy > 0)) { vy *= -0.8; play.bonk(0.6) }
        put(); raf = Math.hypot(vx, vy) > 0.2 ? requestAnimationFrame(glide) : 0
      }
      const down = (e: PointerEvent) => {
        cancelAnimationFrame(raf)
        const b = el.getBoundingClientRect(), q = s.getBoundingClientRect()
        minX = x + (b.left - q.left); maxX = x + (b.right - q.right); minY = y + (b.top - q.top); maxY = y + (b.bottom - q.bottom)
        hold = { px: e.clientX, py: e.clientY, ox: e.offsetX - s.offsetWidth / 2 }; vx = vy = 0; last = performance.now(); s.setPointerCapture(e.pointerId); s.style.zIndex = String(++top); s.dataset.up = ""; play.pop(3); put()
      }
      const move = (e: PointerEvent) => { if (!hold) return; const dx = e.clientX - hold.px, dy = e.clientY - hold.py, dt = Math.max(4, performance.now() - last); last = performance.now(); hold.px = e.clientX; hold.py = e.clientY; x += dx; y += dy; r += (dx * -dy * 0.004) + dx * 0.05; vx = vx * 0.5 + (dx / dt) * 8; vy = vy * 0.5 + (dy / dt) * 8; put() }
      const up = () => { if (!hold) return; hold = null; delete s.dataset.up; play.bonk(); if (calm()) put(); else glide() }
      s.addEventListener("pointerdown", down); s.addEventListener("pointermove", move); s.addEventListener("pointerup", up); s.addEventListener("pointercancel", up)
      off.push(() => { cancelAnimationFrame(raf); s.removeEventListener("pointerdown", down); s.removeEventListener("pointermove", move); s.removeEventListener("pointerup", up); s.removeEventListener("pointercancel", up) })
    }
    return () => { for (const f of off) f() }
  }, [])
  return (
    <section className="stickers">
      <h2>And it does<br />all of this</h2>
      <ul ref={box}>{ALL.map(([text, shape, c, r]) => <li key={text} data-r={r} data-shape={shape} style={{ "--c": c, "--t": LIGHT.has(c) ? "#0b090d" : "#fff4e2", transform: `rotate(${r}deg)` } as React.CSSProperties}><span>{text}</span></li>)}</ul>
    </section>
  )
}
