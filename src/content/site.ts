import type { ExperienceEntry, Project, Section, Segment } from "./types"

/*
  Everything a visitor reads lives here. Facts come from resume17.pdf (2017) and the public
  LinkedIn profile; anything newer arrives through `npm run linkedin:import` (see README).
  Copy marked DRAFT was written from those facts and is Lawrence's to rewrite.
*/

export const identity = {
  greeting: "(hey! I'm...)",
  name: "lawrencepark",
  role: "software developer.",
  location: "greater nyc area",
  // DRAFT: one-line pitch drawn from LinkedIn (LiveIntent now, Hearst before).
  pitch: "Software engineer at LiveIntent. Before that, ads, subscriptions and privacy for Hearst's 100+ digital brands.",
}

export const links = {
  resume: "/assets/resume17.pdf",
  github: "https://github.com/lawrence",
  linkedin: "https://www.linkedin.com/in/lawrence-park",
  email: "12parkL@gmail.com",
}

export const sections: Section[] = [
  { id: "about", label: "about" },
  { id: "experience", label: "experience" },
  { id: "projects", label: "projects" },
]

// DRAFT: about copy written from LinkedIn and résumé facts.
export const about: Segment[][] = [
  [
    "I'm a software engineer in the greater NYC area with a ",
    { strong: "B.S. in computer science from Rutgers" },
    ". Since 2022 I've been at ",
    { strong: "LiveIntent, a Zeta Global Company" },
    ".",
  ],
  [
    "Before that I spent three and a half years on ",
    { strong: "Hearst's Monetization Ads Product team" },
    ", working on the self-hosted ad stack and the subscription and GDPR/CCPA privacy features behind Hearst's 100+ digital brands. I also cut third-party data pipelines from hours to minutes with PHP, MySQL and AWS.",
  ],
  [
    "I started on the infrastructure side. At the ",
    { strong: "NYC Mayor's Office of Housing Recovery Operations" },
    " I kept 150+ Azure servers healthy for the office handling Hurricane Sandy relief funds, and wrote the PowerShell and Python that cut its cloud bill by about 30%. At Rutgers I built ",
    { link: "mapbR", href: "https://mapbr.lare.me" },
    ", a small tool for sharing Mapbox maps as mobile-friendly pages.",
  ],
  ["I work in English and Korean."],
]

/*
  Hand-kept experience. LinkedIn positions merge over these by company + title:
  LinkedIn supplies dates and titles, this file keeps the summary and tags it already has.
  A draft row disappears once LinkedIn brings in a position at the same company.
*/
// Placeholders for roles we know exist but have no details for. The ternary makes production
// builds drop this data entirely, not just hide it.
export const draftExperience: ExperienceEntry[] = import.meta.env.DEV
  ? [
      {
        id: "liveintent",
        title: "Role from LinkedIn",
        company: "LiveIntent, Inc.",
        start: "2099-01",
        end: null,
        label: "from linkedin",
        summary: "Role, dates and highlights fill in from your LinkedIn export. Draft rows show in dev only and never ship.",
        draft: true,
      },
    ]
  : []

export const experience: ExperienceEntry[] = [
  {
    id: "hearst",
    title: "Software Engineer",
    company: "Hearst Digital Media",
    start: "2018-06",
    end: "2021-12",
    // DRAFT: condensed from the LinkedIn description.
    summary:
      "Monetization Ads Product team, owning ads, subscriptions and GDPR/CCPA privacy across Hearst's 100+ digital brands. Built features and optimizations in the self-hosted ES6 ad stack, cut third-party data pipelines from hours to minutes with PHP, MySQL and AWS, and shipped CMS sponsorships and AMP ad and privacy flows with the API, React and CMS teams.",
    tags: ["PHP", "JavaScript", "AWS", "MySQL", "Docker", "Google Ad Manager"],
  },
  {
    id: "rutgers-research",
    title: "Independent Research",
    company: "Rutgers New Brunswick",
    start: "2017-01",
    end: "2017-05",
    label: "spring 2017",
    summary:
      "Built and shipped mapbR with jQuery, Bootstrap and Mapbox for sharing Mapbox maps as mobile-first pages. Combed CSV and JSON location data in Python to study heavy-traffic daily activity, with Prof. Desheng Zhang and Zhihan Fang.",
    tags: ["Python", "JavaScript", "jQuery", "Mapbox", "Bootstrap"],
  },
  {
    id: "nyc-devops",
    title: "Developer Operations Engineer",
    company: "NYC Mayor's Office, Housing Recovery Operations IT",
    // The résumé says "September 2015 - January 2016 (1 year and 5 months)"; those disagree. Confirm.
    start: "2015-09",
    end: "2016-01",
    summary:
      "Monitored and maintained 150+ Azure servers across dev, staging and production. Cut Azure spend about 30% with PowerShell and Azure API reporting, leaner databases and backups, and scheduled shutdowns. Built ERPM password-rotation protocols and closed 250+ tickets across CRM, Azure, MSSQL and SharePoint.",
    tags: ["Azure", "PowerShell", "Python", "MSSQL", "SharePoint", "ERPM"],
  },
  {
    id: "nyc-intern",
    title: "IT Developer Intern",
    company: "NYC Mayor's Office, Housing Recovery Operations IT",
    start: "2015-05",
    end: "2015-09",
    summary:
      "Built small tools in Python, JavaScript and PowerShell on Keynote, Incapsula and Microsoft monitoring APIs. Built and managed SharePoint and CRM dev sites, and wrote 50+ docs on Azure, PowerShell, CRM, Active Directory and MS SQL.",
    tags: ["Python", "JavaScript", "PowerShell", "SharePoint", "Dynamics CRM"],
  },
  {
    id: "rutgers-hackerspace",
    title: "Hackerspace Assistant",
    company: "Rutgers Lab for Computer Science Research",
    start: "2012-09",
    end: "2014-09",
    summary:
      "Set up and maintained CentOS, Ubuntu and Windows workstations for student research, ran VirtualBox backups and restores, and wrote beginner guides to the hackerspace's tools.",
    tags: ["Linux", "Windows", "VirtualBox"],
  },
]

export const projects: Project[] = [
  {
    id: "mapbr2",
    title: "mapbR 2",
    summary:
      "A rebuild of mapbR that pins time-stamped points on a street atlas and plays the day minute by minute. Bring a CSV or Mapbox tileset, or watch 1.38M NYPD complaints.",
    tags: ["TypeScript", "React", "MapLibre GL", "shadcn/ui"],
    href: "https://mapbr2.lare.me",
    thumbSeed: 13,
  },
  {
    id: "mapbr",
    title: "mapbR",
    summary: "Turns a Mapbox-made map into a shareable, mobile-friendly page, with a slider that filters the data by time split.",
    tags: ["JavaScript", "Mapbox GL", "Bootstrap"],
    href: "https://mapbr.lare.me",
    thumbSeed: 7,
  },
  {
    id: "azure-vm-migration",
    title: "Azure VM Migration Automation",
    summary: "Moves VHD files between Azure storage accounts and reports live status in the PowerShell console.",
    tags: ["PowerShell", "Azure"],
    thumbSeed: 3,
  },
  {
    id: "bank",
    title: "Multithreaded Bank System",
    summary: "A multi-threaded, pseudo client-server bank written in C, the final project for Systems Programming.",
    tags: ["C"],
    thumbSeed: 11,
  },
  {
    id: "indexer",
    title: "Indexer",
    summary: "Counts every word in a set of text files and writes them, alphabetized, to JSON. Written in C.",
    tags: ["C"],
    thumbSeed: 5,
  },
]

// DRAFT: closing copy.
export const contact = {
  heading: "let's talk",
  body: "Email is the fastest way to reach me. The résumé has the full history.",
}

export const palette = ["#ff87d7", "#ffafd7", "#d7afff", "#afafd7", "#87ffff", "#afffff", "#afffd7", "#00ffaf", "#ffffaf"]
