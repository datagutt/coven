import { useEffect, useRef, useState } from "react"
import { Head } from "../lib/Cat.tsx"
import { D, K, O, P, Ring, V, Y } from "../lib/Ring.tsx"
import { rain } from "../lib/fx.ts"
import { find, SECRETS, useSecrets, type Secret } from "../lib/secrets.ts"
import { play } from "../lib/sound.ts"
import { whileSeen } from "../lib/stage.ts"

/** The cat on a kitchen scale. Poke it. */
export function Scale() {
  const box = useRef<HTMLElement>(null), cat = useRef<SVGGElement>(null), hand = useRef<SVGGElement>(null), tray = useRef<SVGGElement>(null), s = useRef({ y: 0, v: 0, a: -41, w: 0, pokes: 0, off: 0, x: 0, still: true })
  useEffect(() => whileSeen(box.current!, (dt) => {
    const n = s.current
    if (dt) {
      if (n.still) return
      if (n.y < 0 || n.v < 0) { n.v += 1500 * dt; n.y += n.v * dt; if (n.off) { n.x += 360 * dt; if (n.y > 700) { n.off = 0; n.x = 0; n.y = -620; n.v = 0 } } else if (n.y >= 0) { n.w += n.v * 0.012; n.y = 0; n.v = 0; play.bonk(2) } }
      const goal = n.y < -4 || n.off ? -118 : -41; n.w += ((goal - n.a) * 60 - n.w * 5) * dt; n.a += n.w * dt * 1.6
      if (n.y === 0 && n.v === 0 && !n.off && Math.abs(n.w) < 0.05 && Math.abs(n.a - -41) < 0.05) { n.a = -41; n.w = 0; n.still = true }
    } else {
      if (n.still) return
      n.a = -41; n.still = true
    }
    cat.current!.setAttribute("transform", `translate(${n.x} ${n.y}) rotate(${n.x * 0.5})`); hand.current!.setAttribute("transform", `rotate(${n.a})`); tray.current!.setAttribute("transform", `translate(0 ${n.y < -4 || n.off ? -7 : Math.max(-3, Math.min(5, n.w * 0.02))})`)
  }), [])
  const poke = () => { const n = s.current; if (n.off) return; n.still = false; n.pokes++; play.meow(); n.v = -420 - Math.random() * 160; if (n.pokes >= 6) { n.pokes = 0; n.off = 1; n.v = -760; find("poke") } n.y -= 1 }
  return (
    <section className="scale" ref={box}>
      <div className="cols">
        <button type="button" className="weigh" onClick={poke} aria-label="Poke the cat">
          <svg viewBox="0 0 520 560" aria-hidden="true">
            <path d="M120 330H400L440 540H80Z" fill="#ff5a1f" stroke={K} strokeWidth="10" strokeLinejoin="round" /><circle cx="260" cy="438" r="82" fill="#ffe3bd" stroke={K} strokeWidth="9" />
            {Array.from({ length: 13 }, (_, i) => <path key={i} d="M0 -72V-58" stroke={K} strokeWidth={i % 3 ? 3 : 7} transform={`translate(260 438) rotate(${-120 + i * 20})`} />)}
            <g transform="translate(260 438)"><g ref={hand} transform="rotate(-41)"><path d="M-5 12L0 -62L5 12Z" fill={P} stroke={K} strokeWidth="3" /></g><circle r="9" fill={K} /></g>
            <g ref={tray}><path d="M236 292H284V334H236Z" fill={K} /><path d="M70 270H450Q436 304 400 304H120Q84 304 70 270Z" fill={Y} stroke={K} strokeWidth="9" strokeLinejoin="round" /></g>
            <g ref={cat}><g transform="translate(260 120) scale(1.02)"><path d="M-40 26C-66 70 -88 118 -84 146H84C88 118 66 70 40 26Z" fill={K} /><path d="M80 138Q150 150 142 96T176 60" fill="none" stroke={K} strokeWidth="20" strokeLinecap="round" /><Head /></g></g>
          </svg>
        </button>
        <div className="words">
          <h2>It weighs 38 megabytes</h2>
          <p>That is all the memory the server took with 19 channels open on Twitch, Kick and YouTube. It used less than 2% of one processor core. The cheapest server you can rent is plenty, and so is that old box in the cupboard.</p>
          <p>Coven is written in <a href="https://github.com/anomalyco/blood">Blood</a>, from the first byte to the last whisker.</p>
        </div>
      </div>
    </section>
  )
}

type OS = "windows" | "mac" | "linux" | "android"
const VERSION = process.env.COVEN_VERSION ?? "0.1.0"
const RELEASES = "https://github.com/datagutt/coven/releases/latest"
const DL = (file: string) => `${RELEASES}/download/${file}`
const BUILDS: Record<OS, { label: string; file: string; note: string }> = {
  windows: { label: "Windows", file: `Coven-${VERSION}-windows-setup.exe`, note: "Windows 10 or 11 (64-bit)" },
  mac: { label: "Mac", file: `Coven-${VERSION}-mac.dmg`, note: "Apple silicon (M1 or newer)" },
  linux: { label: "Linux", file: `coven_${VERSION}_amd64.deb`, note: "Ubuntu / Debian (.deb, 64-bit)" },
  android: { label: "Android", file: `Coven-${VERSION}-android.apk`, note: "Android 9 or later (64-bit ARM)" },
}
function guessOS(): OS {
  if (typeof navigator === "undefined") return "windows"
  const ua = `${navigator.platform ?? ""} ${navigator.userAgent ?? ""}`.toLowerCase()
  if (ua.includes("android")) return "android"
  if (ua.includes("mac")) return "mac"
  if (ua.includes("linux")) return "linux"
  return "windows"
}

export function Adopt() {
  const found = useSecrets(), [os, setOs] = useState<OS>("windows"), [copied, setCopied] = useState(false)
  const all = Object.keys(SECRETS) as Secret[], build = BUILDS[os]
  const run = "git clone https://github.com/datagutt/coven && cd coven && COVEN_HOST=chat.example.com docker compose up -d --build"
  useEffect(() => { setOs(guessOS()) }, [])
  const copy = async () => { try { await navigator.clipboard.writeText(run); setCopied(true); play.ding(); setTimeout(() => setCopied(false), 1800) } catch { /* it can be selected by hand */ } }
  return (
    <section className="adopt" id="adopt">
      <h2><span className="unseen">Adopt the cat</span><Ring lines={["Adopt", "the cat"]} w={500} middle rings={[Y, K, O, P, K, D, Y, K, V, O, K, P, D, K]} count={56} step={15} grow={1.04} /></h2>
      <div className="papers">
        <p className="waiting"><b>It bites.</b> The cat is still learning its manners. This is an early version, so expect a scratch now and then.</p>
        <div className="pickup">
          <div className="pickup-row">
            <a className="pill yellow" href={DL(build.file)} onClick={() => play.pop(3)}>Download for {build.label}</a>
            <label className="os-pick">
              <span className="unseen">Choose your computer or phone</span>
              <select value={os} onChange={(e) => { setOs(e.target.value as OS); play.pop(1) }}>
                <option value="windows">Windows</option>
                <option value="mac">Mac (Apple silicon)</option>
                <option value="linux">Linux</option>
                <option value="android">Android</option>
              </select>
            </label>
          </div>
          <p className="pickup-meta">
            <span>{build.note}</span>
            <a href={RELEASES}>All downloads &amp; source on GitHub</a>
          </p>
        </div>
        <ol>
          {os === "windows" && (
            <li>
              <b>Open the installer.</b> Windows will show a blue warning because Coven isn’t signed yet. Press <i>More info</i>, then <i>Run anyway</i>, and follow the installer.
            </li>
          )}
          {os === "mac" && (
            <li>
              <b>Allow it once.</b> Drag Coven into <i>Applications</i> and open it. When macOS says it can’t verify the app, press <i>Done</i> (not <i>Move to Bin</i>). Then open <i>System Settings → Privacy &amp; Security</i>, scroll down to Coven, press <i>Open Anyway</i>, and open Coven again.
            </li>
          )}
          {os === "linux" && (
            <li>
              <b>Install the package.</b> Open the <code>.deb</code> file, or run <code>sudo apt install ./{build.file}</code>. On another distro or ARM64, grab the <code>.tar.gz</code> from <a href={RELEASES}>GitHub</a>.
            </li>
          )}
          {os === "android" ? (
            <>
              <li><b>Give it a home first.</b> The phone app is new and can’t read chats by itself. It needs Coven on a computer or server that the phone can reach, and that is where you add channels.</li>
              <li><b>Install it.</b> Open the <code>.apk</code> file. Android asks whether your browser may install apps: allow it, and go back.</li>
              <li><b>Introduce them.</b> In Coven on your computer, open Settings, <i>Devices</i>, and press <i>Add a device</i>. Scan the code with the phone’s camera and press <i>Open in Coven</i>.</li>
            </>
          ) : (
            <>
              <li><b>Let it live with you.</b> Open Coven and press <i>Use this computer</i>. It keeps reading in the background even when you close the window.</li>
              <li><b>Add your channels.</b> Type a Twitch name, or paste a Kick or YouTube link. The cat takes it from there.</li>
            </>
          )}
        </ol>
        <details className="selfhost">
          <summary>Tech-savvy? Run a 24/7 server with Docker or build from GitHub</summary>
          <p>The cat can also live on a server that never sleeps, for all your devices and friends. With Docker:</p>
          <div className="run"><code>{run}</code><button type="button" onClick={copy}>{copied ? "Copied" : "Copy"}</button></div>
          <p className="fine">See the <a href="https://github.com/datagutt/coven">GitHub repository</a> for server settings, portable zips, ARM64 builds, and building from source.</p>
        </details>
        <p className="fine">It is free, and the code is MIT licensed. The cat itself is not: forks need a pet of their own. TikTok won’t let the cat in. Neither will Macs with Intel inside.</p>
        <p className="fine">Twitch, Kick and YouTube belong to their owners, who have nothing to do with the cat.</p>
      </div>
      <details className="secrets">
        <summary>{found.length === all.length ? "You found every secret. The cat respects you." : `This page has ${all.length} secrets. You found ${found.length}.`}</summary>
        <ul>{all.map((s) => <li key={s} data-found={found.includes(s) || undefined}>{SECRETS[s]}</li>)}</ul>
        {found.length === all.length && <button type="button" className="pill" onClick={() => { rain([0, 1, 2, 3], 220); play.meow() }}>Release everything</button>}
      </details>
    </section>
  )
}
