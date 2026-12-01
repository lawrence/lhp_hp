import type { ReactNode } from "react"

/** Résumé-style section head: the lowercase word in Vice's heading ice, then a rule to the edge. */
export function SectionHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="section-head mb-6 flex items-center gap-4 text-2xl font-bold tracking-[-0.02em] text-vice-ice">
      {children}
    </h2>
  )
}
