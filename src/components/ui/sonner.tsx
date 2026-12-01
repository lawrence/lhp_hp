import type { CSSProperties } from "react"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, OctagonXIcon } from "lucide-react"

// lare.me is dark-only (Vice), so the toaster is pinned to dark instead of reading a theme provider.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-vice-mint" />,
        error: <OctagonXIcon className="size-4 text-destructive" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "#505050",
          "--border-radius": "10px",
        } as CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast font-sans",
          actionButton: "bg-vice-ice! text-ink! font-bold! rounded-md!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
