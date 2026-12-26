/**
 * The address someone asked for, when it isn't this one-page site. GitHub Pages answers every miss
 * with 404.html, which the build makes as a copy of index.html (see vite.config.ts), so the app
 * loads there too and the terminal can say what's missing.
 */
export function missingPath(): string | null {
  const path = window.location.pathname.replace(/\/+$/, "")
  if (path === "" || path === "/index.html" || path === "/404.html") return null
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
}
