import { copyFileSync } from "node:fs"
import { resolve } from "node:path"
import { fileURLToPath, URL } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

/**
 * GitHub Pages answers any address that isn't a file with 404.html. Make that the app itself, so a
 * wrong link lands on the desktop and the terminal says what's missing (src/lib/missingPath.ts).
 */
function notFoundPage(): Plugin {
  let outDir = "dist"
  return {
    name: "not-found-page",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      copyFileSync(resolve(outDir, "index.html"), resolve(outDir, "404.html"))
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), notFoundPage()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
})
