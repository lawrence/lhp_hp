import { ArrowUpRight, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { contact, links, palette } from "@/content"
import { copyEmail } from "@/lib/copyEmail"
import { cn } from "@/lib/utils"

/** The let's talk dialog: one line, then the three ways to reach Lawrence. Copying the email is the main one. */
export function ContactDialog() {
  return (
    <>
      <p className="max-w-[30ch] text-[19px] leading-normal text-foreground lg:text-xl">{contact.body}</p>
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
