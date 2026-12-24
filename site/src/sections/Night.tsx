import { useEffect, useRef, useState } from "react"
import { Head } from "../lib/Cat.tsx"
import { D, K, O, Title, Y } from "../lib/Ring.tsx"
import { shake } from "../lib/fx.ts"
import { find } from "../lib/secrets.ts"
import { play } from "../lib/sound.ts"
import { clamp, sharpen, whileSeen } from "../lib/stage.ts"
import { growTail } from "../lib/tail.ts"
import { COLOR, first, line, type Line } from "../lib/talk.ts"

const START = 23 * 60 + 41, END = 31 * 60 + 12
const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m) % 60).padStart(2, "0")}`

/** A moon or sun of dots, bigger where there is more light. */
function halftone(c: HTMLCanvasElement, color: string, light: (x: number, y: number) => number, pitch: number) {
  const { g, w, h } = sharpen(c)
  g.clearRect(0, 0, w, h); g.fillStyle = color; g.beginPath()
  for (let i = -1, y = 0; y < h + pitch; y += pitch * 0.86, i++) for (let x = (i % 2) * pitch * 0.5; x < w + pitch; x += pitch) {
    const v = light((x / w) * 2 - 1, (y / h) * 2 - 1)
    if (v > 0.03) { const r = Math.min(1, v) * pitch * 0.62; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7) }
  }
  g.fill()
}

// Houses along the bottom, with the windows that are lit. The server's is the last to go dark, which it never does.
const HOUSES = [[0, 210, 90], [205, 170, 130], [370, 240, 70], [604, 150, 150], [748, 230, 104], [972, 160, 168], [1126, 200, 84], [1320, 190, 126]]
const LIGHTS = HOUSES.flatMap(([x, w, h], i) => [0, 1, 2].map((k) => ({ x: x + 26 + k * ((w - 60) / 2.4), y: 260 - h + 34 + ((i + k) % 2) * 26, off: START + 20 + ((i * 53 + k * 97) % 260), mine: i === 3 && k === 1 }))).filter((l, i) => l.mine || i % 3 !== 2)

export function Night() {
  const box = useRef<HTMLElement>(null), rope = useRef<HTMLCanvasElement>(null), plug = useRef<HTMLButtonElement>(null), win = useRef<HTMLDivElement>(null), moon = useRef<HTMLCanvasElement>(null), sun = useRef<HTMLCanvasElement>(null)
  const [on, setOn] = useState(true), [lines, setLines] = useState<Line[]>(() => first(9)), [waiting, setWaiting] = useState(0), [minute, setMinute] = useState(START)
  const now = useRef({ on: true, waiting: 0, minute: START, late: [] as Line[], pulls: 0 }), tail = useRef<ReturnType<typeof growTail>>(null)
  const plugged = (v: boolean) => {
    const n = now.current
    if (v === n.on) return
    n.on = v; setOn(v); play[v ? "ding" : "zap"]()
    if (v) {
      const last = Array.from({ length: Math.min(8, n.waiting) }, line)
      n.late = [{ id: -5000 - n.pulls, from: "twitch", name: "", text: `Good ${n.minute > 29 * 60 ? "morning" : "to see you"}. Caught up on ${n.waiting} message${n.waiting === 1 ? "" : "s"}.`, note: true }, ...last]
      n.waiting = 0; setWaiting(0)
    } else {
      n.pulls++; tail.current?.flick()
      if (n.minute >= END) { n.minute = START; setMinute(START) }
      if (n.pulls === 5) { find("tail"); shake() } else if (n.pulls > 1) play.meow()
    }
    tail.current?.settle()
  }
  useEffect(() => {
    const t = (tail.current = growTail({ box: box.current!, canvas: rope.current!, plug: plug.current!, win: win.current!, on: () => now.current.on, set: plugged }))
    const light = () => {
      halftone(moon.current!, "#ffe3bd", (x, y) => { const r = Math.hypot(x, y); return r > 0.96 ? 0 : clamp(0.95 - Math.hypot(x + 0.42, y + 0.3) * 0.62) }, 9)
      halftone(sun.current!, "#ffd21f", (x, y) => { const r = Math.hypot(x, y); return r > 0.98 ? 0 : r < 0.62 ? 1 : 1 - (r - 0.62) * 2.2 }, 12)
    }
    light()
    let soon = 0.6, tick = 0
    const seen = whileSeen(box.current!, (dt) => {
      const n = now.current
      soon -= dt || 1; tick += dt || 1
      if (n.on) { if (soon <= 0) { const l = n.late.shift() ?? line(); setLines((s) => [...s, l].slice(-22)); soon = n.late.length ? 0.07 : 0.5 + Math.random() * 1.1 } return }
      if (n.minute < END) n.minute = Math.min(END, n.minute + (dt || 1) * 46)
      if (tick > 0.08) {
        tick = 0
        const add = n.minute < END ? Math.floor(Math.random() * 5) : Math.random() < 0.06 ? 1 : 0
        if (add) { n.waiting += add; setWaiting(n.waiting) }
        setMinute((m) => (m === n.minute ? m : n.minute))
      }
    })
    return () => { t.stop(); seen() }
  }, [])
  const through = (minute - START) / (END - START), dawn = clamp((through - 0.7) / 0.3)
  return (
    <section className="night" id="night" ref={box} style={{ "--dawn": dawn, "--through": through } as React.CSSProperties}>
      <div className="dawn" aria-hidden="true" /><div className="stars" aria-hidden="true" />
      <canvas className="sun" ref={sun} aria-hidden="true" /><canvas className="moon" ref={moon} aria-hidden="true" />
      <svg className="town" viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        {HOUSES.map(([x, w, h], i) => <path key={i} d={`M${x} 262V${262 - h}L${x + w * (0.3 + (i % 3) * 0.16)} ${262 - h - 58 - (i % 2) * 24}L${x + w} ${262 - h + 12}V262Z`} fill={i % 2 ? "#0b090d" : "#150f1c"} />)}
        {LIGHTS.map((l, i) => l.mine
          ? <g key={i} transform={`translate(${l.x} ${l.y})`}><path d="M-6 -6H52V48H-6Z" fill="#ffd21f" /><g transform="translate(23 32) scale(.34)"><Head hat={false} /></g></g>
          : <path key={i} d={`M${l.x} ${l.y}h20v26h-20z`} fill="#ffd21f" opacity={minute < l.off ? 0.85 : 0.07} />)}
      </svg>
      <div className="cols">
        <div className="words">
          <Title say="It stays up all night" lines={["It stays up", "all night"]} w={740} rings={[Y, O, K, D]} />
          <p>Coven runs on a server of yours. Shut your laptop and the cat reads on. Open it again and everything you missed is there, in order.</p>
          <div className="row">
            <button type="button" className="pill yellow" onClick={() => plugged(!on)}>{on ? "Pull its tail" : "Plug it back in"}</button>
            <span className="count" role="status">{on ? "Reading along" : `The cat has ${waiting} for you`}</span>
          </div>
        </div>
        <div className="mac">
          <div className="screen" ref={win} data-off={!on || undefined}>
            <div className="screen-top"><b>Your Mac</b><span>{on ? "Connected" : "Asleep"}</span><time>{clock(minute)}</time></div>
            <div className="chat">{lines.map((l) => l.note ? <p key={l.id} className="note">{l.text}</p> : <p key={l.id}><b style={{ color: COLOR[l.from] }}>{l.name}</b> {l.text}</p>)}</div>
          </div>
        </div>
      </div>
      <canvas className="rope" ref={rope} aria-hidden="true" />
      <button type="button" className="plug" ref={plug} aria-label={on ? "Pull its tail" : "Plug it back in"} onClick={(e) => { if (e.detail === 0) plugged(!on) }} />
    </section>
  )
}
