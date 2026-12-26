import { lightAt, newYork, sunAt, type Light } from "@/lib/nycSun"

/*
  Paints the page's background as the light over New York right now: Vice colors on the same
  charcoal, strongest along the horizon where the skyline stands (components/Sky). Night is nearly
  plain with a few stars; sunrise and sunset are the show. One small WebGL shader, plain DOM, no
  React. Where it can drift (wide screens, motion allowed) the haze moves and the stars twinkle at a
  few frames a second; everywhere else it is one still picture, redrawn when the minute changes.
*/

let preview: number | null = null
const watchers = new Set<() => void>()

/** Shows New York at another minute of today (the terminal's `sky sunset`); null goes back to right now. */
export function previewSky(mins: number | null) {
  preview = mins
  watchers.forEach((w) => w())
}

const VERTEX = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }"
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r; uniform float t, k, st, cx, px, glint, hz; uniform vec3 hor, mid;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ return n(p) * .5 + n(p * 2.03) * .3 + n(p * 4.1) * .2; }
void main(){
  vec2 uv = gl_FragCoord.xy / r;
  float a = r.x / r.y;
  // heights are measured up from the horizon, which is wherever the skyline stands
  uv.y = max(0., (uv.y - hz) / (1. - hz));
  // the charcoal ground, a touch deeper toward the top
  vec3 col = mix(vec3(.188), vec3(.162), smoothstep(.15, 1., uv.y));
  // brighter on the side of the sky the sun is on
  float dx = (uv.x - cx) * 1.7;
  float side = .5 + .5 * exp(-dx * dx);
  float haze = fbm(vec2(uv.x * a * 1.6 + t * .012, uv.y * 3.4 - t * .004));
  float veil = fbm(vec2(uv.x * a * .9 - t * .008, uv.y * 2.2 + 3.));
  // a thin wash of color through the lower half, then the band along the horizon
  col = mix(col, mid, clamp(k * .5 * (1. - smoothstep(.04, .62, uv.y)) * (.45 + .8 * veil) * side, 0., 1.));
  col = mix(col, hor, clamp(k * exp(-uv.y * 4.6) * side * (.72 + .56 * haze), 0., 1.));
  float gx = (uv.x - cx) * 2.4;
  col = mix(col, vec3(1., 1., .686), glint * exp(-uv.y * 12.) * exp(-gx * gx) * (.8 + .4 * haze));
  // stars: one in some cells of a grid, each twinkling at its own pace, none near the horizon
  vec2 g = gl_FragCoord.xy / (26. * px);
  vec2 id = floor(g);
  float s = h(id);
  float d = length(fract(g) - .5 - (vec2(h(id + 7.3), h(id + 1.9)) - .5) * .7);
  float tw = .6 + .4 * sin(t * (.6 + s * 1.8) + s * 40.);
  col += step(.93, s) * (1. - smoothstep(0., .075, d)) * tw * st * smoothstep(.3, .65, uv.y) * vec3(.85, .82, 1.);
  // a little grain, so the soft bands don't step
  col += (h(gl_FragCoord.xy) - .5) * .012;
  gl_FragColor = vec4(col, 1.);
}`
const UNIFORMS = ["r", "t", "k", "st", "cx", "px", "glint", "hz", "hor", "mid"] as const
type Uniforms = Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>

/** Haze this slow doesn't need more frames than this. */
const FRAME_MS = 66
/** How long the light takes to move to a previewed time of day. */
const GLIDE_MS = 1600
const DAY = 1440
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/**
 * Starts painting `canvas`, and keeps `--night` on `root` in step (0 by day, 1 once it's dark) for
 * the skyline's lights. The light gathers along the line `skyline` stands on. `drift` lets the haze
 * move. Returns what stops it.
 */
export function startSky(root: HTMLElement, canvas: HTMLCanvasElement, skyline: Element | null, drift: boolean) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)")
  // In development the last frame is kept readable, so its colors can be measured against the text over them.
  const gl = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    powerPreference: "low-power",
    preserveDrawingBuffer: import.meta.env.DEV,
  })
  let program: WebGLProgram | null = null
  let uni: Uniforms | null = null

  const build = () => {
    uni = null
    if (!gl) return
    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, source)
      gl.compileShader(s)
      return s
    }
    program = gl.createProgram()
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    // one triangle that covers the whole canvas
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(program, "p")
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    const made = program
    uni = Object.fromEntries(UNIFORMS.map((u) => [u, gl.getUniformLocation(made, u)])) as Uniforms
  }
  build()

  let day = newYork()
  let mins = preview ?? day.mins
  let glide: { from: number; by: number; t0: number } | null = null
  let raf = 0
  let drawn = 0
  let stale = true
  let dpr = 1
  /** How far up the screen the horizon is, 0 to 1: the bottom edge, unless the skyline stands on something. */
  let horizon = 0
  let flat = false
  const born = performance.now()
  const drifting = () => drift && !still.matches && !document.hidden && uni !== null

  // No WebGL: one still band of the same light.
  const paintFlat = (l: Light) => {
    const c = l.hor.map((v) => Math.round((0.188 + (v - 0.188) * l.k * 0.8) * 255))
    root.style.background = `linear-gradient(to top, rgb(${c.join(" ")}) 0%, transparent 62%)`
    canvas.hidden = true
    flat = true
  }

  const draw = (now: number) => {
    const { el, ha } = sunAt(mins, day)
    const l = lightAt(el)
    root.style.setProperty("--night", l.night.toFixed(3))
    stale = false
    drawn = now
    if (!gl || !uni) {
      paintFlat(l)
      return
    }
    if (flat) {
      root.style.background = ""
      canvas.hidden = false
      flat = false
    }
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(uni.r, canvas.width, canvas.height)
    gl.uniform1f(uni.t, drifting() ? (now - born) / 1000 : 0)
    gl.uniform1f(uni.k, l.k)
    gl.uniform1f(uni.st, l.stars)
    // The view is north from the harbor, so the sun comes up on the right (Brooklyn) and goes down on the left (New Jersey).
    gl.uniform1f(uni.cx, 0.5 - clamp(ha / 110, -1, 1) * 0.32)
    gl.uniform1f(uni.px, dpr)
    gl.uniform1f(uni.glint, l.glint)
    gl.uniform1f(uni.hz, horizon)
    gl.uniform3fv(uni.hor, l.hor)
    gl.uniform3fv(uni.mid, l.mid)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const frame = (now: number) => {
    raf = 0
    if (glide) {
      const f = clamp((now - glide.t0) / GLIDE_MS, 0, 1)
      const e = f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2
      mins = (((glide.from + glide.by * e) % DAY) + DAY) % DAY
      if (f === 1) glide = null
    }
    if (glide || stale || now - drawn >= FRAME_MS) draw(now)
    if (glide || drifting()) raf = requestAnimationFrame(frame)
  }
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(frame)
  }
  const show = () => {
    stale = true
    wake()
  }

  /** Moves the light to a minute of the day: gliding the short way round the clock, or at once when motion is off. */
  const go = (to: number) => {
    if (still.matches) {
      glide = null
      mins = to
    } else {
      let by = to - mins
      if (by > DAY / 2) by -= DAY
      if (by < -DAY / 2) by += DAY
      glide = { from: mins, by, t0: performance.now() }
    }
    show()
  }

  // The real clock moves a minute at a time, which is too small a step to need a glide.
  const sync = () => {
    if (document.hidden) return
    day = newYork()
    if (preview === null && !glide && day.mins !== mins) mins = day.mins
    show()
  }
  const onPreview = () => {
    day = newYork()
    go(preview ?? day.mins)
  }
  const fit = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const w = Math.max(1, Math.round(root.clientWidth * dpr))
    const h = Math.max(1, Math.round(root.clientHeight * dpr))
    // the skyline's ground is its bottom border, so the horizon is the top of that
    const ground = skyline ? parseFloat(getComputedStyle(skyline).borderBottomWidth) || 0 : 0
    const line = clamp(ground / Math.max(1, root.clientHeight), 0, 0.5)
    if (canvas.width === w && canvas.height === h && line === horizon) return
    horizon = line
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    // resizing clears the canvas, so it is painted again before the browser shows it
    draw(performance.now())
  }
  const onLost = (e: Event) => {
    e.preventDefault()
    uni = null
    // the still band stands in until the browser hands the canvas back
    show()
  }
  const onRestored = () => {
    build()
    show()
  }

  const sizes = new ResizeObserver(fit)
  sizes.observe(root)
  // its border is the ground, so this also hears the dock moving
  if (skyline) sizes.observe(skyline, { box: "border-box" })
  const timer = window.setInterval(sync, 20_000)
  watchers.add(onPreview)
  document.addEventListener("visibilitychange", sync)
  still.addEventListener("change", show)
  canvas.addEventListener("webglcontextlost", onLost)
  canvas.addEventListener("webglcontextrestored", onRestored)
  fit()
  show()

  return () => {
    cancelAnimationFrame(raf)
    window.clearInterval(timer)
    sizes.disconnect()
    watchers.delete(onPreview)
    document.removeEventListener("visibilitychange", sync)
    still.removeEventListener("change", show)
    canvas.removeEventListener("webglcontextlost", onLost)
    canvas.removeEventListener("webglcontextrestored", onRestored)
    if (gl && program) gl.deleteProgram(program)
  }
}
