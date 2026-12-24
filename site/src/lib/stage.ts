// What every moving part shares: whether to move at all, and drawing only while on screen.
const reduced = typeof matchMedia !== "undefined" ? matchMedia("(prefers-reduced-motion: reduce)") : null
export const calm = () => !!reduced?.matches
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const pick = <T,>(all: readonly T[]) => all[Math.floor(Math.random() * all.length)]

/** Calls `draw` for each frame in which `el` is on screen. With reduced motion, once a second with no time passing. */
export function whileSeen(el: Element, draw: (dt: number) => void): () => void {
  let raf = 0, timer = 0, last = 0, seen = false, over = false
  const frame = (now: number) => {
    raf = 0
    if (over || !seen) return
    if (calm()) { draw(0); timer = window.setTimeout(() => { timer = 0; if (!over && seen && !raf) raf = requestAnimationFrame(frame) }, 1000); return }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; draw(dt)
    raf = requestAnimationFrame(frame)
  }
  const eye = new IntersectionObserver((all) => {
    seen = all[all.length - 1].isIntersecting; last = 0
    if (seen && !raf && !timer) raf = requestAnimationFrame(frame)
    else if (!seen) { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); timer = 0 }
  }, { rootMargin: "80px" })
  eye.observe(el)
  return () => { over = true; eye.disconnect(); cancelAnimationFrame(raf); clearTimeout(timer) }
}

/** Sizes a canvas to its box, in device pixels, and gives its pen in CSS pixels. */
export function sharpen(c: HTMLCanvasElement, most = 2): { g: CanvasRenderingContext2D; w: number; h: number } {
  const w = c.clientWidth, h = c.clientHeight, d = Math.min(most, devicePixelRatio || 1)
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d) }
  const g = c.getContext("2d")!
  g.setTransform(d, 0, 0, d, 0, 0)
  return { g, w, h }
}

/** Where a pointer is inside an element, whatever the page is doing to it. */
export function spot(el: HTMLElement, e: { clientX: number; clientY: number }) {
  const r = el.getBoundingClientRect()
  return { x: ((e.clientX - r.left) * el.offsetWidth) / r.width - el.clientLeft, y: ((e.clientY - r.top) * el.offsetHeight) / r.height - el.clientTop }
}
