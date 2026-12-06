import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react"
import { useReducedMotion } from "motion/react"
import { TrafficLights } from "@/components/TrafficLights"
import { portrait } from "@/content"
import { cn } from "@/lib/utils"

/** The photo in about that opens this window. */
export const PORTRAIT_BUTTON_ID = "portrait-button"

/* Match .win.photo.zoom-in, .zoom-out and .closing in index.css. */
const ZOOM_IN_MS = 340
const ZOOM_OUT_MS = 260
const CLOSE_MS = 220

type Phase = "off" | "in" | "on" | "out" | "closing"

/**
 * A small window for the photo in about, opened the way Quick Look opens a file: it grows out of the
 * thumbnail and sits over about, offset so about still shows behind it. Yellow shrinks it back into
 * the thumbnail, red closes it, green takes it full screen, and Esc steps back out.
 */
export function usePhotoWindow() {
  const reduce = useReducedMotion()
  const [phase, setPhase] = useState<Phase>("off")
  const [fullscreen, setFullscreen] = useState(false)
  const ref = useRef<HTMLElement>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const after = (ms: number, fn: () => void) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(fn, ms)
  }
  const thumb = () => document.getElementById(PORTRAIT_BUTTON_ID)
  const focusThumb = () => thumb()?.focus({ preventScroll: true })

  // Point the zoom at the thumbnail: how far the window's center is from it, and how much smaller it is.
  // Offsets (not the on-screen box) so a zoom already running doesn't throw the numbers off.
  const aim = () => {
    const win = ref.current
    const t = thumb()
    const stage = win?.offsetParent
    if (!win || !t || !stage) return
    const s = stage.getBoundingClientRect()
    const r = t.getBoundingClientRect()
    win.style.setProperty("--zx", `${r.left + r.width / 2 - (s.left + win.offsetLeft + win.offsetWidth / 2)}px`)
    win.style.setProperty("--zy", `${r.top + r.height / 2 - (s.top + win.offsetTop + win.offsetHeight / 2)}px`)
    win.style.setProperty("--zs", `${r.width / win.offsetWidth}`)
  }

  const open = () => {
    if (phase === "in" || phase === "on") {
      ref.current?.focus({ preventScroll: true })
      return
    }
    aim()
    setPhase(reduce ? "on" : "in")
    if (!reduce) after(ZOOM_IN_MS, () => setPhase("on"))
    requestAnimationFrame(() => ref.current?.focus({ preventScroll: true }))
  }

  const minimize = () => {
    aim()
    setFullscreen(false)
    if (reduce) setPhase("off")
    else {
      setPhase("out")
      after(ZOOM_OUT_MS, () => setPhase("off"))
    }
    focusThumb()
  }

  const close = () => {
    setFullscreen(false)
    if (reduce) setPhase("off")
    else {
      setPhase("closing")
      after(CLOSE_MS, () => setPhase("off"))
    }
    focusThumb()
  }

  /** Gone at once, when about itself leaves. */
  const dismiss = useCallback(() => {
    window.clearTimeout(timer.current)
    setFullscreen(false)
    setPhase("off")
  }, [])

  return {
    ref,
    phase,
    fullscreen,
    shown: phase !== "off",
    open,
    minimize,
    close,
    dismiss,
    toggleFullscreen: () => setFullscreen((f) => !f),
    exitFullscreen: () => setFullscreen(false),
  }
}

export type PhotoWindowState = ReturnType<typeof usePhotoWindow>

export function PhotoWindow({ photo }: { photo: PhotoWindowState }) {
  const { phase, fullscreen } = photo

  // Esc leaves full screen first, then closes; it stops here so the page's own Esc handling stays out of it.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return
    e.stopPropagation()
    if (fullscreen) photo.exitFullscreen()
    else photo.close()
  }

  return (
    <section
      ref={photo.ref}
      id="win-photo"
      role="dialog"
      tabIndex={-1}
      aria-labelledby="win-photo-title"
      inert={!photo.shown}
      onKeyDown={onKeyDown}
      className={cn(
        "win photo",
        photo.shown ? "on" : "parked",
        phase === "in" && "zoom-in",
        phase === "out" && "zoom-out",
        phase === "closing" && "closing",
        fullscreen && "fs",
      )}
    >
      <div className="win-bar">
        <TrafficLights
          label={portrait.file}
          onClose={photo.close}
          onMinimize={photo.minimize}
          onFullscreen={photo.toggleFullscreen}
          fullscreen={fullscreen}
        />
        <h2 id="win-photo-title" className="win-title">
          {portrait.file}
          <span className="font-semibold text-faint max-sm:hidden"> — preview</span>
        </h2>
      </div>
      <div className="win-body">
        {/* Only fetched once it's opened (or hovered, see About). */}
        {photo.shown && <img src={portrait.full} alt={portrait.alt} width={1200} height={1200} decoding="async" />}
      </div>
    </section>
  )
}
