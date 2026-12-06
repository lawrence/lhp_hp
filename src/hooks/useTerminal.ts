import { useCallback, useEffect, useRef, useState } from "react"
import { useReducedMotion } from "motion/react"

const START_MS = 300
const TYPE_MS = 32
const OUTPUT_MS = 110
const NEXT_MS = 200

/* The intro plays once per visit (this tab's session); after that the card loads finished. */
const SEEN_KEY = "lare.intro-seen"
const seenThisVisit = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1"
  } catch {
    return false
  }
}
const rememberSeen = () => {
  try {
    sessionStorage.setItem(SEEN_KEY, "1")
  } catch {
    // Storage blocked: the intro just plays again next load.
  }
}

export interface TerminalLine {
  /** The command as typed so far. */
  typed: string
  /** The prompt line is on screen (typing or done). */
  shown: boolean
  /** The cursor sits at the end of this line. */
  typing: boolean
}

/**
 * Types each command, then reveals its output, about 2.5 seconds end to end, on the first load of a
 * visit. Later loads in the same visit, and reduced motion, start on the finished card. `replay` runs it again.
 */
export function useTerminal(commands: readonly string[]) {
  const reduce = useReducedMotion()
  const n = commands.length
  const [state, setState] = useState(() => (seenThisVisit() ? { p: n, c: 0, out: n } : { p: 0, c: 0, out: 0 }))
  const [run, setRun] = useState(0)
  const timer = useRef<number | undefined>(undefined)

  const replay = useCallback(() => {
    window.clearTimeout(timer.current)
    setRun((r) => r + 1)
    if (reduce) {
      setState({ p: n, c: 0, out: n })
      rememberSeen()
      return
    }
    let p = 0
    let c = 0
    setState({ p: 0, c: 0, out: 0 })
    const tick = () => {
      if (p >= n) {
        rememberSeen()
        return
      }
      if (c < commands[p].length) {
        c++
        setState({ p, c, out: p })
        timer.current = window.setTimeout(tick, TYPE_MS)
        return
      }
      timer.current = window.setTimeout(() => {
        setState({ p, c, out: p + 1 })
        p++
        c = 0
        timer.current = window.setTimeout(() => {
          setState({ p, c: 0, out: p })
          tick()
        }, NEXT_MS)
      }, OUTPUT_MS)
    }
    timer.current = window.setTimeout(tick, START_MS)
  }, [commands, n, reduce])

  useEffect(() => {
    if (!seenThisVisit()) replay()
    return () => window.clearTimeout(timer.current)
  }, [replay])

  const lines: TerminalLine[] = commands.map((cmd, i) => ({
    typed: i < state.p ? cmd : i === state.p ? cmd.slice(0, state.c) : "",
    shown: i <= state.p,
    typing: i === state.p && state.p < n,
  }))

  return {
    lines,
    /** Output under command i is on screen. */
    output: (i: number) => state.out > i,
    done: state.p >= n,
    /** Goes up by one each time the intro starts over. */
    run,
    replay,
  }
}

export type Terminal = ReturnType<typeof useTerminal>
