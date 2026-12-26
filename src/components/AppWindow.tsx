import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from "react"
import { TrafficLights } from "@/components/TrafficLights"
import type { WindowId } from "@/content/types"
import type { Desktop } from "@/hooks/useDesktop"
import { cn } from "@/lib/utils"
import { markFullscreenOrigin, type WindowDesk } from "@/lib/windowDesk"

/** The id of the one hidden note that tells a screen reader how the title-bar button moves a window. */
export const MOVE_HINT_ID = "win-move-hint"
/** One press of an arrow key on the title bar moves the window this far. */
const STEP = 32
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

type Props = {
  id: WindowId
  desktop: Desktop
  /** On a wide screen, what lets the window be dragged by its title bar. Left out, the window stays put. */
  desk?: WindowDesk | null
  /** For the traffic-light labels ("close about"). */
  label: string
  title: ReactNode
  /** What kind of window it is, after the dash: "notes", "history", "files". */
  kind?: string
  /** Size to its content instead of filling the stage. */
  fit?: boolean
  tone?: "notes" | "dialog"
  /** Where the genie effect shrinks to and grows from: this window's footer button, in px from the stage's corner. */
  origin?: { x: number; y: number }
  /** A fixed strip under the title bar (path, counts). */
  toolbar?: ReactNode
  /** Sits at the right end of the title bar. */
  action?: ReactNode
  className?: string
  titleClassName?: string
  bodyClassName?: string
  bodyRef?: Ref<HTMLDivElement>
  children: ReactNode
}

/**
 * A window on the desktop: title bar with working macOS buttons, then a body that scrolls on its own.
 * With a `desk` it can be picked up by the title bar, and the title becomes a button so the keyboard
 * can move it too: arrows step it, shift with left or right tiles it, Enter fills the screen, Home
 * puts it back.
 */
export function AppWindow({
  id,
  desktop,
  desk,
  label,
  title,
  kind,
  fit,
  tone,
  origin,
  toolbar,
  action,
  className,
  titleClassName,
  bodyClassName,
  bodyRef,
  children,
}: Props) {
  const ref = useRef<HTMLElement>(null)
  const { raise, setPlace, toggleFullscreen } = desktop
  const fullscreen = desktop.isFullscreen(id)

  const fill = () => {
    if (ref.current && !fullscreen) markFullscreenOrigin(ref.current)
    toggleFullscreen(id)
  }
  // The desk keeps hold of these for as long as it has the window, so it's handed whichever is current.
  const onFill = useRef(fill)
  useEffect(() => {
    onFill.current = fill
  })
  useEffect(() => {
    if (!desk || !ref.current) return
    return desk.add(id, ref.current, {
      tiles: true,
      onPlace: (place) => setPlace(id, place),
      onFill: () => onFill.current(),
    })
  }, [desk, id, setPlace])

  const onGripKey = (e: KeyboardEvent) => {
    if (!desk) return
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      fill()
      return
    }
    if (fullscreen) return
    if (e.key === "Home") {
      e.preventDefault()
      desk.home(id)
      return
    }
    const step = ARROWS[e.key]
    if (!step) return
    e.preventDefault()
    if (e.shiftKey && step[0]) desk.tile(id, step[0] < 0 ? "left" : "right")
    else desk.nudge(id, step[0] * STEP, step[1] * STEP)
  }

  const name = (
    <>
      {title}
      {kind && <span className="font-semibold text-faint"> — {kind}</span>}
    </>
  )
  const style = {
    // full screen takes its own place above everything (.win.fs)
    zIndex: fullscreen ? undefined : desktop.rank(id) || undefined,
    ...(origin && { "--dock-x": `${origin.x}px`, "--dock-y": `${origin.y}px` }),
  } as CSSProperties

  return (
    <section
      ref={ref}
      id={`win-${id}`}
      tabIndex={-1}
      aria-labelledby={`win-${id}-title`}
      className={cn("win", fit && "fit", tone, desktop.windowClass(id), className)}
      style={style}
      // a press anywhere on it, or a tab into it, brings it to the front
      onPointerDownCapture={() => raise(id)}
      onFocusCapture={() => raise(id)}
    >
      <div className="win-bar">
        <TrafficLights
          label={label}
          onClose={() => desktop.close(id)}
          onMinimize={() => desktop.minimize(id)}
          onFullscreen={fill}
          fullscreen={fullscreen}
        />
        <h2 id={`win-${id}-title`} className={cn("win-title", titleClassName)}>
          {desk ? (
            <button type="button" className="win-grip" aria-describedby={MOVE_HINT_ID} onKeyDown={onGripKey}>
              {name}
            </button>
          ) : (
            name
          )}
        </h2>
        {action}
      </div>
      {toolbar && <div className="win-tools">{toolbar}</div>}
      <div ref={bodyRef} className={cn("win-body", bodyClassName)}>
        {children}
      </div>
    </section>
  )
}
