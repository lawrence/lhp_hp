import { useEffect, useRef } from "react"
import { Skyline } from "@/components/Skyline"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { startSky } from "@/lib/sky"

/**
 * The page's background: the light over New York right now (lib/sky), with the city's skyline
 * standing along the bottom of it. Decoration only, behind everything and out of the way of
 * pointers and screen readers. `drift` lets the haze move, where there is room to see it.
 */
export function Sky({ drift }: { drift: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  // a phone shows the skyline enlarged, and so only its west end (the same width is in index.css)
  const phone = useMediaQuery("(max-width: 599.98px)")
  useEffect(() => {
    if (!root.current || !canvas.current) return
    return startSky(root.current, canvas.current, root.current.querySelector(".skyline"), drift)
  }, [drift])

  return (
    <div ref={root} className="sky" aria-hidden="true">
      <canvas ref={canvas} />
      <Skyline close={phone} />
    </div>
  )
}
