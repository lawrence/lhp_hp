/** "YYYY-MM", e.g. "2015-09". */
export type YearMonth = string

/** A run of about-copy: plain text, bold text, or a link. */
export type Segment = string | { strong: string } | { link: string; href: string }

export interface ExperienceEntry {
  id: string
  title: string
  company: string
  start: YearMonth
  /** null means "present". */
  end: YearMonth | null
  /** Overrides the formatted date range, e.g. "spring 2017". */
  label?: string
  summary?: string
  tags?: string[]
  href?: string
  /** Placeholder for a role we know exists but have no details for. Shown in dev only. */
  draft?: boolean
  source?: "manual" | "linkedin"
}

export interface Project {
  id: string
  title: string
  summary: string
  tags: string[]
  href?: string
  /** Seed for the editor-minimap thumbnail, used when there's no screenshot. */
  thumbSeed: number
  /** A screenshot of the app, toned to the Vice palette (public/assets/projects). */
  thumb?: string
}

/** Everything on the page is a window. "home" is the terminal, a window of its own on phones. */
export type WindowId = "home" | "about" | "experience" | "projects" | "contact"

export interface WindowDef {
  id: Exclude<WindowId, "home">
  /** Footer (dock) button label. */
  label: string
  /** Title-bar name, plus an optional kind after the dash ("about — notes"). */
  title: string
  kind?: string
}

/* Shape written by scripts/import-linkedin.mjs from LinkedIn's "Get a copy of your data" export. */

export interface LinkedInPosition {
  company: string
  title: string
  description: string
  location: string
  start: YearMonth | null
  end: YearMonth | null
}

export interface LinkedInExport {
  importedAt: string | null
  source: string | null
  profile: { headline: string; summary: string; geo: string } | null
  positions: LinkedInPosition[]
  education: { school: string; degree: string; start: YearMonth | null; end: YearMonth | null; notes: string }[]
  certifications: { name: string; authority: string; url: string; start: YearMonth | null; end: YearMonth | null }[]
  languages: { name: string; proficiency: string }[]
  skills: string[]
  projects: { title: string; description: string; url: string; start: YearMonth | null; end: YearMonth | null }[]
}
