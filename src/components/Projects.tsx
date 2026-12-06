import type { PointerEvent } from "react"
import { ArrowUpRight, ChevronRight } from "lucide-react"
import { Minimap } from "@/components/Minimap"
import { TechPills } from "@/components/TechPills"
import { projects } from "@/content"
import type { Project } from "@/content/types"
import { cn } from "@/lib/utils"

/** Shared frame for a project thumbnail, screenshot or minimap. */
const thumbFrame =
  "mt-1 aspect-[132/82] w-[72px] max-w-full self-start rounded-md border-[1.5px] border-[#3e3e3e] bg-[#292929] sm:mt-0 sm:w-[132px] sm:rounded-lg lg:group-hover:border-edge"

/** Projects as rows with a minimap thumbnail on the left; hovering lights the card where the pointer sits. */
export function Projects() {
  return (
    <ol className="grid gap-9">
      {projects.map((p) => (
        <ProjectRow key={p.id} project={p} />
      ))}
    </ol>
  )
}

// The plate sits 20px left and 16px above the row on desktop, so offset the glow centre to match.
function trackGlow(e: PointerEvent<HTMLLIElement>) {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty("--gx", `${e.clientX - r.left + 20}px`)
  e.currentTarget.style.setProperty("--gy", `${e.clientY - r.top + 16}px`)
}

function ProjectRow({ project: p }: { project: Project }) {
  const title = (
    <>
      <ChevronRight
        aria-hidden="true"
        strokeWidth={3}
        className="size-3.5 shrink-0 translate-y-0.5 text-vice-pink transition-transform duration-300 ease-out group-has-[:focus-visible]:translate-x-[3px] lg:group-hover:translate-x-[3px]"
      />
      <span className="transition-colors duration-200 group-has-[:focus-visible]:text-vice-pink lg:group-hover:text-vice-pink">
        {p.title}
      </span>
    </>
  )

  return (
    <li
      data-glow=""
      onPointerMove={trackGlow}
      className="group entry-plate relative grid grid-cols-[72px_minmax(0,1fr)] gap-x-4 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-x-6"
    >
      {p.thumb ? (
        // A screenshot of the app, gradient-mapped into the Vice palette ahead of time.
        <img
          src={p.thumb}
          alt=""
          width={528}
          height={328}
          loading="lazy"
          decoding="async"
          className={cn(thumbFrame, "object-cover transition-[border-color,filter] lg:group-hover:brightness-110")}
        />
      ) : (
        <Minimap seed={p.thumbSeed} className={cn(thumbFrame, "transition-colors")} />
      )}
      <div className="min-w-0">
        <h3 className="text-base leading-snug font-semibold text-foreground">
          {p.href ? (
            <a
              href={p.href}
              target="_blank"
              rel="noopener"
              className="inline-flex items-baseline gap-1.5 after:absolute after:-inset-3 lg:after:-inset-x-5 lg:after:-inset-y-4"
            >
              {title}
              <ArrowUpRight
                aria-hidden="true"
                strokeWidth={2.25}
                className="size-3.5 translate-y-px transition-transform lg:group-hover:translate-x-0.5 lg:group-hover:-translate-y-px"
              />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : (
            <span className="inline-flex items-baseline gap-1.5">{title}</span>
          )}
        </h3>
        <p className="mt-1.5 max-w-[60ch] text-[0.9375rem]">{p.summary}</p>
        <TechPills tags={p.tags} />
      </div>
    </li>
  )
}
