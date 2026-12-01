# lare.me

Lawrence Park's site. Vite + React + TypeScript, Tailwind CSS v4, shadcn/ui, Motion. Colors come from the Vice editor theme; type is Helvetica Neue.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build into dist/
npm run preview    # serve dist/ locally
```

## Edit the content

Everything a visitor reads is in [`src/content/site.ts`](src/content/site.ts): greeting, name, pitch, links, about, experience, projects and the closing line. Lines marked `DRAFT` were written from the 2017 résumé and are yours to rewrite.

Experience entries marked `draft: true` render as dashed placeholders in `npm run dev` only. Production builds leave them out.

## Pull experience from LinkedIn

LinkedIn's public profile hides work history, so the site reads LinkedIn's own data export instead:

1. On LinkedIn: **Settings & Privacy → Data privacy → Get a copy of your data**. The smaller archive (profile, positions, education, skills) is enough and usually arrives by email within minutes.
2. Download the `.zip`, then run:

   ```bash
   npm run linkedin:import -- ~/Downloads/Basic_LinkedInDataExport_MM-DD-YYYY.zip
   ```

   An unzipped folder works too. This writes [`src/content/linkedin.json`](src/content/linkedin.json) and never contacts LinkedIn.
3. `npm run dev` to check it. LinkedIn positions merge with the hand-kept ones in `site.ts`: LinkedIn supplies titles, companies and dates; `site.ts` keeps the summaries and technology pills it already has for the same role. A draft row disappears once LinkedIn has a position at that company.

Keep the export itself out of git (`.gitignore` already skips `*.zip` and `*LinkedInDataExport*`).

## Deploy

Pushing to `master` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which builds and publishes `dist/` to GitHub Pages. `public/CNAME` keeps the `lare.me` domain, and the résumé stays at `/assets/resume17.pdf`.

One-time: in the repo's **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions** (it currently serves the `master` branch as static files).
