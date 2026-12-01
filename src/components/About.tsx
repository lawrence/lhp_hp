import { about } from "@/content"
import type { Segment } from "@/content/types"

function Run({ seg }: { seg: Segment }) {
  if (typeof seg === "string") return <>{seg}</>
  if ("strong" in seg) return <strong className="font-semibold text-foreground">{seg.strong}</strong>
  return (
    <a
      href={seg.href}
      target="_blank"
      rel="noopener"
      className="font-semibold text-foreground underline decoration-vice-magenta decoration-[1.5px] underline-offset-4 transition-colors hover:text-vice-cyan"
    >
      {seg.link}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

export function About() {
  return (
    <div className="grid max-w-[62ch] gap-4">
      {about.map((para, i) => (
        <p key={i}>
          {para.map((seg, j) => (
            <Run key={j} seg={seg} />
          ))}
        </p>
      ))}
    </div>
  )
}
