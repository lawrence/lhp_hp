# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React + TypeScript, Tailwind CSS v4, shadcn/ui as the component library, Motion for animation (user choice, 2026-11-30). Static build deployed to GitHub Pages from `lawrence/lhp_hp`; the custom domain `lare.me` (CNAME) must keep working.

## Users

Recruiters and hiring managers evaluating Lawrence Park. They arrive from LinkedIn, an email, or a résumé link, on desktop or phone, and need to scan roles, companies, dates and stack fast, then grab the résumé or reach out.

## Product Purpose

Lawrence Park's personal site (lare.me). Success: within one scroll a recruiter knows who he is, what he has done, and how to get the résumé or contact him.

## Positioning

It is Lawrence's own: his voice ("(hey! I'm...)", "lawrencepark" as one word, lowercase display copy), his history, and his projects (mapbR), not a template portfolio.

## Capabilities and Constraints

- One page: about, experience, projects, résumé link, contact links (LinkedIn, GitHub, email, résumé PDF).
- All content lives in one typed content file so updates never touch layout code.
- LinkedIn content comes from LinkedIn's official data export via an import script. The public profile hides experience without sign-in, and scraping is off the table.
- Hosted on GitHub Pages; moving from the static `master` branch to a built `dist/` needs a Pages-from-Actions switch in repo settings.

## Brand Commitments

- Voice: lowercase display copy, "(hey! I'm...)", "lawrencepark", "greater nyc area", "software engineer." (the old site and 2017 résumé said "software developer."; changed to match LinkedIn, user, 2026-12-05).
- Fonts: Helvetica Neue / Helvetica / Arial, the stack the current site and résumé use. User: "use my fonts".
- Colors: the user's Vice editor theme (`Vice.tmTheme`). User: "use the vice theme for colors".
- Format and interaction reference: brittanychiang.com. User: "use this simple site ... as an example to upgrade my website in terms of interaction and format". Its layout and interaction patterns and craft bar, never its content, colors or fonts.

## Evidence on Hand

- `assets/resume17.pdf` (2017): Independent Research at Rutgers New Brunswick (built mapbR), Developer Operations Engineer and IT Developer Intern at NYC Mayor's Office: Housing Recovery Operations IT, Hackerspace Assistant at Rutgers Lab for Computer Science Research; projects (MultiThreaded Bank System, Azure VM Migration Automation, Indexer); skills; B.S. Computer Science, Rutgers New Brunswick, class of 2017.
- LinkedIn public profile (linkedin.com/in/lawrence-park): New York City Metropolitan Area; LiveIntent, Inc. listed; Rutgers University-New Brunswick; Certified Professional ERPM (Liberman Software, Jun 2016); English (native or bilingual), Korean (professional working).
- mapbR live at mapbr.lare.me; source at github.com/lawrence/mapbR.
- Not on hand: any role, title or date after 2017. Never invent them; they come from the LinkedIn export.
- Open discrepancy: the résumé gives the DevOps role as "September 2015 – January 2016 (1 year and 5 months)"; dates and duration disagree.

## Product Principles

1. Recruiter reading order: role, company, dates, stack, scannable in seconds.
2. Real facts only. Missing content is a visible draft slot in development and absent in production.
3. Sounds like Lawrence: lowercase, plain, a little playful.
4. Motion orients (where am I, what is under the cursor) and never holds content back.

## Accessibility & Inclusion

Honor prefers-reduced-motion, full keyboard navigation with visible focus, WCAG AA contrast on the charcoal ground.
