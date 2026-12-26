/**
 * The favicon is a small window on the same desktop as the page, so it acts like one:
 *
 * - it types its name while the intro prints, one letter per command;
 * - its traffic lights go gray while the tab is in the background, the way any window's do when it
 *   isn't in front, and come back on one at a time when the tab does;
 * - on a wrong address it reads 404 in place of its name.
 *
 * public/favicon.svg is the only drawing. This reads it once and changes the parts it names with
 * data-part, so a change to the art shows up in every state. At rest the tab uses the file itself.
 * The title never changes, so the tab stays easy to find.
 */

export interface FaviconScene {
  /** How many of the intro's commands have printed; null once the intro is over. */
  typed: number | null
  /** The address isn't a page. */
  missing: boolean
}

const LIGHT_OFF = "#5c5c5c"
const RELIGHT_MS = 120
/**
 * The page's typing cursor at the icon's scale, in ems of the word's size: a white block a hair
 * after the last letter, standing on the line and as tall as an `l`.
 */
const CURSOR = { gap: 0.07, width: 0.34, rise: 0.715, height: 0.715, fill: "#ffffff" }
/** `fit` is how far 404 shrinks to be no wider than the name, when the visitor's font can't be measured. */
const NOT_FOUND = { text: "404", fill: "#ffffaf", fit: 0.88 }

interface Art {
  link: HTMLLinkElement
  /** The icon as the page declares it: the address of the file. */
  file: string
  svg: Element
  letters: string[]
  /** Where each letter starts, in the drawing's own units; empty if it couldn't be measured. */
  stops: number[]
  baseline: number
  /** The word's type size, and the size at which 404 is no wider than the word. */
  size: number
  notFoundSize: number
}

let art: Art | null = null
let scene: FaviconScene = { typed: null, missing: false }
let lit = 3
let relight: number | undefined
const frames = new Map<string, string>()

const SVG_NS = "http://www.w3.org/2000/svg"
const part = (root: Element, name: string) => root.querySelector(`[data-part="${name}"]`)

/** The letters of the word that show: all of them unless the intro is still printing. */
const shown = (a: Art) => (scene.typed === null ? a.letters.length : Math.min(scene.typed, a.letters.length))

function draw(a: Art): string {
  const svg = a.svg.cloneNode(true) as Element
  svg.querySelectorAll('[data-part="light"]').forEach((light, i) => {
    if (i >= lit) light.setAttribute("fill", LIGHT_OFF)
  })
  const word = part(svg, "word")
  if (word && scene.missing) {
    word.textContent = NOT_FOUND.text
    word.setAttribute("fill", NOT_FOUND.fill)
    word.setAttribute("font-size", a.notFoundSize.toFixed(2))
  } else if (word && shown(a) < a.letters.length) {
    const n = shown(a)
    // The letters still to come keep their room, so the word doesn't shift as it fills in.
    const rest = document.createElementNS(SVG_NS, "tspan")
    rest.setAttribute("visibility", "hidden")
    rest.textContent = a.letters.slice(n).join("")
    word.textContent = a.letters.slice(0, n).join("")
    word.append(rest)
    if (a.stops.length > n) {
      const em = (n: number) => (n * a.size).toFixed(2)
      const cursor = document.createElementNS(SVG_NS, "rect")
      cursor.setAttribute("x", (a.stops[n] + (n > 0 ? CURSOR.gap * a.size : 0)).toFixed(2))
      cursor.setAttribute("y", (a.baseline - CURSOR.rise * a.size).toFixed(2))
      cursor.setAttribute("width", em(CURSOR.width))
      cursor.setAttribute("height", em(CURSOR.height))
      cursor.setAttribute("fill", CURSOR.fill)
      svg.append(cursor)
    }
  }
  return `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`
}

function paint() {
  const a = art
  if (!a) return
  const n = scene.missing ? a.letters.length : shown(a)
  const resting = lit === 3 && !scene.missing && n === a.letters.length
  const key = `${lit}:${scene.missing ? "missing" : n}`
  let href = resting ? a.file : frames.get(key)
  if (!href) {
    href = draw(a)
    frames.set(key, href)
  }
  if (a.link.href !== href) a.link.href = href
}

/** Tell the icon where the page is. Safe to call before the drawing has loaded; it catches up. */
export function showFavicon(next: FaviconScene) {
  scene = next
  paint()
}

function onVisibility() {
  window.clearTimeout(relight)
  if (document.hidden) {
    lit = 0
    paint()
    return
  }
  if (lit === 3) return
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    lit = 3
    paint()
    return
  }
  const next = () => {
    lit += 1
    paint()
    if (lit < 3) relight = window.setTimeout(next, RELIGHT_MS)
  }
  next()
}

/**
 * Where each letter of the word starts, and how far 404 has to shrink to be no wider than the word.
 * Both depend on the visitor's font, so they are measured on a hidden copy of the drawing.
 */
function measure(svg: Element, letters: number): { stops: number[]; fit: number } {
  const unmeasured = { stops: [], fit: NOT_FOUND.fit }
  const probe = document.importNode(svg, true) as Element
  probe.setAttribute("width", "64")
  probe.setAttribute("height", "64")
  probe.setAttribute("aria-hidden", "true")
  probe.setAttribute("style", "position:fixed;left:-200px;top:0;visibility:hidden;pointer-events:none")
  document.body.append(probe)
  try {
    const text = part(probe, "word") as SVGTextContentElement | null
    if (!text) return unmeasured
    const stops = Array.from({ length: letters }, (_, i) => text.getStartPositionOfChar(i).x)
    const width = text.getComputedTextLength()
    text.textContent = NOT_FOUND.text
    const wide = text.getComputedTextLength()
    return { stops, fit: width > 0 && wide > 0 ? Math.min(1, width / wide) : NOT_FOUND.fit }
  } catch {
    return unmeasured
  } finally {
    probe.remove()
  }
}

/** Call once. Until the drawing has loaded, and if it can't be, the tab keeps the plain icon. */
export async function startFavicon() {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link || art) return
  try {
    const file = link.href
    const res = await fetch(file)
    if (!res.ok) return
    const svg = new DOMParser().parseFromString(await res.text(), "image/svg+xml").documentElement
    const word = part(svg, "word")
    if (svg.nodeName !== "svg" || !word) return
    const letters = [...(word.textContent ?? "").trim()]
    const size = Number(word.getAttribute("font-size")) || 16
    const { stops, fit } = measure(svg, letters.length)
    art = { link, file, svg, letters, stops, baseline: Number(word.getAttribute("y")) || 0, size, notFoundSize: size * fit }
  } catch {
    return
  }
  lit = document.hidden ? 0 : 3
  document.addEventListener("visibilitychange", onVisibility)
  paint()
}
