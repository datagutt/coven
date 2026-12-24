import { useEffect, useRef, useState } from "react"
import { play } from "../lib/sound.ts"
import { calm } from "../lib/stage.ts"
import { COLOR, first } from "../lib/talk.ts"

type Look = { name: string; ground: string; back: string; bar: string; ink: string; dim: string; hot: string; onHot: string; font: string; size: number; gap: number; round: number; edge: string; shadow: string; way: "lines" | "bubbles" | "cards"; head: string; names?: string[] }
const SANS = '"Familjen Grotesk", "Helvetica Neue", Arial, sans-serif', MONO = "ui-monospace, Menlo, Consolas, monospace"
const LOOKS: Look[] = [
  { name: "House cat", ground: "#ff8757", back: "#1c1b20", bar: "#0f0e11", ink: "#e9e6ee", dim: "#918c9b", hot: "#ff8757", onHot: "#1c1b20", font: '-apple-system, "Helvetica Neue", Arial, sans-serif', size: 15, gap: 5, round: 10, edge: "1px solid #333039", shadow: "0 30px 60px #7a2c0b88", way: "lines", head: "Chango" },
  { name: "Page 777", ground: "#0000c8", back: "#000", bar: "#c80000", ink: "#fff", dim: "#00ffff", hot: "#ffff00", onHot: "#000", font: '"Jersey 10", monospace', size: 23, gap: 1, round: 0, edge: "0", shadow: "none", way: "lines", head: "Jersey 10", names: ["#ffff00", "#00ff00", "#00ffff", "#ff00ff"] },
  { name: "Riso", ground: "#ff5fa2", back: "#ffe1ec", bar: "#ffe1ec", ink: "#1b2a9c", dim: "#6470c4", hot: "#1b2a9c", onHot: "#ffe1ec", font: SANS, size: 16, gap: 9, round: 18, edge: "3px solid #1b2a9c", shadow: "10px 10px 0 #1b2a9c", way: "bubbles", head: "Chango", names: ["#1b2a9c", "#c21257", "#1b2a9c", "#c21257"] },
  { name: "Office, 1995", ground: "#008080", back: "#fff", bar: "#c0c0c0", ink: "#000", dim: "#555", hot: "#000080", onHot: "#fff", font: 'Tahoma, Geneva, Verdana, sans-serif', size: 13, gap: 3, round: 0, edge: "2px outset #dfdfdf", shadow: "2px 2px 0 #000", way: "lines", head: "Familjen Grotesk", names: ["#000080", "#800000", "#006000", "#800080"] },
  { name: "Grimoire", ground: "#2c0f45", back: "#170824", bar: "#0e0417", ink: "#e8d6ff", dim: "#9b7fc0", hot: "#e6b34a", onHot: "#170824", font: '"Pirata One", serif', size: 21, gap: 7, round: 4, edge: "3px double #e6b34a", shadow: "0 0 60px #a14bff66", way: "cards", head: "Pirata One", names: ["#e6b34a", "#ff7bb0", "#8fe0c0", "#c9a2ff"] },
  { name: "Submarine", ground: "#04261d", back: "#021410", bar: "#021410", ink: "#4dffa6", dim: "#1f9a63", hot: "#4dffa6", onHot: "#021410", font: MONO, size: 14, gap: 3, round: 26, edge: "2px solid #1f9a63", shadow: "0 0 50px #4dffa633", way: "lines", head: "Familjen Grotesk", names: ["#b6ffda", "#4dffa6", "#d4ff5c", "#7dffd9"] },
  { name: "Bubblegum", ground: "#a5f0e2", back: "#fff6fb", bar: "#ff9ad5", ink: "#5a2350", dim: "#b073a2", hot: "#ff4fb6", onHot: "#fff", font: SANS, size: 16, gap: 10, round: 30, edge: "5px solid #fff", shadow: "0 16px 0 #57c9b4", way: "bubbles", head: "Chango", names: ["#c0268a", "#6c4bd8", "#0b7c6d", "#c2531a"] },
]
const some = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
/** A look nobody has worn before. Light on dark or dark on light, never in between. */
function conjure(): Look {
  const h = Math.random() * 360, far = h + some([90, 150, 180, 210]), dark = Math.random() < 0.6, font = some([[SANS, 16, "Chango"], [MONO, 14, "Familjen Grotesk"], ['"Jersey 10", monospace', 22, "Jersey 10"], ['"Pirata One", serif', 21, "Pirata One"]] as [string, number, string][]), a = (hue: number, s: number, l: number) => `hsl(${hue % 360} ${s}% ${l}%)`
  return { name: `${some(["Haunted", "Velvet", "Feral", "Midnight", "Soggy", "Electric", "Cursed", "Royal"])} ${some(["Toad", "Lemon", "Whisker", "Moth", "Pudding", "Broom", "Disco", "Potion"])}`, ground: a(far, 80, dark ? 58 : 45), back: dark ? a(h, 45, 9) : a(h, 90, 95), bar: dark ? a(h, 50, 6) : a(h, 70, 86), ink: dark ? a(h, 60, 92) : a(h, 70, 14), dim: dark ? a(h, 25, 66) : a(h, 30, 38), hot: dark ? a(far, 90, 66) : a(far, 80, 32), onHot: dark ? a(h, 60, 8) : "#fff", font: font[0], size: font[1], gap: some([2, 5, 9]), round: some([0, 6, 18, 30]), edge: `${some([1, 2, 4])}px ${some(["solid", "double", "dashed"])} ${dark ? a(far, 80, 60) : a(far, 80, 32)}`, shadow: some([`12px 12px 0 ${a(h, 60, dark ? 14 : 24)}`, "0 24px 60px #0006"]), way: some(["lines", "bubbles", "cards"]), head: font[2], names: [0, 90, 200, 290].map((d) => (dark ? a(h + d, 85, 74) : a(h + d, 75, 30))) }
}
const CHAT = first(13)

export function Wardrobe() {
  const [look, setLook] = useState(LOOKS[0]), [spun, setSpun] = useState(0), strip = useRef<HTMLDivElement>(null)
  const wear = (l: Look) => { setLook(l); setSpun((n) => n + 1); play.pop(Math.random() * 5) }
  // Until someone picks, it tries things on by itself.
  useEffect(() => {
    if (spun || calm() || !strip.current) return
    let i = 0, t = 0
    const eye = new IntersectionObserver((all) => {
      const seen = all[all.length - 1].isIntersecting
      clearInterval(t); t = 0
      if (seen) t = window.setInterval(() => setLook(LOOKS[++i % LOOKS.length]), 2600)
    })
    eye.observe(strip.current)
    return () => { eye.disconnect(); clearInterval(t) }
  }, [spun])
  const v = { "--ground": look.ground, "--back": look.back, "--bar": look.bar, "--ink": look.ink, "--dim": look.dim, "--hot": look.hot, "--onhot": look.onHot, "--font": look.font, "--size": `${look.size}px`, "--gap": `${look.gap}px`, "--round": `${look.round}px`, "--edge": look.edge, "--shadow": look.shadow, "--head": `"${look.head}"` } as React.CSSProperties
  const tint = (name: string, from: keyof typeof COLOR) => (look.names ? look.names[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % look.names.length] : COLOR[from])
  return (
    <section className="wardrobe" style={v}>
      <div className="fitting">
        <h2>Dress it<br />how you like</h2>
        <p>Colours, fonts, spacing, how messages are laid out, even a look for each channel. Make a theme, or take one from a friend.</p>
      </div>
      <div className="mirror" key={spun ? look.name : "auto"} data-way={look.way}>
        <div className="tabs"><b>friday stream</b><span>mods</span><span>+</span></div>
        <div className="panes">{[["moth_mom", CHAT.slice(0, 7)], ["dreng", CHAT.slice(6, 13)]].map(([title, all], i) => (
          <div className="pane" key={i}><header>{title as string}</header>{(all as typeof CHAT).map((l) => <p key={l.id}><b style={{ color: tint(l.name, l.from) }}>{l.name}</b> <span>{l.text}</span></p>)}<footer>Message {title as string}</footer></div>))}</div>
      </div>
      <div className="hangers" ref={strip} role="group" aria-label="Themes">
        {LOOKS.map((l) => <button key={l.name} type="button" aria-pressed={look.name === l.name} onClick={() => wear(l)} style={{ background: l.back, color: l.ink, fontFamily: l.font, border: l.edge, borderRadius: Math.min(16, l.round) }}><i style={{ background: l.hot }} />{l.name}</button>)}
        <button type="button" className="conjure" onClick={() => wear(conjure())}>Conjure one</button>
      </div>
      <p className="wearing" role={spun ? "status" : undefined}>Wearing: {look.name}</p>
    </section>
  )
}
