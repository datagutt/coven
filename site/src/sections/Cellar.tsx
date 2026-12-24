import { useMemo, useState } from "react"
import { Head } from "../lib/Cat.tsx"
import { D, K, P, Title, V } from "../lib/Ring.tsx"
import { rain } from "../lib/fx.ts"
import { find } from "../lib/secrets.ts"
import { play } from "../lib/sound.ts"

const WHO = ["moth_mom", "dreng", "Lena K", "pixelprest", "bakafisk", "tinfoiltom", "Olu", "sir_hops", "Marit", "gg_greta", "quietkid"]
const WHAT = ["what is the song name?", "pizza tonight or tacos?", "I still think about that jump", "the bridge level again, oh no", "who left the frog in the kitchen", "the song from yesterday was better", "raid incoming, hide the snacks", "is the bridge out or are you just bad", "my cat is asleep on the router", "chat, we need more pizza", "that frog deserves a raise", "new hat? good hat", "clip the frog please", "remember when the lights went out", "I fell asleep and woke up to a raid", "tacos won the poll", "you said one more game three games ago", "the router cat is back", "best song yet", "who bets on the frog", "can we name the bridge", "hat on or no deal", "goodnight chat, love you", "pizza has arrived, brb"]
const JARS = Array.from({ length: 90 }, (_, i) => ({ day: i + 1, who: WHO[(i * 7 + 3) % WHO.length], text: i === 12 ? "you shouldn’t have opened this one" : WHAT[(i * 13 + ((i * i) % 7)) % WHAT.length] }))
const spot = (i: number) => [40 + (i % 18) * 40, 84 + Math.floor(i / 18) * 74]
const ago = (n: number) => (n === 1 ? "Yesterday" : `${n} days ago`)
const LIQUID = ["#8a4fd0", "#009e8f", "#ff4c93", "#ff5a1f"]

export function Cellar() {
  const [word, setWord] = useState("frog"), [open, setOpen] = useState(0)
  const q = word.trim().toLowerCase(), hits = useMemo(() => (q ? JARS.filter((j) => j.day !== 13 && `${j.who} ${j.text}`.toLowerCase().includes(q)) : []), [q]), lit = new Set(hits.map((h) => h.day))
  const look = (day: number) => { setOpen(day); play.pop(day / 20); if (day === 13) { find("ghost"); rain([0], 13); play.hiss() } }
  const shown = open ? [JARS[open - 1]] : hits.slice(0, 4), at = spot((open || hits[0]?.day || 1) - 1)
  const mark = (t: string) => { const i = q && !open ? t.toLowerCase().indexOf(q) : -1; return i < 0 ? t : <>{t.slice(0, i)}<mark>{t.slice(i, i + q.length)}</mark>{t.slice(i + q.length)}</> }
  return (
    <section className="cellar">
      <div className="cellar-top">
        <Title say="It never forgets" lines={["It never", "forgets"]} w={560} rings={[P, K, D, V]} />
        <div className="words">
          <p>Every message is bottled for 90 days, or as long as you say. Search them all, from who said it to exactly what they said.</p>
          <label>What are you looking for?<input value={word} maxLength={24} autoComplete="off" onChange={(e) => { setWord(e.target.value); setOpen(0) }} /></label>
          <div className="row">{["pizza", "song", "bridge", "Olu"].map((w) => <button key={w} type="button" className="chip" onClick={() => { setWord(w); setOpen(0); play.pop(2) }}>{w}</button>)}</div>
        </div>
      </div>
      <svg className="shelves" viewBox="0 0 760 412" role="img" aria-label={`Shelves with 90 jars, one for each day. ${lit.size} of them glow.`}>
        {[0, 1, 2, 3, 4].map((r) => <path key={r} d={`M14 ${88 + r * 74}Q380 ${93 + r * 74} 746 ${88 + r * 74}`} stroke="#6b2fa0" strokeWidth="9" strokeLinecap="round" />)}
        {JARS.map((j, i) => {
          const [x, y] = spot(i), on = open ? open === j.day : lit.has(j.day)
          return <g key={i} transform={`translate(${x} ${y})`} className="jar" data-lit={on || undefined} onClick={() => look(j.day)}><title>{ago(j.day)}</title>
            <path d="M-15 -46H15V0H-15Z" fill="transparent" /><path d="M-13 -34Q-13 -38 -9 -38H9Q13 -38 13 -34V-4Q13 0 9 0H-9Q-13 0 -13 -4Z" fill="#1d1030" stroke="#c9a2ff" strokeWidth="2" /><path d={`M-10 ${-26 + ((i * 5) % 12)}q5 -4 10 0t10 0V-3H-10Z`} fill={on ? "#ffd21f" : LIQUID[(i * 7 + (i >> 2)) % 4]} /><path d="M-10 -46H10V-39H-10Z" fill={j.day === 13 ? "#ff5a1f" : "#c9a2ff"} />{j.day === 13 && <g data-pupils><circle cx="-4" cy="-14" r="2.2" fill={K} /><circle cx="4" cy="-14" r="2.2" fill={K} /></g>}</g>
        })}
        <g className="keeper" style={{ transform: `translate(${at[0]}px, ${at[1] - 66}px)` }}><g transform="scale(.5)"><Head /></g></g>
      </svg>
      <div className="found" role="status">
        <h3>{open ? ago(open) : q ? `${hits.length} jar${hits.length === 1 ? "" : "s"} with “${word.trim()}”` : "Type something, or tap a jar"}</h3>
        <ul>{shown.map((j) => <li key={j.day}><time>{ago(j.day)}</time><b>{mark(j.who)}</b> {mark(j.text)}</li>)}</ul>
      </div>
    </section>
  )
}
