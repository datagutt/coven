import { useEffect, useRef, useState } from "react"
import { charm, rain, setSkyline } from "./lib/fx.ts"
import { D, Edge, K, O, P, V, Y } from "./lib/Ring.tsx"
import { find, loadSecrets, SECRETS, useLatest } from "./lib/secrets.ts"
import { play, setSound } from "./lib/sound.ts"
import { Adopt, Scale } from "./sections/Adopt.tsx"
import { Cellar } from "./sections/Cellar.tsx"
import { Claws } from "./sections/Claws.tsx"
import { Door } from "./sections/Door.tsx"
import { Hero } from "./sections/Hero.tsx"
import { Night } from "./sections/Night.tsx"
import { Rain } from "./sections/Rain.tsx"
import { Spells } from "./sections/Spells.tsx"
import { Stickers } from "./sections/Stickers.tsx"
import { Wardrobe } from "./sections/Wardrobe.tsx"

const KONAMI = "ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a"

/** What follows the visitor around: eyes, keys, the tab's name, and what falls from the sky. */
function Familiar() {
  const sky = useRef<HTMLCanvasElement>(null), latest = useLatest(), [loud, setLoud] = useState(false)
  useEffect(() => {
    loadSecrets(); setSkyline(sky.current)
    let eyeRaf = 0, ex = 0, ey = 0
    const flushEyes = () => {
      eyeRaf = 0
      const nodes = document.querySelectorAll<SVGGElement>("[data-pupils]")
      const updates: [SVGGElement, number, number][] = []
      for (const p of nodes) {
        const r = p.getBoundingClientRect()
        if (r.bottom < -50 || r.top > innerHeight + 50 || !r.width) continue
        const x = ex - r.left - r.width / 2, y = ey - r.top - r.height / 2, d = Math.max(60, Math.hypot(x, y))
        updates.push([p, (x / d) * 7, (y / d) * 4])
      }
      for (const [p, tx, ty] of updates) p.setAttribute("transform", `translate(${tx} ${ty})`)
    }
    const eyes = (e: PointerEvent) => { ex = e.clientX; ey = e.clientY; if (!eyeRaf) eyeRaf = requestAnimationFrame(flushEyes) }
    let typed = "", keys: string[] = []
    const key = (e: KeyboardEvent) => {
      keys = [...keys, e.key].slice(-10)
      if (keys.join(" ") === KONAMI) { find("konami"); charm("negative", 9000); rain([1], 80); play.meow() }
      if ((e.target as Element).closest?.("input,textarea") || e.key.length !== 1) return
      typed = (typed + e.key.toLowerCase()).slice(-8)
      if (typed.endsWith("meow")) { typed = ""; find("meow"); rain([0], 60); play.meow() }
    }
    // The cat keeps reading in a tab nobody looks at, too.
    const name = document.title; let unread = 0, t = 0
    const away = () => { clearInterval(t); if (document.hidden) { unread = 0; t = window.setInterval(() => { unread += Math.ceil(Math.random() * 3); document.title = `(${unread}) The cat is still reading` }, 1600) } else document.title = name }
    addEventListener("pointermove", eyes); addEventListener("keydown", key); document.addEventListener("visibilitychange", away)
    console.log("%cmeow", "font: 60px Chango, Impact; color: #ff5a1f; text-shadow: 3px 3px 0 #ffd21f, 6px 6px 0 #ff4c93")
    return () => { clearInterval(t); cancelAnimationFrame(eyeRaf); removeEventListener("pointermove", eyes); removeEventListener("keydown", key); document.removeEventListener("visibilitychange", away) }
  }, [])
  return <>
    <canvas className="falling" ref={sky} aria-hidden="true" />
    <button type="button" className="bell" aria-pressed={loud} onClick={() => { setSound(!loud); setLoud(!loud); play.meow() }}>{loud ? "Sound on" : "Sound off"}</button>
    <p className="whisper" role="status" data-on={latest || undefined}>{latest && <>Secret found: {SECRETS[latest]}</>}</p>
  </>
}

export function App() {
  return <>
    <div id="page">
    <Hero />
    <main>
      <Night />
      <Edge from={K} to="#ffd21f" bands={[P, O, K]} />
      <Rain />
      <Edge from={K} to="#009e8f" bands={[Y, P, O]} flip />
      <Claws />
      <Wardrobe />
      <Spells />
      <Edge from="#180a26" to="#ff4c93" bands={[D, Y, V]} />
      <Door />
      <Edge from="#ff4c93" to="#120820" bands={[Y, O, V]} flip />
      <Cellar />
      <Edge from="#120820" to="#ff5a1f" bands={[P, Y, K]} />
      <Stickers />
      <Scale />
      <Adopt />
    </main>
    </div>
    <Familiar />
  </>
}
