import { useCallback, useEffect, useRef, useState } from "react"
import { useReducedMotion } from "motion/react"
import type { WindowId } from "@/content/types"
import { cn } from "@/lib/utils"

/* Matches the keyframes in index.css. */
const GENIE_OUT_MS = 380
const GENIE_IN_MS = 480
const CLOSE_MS = 220
const BOUNCE_MS = 650

type Flags = Partial<Record<WindowId, boolean>>

interface DesktopState {
  /** The window in front. It may be minimized or closed, leaving the desktop empty. */
  active: WindowId | null
  min: Flags
  closed: Flags
  leaving: WindowId | null
  entering: WindowId | null
  closing: WindowId | null
  fullscreen: WindowId | null
  bounce: WindowId | null
}

const isUp = (s: DesktopState, id: WindowId) => s.active === id && !s.min[id] && !s.closed[id]

/**
 * One window at a time, run like macOS: the footer (the Dock) opens a window by sending the
 * current one down into its button and bringing the new one up out of its own; yellow minimizes,
 * red closes, green goes full screen. Reduced motion swaps instantly.
 */
export function useDesktop(ids: readonly WindowId[], home: WindowId) {
  const reduce = useReducedMotion()
  const [state, setState] = useState<DesktopState>({
    active: home,
    min: {},
    closed: {},
    leaving: null,
    entering: null,
    closing: null,
    fullscreen: null,
    bounce: null,
  })
  const latest = useRef(state)
  useEffect(() => {
    latest.current = state
  }, [state])

  const timers = useRef<number[]>([])
  const bounceTimer = useRef<number | undefined>(undefined)
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const cancel = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }
  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t))
      window.clearTimeout(bounceTimer.current)
    },
    [],
  )

  // Crossing the phone/desktop breakpoint can take away the window in front (the terminal is only a window on phones).
  const idKey = ids.join()
  useEffect(() => {
    setState((s) => (s.active && !ids.includes(s.active) ? { ...s, active: home, fullscreen: null } : s))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idKey, home])

  const focusWindow = (id: WindowId, delay: number) =>
    later(() => document.getElementById(`win-${id}`)?.focus({ preventScroll: true }), delay)

  const bounce = (id: WindowId) => {
    window.clearTimeout(bounceTimer.current)
    setState((s) => ({ ...s, bounce: null }))
    requestAnimationFrame(() => setState((s) => ({ ...s, bounce: id })))
    bounceTimer.current = window.setTimeout(() => setState((s) => ({ ...s, bounce: null })), BOUNCE_MS)
  }

  /** `focus: false` leaves focus where it is, so the terminal keeps it while you type commands. */
  const open = useCallback(
    (id: WindowId, { focus = true }: { focus?: boolean } = {}) => {
      const s = latest.current
      if (!reduce) bounce(id)
      if (isUp(s, id)) {
        if (focus) focusWindow(id, 0)
        return
      }
      const current = s.active
      const currentUp = current !== null && current !== id && isUp(s, current)
      const min: Flags = { ...s.min, [id]: false, ...(currentUp ? { [current]: true } : {}) }
      const closed: Flags = { ...s.closed, [id]: false }
      cancel()
      if (reduce) {
        setState((x) => ({ ...x, active: id, min, closed, leaving: null, entering: null, closing: null, fullscreen: null }))
        if (focus) focusWindow(id, 0)
        return
      }
      const bringUp = () => {
        setState((x) => ({ ...x, leaving: null, active: id, entering: id, min, closed }))
        later(() => setState((x) => ({ ...x, entering: null })), GENIE_IN_MS)
        if (focus) focusWindow(id, GENIE_IN_MS)
      }
      if (currentUp) {
        setState((x) => ({ ...x, leaving: current, fullscreen: null }))
        later(bringUp, GENIE_OUT_MS)
      } else {
        setState((x) => ({ ...x, fullscreen: null }))
        bringUp()
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce],
  )

  const minimize = useCallback(
    (id: WindowId) => {
      const min: Flags = { ...latest.current.min, [id]: true }
      cancel()
      if (reduce) {
        setState((x) => ({ ...x, min, fullscreen: null }))
        return
      }
      setState((x) => ({ ...x, leaving: id, fullscreen: null }))
      later(() => setState((x) => ({ ...x, leaving: null, min })), GENIE_OUT_MS)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce],
  )

  const close = useCallback(
    (id: WindowId) => {
      const closed: Flags = { ...latest.current.closed, [id]: true }
      cancel()
      if (reduce) {
        setState((x) => ({ ...x, closed, fullscreen: null }))
        return
      }
      setState((x) => ({ ...x, closing: id, fullscreen: null }))
      later(() => setState((x) => ({ ...x, closing: null, closed })), CLOSE_MS)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce],
  )

  const toggleFullscreen = useCallback((id: WindowId) => {
    setState((x) => ({ ...x, fullscreen: x.fullscreen === id ? null : id }))
  }, [])

  // Esc leaves full screen, as it does on a Mac.
  useEffect(() => {
    if (!state.fullscreen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setState((x) => ({ ...x, fullscreen: null }))
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [state.fullscreen])

  const shown = (id: WindowId) => isUp(state, id) || state.leaving === id || state.closing === id

  return {
    isUp: (id: WindowId) => isUp(state, id),
    isClosed: (id: WindowId) => !!state.closed[id],
    isBouncing: (id: WindowId) => state.bounce === id,
    isFullscreen: (id: WindowId) => state.fullscreen === id,
    /** On its way down into the footer or closing. */
    isLeaving: (id: WindowId) => state.leaving === id || state.closing === id,
    anyShown: ids.some(shown),
    windowClass: (id: WindowId) =>
      cn(
        shown(id) ? "on" : "off",
        state.leaving === id && "genie-out",
        state.entering === id && "genie-in",
        state.closing === id && "closing",
        state.fullscreen === id && "fs",
      ),
    open,
    minimize,
    close,
    toggleFullscreen,
  }
}

export type Desktop = ReturnType<typeof useDesktop>
