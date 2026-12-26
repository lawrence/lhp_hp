import { useEffect, useState } from "react"
import { ArrowUpRight, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { contact, links, palette } from "@/content"
import { copyEmail } from "@/lib/copyEmail"
import { cn } from "@/lib/utils"

const NEW_YORK = "America/New_York"
const TIME = new Intl.DateTimeFormat("en-US", { timeZone: NEW_YORK, hour: "numeric", minute: "2-digit" })
const HOUR = new Intl.DateTimeFormat("en-US", { timeZone: NEW_YORK, hour: "numeric", hourCycle: "h23" })

/**
 * What time it is for Lawrence, live, so someone choosing between an email now and a call later has
 * the answer in front of them. Worked out from New York's time zone, so it's right wherever the visitor is.
 */
function LocalTime() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = () => {
      if (!document.hidden) setNow(new Date())
    }
    const timer = window.setInterval(tick, 20_000)
    document.addEventListener("visibilitychange", tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [])

  const hour = Number(HOUR.format(now))
  const late = hour >= 23 || hour < 7
  const [before, after] = contact.clock.split("{time}")
  return (
    <p className="mt-3 text-[15px] leading-normal text-dim tabular-nums">
      {before}
      <time dateTime={now.toISOString()} className="font-semibold text-vice-mint">
        {TIME.format(now).toLowerCase()}
      </time>
      {after}
      {late && ` ${contact.clockLate}`}
    </p>
  )
}

/** The let's talk dialog: one line, then the three ways to reach Lawrence. Copying the email is the main one. */
export function ContactDialog() {
  return (
    <>
      <p className="max-w-[30ch] text-[19px] leading-normal text-foreground lg:text-xl">{contact.body}</p>
      <LocalTime />
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        <Button
          variant="vice"
          size="vice"
          className="bg-vice-cyan/8 max-sm:h-12 max-sm:text-[15px]"
          onClick={() => copyEmail(links.email)}
        >
          copy email
          <Copy aria-hidden="true" strokeWidth={2.25} />
        </Button>
        <Button asChild variant="vice-outline" size="vice" className="max-sm:h-12 max-sm:text-[15px]">
          <a href={links.linkedin} target="_blank" rel="noopener">
            linkedin
            <ArrowUpRight aria-hidden="true" strokeWidth={2.25} />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
        <Button asChild variant="vice-outline" size="vice" className="max-sm:h-12 max-sm:text-[15px]">
          <a href={links.resume} target="_blank" rel="noopener">
            résumé
            <ArrowUpRight aria-hidden="true" strokeWidth={2.25} />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
      </div>
      <Footer className="mt-10" />
    </>
  )
}

/** Sign-off: the Vice palette as a row of swatches. */
export function Footer({ className }: { className?: string }) {
  return (
    <footer className={cn("flex flex-wrap items-center gap-3.5 text-sm text-vice-lav", className)}>
      <span aria-hidden="true" className="flex gap-[5px]">
        {palette.map((c) => (
          <span key={c} className="size-3 rounded-full" style={{ background: c }} />
        ))}
      </span>
      <span>colored with vice.</span>
    </footer>
  )
}
