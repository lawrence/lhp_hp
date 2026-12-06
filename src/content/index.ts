import linkedinJson from "./linkedin.json"
import { draftExperience, experience as manualExperience } from "./site"
import type { ExperienceEntry, LinkedInExport, YearMonth } from "./types"

export * from "./site"

const linkedin = linkedinJson as LinkedInExport

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[.,'’]/g, "")
    .replace(/\b(inc|llc|ltd|corp|co)\b/g, "")
    .replace(/\s+/g, " ")
    .trim()

/** Same title, and one company name contains the other ("NYC Mayor's Office" ⊂ "NYC Mayor's Office, Housing…"). */
const sameCompany = (a: string, b: string) => {
  const x = norm(a)
  const y = norm(b)
  return x === y || x.startsWith(y) || y.startsWith(x)
}
// Words that say nothing about which employer it is.
const STOP = new Set(["company", "group", "global", "office", "team", "nyc", "new", "york", "city"])
const companyWords = (s: string) =>
  new Set(
    norm(s)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4 && !STOP.has(w)),
  )
const shareCompanyWord = (a: string, b: string) => {
  const words = companyWords(a)
  return [...companyWords(b)].some((w) => words.has(w))
}

type Matchable = { company: string; title: string; start: string | null }

/**
 * The same role when the titles match at the same company, or when both start in the same month
 * at companies that share a name word. LinkedIn and the résumé word roles differently
 * ("DevOps Engineer" vs "Developer Operations Engineer"), but the start month and employer hold.
 */
const samePosition = (a: Matchable, b: Matchable) =>
  (norm(a.title) === norm(b.title) && sameCompany(a.company, b.company)) ||
  (a.start !== null && a.start === b.start && shareCompanyWord(a.company, b.company))

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

/**
 * Merge hand-kept entries with LinkedIn positions.
 * LinkedIn wins on title, company and dates; the hand-kept entry keeps its summary and tags.
 * Drafts drop out once LinkedIn has any position at the same company.
 */
function mergeExperience(manual: ExperienceEntry[], li: LinkedInExport): ExperienceEntry[] {
  const fromLinkedIn = li.positions.filter((p) => p.title && p.company && p.start)
  const unmatched = new Set(manual.filter((m) => !m.draft))

  const merged: ExperienceEntry[] = fromLinkedIn.map((p) => {
    const m = [...unmatched].find((x) => samePosition(x, p))
    if (m) unmatched.delete(m)
    return {
      id: m?.id ?? slug(`${p.company}-${p.title}`),
      title: p.title,
      company: p.company,
      start: p.start as YearMonth,
      end: p.end,
      label: m?.label,
      summary: m?.summary ?? (p.description.replace(/\s*\n+\s*/g, " ").trim() || undefined),
      tags: m?.tags,
      href: m?.href,
      source: "linkedin",
    }
  })

  const rest = manual.filter((m) =>
    m.draft ? !fromLinkedIn.some((p) => sameCompany(p.company, m.company)) : unmatched.has(m),
  )

  return [...merged, ...rest]
    .filter((e) => import.meta.env.DEV || !e.draft)
    .sort((a, b) => (b.end ?? "9999-12").localeCompare(a.end ?? "9999-12") || b.start.localeCompare(a.start))
}

export const experienceEntries = mergeExperience([...draftExperience, ...manualExperience], linkedin)

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
const year = (ym: YearMonth) => ym.slice(0, 4)
const month = (ym: YearMonth) => MONTHS[Number(ym.slice(5, 7)) - 1] ?? ""

/** "2015 — 2016", "may — sep 2015", "2021 — present". */
export function formatRange(e: Pick<ExperienceEntry, "start" | "end" | "label">): string {
  if (e.label) return e.label
  if (!e.end) return `${year(e.start)} — present`
  if (year(e.start) === year(e.end)) return `${month(e.start)} — ${month(e.end)} ${year(e.end)}`
  return `${year(e.start)} — ${year(e.end)}`
}

/** Months in a role, counting both the first and last month the way LinkedIn does; a current role runs through this month. */
function monthsIn(e: Pick<ExperienceEntry, "start" | "end">): number {
  const [sy, sm] = e.start.split("-").map(Number)
  const now = new Date()
  const [ey, em] = e.end ? e.end.split("-").map(Number) : [now.getFullYear(), now.getMonth() + 1]
  return Math.max(1, (ey - sy) * 12 + (em - sm) + 1)
}

/** "4 months", "1.5 years", "5 years": months under a year, then years to the nearest half. */
export function formatDuration(e: Pick<ExperienceEntry, "start" | "end">): string {
  const months = monthsIn(e)
  if (months < 12) return months === 1 ? "1 month" : `${months} months`
  const years = Math.round((months / 12) * 2) / 2
  return years === 1 ? "1 year" : `${years} years`
}

/** Machine-readable range for <time> and screen readers. */
export function describeRange(e: Pick<ExperienceEntry, "start" | "end">): string {
  return `${month(e.start)} ${year(e.start)} to ${e.end ? `${month(e.end)} ${year(e.end)}` : "present"}`
}
