import type { ExperienceEntry, Project, Segment, WindowDef } from "./types"

/*
  Everything a visitor reads lives here. Facts come from resume17.pdf (2017) and the public
  LinkedIn profile; anything newer arrives through `npm run linkedin:import` (see README).
  Copy marked DRAFT was written from those facts and is Lawrence's to rewrite.
*/

export const identity = {
  greeting: "(hey! I'm...)",
  name: "lawrencepark",
  role: "software engineer.",
  location: "greater nyc area",
  // DRAFT: what's going on now (the terminal's `cat now`), from LinkedIn and the mapbr2 repo.
  pitch:
    "Software engineer at LiveIntent. On the side I'm rebuilding mapbR, a map project from college, so it can replay a whole day in the city, minute by minute.",
}

export const links = {
  resume: "/assets/resume17.pdf",
  github: "https://github.com/lawrence",
  linkedin: "https://www.linkedin.com/in/lawrence-park",
  email: "12parkL@gmail.com",
}

/*
  The page is a small desktop: a terminal that prints who Lawrence is, windows that open one at a
  time and can be moved, and a footer that works like the macOS Dock.
*/
export const terminal = {
  title: "lawrencepark — ~",
  // DRAFT: the commands that "print" the card. Each one's output is the identity line beneath it.
  commands: ["whoami", "cat role", "cat now", "open links"],
  // DRAFT: printed above the first command for a returning visitor. {when} is "today at 9:02 am" or "tue dec 22 at 4:10 pm".
  lastLogin: "last login: {when}.",
  // DRAFT: added when the last visit was on an earlier day.
  welcomeBack: "welcome back.",
}

export const windows: WindowDef[] = [
  { id: "about", label: "about", title: "about", kind: "notes" },
  { id: "experience", label: "experience", title: "experience", kind: "history" },
  { id: "projects", label: "projects", title: "projects", kind: "files" },
  { id: "contact", label: "contact", title: "let's talk" },
]

export const dock = {
  title: "sections — ~/lare.me",
  // DRAFT
  empty: "(all tucked away. pick a window below.)",
  // Read out by screen readers on a window's title-bar button (wide screens). The keys are in AppWindow.
  moveHint:
    "Arrow keys move this window. Shift with the left or right arrow tiles it to that side of the screen. Enter fills the screen. Home puts it back.",
}

/**
 * The photo at the top of about, cropped to the head and the top of the sweater. Clicking it opens
 * `full`, a wider crop, in its own window named after `file`.
 */
export const portrait = {
  src: "/assets/lawrence.jpg",
  full: "/assets/lawrence-full.jpg",
  file: "lawrence.jpg",
  alt: "Lawrence Park",
}

// DRAFT: the opening is Lawrence's own idea from his LinkedIn summary; the rest is LinkedIn and résumé facts.
export const about: Segment[][] = [
  [
    "I like building things that feel like home: you know where everything is, nothing fights you, and you can trust it. That goes for the parts you see and the parts you don't.",
  ],
  [
    "Right now I'm a software engineer at ",
    { strong: "LiveIntent" },
    ". Before that I spent three and a half years at ",
    { strong: "Hearst" },
    ", on the team behind ads, subscriptions and privacy for its 100+ magazine sites. I also untangled a set of data pipelines until jobs that took hours ran in minutes.",
  ],
  [
    "I got my start at the ",
    { strong: "New York City office handling Hurricane Sandy relief" },
    ", keeping 150+ Azure servers running and cutting the cloud bill by about 30%.",
  ],
  [
    "I studied computer science at Rutgers, where I built the first ",
    { link: "mapbR", href: "https://mapbr.lare.me" },
    ". I speak English and Korean.",
  ],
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
        id: "liveintent-draft",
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

// Each role links to the company's site; both Rutgers roles go to the Rutgers CS homepage.
export const experience: ExperienceEntry[] = [
  {
    // Title, company and dates come from LinkedIn; this entry only adds the link.
    id: "liveintent",
    title: "Software Engineer",
    company: "LiveIntent",
    start: "2022-01",
    end: null,
    href: "https://www.liveintent.com",
  },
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
    href: "https://www.hearst.com",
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
    href: "https://www.cs.rutgers.edu",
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
    href: "https://www.nyc.gov/site/housingrecovery/index.page",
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
    href: "https://www.nyc.gov/site/housingrecovery/index.page",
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
    href: "https://www.cs.rutgers.edu",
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
    thumb: "/assets/projects/mapbr2.jpg",
  },
  {
    id: "mapbr",
    title: "mapbR",
    summary: "Turns a Mapbox-made map into a shareable, mobile-friendly page, with a slider that filters the data by time split.",
    tags: ["JavaScript", "Mapbox GL", "Bootstrap"],
    href: "https://mapbr.lare.me",
    thumbSeed: 7,
    thumb: "/assets/projects/mapbr.jpg",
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
  // DRAFT: the time in New York right now. {time} is "2:14 pm".
  clock: "it's {time} for me in nyc.",
  // DRAFT: added between 11 pm and 7 am New York time.
  clockLate: "email keeps till morning.",
}

// DRAFT: what the terminal's `sky` command says. The page's background is the light over New York at
// this minute (lib/sky.ts); the command reads it out, and shows another time of day on request.
export const sky = {
  help: "the light over nyc right now",
  // {time} is "2:14 pm"; {sun} is "17° up", "on the horizon" or "6° below the horizon"; {next} is "sunset is at 4:34 pm".
  now: "it's {time} in nyc. the sun is {sun}, and {next}.",
  hint: "try sky sunrise, noon, sunset or night.",
  // {when} is the word typed ("sunset"); {time} is that moment today.
  preview: "showing nyc at {when} ({time}).",
  undo: "sky now puts it back.",
  back: "back to nyc right now.",
  unknown: "sky takes sunrise, noon, sunset, night or now.",
}

// DRAFT: what the terminal says at an address that isn't here. GitHub Pages serves 404.html for those.
export const notFound = {
  title: "not found · lawrencepark",
  heading: "page not found",
  error: "cd: no such file or directory:",
  suggest: "did you mean",
}

// DRAFT: what the browser console says to anyone who opens it. hire() opens let's talk, like `sudo hire`.
export const consoleHello = {
  greeting: "(hey! you opened the console.)",
  stack: "this site is react, typescript and tailwind, colored with vice.",
  code: "the code lives at",
  hire: ["in a hurry? run ", "hire()", " and let's talk opens."],
  granted: "permission granted. opening let's talk.",
}

export const palette = ["#ff87d7", "#ffafd7", "#d7afff", "#afafd7", "#87ffff", "#afffff", "#afffd7", "#00ffaf", "#ffffaf"]
