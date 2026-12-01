import { ArrowUpRight, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { contact, links, palette } from "@/content"
import { copyEmail } from "@/lib/copyEmail"

export function ContactActions() {
  return (
    <>
      <p className="max-w-[52ch]">{contact.body}</p>
      <div className="mt-5 flex flex-wrap gap-2.5">
        <Button variant="vice" size="vice" onClick={() => copyEmail(links.email)}>
          copy email
          <Copy aria-hidden="true" strokeWidth={2.25} />
        </Button>
        <Button asChild variant="vice-outline" size="vice">
          <a href={links.linkedin} target="_blank" rel="noopener">
            linkedin
            <ArrowUpRight aria-hidden="true" strokeWidth={2.25} />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
        <Button asChild variant="vice-outline" size="vice">
          <a href={links.resume} target="_blank" rel="noopener">
            résumé
            <ArrowUpRight aria-hidden="true" strokeWidth={2.25} />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
      </div>
    </>
  )
}

/** Sign-off: the Vice palette as a row of swatches. */
export function Footer() {
  return (
    <footer className="flex flex-wrap items-center gap-3.5 text-sm text-vice-lav">
      <span aria-hidden="true" className="flex gap-[5px]">
        {palette.map((c) => (
          <span key={c} className="size-3 rounded-full" style={{ background: c }} />
        ))}
      </span>
      <span>colored with vice.</span>
    </footer>
  )
}
