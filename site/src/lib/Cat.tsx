import type { ReactNode } from "react"

export const INK = "#0b090d"
/** The cat's head, 116 wide around the middle of its eyes. `Watching` in App.tsx moves the pupils. */
export function Head({ fur = INK, eye = "#ffe9a8", hat = true, shut = false, children }: { fur?: string; eye?: string; hat?: boolean; shut?: boolean; children?: ReactNode }) {
  return <>
    <path d="M-56 0C-60 -20 -61 -40 -58 -54Q-57 -58 -53 -55L-24 -34H24L53 -55Q57 -58 58 -54C61 -40 60 -20 56 0C58 28 34 42 0 42C-34 42 -58 28 -56 0Z" fill={fur} />
    {shut ? <path d="M-36 0q13 9 26 0M10 0q13 9 26 0" fill="none" stroke={eye} strokeWidth="4" strokeLinecap="round" /> : <>
      <circle cx="-23" r="14" fill={eye} /><circle cx="23" r="14" fill={eye} />
      <g data-pupils><ellipse cx="-23" rx="4.8" ry="11" fill={INK} /><ellipse cx="23" rx="4.8" ry="11" fill={INK} /></g></>}
    <path d="M-6 16h12l-6 6z" fill="#ff5a1f" /><path d="M0 22q-1 8 -9 7M0 22q1 8 9 7" fill="none" stroke={eye} strokeWidth="2.5" strokeLinecap="round" />
    {hat && <Hat />}{children}
  </>
}
export const Hat = () => <>
  <path d="M-30 -36C-20 -58 -16 -82 0 -98C8 -106 20 -104 38 -92L18 -88C20 -68 26 -50 32 -38Z" fill="#6b2fa0" />
  <path d="M-26 -47Q2 -38 28 -49L32 -38Q2 -30 -30 -36Z" fill="#ffd21f" /><ellipse cy="-35" rx="54" ry="8" fill="#6b2fa0" transform="rotate(-4 0 -35)" />
</>
