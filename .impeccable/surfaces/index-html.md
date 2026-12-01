---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: ["src/App.tsx"]
---

Scope: lare.me home, the whole one-page site. Visitor mode: Persuade (recruiter-first personal site).
Audience and job: recruiters and hiring managers scan role, company, dates and stack, then take the résumé or make contact.
Constraints: real facts only (2017 résumé, LinkedIn export); missing roles render as dev-only draft slots. Locked from the mock round: variant "b · tabs" with three swaps (user, 2026-11-30): section buttons from variant a (no sliding fill), the pointer line highlight from variant a, projects from variant c, variant a's chevron-and-highlight hover on entries, and pills for technologies. User asks: greeting above the name; section links as rounded buttons; must not read as a copy of the reference site.

## Direction contract

THESIS: lare.me reads like Lawrence's own editor. Every UI role takes a Vice syntax role: the name is a function (pink), the greeting is a comment (lavender), dates and tags are strings (mint), section heads are markdown headings (ice). Refuses the reference's line-indicator nav, page-wide cursor glow, sibling dimming and left date gutter.
OWN-WORLD: #303030 charcoal ground, white headings, #C8C8C8 body, #4A4A4A rules. Pink #FF87D7 name and timeline nodes; cyan #87FFFF for the active section button and focus; mint #AFFFD7 dates and filled technology pills; lilac #D7AFFF companies; lavender #AFAFD7 greeting and footnote; ice #AFFFFF button-hover fill on #303030; selection #878787. Helvetica Neue bold lowercase display; section heads with a trailing 3px rule; stacked rounded outline section buttons; a faint full-width current-line band that follows the pointer; Vice swatch row as the sign-off.
STORY: The visitor sees greeting, name, title, location, section tabs, résumé and links at once; scrolls about, experience (commit-log timeline) and projects (rows with editor-minimap thumbnails on the left); ends on "let's talk" and copies the email or opens the résumé.
FIRST VIEWPORT: Desktop: sticky left column with "(hey! I'm...)" above a 56px pink "lawrencepark" and a white blinking caret, "software developer.", "greater nyc area", one-line pitch, then three stacked full-width rounded outline buttons (about / experience / projects), the active one in cyan; résumé outline button (primary action) and GitHub, LinkedIn, copy-email icons at the column foot. Right column opens on the about paragraphs, then the experience timeline. Phone: stacked identity, then the same three buttons stick to the top in a row.
FORM: two-column sticky-aside portfolio from the user's pinned reference, re-cut as variant b. seed: none (pinned) "use this simple site (https://brittanychiang.com) as an example to upgrade my website in terms of interaction and format but use my fonts and loose theme" / "use the vice theme for colors" / "Build b · tabs" / "add in the hover line highlighting from the first mock. add the project from the third mock ... use the buttons from the first mock". Signature: load sequence that types the name behind a caret; the pointer line band; the timeline rule fills pink as you scroll through experience; hovered entries lift onto a raised plate while the pink chevron slides and the title turns pink; project cards glow where the pointer sits.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
