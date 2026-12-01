import type { ReactNode } from "react"
import { m, useReducedMotion, type Variants } from "motion/react"
import { ArrowUpRight, Mail } from "lucide-react"
import { GitHubIcon, LinkedInIcon } from "@/components/BrandIcons"
import { SectionNav } from "@/components/SectionNav"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { identity, links } from "@/content"
import type { Section } from "@/content/types"
import { copyEmail } from "@/lib/copyEmail"
import { useTypewriter } from "@/hooks/useTypewriter"

const EASE_OUT = [0.16, 1, 0.3, 1] as const

// One authored load moment: the greeting surfaces, the name types in, the rest settles in from a soft blur.
const column: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.32 } },
}
const rise: Variants = {
  hidden: { opacity: 0, y: 8, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.6, ease: EASE_OUT } },
}
// Reduced motion: no blur, no travel, just a short fade.
const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.2 } },
}

type Props = {
  active: Section["id"]
  onSelect: (id: Section["id"]) => void
}

export function Identity({ active, onSelect }: Props) {
  const reduce = useReducedMotion()
  const typed = useTypewriter(identity.name, !reduce)
  const item = reduce ? fade : rise

  return (
    <m.header
      initial="hidden"
      animate="show"
      variants={column}
      className="pt-14 pb-10 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:py-[clamp(40px,10vh,88px)]"
    >
      <div>
        <m.p
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="mb-2 text-lg font-medium text-vice-lav"
        >
          {identity.greeting}
        </m.p>
        <h1
          aria-label={identity.name}
          className="text-[clamp(2.5rem,10vw,3.5rem)] leading-none font-bold tracking-[-0.035em] whitespace-nowrap text-vice-pink"
        >
          <span aria-hidden="true">{typed}</span>
          <span aria-hidden="true" className="caret" />
        </h1>
        <m.p variants={item} className="mt-[18px] text-xl font-semibold tracking-[-0.01em] text-foreground">
          {identity.role}
        </m.p>
        <m.p variants={item} className="mt-0.5 text-dim">
          {identity.location}
        </m.p>
        <m.p variants={item} className="mt-4 max-w-[34ch]">
          {identity.pitch}
        </m.p>

        <m.nav variants={item} aria-label="On this page" className="mt-10 hidden lg:block">
          <SectionNav layout="stack" active={active} onSelect={onSelect} />
        </m.nav>
      </div>

      <m.div variants={item} className="mt-8 flex flex-wrap items-center gap-x-2 gap-y-3 lg:gap-x-[18px]">
        <Button asChild variant="vice" size="vice">
          <a href={links.resume} target="_blank" rel="noopener">
            résumé
            <ArrowUpRight aria-hidden="true" strokeWidth={2.25} />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
        <IconLink label="GitHub" href={links.github}>
          <GitHubIcon className="size-[22px]" />
        </IconLink>
        <IconLink label="LinkedIn" href={links.linkedin}>
          <LinkedInIcon className="size-[22px]" />
        </IconLink>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="icon-link" size="icon" className="max-lg:size-11" onClick={() => copyEmail(links.email)}>
              <Mail aria-hidden="true" className="size-[22px]" strokeWidth={2} />
              <span className="sr-only">Copy email address</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>copy email</TooltipContent>
        </Tooltip>
      </m.div>
    </m.header>
  )
}

function IconLink({ label, href, children }: { label: string; href: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button asChild variant="icon-link" size="icon" className="max-lg:size-11">
          <a href={href} target="_blank" rel="noopener">
            {children}
            <span className="sr-only">{label} (opens in a new tab)</span>
          </a>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label.toLowerCase()}</TooltipContent>
    </Tooltip>
  )
}
