/*
  Real terminals open by saying when you were last here. This one remembers the same way: the time
  of each visit is kept in this browser's own storage and goes nowhere else.
*/
const LAST_KEY = "lare.last-login"
const VISIT_KEY = "lare.last-login.this-visit"

/** When this browser was last here before the visit in progress. Null on a first visit, or when storage is blocked. */
export function readLastLogin(): Date | null {
  try {
    // A reload inside one visit repeats what the visit first printed, instead of "a second ago".
    let prev = sessionStorage.getItem(VISIT_KEY)
    if (prev === null) {
      prev = localStorage.getItem(LAST_KEY) ?? ""
      sessionStorage.setItem(VISIT_KEY, prev)
      localStorage.setItem(LAST_KEY, String(Date.now()))
    }
    const t = Number(prev)
    return prev && Number.isFinite(t) ? new Date(t) : null
  } catch {
    return null
  }
}

const DAY = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" })
const DAY_AND_YEAR = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" })
const TIME = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" })
const lower = (s: string) => s.toLowerCase().replace(/,/g, "").replace(/\s+/g, " ")

/**
 * "today at 9:02 am", "tue dec 22 at 4:10 pm", or "dec 22 2025 at 4:10 pm" from another year.
 * `back` turns true once the day has changed, which is when a welcome back is earned.
 */
export function describeLastLogin(then: Date, now = new Date()): { when: string; back: boolean } {
  const time = lower(TIME.format(then))
  if (then >= now || then.toDateString() === now.toDateString()) return { when: `today at ${time}`, back: false }
  const day = then.getFullYear() === now.getFullYear() ? DAY.format(then) : DAY_AND_YEAR.format(then)
  return { when: `${lower(day)} at ${time}`, back: true }
}
