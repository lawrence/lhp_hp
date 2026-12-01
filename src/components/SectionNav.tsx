import { ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { sections } from "@/content"
import type { Section } from "@/content/types"
import { cn } from "@/lib/utils"

type Props = {
  active: Section["id"]
  onSelect: (id: Section["id"]) => void
  /** "stack": full-width buttons in the identity column. "row": compact buttons in the phone bar. */
  layout: "stack" | "row"
  className?: string
}

/** Rounded outline buttons for the in-page sections; the one in view turns cyan. */
export function SectionNav({ active, onSelect, layout, className }: Props) {
  const stack = layout === "stack"
  return (
    <ol className={cn(stack ? "grid max-w-[260px] gap-2" : "flex gap-1.5", className)}>
      {sections.map((s) => (
        <li key={s.id}>
          <Button asChild variant="section" size={stack ? "section" : "section-compact"}>
            <a
              href={`#${s.id}`}
              aria-current={active === s.id ? "true" : undefined}
              onClick={() => onSelect(s.id)}
            >
              {s.label}
              {stack && (
                <ChevronRight
                  aria-hidden="true"
                  strokeWidth={2.5}
                  className="size-3.5 transition-transform duration-300 ease-out group-hover/button:translate-x-[3px]"
                />
              )}
            </a>
          </Button>
        </li>
      ))}
    </ol>
  )
}
