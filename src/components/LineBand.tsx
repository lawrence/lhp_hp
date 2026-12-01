import { useEffect, useRef } from "react"

/**
 * An editor's current-line highlight that follows the pointer up and down the page.
 * Fine pointers only; off under reduced motion. Moves by style, never by React state.
 */
export function LineBand() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!fine || reduce) return

    let raf = 0
    let y = 0
    const move = (e: PointerEvent) => {
      y = e.clientY
      if (raf) return
      raf = requestAnimationFrame(() => {
        el.style.transform = `translateY(${y}px)`
        el.dataset.live = "true"
        raf = 0
      })
    }
    const leave = () => {
      el.dataset.live = "false"
    }
    window.addEventListener("pointermove", move, { passive: true })
    document.documentElement.addEventListener("pointerleave", leave)
    return () => {
      window.removeEventListener("pointermove", move)
      document.documentElement.removeEventListener("pointerleave", leave)
      cancelAnimationFrame(raf)
    }
  }, [])

  return <div ref={ref} className="line-band" aria-hidden="true" />
}
