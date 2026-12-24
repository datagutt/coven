// What the chatters on this page say. All of them are made up.
export type From = "twitch" | "kick" | "youtube"
export type Line = { id: number; from: From; name: string; text: string; note?: boolean }
export const COLOR: Record<From, string> = { twitch: "#c9a2ff", kick: "#7dff4f", youtube: "#ff7b7b" }
export const NAME: Record<From, string> = { twitch: "Twitch", kick: "Kick", youtube: "YouTube" }
/** The platforms' own marks, 24 by 24, as drawn by Simple Icons. */
export const MARK: Record<From, string> = {
  twitch: "M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z",
  kick: "M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z",
  youtube: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
}
export const TALK: readonly (readonly [From, string, string])[] = [
  ["twitch", "moth_mom", "he is going for it"], ["kick", "dreng", "no way"], ["youtube", "Lena K", "just got here, what happened?"],
  ["twitch", "pixelprest", "he said the thing again"], ["kick", "bakafisk", "CLIP IT"], ["twitch", "tinfoiltom", "song name?"],
  ["youtube", "Olu", "hello from Lagos"], ["kick", "sir_hops", "that jump was clean"], ["twitch", "moth_mom", "chat, drink some water"],
  ["youtube", "Marit", "my dog is watching this with me"], ["twitch", "gg_greta", "gg"], ["kick", "dreng", "run it back"],
  ["youtube", "Lena K", "okay I am caught up now"], ["twitch", "quietkid", "first time chatting, love the stream"], ["kick", "bakafisk", "welcome quietkid"],
  ["twitch", "pixelprest", "one more game?"], ["youtube", "Olu", "one more game!"], ["kick", "sir_hops", "ONE MORE GAME"],
]
let next = 0
export const line = (): Line => { const [from, name, text] = TALK[next % TALK.length]; return { id: next++, from, name, text } }
export const first = (n: number): Line[] => TALK.slice(0, n).map(([from, name, text], i) => ({ id: i - 1000, from, name, text }))
