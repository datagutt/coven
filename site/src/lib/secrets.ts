// The page hides a few things. What someone has found is kept in their browser and told to nobody.
import { useSyncExternalStore } from "react"
import { play } from "./sound.ts"

export const SECRETS = {
  hat: "Knock the hat right off",
  stare: "Win a staring contest",
  dog: "Say the wrong animal",
  meow: "Speak its language, anywhere",
  tail: "Pull the tail once too often",
  door: "Know the password",
  ghost: "Open the unlucky jar",
  poke: "Send the cat off the scale",
  konami: "Up, up, down, down…",
} as const
export type Secret = keyof typeof SECRETS

const KEY = "coven-secrets", none: readonly Secret[] = []
let found: readonly Secret[] = none, last: Secret | "" = ""
const tell = new Set<() => void>()
const listen = (f: () => void) => { tell.add(f); return () => { tell.delete(f) } }

export function loadSecrets() {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(v)) found = v.filter((x) => x in SECRETS) } catch { /* then none are found yet */ }
  for (const f of tell) f()
}
export function find(s: Secret) {
  if (found.includes(s)) return
  found = [...found, s]; last = s
  try { localStorage.setItem(KEY, JSON.stringify(found)) } catch { /* only for this visit then */ }
  play.ding()
  for (const f of tell) f()
  setTimeout(() => { if (last === s) { last = ""; for (const f of tell) f() } }, 4200)
}
export const useSecrets = () => useSyncExternalStore(listen, () => found, () => none)
export const useLatest = () => useSyncExternalStore(listen, () => last, () => "" as const)
