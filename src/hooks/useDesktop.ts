import { useCallback, useEffect, useRef, useState } from "react"
import { useReducedMotion } from "motion/react"
import type { WindowId } from "@/content/types"
import { cn } from "@/lib/utils"
import type { Place } from "@/lib/windowDesk"

/* Matches the keyframes in index.css. */
const GENIE_OUT_MS = 380
const GENIE_IN_MS = 480
const CLOSE_MS = 220
const BOUNCE_MS = 650

type Flags = Partial<Record<WindowId, boolean>>
/** Partway through an animation: coming up, going down into the footer, or closing. */
type Phase = "in" | "out" | "closing"
type Phases = Partial<Record<WindowId, Phase>>

interface DesktopState {
  /** The windows on the desktop, back to front. Empty is the bare desktop. */
  up: WindowId[]
  phase: Phases
  closed: Flags
  /** Windows moved out of the slot they all open in. These stay up when another one opens. */
  loose: Flags
  fullscreen: WindowId | null
  bounce: WindowId | null
  /** The terminal card was touched last, so it lies over any window that was dropped on it. */
  sideFront: boolean
}

const leaving = (s: DesktopState, id: WindowId) => s.phase[id] === "out" || s.phase[id] === "closing"
const without = (phase: Phases, id: WindowId) => {
  const next = { ...phase }
  delete next[id]
  return next
}
const toFront = (up: WindowId[], id: WindowId) => [...up.filter((x) => x !== id), id]
/** The window has finished leaving: off the desktop, and marked closed if that's how it went. */
const gone = (s: DesktopState, id: WindowId, closed = false): DesktopState => ({
  ...s,
  up: s.up.filter((x) => x !== id),
  phase: without(s.phase, id),
  closed: closed ? { ...s.closed, [id]: true } : s.closed,
  fullscreen: s.fullscreen === id ? null : s.fullscreen,
})

/**
 * The windows, run like macOS. Every window opens in the same slot, and the slot holds one at a
 * time: the footer (the Dock) opens a window by sending the one in the slot down into its button and
 * bringing the new one up out of its own. Yellow minimizes, red closes, green goes full screen.
 * Reduced motion swaps instantly. `bare` starts with every window tucked away, on the empty desktop.
 *
 * `roomy` is a wide screen, where a window can be dragged out of the slot (lib/windowDesk). A window
 * that has been moved is loose: it stays where it was put while others open, so several can be up
 * at once, stacked in the order they were last touched.
 */
export function useDesktop(
  ids: readonly WindowId[],
  home: WindowId,
  { bare = false, roomy = false }: { bare?: boolean; roomy?: boolean } = {},
) {
  const reduce = useReducedMotion()
  const [state, setState] = useState<DesktopState>({
    up: bare ? [] : [home],
    phase: {},
    closed: {},
    loose: {},
    fullscreen: null,
    bounce: null,
    sideFront: false,
  })
  const latest = useRef(state)
  useEffect(() => {
    latest.current = state
  }, [state])

  // One timer per window (its own animation), plus "next" for a window waiting on the slot and "focus".
  const timers = useRef(new Map<string, number>())
  const bounceTimer = useRef<number | undefined>(undefined)
  const drop = (key: string) => {
    window.clearTimeout(timers.current.get(key))
    timers.current.delete(key)
  }
  const after = (key: string, ms: number, fn: () => void) => {
    drop(key)
    timers.current.set(
      key,
      window.setTimeout(() => {
        timers.current.delete(key)
        fn()
      }, ms),
    )
  }
  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach((t) => window.clearTimeout(t))
      window.clearTimeout(bounceTimer.current)
    }
  }, [])

  // Crossing the phone/desktop breakpoint can take away the window in front (the terminal is only a
  // window on phones), and a phone has room for one window: the one in front stays, back in the slot.
  const idKey = ids.join()
  useEffect(() => {
    setState((s) => {
      const front = s.up[s.up.length - 1]
      let up = s.up.filter((id) => ids.includes(id))
      if (front !== undefined && !ids.includes(front)) up = toFront(up, home)
      if (!roomy) up = up.slice(-1)
      const same = up.length === s.up.length && up.every((id, i) => id === s.up[i])
      if (same && (roomy || !Object.values(s.loose).some(Boolean))) return s
      return {
        ...s,
        up,
        phase: {},
        loose: roomy ? s.loose : {},
        fullscreen: s.fullscreen && up.includes(s.fullscreen) ? s.fullscreen : null,
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idKey, home, roomy])

  const focusWindow = (id: WindowId, delay: number) =>
    after("focus", delay, () => document.getElementById(`win-${id}`)?.focus({ preventScroll: true }))

  const bounce = (id: WindowId) => {
    window.clearTimeout(bounceTimer.current)
    setState((s) => ({ ...s, bounce: null }))
    requestAnimationFrame(() => setState((s) => ({ ...s, bounce: id })))
    bounceTimer.current = window.setTimeout(() => setState((s) => ({ ...s, bounce: null })), BOUNCE_MS)
  }

  /** Down into its footer button, then off the desktop. */
  const sendDown = (id: WindowId) => {
    if (reduce) {
      drop(id)
      setState((s) => gone(s, id))
      return
    }
    setState((s) =>
      s.up.includes(id)
        ? { ...s, phase: { ...s.phase, [id]: "out" }, fullscreen: s.fullscreen === id ? null : s.fullscreen }
        : s,
    )
    after(id, GENIE_OUT_MS, () => setState((s) => (s.phase[id] === "out" ? gone(s, id) : s)))
  }

  /** Up out of its footer button, in front of everything. */
  const bringUp = (id: WindowId, focus: boolean) => {
    setState((s) => ({
      ...s,
      up: toFront(s.up, id),
      phase: reduce ? without(s.phase, id) : { ...s.phase, [id]: "in" },
      closed: { ...s.closed, [id]: false },
      sideFront: false,
    }))
    if (reduce) drop(id)
    else after(id, GENIE_IN_MS, () => setState((s) => (s.phase[id] === "in" ? { ...s, phase: without(s.phase, id) } : s)))
    if (focus) focusWindow(id, reduce ? 0 : GENIE_IN_MS)
  }

  /** `focus: false` leaves focus where it is, so the terminal keeps it while you type commands. */
  const open = useCallback(
    (id: WindowId, { focus = true }: { focus?: boolean } = {}) => {
      const s = latest.current
      if (!reduce) bounce(id)
      // a window that was waiting on the slot gives way to this one
      drop("next")
      if (s.up.includes(id) && !leaving(s, id)) {
        setState((x) => ({ ...x, up: toFront(x.up, id), fullscreen: x.fullscreen === id ? id : null, sideFront: false }))
        if (focus) focusWindow(id, 0)
        return
      }
      setState((x) => ({ ...x, fullscreen: null }))
      // The slot holds one window. A loose window has its own place and disturbs nobody.
      const inSlot = s.loose[id] ? undefined : s.up.find((x) => x !== id && !s.loose[x])
      if (inSlot === undefined) {
        bringUp(id, focus)
        return
      }
      if (!leaving(s, inSlot)) sendDown(inSlot)
      if (reduce) bringUp(id, focus)
      else after("next", GENIE_OUT_MS, () => bringUp(id, focus))
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce],
  )

  const minimize = useCallback(
    (id: WindowId) => sendDown(id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce],
  )

  const close = useCallback(
    (id: WindowId) => {
      if (reduce) {
        drop(id)
        setState((s) => gone(s, id, true))
        return
      }
      setState((s) =>
        s.up.includes(id)
          ? { ...s, phase: { ...s.phase, [id]: "closing" }, fullscreen: s.fullscreen === id ? null : s.fullscreen }
          : s,
      )
      after(id, CLOSE_MS, () => setState((s) => (s.phase[id] === "closing" ? gone(s, id, true) : s)))
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce],
  )

  const toggleFullscreen = useCallback((id: WindowId) => {
    setState((x) =>
      x.fullscreen === id ? { ...x, fullscreen: null } : { ...x, fullscreen: id, up: toFront(x.up, id), sideFront: false },
    )
  }, [])

  /** A press anywhere on a window brings it to the front. */
  const raise = useCallback((id: WindowId) => {
    setState((s) => {
      if (!s.up.includes(id) || (s.up[s.up.length - 1] === id && !s.sideFront)) return s
      return { ...s, up: toFront(s.up, id), sideFront: false }
    })
  }, [])

  /** A press on the terminal card brings that to the front instead. */
  const raiseSide = useCallback(() => {
    setState((s) => (s.sideFront ? s : { ...s, sideFront: true }))
  }, [])

  /** Where a window was dropped. One landing back in the slot sends whatever was there down. */
  const setPlace = useCallback(
    (id: WindowId, place: Place) => {
      const s = latest.current
      const loose = place !== "home"
      if (!loose) {
        const inSlot = s.up.find((x) => x !== id && !s.loose[x] && !leaving(s, x))
        if (inSlot !== undefined) sendDown(inSlot)
      }
      setState((x) => (!!x.loose[id] === loose ? x : { ...x, loose: { ...x.loose, [id]: loose } }))
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce],
  )

  // Esc leaves full screen, as it does on a Mac.
  useEffect(() => {
    if (!state.fullscreen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setState((x) => ({ ...x, fullscreen: null }))
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [state.fullscreen])

  const front = state.up[state.up.length - 1]

  return {
    /** On the desktop, including while it's on its way off. */
    isUp: (id: WindowId) => state.up.includes(id),
    /** The window in front of the others. */
    isFront: (id: WindowId) => front === id,
    /** Moved out of the slot the windows open in. */
    isLoose: (id: WindowId) => !!state.loose[id],
    isClosed: (id: WindowId) => !!state.closed[id],
    isBouncing: (id: WindowId) => state.bounce === id,
    isFullscreen: (id: WindowId) => state.fullscreen === id,
    /** On its way down into the footer or closing. */
    isLeaving: (id: WindowId) => leaving(state, id),
    anyShown: state.up.length > 0,
    sideFront: state.sideFront,
    /** Stacking order among the windows: 1 at the back, 0 off the desktop. */
    rank: (id: WindowId) => state.up.indexOf(id) + 1,
    windowClass: (id: WindowId) => {
      const up = state.up.includes(id)
      return cn(
        up ? "on" : "off",
        state.phase[id] === "out" && "genie-out",
        state.phase[id] === "in" && "genie-in",
        state.phase[id] === "closing" && "closing",
        state.fullscreen === id && "fs",
        // gray lights, like a Mac's background windows
        up && front !== id && "behind",
      )
    },
    open,
    minimize,
    close,
    toggleFullscreen,
    raise,
    raiseSide,
    setPlace,
  }
}

export type Desktop = ReturnType<typeof useDesktop>
