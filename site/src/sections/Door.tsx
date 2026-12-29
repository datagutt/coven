import { useRef, useState, type FormEvent } from "react"
import { Head } from "../lib/Cat.tsx"
import { D, K, O, P, Ring, Title, V, Y } from "../lib/Ring.tsx"
import { burst, rain } from "../lib/fx.ts"
import { find } from "../lib/secrets.ts"
import { play } from "../lib/sound.ts"

type Step = "shut" | "asked" | "open" | "no"
export function Door() {
  const [step, setStep] = useState<Step>("shut"), [name, setName] = useState(""), door = useRef<HTMLButtonElement>(null)
  const guest = name.trim() || "Nobody"
  const knock = () => { if (step === "open") { setStep("shut"); setName(""); play.bonk(2); return } play.knock(); setTimeout(() => { setStep("asked"); play.creak() }, 520) }
  const enter = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const v = String(new FormData(e.currentTarget).get("guest") ?? "").trim()
    if (!v) return
    setName(v); setStep("open"); play.creak()
    if (/^meow$/i.test(v)) { find("door"); rain([0, 2], 60) }
    const r = door.current!.getBoundingClientRect(); setTimeout(() => burst(r.left + r.width / 2, r.top + r.height / 2, 50), 420)
  }
  const says = { shut: "Members only.", asked: "Who sent you?", open: `In you go, ${guest}.`, no: "Then no." }[step]
  return (
    <section className="door">
      <div className="cols">
        <div className="words">
          <Title say="It only lets in friends" lines={["It only lets", "in friends"]} w={740} rings={[P, K, Y, V]} />
          <p>No sign-ups and no passwords. You let people in by their Twitch or Kick name, or send a link that works once. Everyone’s logins stay on your server, so no company in the middle holds the keys.</p>
          <form onSubmit={enter} data-step={step}>
            {step === "shut" && <button type="button" className="pill dark" onClick={knock}>Knock</button>}
            {step === "asked" && <><label>Your name<input name="guest" maxLength={12} autoComplete="off" autoFocus placeholder="Or the password" /></label><button className="pill dark">Show your invite</button><button type="button" className="plain" onClick={() => { setStep("no"); play.hiss(); setTimeout(() => setStep((s) => (s === "no" ? "shut" : s)), 2200) }}>I don’t have one</button></>}
            {step === "open" && <button type="button" className="pill dark" onClick={knock}>Shut the door</button>}
          </form>
        </div>
        <div className="porch" data-step={step}>
          <div className="lamp" aria-hidden="true" />
          <div className="frame">
            <div className="party" aria-hidden="true"><Ring lines={[guest]} w={300} middle size={Math.min(64, 420 / Math.max(5, guest.length))} rings={[Y, D, K, O, V, P, Y, K, D, O, K, P]} count={34} step={15} grow={1.03} /></div>
            <button type="button" className="slab" ref={door} onClick={knock} aria-label={step === "open" ? "Shut the door" : "Knock on the door"}>
              <span className="hatch"><svg viewBox="-40 -14 80 28" aria-hidden="true"><circle cx="-16" r="10" fill="#ffe9a8" /><circle cx="16" r="10" fill="#ffe9a8" /><g data-pupils><ellipse cx="-16" rx="3.5" ry="8" fill={K} /><ellipse cx="16" rx="3.5" ry="8" fill={K} /></g></svg></span><span className="knob" />
            </button>
          </div>
          <p className="says" role="status">{says}</p>
          <svg className="bouncer" viewBox="-70 -110 140 270" aria-hidden="true"><path d="M-34 30C-46 70 -56 120 -50 158H50C56 120 46 70 34 30Z" fill={K} /><path d="M-36 58L0 74L36 58L33 38L0 54L-33 38Z" fill={O} /><Head shut={step === "open"} /></svg>
        </div>
      </div>
    </section>
  )
}
