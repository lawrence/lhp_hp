import type { ReactNode } from "react"
import { Shell } from "@/components/Shell"
import { TrafficLights } from "@/components/TrafficLights"
import { identity, links, terminal } from "@/content"
import type { WindowId } from "@/content/types"
import type { Terminal, TerminalLine } from "@/hooks/useTerminal"
import { copyEmail } from "@/lib/copyEmail"
import { cn } from "@/lib/utils"

/** A typed command. Decoration for sighted readers; the output under it is the content. */
function Command({ line, className }: { line: TerminalLine; className?: string }) {
  return (
    <p aria-hidden="true" className={cn("term-cmd", !line.shown && "opacity-0", className)}>
      <span className="text-vice-mint">$</span> {line.typed}
      {line.typing && <span className="term-cursor" />}
    </p>
  )
}

function Output({ shown, className, children }: { shown: boolean; className?: string; children: ReactNode }) {
  return <div className={cn("term-out", !shown && "opacity-0", className)}>{children}</div>
}

function TermLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="term-link" href={href} target="_blank" rel="noopener">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

/** The identity card, printed as the output of four commands, then a prompt you can type into. */
export function TerminalOutput({ term, onOpen }: { term: Terminal; onOpen: (id: WindowId) => void }) {
  const [whoami, role, now, open] = term.lines
  return (
    <div className="flex min-h-0 flex-col">
      <Command line={whoami} />
      <Output shown={term.output(0)}>
        <p className="mt-1 text-[15px] font-medium text-vice-lav lg:mt-1.5 lg:text-base">{identity.greeting}</p>
        <h1 className="text-[48px] leading-[1.04] font-bold tracking-[-0.035em] whitespace-nowrap text-vice-pink lg:mt-0.5 lg:text-[60px] lg:leading-[1.02]">
          {identity.name}
        </h1>
      </Output>

      <Command line={role} className="mt-5 lg:mt-[22px]" />
      <Output shown={term.output(1)}>
        <p className="mt-1 text-[19px] leading-snug font-semibold text-foreground lg:mt-1.5 lg:text-xl">{identity.role}</p>
        <p className="text-[14.5px] text-dim lg:text-[15px]">{identity.location}</p>
      </Output>

      <Command line={now} className="mt-5 lg:mt-[22px]" />
      <Output shown={term.output(2)}>
        <p className="mt-1 max-w-[38ch] text-[15px] leading-relaxed lg:mt-1.5 lg:text-[15.5px]">{identity.pitch}</p>
      </Output>

      <Command line={open} className="mt-5 lg:mt-[22px]" />
      <Output shown={term.output(3)} className="mt-0.5 flex flex-wrap gap-x-5 lg:mt-1.5 lg:gap-x-6">
        <TermLink href={links.resume}>résumé</TermLink>
        <TermLink href={links.github}>github</TermLink>
        <TermLink href={links.linkedin}>linkedin</TermLink>
        <button type="button" className="term-link" onClick={() => copyEmail(links.email)}>
          email<span className="sr-only">: copy the address</span>
        </button>
      </Output>

      {term.done ? (
        <Shell key={term.run} onOpen={onOpen} onReplay={term.replay} />
      ) : (
        <p aria-hidden="true" className="term-cmd term-prompt mt-1.5 opacity-0 lg:mt-[22px]">
          $
        </p>
      )}
    </div>
  )
}

export function ReplayButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="term-replay" onClick={onClick}>
      replay<span className="sr-only"> the intro</span>
    </button>
  )
}

/** Desktop: the terminal is a card of its own, pinned beside the windows. It never goes to the background. */
export function TerminalCard({ term, onOpen }: { term: Terminal; onOpen: (id: WindowId) => void }) {
  return (
    <div className="term-card">
      <div className="win-bar h-[38px] shrink-0">
        {/* gray: this card can't be closed, minimized or made full screen */}
        <TrafficLights />
        <p className="win-title font-semibold text-faint">{terminal.title}</p>
        <ReplayButton onClick={term.replay} />
      </div>
      <div className="flex min-h-0 flex-col px-[26px] pt-[22px] pb-[26px]">
        <TerminalOutput term={term} onOpen={onOpen} />
      </div>
    </div>
  )
}
