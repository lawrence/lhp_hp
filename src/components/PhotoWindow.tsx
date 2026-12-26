import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react"
import { useReducedMotion } from "motion/react"
import { TrafficLights } from "@/components/TrafficLights"
import { portrait } from "@/content"
import { cn } from "@/lib/utils"
import type { WindowDesk } from "@/lib/windowDesk"

/** The photo in about that opens this window. */
export const PORTRAIT_BUTTON_ID = "portrait-button"
/** The same photo as a file on the bare desktop (DesktopFiles), which opens it too. */
export const DESKTOP_PHOTO_ID = "desktop-photo"

/** What the desk (lib/windowDesk) knows this window as, so it can be dragged like the others. */
const DESK_ID = "photo"
/** Kept clear of the screen's edges when it opens over an about that has been moved. */
const EDGE = 12

/** Where the window was opened from: it grows out of that spot and goes back to it. */
export type PhotoHost = "about" | "desktop"
const OPENER: Record<PhotoHost, string> = { about: PORTRAIT_BUTTON_ID, desktop: DESKTOP_PHOTO_ID }

/** Starts fetching the full photo as soon as the pointer or focus reaches a thumbnail, so it's there when the window opens. */
let preloaded = false
export const preloadPortrait = () => {
  if (preloaded) return
  preloaded = true
  new Image().src = portrait.full
}

/* Match .win.photo.zoom-in, .zoom-out and .closing in index.css. */
const ZOOM_IN_MS = 340
const ZOOM_OUT_MS = 260
const CLOSE_MS = 220

type Phase = "off" | "in" | "on" | "out" | "closing"

/**
 * A small window for the photo in about, opened the way Quick Look opens a file: it grows out of the
 * thumbnail and sits over about, wherever about has been put, offset so about still shows behind it.
 * Yellow shrinks it back into the thumbnail, red closes it, green takes it full screen, and Esc steps
 * back out. The photo's file on the bare desktop opens the same window, from there. With a `desk`
 * (wide screens) it can be dragged by its title bar; closed, it forgets where it was dragged to.
 */
export function usePhotoWindow(desk: WindowDesk | null = null) {
  const reduce = useReducedMotion()
  const [phase, setPhase] = useState<Phase>("off")
  const [fullscreen, setFullscreen] = useState(false)
  const [host, setHost] = useState<PhotoHost>("about")
  const opener = useRef(PORTRAIT_BUTTON_ID)
  /** How far it sits from its usual spot, because about isn't in its usual spot either. */
  const shift = useRef({ x: 0, y: 0 })
  const ref = useRef<HTMLElement>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const after = (ms: number, fn: () => void) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(fn, ms)
  }
  const thumb = () => document.getElementById(opener.current)
  const focusThumb = () => thumb()?.focus({ preventScroll: true })

  // CSS puts the window where it belongs over an about that sits in the slot. If about has been
  // dragged or tiled, the window is shifted by as much, and kept on the desktop.
  const follow = (from: PhotoHost) => {
    const win = ref.current
    const stage = win?.offsetParent
    const about = document.getElementById("win-about")
    let x = 0
    let y = 0
    if (desk && from === "about" && win && stage && about) {
      const s = stage.getBoundingClientRect()
      const a = about.getBoundingClientRect()
      const left = s.left + win.offsetLeft
      const top = s.top + win.offsetTop
      const maxX = document.documentElement.clientWidth - EDGE - win.offsetWidth - left
      x = Math.round(Math.min(Math.max(a.right - s.right, EDGE - left), Math.max(EDGE - left, maxX)))
      y = Math.round(Math.min(Math.max(a.top - s.top, EDGE - top), Math.max(EDGE - top, s.bottom - win.offsetHeight - top)))
    }
    shift.current = { x, y }
    win?.style.setProperty("--host-x", `${x}px`)
    win?.style.setProperty("--host-y", `${y}px`)
  }

  // Point the zoom at the thumbnail: how far the window's center is from it, and how much smaller it is.
  // Offsets (not the on-screen box) so a zoom already running doesn't throw the numbers off.
  const aim = () => {
    const win = ref.current
    // A desktop file is an icon over a name; the zoom goes to the picture, not the whole button.
    const t = thumb()?.querySelector("[data-zoom]") ?? thumb()
    const stage = win?.offsetParent
    if (!win || !t || !stage) return
    const s = stage.getBoundingClientRect()
    const r = t.getBoundingClientRect()
    // dragged, it's wherever the desk has it; otherwise where CSS puts it, plus the shift above
    const at = desk?.offsetOf(DESK_ID) ?? { x: win.offsetLeft + shift.current.x, y: win.offsetTop + shift.current.y }
    win.style.setProperty("--zx", `${r.left + r.width / 2 - (s.left + at.x + win.offsetWidth / 2)}px`)
    win.style.setProperty("--zy", `${r.top + r.height / 2 - (s.top + at.y + win.offsetHeight / 2)}px`)
    win.style.setProperty("--zs", `${r.width / win.offsetWidth}`)
  }

  const open = (from: PhotoHost = "about") => {
    if (phase === "in" || phase === "on") {
      ref.current?.focus({ preventScroll: true })
      return
    }
    opener.current = OPENER[from]
    setHost(from)
    // The window sits on the other side when it comes from the desktop; move it now so the zoom is aimed from there.
    ref.current?.classList.toggle("from-desktop", from === "desktop")
    follow(from)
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

  /** Gone at once, when what it was opened from leaves. */
  const dismiss = useCallback(() => {
    window.clearTimeout(timer.current)
    setFullscreen(false)
    setPhase("off")
  }, [])

  const toggleFullscreen = useCallback(() => setFullscreen((f) => !f), [])

  // Closed, it forgets where it was dragged to: the next time it opens over its thumbnail again.
  const shown = phase !== "off"
  useEffect(() => {
    if (!shown) desk?.reset(DESK_ID)
  }, [shown, desk])

  return {
    ref,
    phase,
    fullscreen,
    host,
    shown,
    open,
    minimize,
    close,
    dismiss,
    toggleFullscreen,
    exitFullscreen: () => setFullscreen(false),
  }
}

export type PhotoWindowState = ReturnType<typeof usePhotoWindow>

export function PhotoWindow({ photo, desk }: { photo: PhotoWindowState; desk?: WindowDesk | null }) {
  const { phase, fullscreen, ref, toggleFullscreen } = photo

  // Picked up by its title bar like the other windows. It keeps its own size, so it doesn't tile.
  useEffect(() => {
    if (!desk || !ref.current) return
    return desk.add(DESK_ID, ref.current, { onFill: toggleFullscreen })
  }, [desk, ref, toggleFullscreen])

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
        photo.host === "desktop" && "from-desktop",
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
