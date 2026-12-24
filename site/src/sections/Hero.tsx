import { useEffect, useRef, useState, type FormEvent } from "react"
import { clamp, whileSeen } from "../lib/stage.ts"
import { find } from "../lib/secrets.ts"
import { rain } from "../lib/fx.ts"
import { Poster, divable, type Mood } from "./poster.ts"

// What the cat makes of its food. The first that fits counts.
const TASTES: [RegExp, string, Mood][] = [
  [/\b(dog|woof|bark|puppy)\b/i, "Excuse me?", "hiss"],
  [/tik ?tok/i, "Bleh. It won’t go down.", "spit"],
  [/\b(fish|tuna|salmon|shrimp|chicken|cheese)\b/i, "Yes. More of that.", "purr"],
  [/(good (cat|kitty|boy|girl)|pspsps|cute|love)/i, "I know.", "purr"],
  [/\bvet\b/i, "We don’t say that word here.", "hiss"],
  [/\braid/i, "Oh no. Oh yes.", "eat"],
  [/^(hi|hello|hey|hei)\b/i, "Hello. Got food?", "eat"],
]

export function Hero() {
  const track = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), sky = useRef<HTMLCanvasElement>(null), ink = useRef<HTMLCanvasElement>(null), chest = useRef<HTMLDivElement>(null), poster = useRef<Poster>(null)
  const [reply, setReply] = useState("")
  useEffect(() => {
    let over = false, stop = () => {}
    const hero = stage.current!, start = async () => {
      await Promise.race([document.fonts.load("400 200px Chango", "COVEN"), new Promise((r) => setTimeout(r, 2500))]).catch(() => {})
      if (over) return
      const p = (poster.current = new Poster(hero, sky.current!, ink.current!, chest.current!))
      p.onHat = () => { find("hat"); setReply("That was my good hat.") }
      p.onStare = () => { find("stare"); setReply("Fine. You win.") }
      p.fit()
      let fitTimer = 0
      const size = new ResizeObserver(() => { clearTimeout(fitTimer); fitTimer = window.setTimeout(() => p.fit(), 120) }); size.observe(hero)
      const seen = whileSeen(track.current!, (dt) => p.draw(dt))
      let lastDive = -1
      const scroll = () => {
        const r = track.current!.getBoundingClientRect(), long = r.height - hero.clientHeight
        const dive = divable() && long > 50 ? clamp(-r.top / long) : 0
        if (dive === lastDive) return
        lastDive = dive; p.dive = dive
        hero.style.setProperty("--gone", String(clamp(dive * 5)))
        hero.style.setProperty("--deep", String(clamp((dive - 0.72) * 5)))
        hero.toggleAttribute("data-dark", dive > 0.9)
      }
      const move = (e: PointerEvent) => p.move(e), leave = () => p.leave()
      scroll(); addEventListener("scroll", scroll, { passive: true }); hero.addEventListener("pointermove", move); hero.addEventListener("pointerleave", leave)
      const press = (e: PointerEvent) => { if (!(e.target as Element).closest("input,button,label,a")) p.press(e) }
      hero.addEventListener("pointerdown", press)
      stop = () => { clearTimeout(fitTimer); size.disconnect(); seen(); removeEventListener("scroll", scroll); hero.removeEventListener("pointermove", move); hero.removeEventListener("pointerleave", leave); hero.removeEventListener("pointerdown", press); p.stop() }
    }
    void start()
    return () => { over = true; stop() }
  }, [])
  useEffect(() => { if (!reply) return; const t = setTimeout(() => setReply(""), 3600); return () => clearTimeout(t) }, [reply])
  const feed = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const box = e.currentTarget.elements.namedItem("food") as HTMLInputElement, text = box.value.trim() || "meow", p = poster.current
    box.value = ""
    if (!p) return
    const taste = TASTES.find(([r]) => r.test(text))
    p.say(text)
    setTimeout(() => { if (taste) { setReply(taste[1]); if (taste[2] !== "spit") p.feel(taste[2]) } else setReply("Nom.") }, 1700)
    if (taste?.[2] === "spit") p.feel("spit")
    if (/\braid/i.test(text)) p.flood(60)
    if (/dog|woof|bark|puppy/i.test(text)) find("dog")
    if (/^meow$/i.test(text)) { find("meow"); rain([0], 40) }
  }
  return (
    <header className="hero" ref={track}>
      <div className="hero-stage" ref={stage}>
        <canvas ref={sky} aria-hidden="true" /><canvas ref={ink} aria-hidden="true" />
        <div className="inside" aria-hidden="true"><div className="stars" /><p>It’s quiet in here.</p></div>
        <h1 className="unseen">Coven</h1>
        <div className="chest" ref={chest}>
          <p className="tagline"><span aria-live="polite">{reply || "One cat reads all your chats."}</span><br />Twitch, Kick and YouTube, in a single stream that never sleeps.</p>
          <form onSubmit={feed}>
            <label><span className="unseen">Say something to the cat</span><input name="food" maxLength={28} autoComplete="off" placeholder="Say something to the cat" /></label>
            <button className="pill">Feed it</button>
            <a className="plain" href="#adopt">Get Coven</a>
          </form>
        </div>
        <a className="deeper" href="#night"><span>Scroll into its eyes</span><svg viewBox="0 0 28 30" aria-hidden="true"><path d="M4 4L14 13L24 4" /><path d="M4 16L14 25L24 16" /></svg></a>
      </div>
    </header>
  )
}
