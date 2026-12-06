import { TrafficLights } from "@/components/TrafficLights"
import { dock } from "@/content"
import type { WindowId } from "@/content/types"
import type { Desktop } from "@/hooks/useDesktop"
import { cn } from "@/lib/utils"

export type DockItem = { id: WindowId; label: string; ariaLabel?: string }

type Props = {
  items: DockItem[]
  desktop: Desktop
  /** Lets the page aim each window's genie effect at its own button. */
  buttonRef: (id: WindowId, el: HTMLButtonElement | null) => void
}

/**
 * The footer, styled as a small terminal window and run like the macOS Dock: the window in front is
 * highlighted, a closed one turns dashed, and a click bounces the button and brings its window up.
 */
export function Dock({ items, desktop, buttonRef }: Props) {
  return (
    <nav id="dock" aria-label="Windows" className="dock">
      <div className="dock-bar">
        <TrafficLights size="sm" />
        <p className="dock-title">{dock.title}</p>
      </div>
      <div className="dock-row">
        <span aria-hidden="true" className="dock-prompt">
          <span className="text-vice-mint">$</span>
          <span className="max-sm:hidden"> cd</span>
        </span>
        {items.map((item) => {
          const up = desktop.isUp(item.id)
          return (
            <button
              key={item.id}
              ref={(el) => buttonRef(item.id, el)}
              type="button"
              aria-label={item.ariaLabel}
              aria-current={up ? "true" : undefined}
              onClick={() => desktop.open(item.id)}
              className={cn(
                "dock-btn",
                item.id === "home" && "home",
                up && "on",
                desktop.isClosed(item.id) && "shut",
                desktop.isBouncing(item.id) && "bounce",
              )}
            >
              {item.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
