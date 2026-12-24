import { INK } from "./Cat.tsx"

export const O = "#ff5a1f", P = "#ff4c93", Y = "#ffd21f", K = INK, D = "#009e8f", C = "#ffe3bd", V = "#4a1270"

type Props = { lines: string[]; w: number; rings?: string[]; step?: number; grow?: number; count?: number; middle?: boolean; size?: number; fill?: string; font?: string; className?: string }
/** Lettering with bands echoing out from it, like the poster's. `count` repeats the bands until they fill the place. */
export function Ring({ lines, w, rings = [Y, O, K, D], step = 12, grow = 1, count = rings.length, middle, size = 100, fill = K, font = "Chango", className }: Props) {
  let sum = 0
  const bands = Array.from({ length: count }, (_, i) => ({ c: rings[i % rings.length], w: Math.round((sum += step * grow ** i)) })).reverse()
  const text = lines.map((l, i) => <text key={i} x={middle ? w / 2 : 0} y={size * 0.88 + i * size * 1.03}>{l}</text>)
  return (
    <svg className={className} viewBox={`0 0 ${w} ${Math.round(size * (lines.length * 1.03 + 0.08))}`} aria-hidden="true" overflow="visible">
      <g fontFamily={`${font}, Impact, sans-serif`} fontSize={size} textAnchor={middle ? "middle" : "start"} strokeLinejoin="round">
        {bands.map((b, i) => <g key={i} fill={b.c} stroke={b.c} strokeWidth={b.w}>{text}</g>)}
        <g fill={fill}>{text}</g>
      </g>
    </svg>
  )
}
export function Title({ say, id, ...ring }: Props & { say: string; id?: string }) {
  return <h2 className="title" id={id}><span className="unseen">{say}</span><Ring {...ring} /></h2>
}
/** The seam between two sections: bands in a wave. */
export function Edge({ from, to, bands = [O, P, Y], flip = false }: { from: string; to: string; bands?: string[]; flip?: boolean }) {
  const d = "M-20 60C160 0 300 130 520 80S900 10 1080 70S1340 130 1460 50"
  return (
    <svg className="edge" viewBox="0 0 1440 150" preserveAspectRatio="none" aria-hidden="true" style={{ background: from, transform: flip ? "scaleX(-1)" : undefined }}>
      <path d={`${d}V170H-20Z`} fill={to} />
      {bands.map((c, i) => <path key={i} d={d} fill="none" stroke={c} strokeWidth={(bands.length - i) * 16} />)}
      <path d={`${d}V170H-20Z`} fill={to} transform="translate(0 8)" />
    </svg>
  )
}
