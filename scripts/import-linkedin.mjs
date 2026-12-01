#!/usr/bin/env node
/*
  Import LinkedIn's own data export into src/content/linkedin.json.

    npm run linkedin:import -- ~/Downloads/Basic_LinkedInDataExport_12-01-2026.zip
    npm run linkedin:import -- ~/Downloads/linkedin-export/        (an unzipped folder works too)

  Get the export from LinkedIn: Settings & Privacy → Data privacy → Get a copy of your data.
  The smaller archive (Profile, Positions, Education, Skills…) is enough and usually arrives
  by email within minutes. Nothing here talks to LinkedIn; it only reads the files you downloaded.
*/
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { strFromU8, unzipSync } from "fflate"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const outFile = join(root, "src/content/linkedin.json")

const input = process.argv[2]
if (!input) {
  console.error("Usage: npm run linkedin:import -- <LinkedIn export .zip or folder>")
  process.exit(1)
}
const inputPath = resolve(input)

/** Load every CSV in the export, keyed by lower-case file name ("positions.csv"). */
function loadCsvFiles(path) {
  const files = new Map()
  let stat
  try {
    stat = statSync(path)
  } catch {
    console.error(`Can't find ${path}. Check the path to the export you downloaded.`)
    process.exit(1)
  }
  if (stat.isDirectory()) {
    const walk = (dir) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name)
        if (statSync(p).isDirectory()) walk(p)
        else if (name.toLowerCase().endsWith(".csv")) files.set(name.toLowerCase(), readFileSync(p, "utf8"))
      }
    }
    walk(path)
  } else if (path.toLowerCase().endsWith(".zip")) {
    const entries = unzipSync(new Uint8Array(readFileSync(path)), {
      filter: (f) => f.name.toLowerCase().endsWith(".csv"),
    })
    for (const [name, bytes] of Object.entries(entries)) files.set(basename(name).toLowerCase(), strFromU8(bytes))
  } else {
    console.error("Pass the LinkedIn export .zip, or the folder you unzipped it into.")
    process.exit(1)
  }
  return files
}

/** RFC 4180-ish CSV: quoted fields, doubled quotes, newlines inside quotes, CRLF. */
function parseCsv(text) {
  const rows = []
  let row = []
  let field = ""
  let quoted = false
  const src = text.replace(/^﻿/, "")
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        field += '"'
        i++
      } else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ",") {
      row.push(field)
      field = ""
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++
      row.push(field)
      rows.push(row)
      row = []
      field = ""
    } else field += c
  }
  if (field !== "" || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

/** Rows as objects. Some exports open with a "Notes:" preamble, so find the header by a known column. */
function table(files, name, keyColumn) {
  const text = files.get(name.toLowerCase())
  if (!text) return []
  const rows = parseCsv(text)
  const h = rows.findIndex((r) => r.some((c) => c.trim() === keyColumn))
  if (h < 0) return []
  const header = rows[h].map((c) => c.trim())
  return rows
    .slice(h + 1)
    .filter((r) => r.some((c) => c.trim() !== ""))
    .map((r) => Object.fromEntries(header.map((k, i) => [k, (r[i] ?? "").trim()])))
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]

/** "Sep 2015" | "2015" | "09/2015" | "2015-09" → "2015-09"; blank → null. */
function ym(value) {
  const v = (value ?? "").trim()
  if (!v) return null
  let m = v.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/)
  if (m) {
    const i = MONTHS.indexOf(m[1].toLowerCase())
    if (i >= 0) return `${m[2]}-${String(i + 1).padStart(2, "0")}`
  }
  m = v.match(/^(\d{1,2})\/(\d{4})$/)
  if (m) return `${m[2]}-${m[1].padStart(2, "0")}`
  m = v.match(/^(\d{4})-(\d{2})/)
  if (m) return `${m[1]}-${m[2]}`
  m = v.match(/^(\d{4})$/)
  if (m) return `${m[1]}-01`
  return null
}

const files = loadCsvFiles(inputPath)
if (files.size === 0) {
  console.error("No CSV files found in that export.")
  process.exit(1)
}

const profileRow = table(files, "Profile.csv", "First Name")[0]
const data = {
  importedAt: new Date().toISOString(),
  source: basename(inputPath),
  profile: profileRow
    ? { headline: profileRow["Headline"] ?? "", summary: profileRow["Summary"] ?? "", geo: profileRow["Geo Location"] ?? "" }
    : null,
  positions: table(files, "Positions.csv", "Company Name").map((r) => ({
    company: r["Company Name"],
    title: r["Title"],
    description: r["Description"] ?? "",
    location: r["Location"] ?? "",
    start: ym(r["Started On"]),
    end: ym(r["Finished On"]),
  })),
  education: table(files, "Education.csv", "School Name").map((r) => ({
    school: r["School Name"],
    degree: r["Degree Name"] ?? "",
    start: ym(r["Start Date"]),
    end: ym(r["End Date"]),
    notes: r["Notes"] ?? "",
  })),
  certifications: table(files, "Certifications.csv", "Name").map((r) => ({
    name: r["Name"],
    authority: r["Authority"] ?? "",
    url: r["Url"] ?? "",
    start: ym(r["Started On"]),
    end: ym(r["Finished On"]),
  })),
  languages: table(files, "Languages.csv", "Name").map((r) => ({ name: r["Name"], proficiency: r["Proficiency"] ?? "" })),
  skills: table(files, "Skills.csv", "Name").map((r) => r["Name"]).filter(Boolean),
  projects: table(files, "Projects.csv", "Title").map((r) => ({
    title: r["Title"],
    description: r["Description"] ?? "",
    url: r["Url"] ?? "",
    start: ym(r["Started On"]),
    end: ym(r["Finished On"]),
  })),
}

writeFileSync(outFile, JSON.stringify(data, null, 2) + "\n")

const n = (k) => data[k].length
console.log(`Wrote src/content/linkedin.json from ${data.source}`)
console.log(
  `  ${n("positions")} positions · ${n("education")} education · ${n("certifications")} certifications · ` +
    `${n("languages")} languages · ${n("skills")} skills · ${n("projects")} projects`,
)
if (n("positions") === 0) console.log("  No Positions.csv rows found; the site keeps its hand-kept experience.")
console.log("Run `npm run dev` to see it merged into the experience timeline.")
