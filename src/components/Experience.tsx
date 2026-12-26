import { useRef, type RefObject } from "react"
import { m, useScroll, useSpring } from "motion/react"
import { ArrowUpRight, ChevronRight } from "lucide-react"
import { TechPills } from "@/components/TechPills"
import { Badge } from "@/components/ui/badge"
import { describeRange, experienceEntries, formatDuration, formatRange, links } from "@/content"
import type { ExperienceEntry } from "@/content/types"
import { cn } from "@/lib/utils"

/** Experience as a commit log: a rule with a node per role that fills pink as you read down it. */
export function Experience({ scrollRef }: { scrollRef?: RefObject<HTMLDivElement | null> }) {
  const listRef = useRef<HTMLOListElement>(null)
  // The rule fills pink as you scroll the window it lives in.
  const { scrollYProgress } = useScroll({ container: scrollRef, target: listRef, offset: ["start 65%", "end end"] })
  const fill = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 })

  return (
    <>
      <ol ref={listRef} className="relative grid gap-3 pl-[30px]">
        <span aria-hidden="true" className="absolute top-2.5 bottom-2.5 left-[5px] w-0.5 rounded-full bg-line" />
        <m.span
          aria-hidden="true"
          style={{ scaleY: fill }}
          className="absolute top-2.5 bottom-2.5 left-[5px] w-0.5 origin-top rounded-full bg-vice-pink"
        />
        {experienceEntries.map((e) => (e.draft ? <DraftRow key={e.id} entry={e} /> : <Row key={e.id} entry={e} />))}
      </ol>

      <a
        href={links.resume}
        target="_blank"
        rel="noopener"
        className="group/more mt-9 inline-flex items-center gap-1.5 font-semibold text-foreground transition-colors hover:text-vice-cyan"
      >
        <span className="underline decoration-vice-magenta decoration-[1.5px] underline-offset-[5px]">view full résumé</span>
        <ArrowUpRight
          aria-hidden="true"
          strokeWidth={2.25}
          className="size-4 transition-transform group-hover/more:translate-x-0.5 group-hover/more:-translate-y-0.5"
        />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </>
  )
}

function Node({ dashed = false }: { dashed?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={
        dashed
          ? "absolute top-[21px] -left-8 size-3 rounded-full border-2 border-dashed border-vice-lav bg-background"
          : // every row is boxed, so the node sits past the box's border and padding, on the timeline
            "absolute top-[21px] -left-[31.5px] size-3 rounded-full border-2 border-vice-pink bg-background transition-[background-color,scale] duration-200 group-hover:scale-115 group-hover:bg-vice-pink"
      }
    />
  )
}

function Row({ entry: e }: { entry: ExperienceEntry }) {
  // The role you're in now sits in a dashed box, the same frame as a draft row. Every other row gets the
  // same box, unseen until hover, so the highlight lines up with it and keeps clear of the timeline.
  const current = e.end === null
  return (
    <li
      id={`role-${e.id}`}
      data-boxed={current ? "" : undefined}
      data-fill={current ? undefined : ""}
      className={cn(
        "group entry-plate relative grid gap-1.5 rounded-xl border-[1.5px] px-5 py-[18px]",
        current
          ? "border-dashed border-vice-gutter transition-colors duration-200 hover:border-dim"
          : "border-transparent",
      )}
    >
      <Node />
      <p className="text-xs font-bold tracking-[0.06em] text-vice-mint tabular-nums">
        <span aria-hidden="true">
          {formatRange(e)} <span className="font-semibold text-dim">({formatDuration(e)})</span>
        </span>
        <span className="sr-only">
          {describeRange(e)}, {formatDuration(e)}
        </span>
      </p>
      <h3 className="flex items-baseline gap-1.5 leading-snug">
        <ChevronRight
          aria-hidden="true"
          strokeWidth={3}
          className="size-3.5 shrink-0 translate-y-0.5 text-vice-pink transition-transform duration-300 ease-out group-hover:translate-x-[3px]"
        />
        <span className="grid gap-0.5">
          <span className="text-base font-semibold text-foreground transition-colors duration-200 group-hover:text-vice-pink">
            {e.title}
          </span>
          <span className="sr-only">, </span>
          <span className="text-[0.9375rem] font-medium text-vice-lilac">
            {e.href ? (
              // The link's ::after covers the whole row, so clicking anywhere on it opens the company's site.
              <a
                href={e.href}
                target="_blank"
                rel="noopener"
                className="inline-flex items-baseline gap-1 after:absolute after:inset-0"
              >
                {e.company}
                <ArrowUpRight
                  aria-hidden="true"
                  strokeWidth={2.25}
                  className="size-3.5 shrink-0 translate-y-0.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-px"
                />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : (
              e.company
            )}
          </span>
        </span>
      </h3>
      {e.summary && <p className="mt-1 max-w-[60ch] pl-5 text-[0.9375rem]">{e.summary}</p>}
      <div className="pl-5">
        <TechPills tags={e.tags} />
      </div>
    </li>
  )
}

/** A role we know exists but have no details for yet. Only rendered in dev (see content/index.ts). */
function DraftRow({ entry: e }: { entry: ExperienceEntry }) {
  return (
    <li className="relative grid gap-1.5 rounded-xl border-[1.5px] border-dashed border-vice-gutter px-5 py-[18px]">
      <Node dashed />
      <p className="text-xs font-bold tracking-[0.06em] text-vice-lav">{formatRange(e)}</p>
      <h3 className="flex items-center gap-2 leading-snug">
        <span className="text-[0.9375rem] font-medium text-vice-lilac">{e.company}</span>
        <Badge variant="draft">draft</Badge>
      </h3>
      {e.summary && <p className="max-w-[60ch] text-[0.9375rem] text-vice-lav">{e.summary}</p>}
    </li>
  )
}
