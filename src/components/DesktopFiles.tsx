import { ArrowUpRight } from "lucide-react"
import { DESKTOP_PHOTO_ID, preloadPortrait } from "@/components/PhotoWindow"
import { links, portrait, projects } from "@/content"

/** The project that sits on the desktop: the first one with a screenshot and somewhere to go. */
const pinned = projects.find((p) => p.thumb && p.href)
const resumeFile = links.resume.split("/").pop()

/** A document icon in the Vice grays, tagged pink the way Finder tags a PDF. */
function PdfIcon() {
  return (
    <svg width="44" height="53" viewBox="0 0 48 58" aria-hidden="true">
      <path
        d="M10 1.5h20.5l12 12V52a4.5 4.5 0 0 1-4.5 4.5H10A4.5 4.5 0 0 1 5.5 52V6A4.5 4.5 0 0 1 10 1.5Z"
        fill="#3a3a3a"
        stroke="#8c8c8c"
        strokeWidth="1.5"
      />
      <path d="M30.5 1.5V10a3.5 3.5 0 0 0 3.5 3.5h8.5Z" fill="#2a2a2a" stroke="#8c8c8c" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M13 22h17M13 28h22M13 34h13" stroke="#6c6c6c" strokeWidth="2" strokeLinecap="round" />
      <rect x="11" y="41" width="26" height="11" rx="2.5" fill="#ff87d7" />
      <text x="24" y="49.6" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#303030">
        PDF
      </text>
    </svg>
  )
}

/**
 * What's on the desktop once every window is tucked away: the résumé, the photo and a project, as
 * files in the corner. They're the three things a visitor is most likely after, so the empty desktop
 * hands them over. Plain links and a button, so one click or Enter opens them.
 */
export function DesktopFiles({ onOpenPhoto, photoOpen }: { onOpenPhoto: () => void; photoOpen: boolean }) {
  return (
    <ul className="desk-files" aria-label="On the desktop">
      <li>
        <a className="desk-file" href={links.resume} target="_blank" rel="noopener">
          <span className="desk-art">
            <PdfIcon />
          </span>
          <span className="desk-name">{resumeFile}</span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </li>
      <li>
        <button
          id={DESKTOP_PHOTO_ID}
          type="button"
          className="desk-file"
          aria-haspopup="dialog"
          aria-expanded={photoOpen}
          onClick={onOpenPhoto}
          onPointerEnter={preloadPortrait}
          onFocus={preloadPortrait}
        >
          <span className="desk-art">
            <img data-zoom="" className="desk-photo" src={portrait.src} alt="" width={50} height={50} decoding="async" />
          </span>
          <span className="desk-name">{portrait.file}</span>
          <span className="sr-only">: open the photo</span>
        </button>
      </li>
      {pinned && (
        <li>
          <a className="desk-file" href={pinned.href} target="_blank" rel="noopener">
            <span className="desk-art">
              <img className="desk-shot" src={pinned.thumb} alt="" width={68} height={46} loading="lazy" decoding="async" />
              {/* the arrow Finder puts on an alias: this one leads somewhere else */}
              <span className="desk-alias">
                <ArrowUpRight aria-hidden="true" strokeWidth={2.5} className="size-[11px]" />
              </span>
            </span>
            <span className="desk-name">{pinned.title}</span>
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </li>
      )}
    </ul>
  )
}
