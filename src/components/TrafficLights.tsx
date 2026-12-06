import { cn } from "@/lib/utils"

type Props = {
  /** Names the window in each button's label ("close about"). Leave the handlers out for decorative dots. */
  label?: string
  onClose?: () => void
  onMinimize?: () => void
  onFullscreen?: () => void
  fullscreen?: boolean
  /** Always lit, in color. Left off, decorative dots stay gray, like a Mac's unavailable window buttons. */
  lit?: boolean
  size?: "md" | "sm"
}

const Close = () => (
  <svg className="glyph" aria-hidden="true" viewBox="0 0 10 10">
    <path d="M2.6 2.6l4.8 4.8M7.4 2.6l-4.8 4.8" stroke="#5c1747" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
)
const Minimize = () => (
  <svg className="glyph" aria-hidden="true" viewBox="0 0 10 10">
    <path d="M2.2 5h5.6" stroke="#5c5418" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
)
const Fullscreen = () => (
  <svg className="glyph" aria-hidden="true" viewBox="0 0 10 10">
    <path d="M2.5 6.2V2.5h3.7zM7.5 3.8v3.7H3.8z" fill="#1d5440" />
  </svg>
)

/**
 * macOS window buttons in Vice colors: gray in background windows, glyphs on hover, darker while pressed.
 * Without handlers they're plain decoration: no glyphs, no pressed state, and no hover color.
 */
export function TrafficLights({ label, onClose, onMinimize, onFullscreen, fullscreen, lit, size = "md" }: Props) {
  const cls = cn("lights", size === "sm" && "sm", lit && "lit")
  if (!onClose) {
    return (
      // Decorative dots carry no symbols, so nothing on hover hints at an action they don't have.
      <span className={cn(cls, "deco")} aria-hidden="true">
        <span className="dot r" />
        <span className="dot y" />
        <span className="dot g" />
      </span>
    )
  }
  return (
    <span className={cls}>
      <button type="button" className="dot r" aria-label={`close ${label}`} onClick={onClose}>
        <Close />
      </button>
      <button type="button" className="dot y" aria-label={`minimize ${label}`} onClick={onMinimize}>
        <Minimize />
      </button>
      <button
        type="button"
        className="dot g"
        aria-label={fullscreen ? "exit full screen" : `full screen ${label}`}
        aria-pressed={fullscreen}
        onClick={onFullscreen}
      >
        <Fullscreen />
      </button>
    </span>
  )
}
