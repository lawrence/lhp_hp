import type { CSSProperties, ReactNode, Ref } from "react"
import { TrafficLights } from "@/components/TrafficLights"
import type { WindowId } from "@/content/types"
import type { Desktop } from "@/hooks/useDesktop"
import { cn } from "@/lib/utils"

type Props = {
  id: WindowId
  desktop: Desktop
  /** For the traffic-light labels ("close about"). */
  label: string
  title: ReactNode
  /** What kind of window it is, after the dash: "notes", "history", "files". */
  kind?: string
  /** Size to its content instead of filling the stage. */
  fit?: boolean
  tone?: "notes" | "dialog"
  /** Where the genie effect shrinks to and grows from: this window's footer button. */
  origin?: string
  /** A fixed strip under the title bar (path, counts). */
  toolbar?: ReactNode
  /** Sits at the right end of the title bar. */
  action?: ReactNode
  className?: string
  titleClassName?: string
  bodyClassName?: string
  bodyRef?: Ref<HTMLDivElement>
  children: ReactNode
}

/** A window on the desktop: title bar with working macOS buttons, then a body that scrolls on its own. */
export function AppWindow({
  id,
  desktop,
  label,
  title,
  kind,
  fit,
  tone,
  origin,
  toolbar,
  action,
  className,
  titleClassName,
  bodyClassName,
  bodyRef,
  children,
}: Props) {
  const style: CSSProperties | undefined = origin ? { transformOrigin: origin } : undefined
  return (
    <section
      id={`win-${id}`}
      tabIndex={-1}
      aria-labelledby={`win-${id}-title`}
      className={cn("win", fit && "fit", tone, desktop.windowClass(id), className)}
      style={style}
    >
      <div className="win-bar">
        <TrafficLights
          label={label}
          onClose={() => desktop.close(id)}
          onMinimize={() => desktop.minimize(id)}
          onFullscreen={() => desktop.toggleFullscreen(id)}
          fullscreen={desktop.isFullscreen(id)}
        />
        <h2 id={`win-${id}-title`} className={cn("win-title", titleClassName)}>
          {title}
          {kind && <span className="font-semibold text-faint"> — {kind}</span>}
        </h2>
        {action}
      </div>
      {toolbar && <div className="win-tools">{toolbar}</div>}
      <div ref={bodyRef} className={cn("win-body", bodyClassName)}>
        {children}
      </div>
    </section>
  )
}
