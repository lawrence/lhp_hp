import { PORTRAIT_BUTTON_ID } from "@/components/PhotoWindow"
import { about, portrait } from "@/content"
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

/** Starts fetching the full photo as soon as the pointer or focus reaches the thumbnail, so it's there when the window opens. */
let preloaded = false
const preload = () => {
  if (preloaded) return
  preloaded = true
  new Image().src = portrait.full
}

export function About({ onOpenPhoto, photoOpen }: { onOpenPhoto: () => void; photoOpen: boolean }) {
  return (
    // flow-root keeps the floated photo inside the window, and the text wraps around it
    <div className="flow-root max-w-[62ch]">
      <button
        id={PORTRAIT_BUTTON_ID}
        type="button"
        aria-label={`${portrait.alt}: open the photo`}
        aria-haspopup="dialog"
        aria-expanded={photoOpen}
        onClick={onOpenPhoto}
        onPointerEnter={preload}
        onFocus={preload}
        className="group/photo float-left mt-1 mr-5 mb-2 size-[88px] cursor-zoom-in overflow-hidden rounded-lg border-[1.5px] border-[#3e3e3e] bg-[#292929] transition-colors duration-200 hover:border-dim lg:size-[112px]"
      >
        <img
          src={portrait.src}
          alt=""
          width={112}
          height={112}
          decoding="async"
          className="size-full object-cover transition-[scale] duration-300 ease-out group-hover/photo:scale-105"
        />
      </button>
      {about.map((para, i) => (
        // only the first paragraph sits beside the photo; the rest start below it
        <p key={i} className={i ? "clear-left mt-4" : undefined}>
          {para.map((seg, j) => (
            <Run key={j} seg={seg} />
          ))}
        </p>
      ))}
    </div>
  )
}
