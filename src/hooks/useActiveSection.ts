import { useCallback, useEffect, useRef, useState } from "react"

const READING_LINE = 0.45 // fraction of the viewport height

/**
 * The section whose top has crossed the reading line (45% down the viewport) most recently.
 * Recomputed on scroll, one read per animation frame. After a section button is clicked, the
 * clicked section stays lit until the smooth scroll ends, so the buttons don't flicker through
 * every section in between.
 */
export function useActiveSection<T extends string>(ids: readonly T[]) {
  const [active, setActive] = useState<T>(ids[0])
  const pinned = useRef<T | null>(null)
  const key = ids.join("|")

  useEffect(() => {
    const list = key.split("|") as T[]
    let raf = 0

    const measure = () => {
      raf = 0
      if (pinned.current) return
      const line = window.innerHeight * READING_LINE
      let current = list[0]
      for (const id of list) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) current = id
      }
      setActive(current)
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    const release = () => {
      pinned.current = null
      schedule()
    }

    measure()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    window.addEventListener("scrollend", release)
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      window.removeEventListener("scrollend", release)
      cancelAnimationFrame(raf)
    }
  }, [key])

  const select = useCallback((id: T) => {
    pinned.current = id
    setActive(id)
    // Browsers without `scrollend`, or a click that scrolls nowhere: let go after the scroll would have finished.
    window.setTimeout(() => {
      if (pinned.current === id) pinned.current = null
    }, 1200)
  }, [])

  return [active, select] as const
}
