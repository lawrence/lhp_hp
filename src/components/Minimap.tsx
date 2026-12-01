import { useMemo } from "react"
import { cn } from "@/lib/utils"

const SYNTAX = ["#ff87d7", "#87ffff", "#afffd7", "#d7afff", "#afafd7", "#ffafd7", "rgb(255 255 255 / 0.55)"]

type Bar = { x: number; y: number; w: number; fill: string }

/**
 * An editor minimap in Vice syntax colours, standing in for a screenshot.
 * Illustrative only: bars are seeded noise, not the project's real source.
 */
function bars(seed: number): Bar[] {
  let s = seed || 1
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const out: Bar[] = []
  for (let y = 8; y < 76; y += 5) {
    if (rnd() < 0.14) continue
    let x = 10 + Math.floor(rnd() * 4) * 7
    const n = 1 + Math.floor(rnd() * 4)
    for (let k = 0; k < n && x < 118; k++) {
      const w = 5 + Math.floor(rnd() * 22)
      out.push({ x, y, w: Math.min(w, 122 - x), fill: SYNTAX[Math.floor(rnd() * SYNTAX.length)] })
      x += w + 3
    }
  }
  return out
}

export function Minimap({ seed, className }: { seed: number; className?: string }) {
  const data = useMemo(() => bars(seed), [seed])
  return (
    <svg viewBox="0 0 132 82" aria-hidden="true" className={cn("block", className)}>
      <rect x="0" y="22" width="132" height="22" fill="rgb(255 255 255 / 0.05)" />
      {data.map((b, i) => (
        <rect key={i} x={b.x} y={b.y} width={b.w} height="2.6" rx="1.3" fill={b.fill} opacity=".85" />
      ))}
    </svg>
  )
}
