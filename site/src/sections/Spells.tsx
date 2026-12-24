import { useState } from "react"
import { burst, charm, rain } from "../lib/fx.ts"
import { play } from "../lib/sound.ts"

const SPELLS = [
  { name: "Raining Cats", word: "!rain", does: "When someone raids you, it rains cats.", cast: () => { rain([0, 1], 90); play.meow() } },
  { name: "Topsy Turvy", word: "!flip", does: "Chat pays, your screen turns over. Not for long.", cast: () => { charm("flip", 3600); play.zap() } },
  { name: "Disco Fever", word: "!disco", does: "Every new subscriber gets four seconds of this.", cast: () => { charm("disco", 4000); rain([3], 80); play.ding() } },
  { name: "The Shrinking", word: "!smol", does: "A timer for when things get too big.", cast: () => { charm("smol", 3000); play.pop(4) } },
  { name: "Fish Friday", word: "!fish", does: "Checks the calendar and pours out fish. It’s always Friday somewhere.", cast: () => { rain([2], 90); play.gulp() } },
  { name: "Wobble", word: "!wobble", does: "For the exact moment you lose the round.", cast: () => { charm("wobble", 2600); play.buzz() } },
]

export function Spells() {
  const [at, setAt] = useState(0), [turned, setTurned] = useState(0), s = SPELLS[at]
  const open = (i: number) => { setAt(i); setTurned((n) => n + 1); play.scratch() }
  return (
    <section className="spells">
      <div className="lectern">
        <p>Plugins teach Coven new tricks. They are small scripts in <a href="https://github.com/anomalyco/psychoscript">PsychoScript</a>, a dialect of JavaScript that is not entirely well. They run in a sandbox on your server, get only the rights you give them, and never see a login.</p>
        <p className="soon">These pages work on this one. <a href="https://github.com/datagutt/coven/blob/main/docs/plugins.md">Write your own.</a></p>
      </div>
      <div className="book">
        <div className="leaf index">
          <h2>It learns tricks</h2>
          <ol>{SPELLS.map((x, i) => <li key={x.name}><button type="button" aria-current={i === at || undefined} onClick={() => open(i)}><span>{x.name}</span><span>{["i", "ii", "iii", "iv", "v", "vi"][i]}</span></button></li>)}</ol>
        </div>
        <div className="leaf recipe" key={turned}>
          <svg viewBox="-110 -110 220 220" aria-hidden="true"><g className="wheel"><circle r="100" /><circle r="84" />{Array.from({ length: at + 5 }, (_, i) => { const n = at + 5, k = n % 2 ? 2 : 3, a = (j: number) => [84 * Math.sin((j * 6.2832) / n), -84 * Math.cos((j * 6.2832) / n)]; return <path key={i} d={`M${a(i)}L${a(i + k)}`} /> })}</g><path className="eye" d="M-46 0Q0 -44 46 0Q0 44 -46 0Z" /><circle r="13" className="dot" /></svg>
          <h3>{s.name}</h3><p>{s.does}</p>
          <button type="button" className="cast" onClick={(e) => { burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 26); s.cast() }}>Cast {s.word}</button>
        </div>
      </div>
    </section>
  )
}
