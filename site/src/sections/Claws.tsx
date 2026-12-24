// A game: scratch out what doesn't belong. The three lengths are the app's own way to delete, time out and ban.
import { useEffect, useRef, useState } from "react"
import { Head } from "../lib/Cat.tsx"
import { burst } from "../lib/fx.ts"
import { play } from "../lib/sound.ts"
import { calm, clamp, pick, spot, whileSeen } from "../lib/stage.ts"

type Row = { id: number; name: string; text: string; bad: boolean; gone?: string }
const BAD = [["viewbot_4000", "CHEAP VIEWERS >> bigfollows dot biz"], ["xX_heckler_Xx", "you are bad at this game"], ["free_skins", "click here for FREE SKINS"], ["capslock_carl", "UNINSTALL UNINSTALL UNINSTALL"], ["cryptoknut", "I made 40k from my sofa, ask me how"], ["spoilerspeider", "the wizard dies at the end btw"], ["definitely_mod", "I am a mod, send me your password"], ["selfpromo_sven", "come watch MY stream instead"]]
const GOOD = [["quietkid", "first time here, love it"], ["moth_mom", "drink some water, chat"], ["pixelprest", "that was so clean"], ["gg_greta", "gg"], ["Olu", "hello from Lagos"], ["dreng", "run it back!"], ["Lena K", "what song is this?"], ["bakafisk", "clip that please"], ["Marit", "my dog says hi"]]
const ACTS = ["", "Deleted", "10 minutes", "Banned"], POINTS = [0, 1, 2, 3], LONG = 30
const reach = (f: number) => (f < 0.05 ? 0 : f < 0.3 ? 1 : f < 0.58 ? 2 : 3)
const TALL = 48
const verdict = (n: number) => (n < 0 ? "You banned your friends." : n < 15 ? "A kitten could do that. One did." : n < 40 ? "Sharp. Chat feels safer." : n < 65 ? "The cat is taking notes." : "The cat would like its job back.")

export function Claws() {
  const box = useRef<HTMLDivElement>(null), cut = useRef<HTMLCanvasElement>(null), rows = useRef(new Map<number, { el: HTMLElement | null; y: number }>())
  const [list, setList] = useState<Row[]>([]), [playing, setPlaying] = useState(false), [score, setScore] = useState(0), [left, setLeft] = useState(LONG), [best, setBest] = useState(0), [aim, setAim] = useState({ id: 0, n: 0 }), [say, setSay] = useState("Scratch out the trolls. Leave the friends.")
  const g = useRef({ playing: false, left: LONG, soon: 0, id: 0, list: [] as Row[], score: 0, speed: 34 }), slash = useRef<{ x: number; y: number; to: number; id: number; by: number } | null>(null), mouse = useRef<number | null>(null), scars = useRef<{ x: number; y: number; to: number; n: number; age: number }[]>([])
  useEffect(() => { try { setBest(Number(localStorage.getItem("coven-claws")) || 0) } catch { /* no best then */ } }, [])
  const put = (next: Row[]) => { g.current.list = next; setList(next) }
  const act = (id: number, n: number) => {
    const s = g.current, r = s.list.find((x) => x.id === id)
    if (!r || r.gone || !n) return
    play.scratch()
    put(s.list.map((x) => (x.id === id ? { ...x, gone: ACTS[n] } : x)))
    setTimeout(() => { rows.current.delete(id); put(g.current.list.filter((x) => x.id !== id)) }, 520)
    if (!s.playing) return
    s.score += r.bad ? POINTS[n] : -5; setScore(s.score)
    if (!r.bad) { play.buzz(); setSay(`Ouch. ${r.name} was a friend.`) } else setSay(`${ACTS[n]}: ${r.name}`)
  }
  const start = () => { const s = g.current; s.playing = true; s.left = LONG; s.score = 0; s.soon = 0; rows.current.clear(); put([]); setScore(0); setLeft(LONG); setPlaying(true); setSay("Go!"); play.meow() }
  useEffect(() => {
    const el = box.current!, canvas = cut.current!, pen = canvas.getContext("2d")!
    let W = 0, H = 0, dpr = 1, dirty = false
    const measure = () => {
      W = el.clientWidth; H = el.clientHeight; if (!W || !H) return
      dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    }
    const size = new ResizeObserver(measure); size.observe(el); measure()
    const seen = whileSeen(el, (dt) => {
      const s = g.current, step = dt || (calm() ? 0.9 : 0)
      // Everyone holds their breath while the claw is out.
      const speed = (s.playing ? 74 + (LONG - s.left) * 3.4 : 34), flow = slash.current ? 0.1 : 1
      s.speed = speed
      s.soon -= step * flow
      if (s.soon <= 0 && s.list.length < 14) {
        const bad = Math.random() < 0.52, [name, text] = pick(bad ? BAD : GOOD), id = ++s.id
        rows.current.set(id, { el: null, y: H + 4 }); put([...s.list, { id, name, text, bad }]); s.soon = 62 / speed + Math.random() * 0.25
      }
      for (const r of s.list) {
        const at = rows.current.get(r.id); if (!at) continue
        at.y -= speed * step * flow; if (at.el) at.el.style.transform = `translateY(${at.y}px)`
        if (at.y < -60 && !r.gone) { rows.current.delete(r.id); if (r.bad && s.playing) { s.score -= 1; setScore(s.score) } queueMicrotask(() => put(g.current.list.filter((x) => x.id !== r.id))) }
      }
      if (s.playing && step) {
        const was = Math.ceil(s.left); s.left -= step
        if (Math.ceil(s.left) !== was) setLeft(Math.max(0, Math.ceil(s.left)))
        if (s.left <= 0) {
          s.playing = false; setPlaying(false); setSay(verdict(s.score)); play.meow()
          setBest((b) => { const top = Math.max(b, s.score); try { localStorage.setItem("coven-claws", String(top)) } catch { /* not kept then */ } return top })
          if (s.score >= 15) { const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + 80, 90) }
        }
      }
      const l = slash.current, held = l && rows.current.get(l.id)
      if (l && held) l.y = held.y + TALL / 2
      if (!l && mouse.current !== null) take(nearest(mouse.current), 0)
      const hasDraw = scars.current.length > 0 || !!l
      if (hasDraw || dirty) {
        pen.setTransform(dpr, 0, 0, dpr, 0, 0)
        pen.clearRect(0, 0, W, H)
        const claw = (x: number, y: number, to: number, n: number, fade: number) => {
          for (let i = 0; i < n; i++) {
            const yy = y + (i - (n - 1) / 2) * 15, long = to - x, open = 6 * fade
            for (const [c, k] of [["#ffd21f", 1.9], ["#ff5a1f", 1.3], ["#0b090d", 0.75]] as const) { pen.fillStyle = c; pen.beginPath(); pen.moveTo(x, yy); pen.quadraticCurveTo(x + long * 0.5, yy - open * k, to, yy - 4); pen.quadraticCurveTo(x + long * 0.5, yy + open * k, x, yy); pen.fill() }
          }
        }
        for (const sc of scars.current) { sc.age += dt || 0.3; claw(sc.x, sc.y, sc.to, sc.n, clamp(1 - sc.age * 1.9)) }
        scars.current = scars.current.filter((sc) => sc.age < 0.52)
        if (l) claw(l.x, l.y, l.to, Math.max(1, reach(Math.abs(l.to - l.x) / W)), 1)
        dirty = hasDraw
      }
    })
    return () => { size.disconnect(); seen() }
  }, [])
  // Rows are quick and hands aren't, so a scratch takes the row that was nearest a moment ago.
  const nearest = (y: number) => {
    let id = 0, best = 56
    for (const r of g.current.list) { const at = rows.current.get(r.id), d = at && !r.gone ? Math.abs(at.y + TALL / 2 + (slash.current ? 0 : g.current.speed * 0.14) - y) : 99; if (d < best) { best = d; id = r.id } }
    return id
  }
  const take = (id: number, n: number) => setAim((a) => (a.id === id && a.n === n ? a : { id, n }))
  const down = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as Element).closest(".attract")) return
    const m = spot(box.current!, e), id = nearest(m.y), at = rows.current.get(id)
    slash.current = { x: m.x, y: at ? at.y + TALL / 2 : m.y, to: m.x, id, by: e.pointerId }; take(id, 0); e.currentTarget.setPointerCapture(e.pointerId)
  }
  const drag = (e: React.PointerEvent) => {
    const m = spot(box.current!, e), l = slash.current
    if (!l) { if (e.pointerType === "mouse") mouse.current = m.y; return }
    if (l.by !== e.pointerId) return
    if (!l.id) { l.id = nearest(m.y); l.y = m.y }
    l.to = m.x; take(l.id, reach(Math.abs(l.to - l.x) / box.current!.clientWidth))
  }
  const up = () => { const l = slash.current; slash.current = null; if (!l) return; const n = reach(Math.abs(l.to - l.x) / box.current!.clientWidth); take(0, 0); if (n) { scars.current.push({ x: l.x, y: l.y, to: l.to, n, age: 0 }); act(l.id, n) } }
  return (
    <section className="claws">
      <div className="cabinet">
        <div className="marquee"><h2>It has claws</h2></div>
        <div className="crt" ref={box} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={() => { slash.current = null; take(0, 0) }} onPointerLeave={() => { mouse.current = null; if (!slash.current) take(0, 0) }}>
          {list.map((r) => <button type="button" key={r.id} className="foe" data-gone={r.gone} data-aim={aim.id === r.id ? aim.n : undefined} ref={(el) => { const at = rows.current.get(r.id); if (at) { at.el = el; if (el) el.style.transform = `translateY(${at.y}px)` } }}
            onKeyDown={(e) => { if ("123".includes(e.key)) act(r.id, Number(e.key)) }} aria-label={`${r.name}: ${r.text}. Press 1 to delete, 2 for a timeout, 3 to ban.`}><b>{r.name}</b> {r.text}{(r.gone || (aim.id === r.id && aim.n > 0)) && <em>{r.gone ?? ["", "Delete", "10 minutes", "Ban"][aim.n]}</em>}</button>)}
          <canvas ref={cut} aria-hidden="true" />
          {!playing && <div className="attract"><svg viewBox="-66 -108 132 156" aria-hidden="true"><Head fur="#ff5a1f" /></svg><button type="button" onClick={start}>{score || best ? "Play again" : "Press to play"}</button></div>}
        </div>
        <div className="panel"><span>Score {score}</span><span role="status">{say}</span><span>{playing ? `Time ${left}` : `Best ${best}`}</span></div>
      </div>
      <div className="manual">
        <p>In the app it works the same way: drag a message to the right. A little deletes it, more gives a timeout, and holding it at the far end bans. It works on Twitch and Kick.</p>
        <ul><li><i style={{ width: "22%" }} />Short scratch: delete, 1 point</li><li><i style={{ width: "52%" }} />Longer: 10 minute timeout, 2 points</li><li><i style={{ width: "88%" }} />All the way: ban, 3 points</li><li>Scratching a friend: minus 5</li><li>Letting a troll slip by: minus 1</li></ul>
      </div>
    </section>
  )
}
