/**
 * Picks the desktop's windows up. Press a title bar and the window follows the pointer, leaning into
 * the move; let go mid-move and it carries on, then settles on a spring. Dropped at the left or right
 * edge of the screen it tiles to that half, and at the top edge it goes full screen. Dropped back near
 * the slot every window opens in, it goes home, and CSS lays it out again.
 *
 * Plain DOM, no React: a window's position changes every frame, so it's written straight to the
 * element (translate, rotate, width, height), and React only hears where the window ended up. State
 * the window carries while it moves goes in data- attributes, which React leaves alone:
 * data-placed (laid out from here), data-held (in the hand), data-moving (not at rest yet).
 */

export type Place = "home" | "free" | "left" | "right"
export type Side = "left" | "right"
type Zone = Side | "top"
type Box = { x: number; y: number; w: number; h: number }
const KEYS = ["x", "y", "w", "h"] as const

export interface WindowOptions {
  /** A section window: it tiles to half the screen, fills it from the top edge, and has a slot to go home to. */
  tiles?: boolean
  /** Where the window ended up once it was let go. */
  onPlace?: (place: Place) => void
  /** Dropped on the top edge, or its title bar was double-clicked. */
  onFill?: () => void
}

export interface WindowDesk {
  /** Starts looking after a window. Call the result to stop. */
  add: (id: string, el: HTMLElement, options?: WindowOptions) => () => void
  /** The keyboard's way to move a window: one step, in px. */
  nudge: (id: string, dx: number, dy: number) => void
  tile: (id: string, side: Side) => void
  /** Back to the slot every window opens in. */
  home: (id: string) => void
  /** Forgets where a window was put, at once: it's back where CSS lays it out. */
  reset: (id: string) => void
  /** How far a moved window sits from the stage's corner, or null while CSS still places it. */
  offsetOf: (id: string) => { x: number; y: number } | null
  destroy: () => void
}

/* How a window moves. */
/** The spring every move ends on. Higher lands sooner. */
const STIFFNESS = 420
/** The damping that lands with no overshoot at all. Size uses it as is, so text never reflows back and forth. */
const CRITICAL = 2 * Math.sqrt(STIFFNESS)
/** Position runs just under it: quick to land, with no bounce you can see. */
const DAMPING = CRITICAL * 0.9
/** A thrown window travels on for this many seconds' worth of its speed. */
const CARRY = 0.09
/** Degrees of lean per px/s of sideways speed. */
const LEAN = 0.006
/** The most a full-height window leans, in degrees. Shorter ones go up to twice as far: the same angle swings their feet less. */
const LEAN_LIMIT = 2
/** The height `LEAN_LIMIT` is set for. */
const FULL_HEIGHT = 680
/** Kept clear between a window and the edges of the screen, and between two tiles. */
const GAP = 12
/** How far a press has to travel before it's a drag and not a click. */
const SLOP = 4
/** How close to an edge of the screen the pointer has to be to tile (the sides) or fill (the top). */
const SIDE_ZONE = 28
const TOP_ZONE = 12
/** A drop this close to the slot goes back into it. */
const HOME_PULL = 28
const MAX_SPEED = 2600
/** A pointer that has been still this long (ms) is holding, not throwing. */
const HELD_STILL_MS = 70
/** The spring is worked out in steps no longer than this (s), so a slow frame costs smoothness, not time or stability. */
const STEP = 1 / 120
/** A frame longer than this (s) is a stall (a hidden tab), and is not caught up on. */
const MAX_FRAME = 0.1

interface Drag {
  pointer: number
  /** Past the slop: the window is in the hand. */
  live: boolean
  x0: number
  y0: number
  dx: number
  dy: number
  vx: number
  vy: number
  zone: Zone | null
  trail: { t: number; x: number; y: number }[]
  /** Where it was picked up from, to put it back there when it goes full screen. */
  from: { place: Place; placed: boolean; box: Box; auto: boolean }
}

interface Win {
  el: HTMLElement
  /** Sized by its content (about, let's talk, the photo) instead of filling the slot. */
  fit: boolean
  options: WindowOptions
  place: Place
  /** Laid out from here, inline. Otherwise CSS has it, in its slot. */
  placed: boolean
  /** Where it is, how fast it's going, and where it's headed. */
  p: Box
  v: Box
  t: Box
  /** Height is left to the content. */
  auto: boolean
  rot: number
  /** Its height when it was picked up, which sets how far it may lean. */
  tall: number
  /** Still moving, so still being painted. */
  live: boolean
  drag: Drag | null
}

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), Math.max(lo, hi))
const zero = (): Box => ({ x: 0, y: 0, w: 0, h: 0 })
const interactive = (target: EventTarget | null) => target instanceof Element && target.closest("button, a, input") !== null
/** Mid-animation (coming up, going down, zooming, or full screen), a window isn't where it will be, so it can't be picked up. */
const BUSY = ".fs, .genie-in, .genie-out, .closing, .zoom-in, .zoom-out"

/** Full screen grows out of wherever the window was: call this on it just before it goes full screen. */
export function markFullscreenOrigin(el: HTMLElement) {
  const r = el.getBoundingClientRect()
  el.style.setProperty("--fs-x", `${Math.round(r.left + r.width / 2)}px`)
  el.style.setProperty("--fs-y", `${Math.round(r.top + r.height / 2)}px`)
}

/**
 * `stage` is the box the windows are laid out in: their slot, and the corner every position is
 * measured from. The desktop they can move over is wider: the whole screen above the stage's bottom
 * edge, which is where the dock begins. `ghost` is the outline shown where a tile would land.
 */
export function createWindowDesk(stage: HTMLElement, ghost: HTMLElement): WindowDesk {
  const wins = new Map<string, Win>()
  const cleanups = new Map<string, () => void>()
  const still = window.matchMedia("(prefers-reduced-motion: reduce)")
  let raf = 0
  let last = 0
  let ghostZone: Zone | null = null

  const measure = () => {
    const s = stage.getBoundingClientRect()
    const vw = document.documentElement.clientWidth
    const vh = document.documentElement.clientHeight
    return {
      /** The stage's corner on screen, and its size: the slot. */
      sx: s.left,
      sy: s.top,
      width: Math.round(s.width),
      height: Math.round(s.height),
      /** The desktop, in px from the stage's corner. */
      left: GAP - s.left,
      top: GAP - s.top,
      right: vw - GAP - s.left,
      bottom: s.height,
      vw,
      vh,
    }
  }
  let frame = measure()

  const tileBox = (side: Side): Box => {
    const half = Math.round((frame.right - frame.left - GAP) / 2)
    return {
      x: Math.round(side === "left" ? frame.left : frame.right - half),
      y: Math.round(frame.top),
      w: half,
      h: Math.round(frame.bottom - frame.top),
    }
  }
  const heightOf = (w: Win) => (w.auto ? w.el.offsetHeight : w.t.h)
  /** The nearest spot to (x, y) that keeps the whole window on the desktop. */
  const inside = (w: Win, x: number, y: number) => ({
    x: Math.round(clamp(x, frame.left, frame.right - w.t.w)),
    y: Math.round(clamp(y, frame.top, frame.bottom - heightOf(w))),
  })
  const nearHome = (w: Win, at: { x: number; y: number }) =>
    !!w.options.tiles && Math.abs(at.x) <= HOME_PULL && Math.abs(at.y) <= HOME_PULL

  /** What the content would take, at the slot's width: for a window on its way back out of a tile. */
  const naturalHeight = (w: Win) => {
    const s = w.el.style
    const kept = [s.width, s.height, s.maxHeight]
    s.width = `${frame.width}px`
    s.height = ""
    s.maxHeight = ""
    const h = w.el.offsetHeight
    ;[s.width, s.height, s.maxHeight] = kept
    return h
  }

  const paint = (w: Win) => {
    const s = w.el.style
    s.translate = `${w.p.x.toFixed(2)}px ${w.p.y.toFixed(2)}px`
    s.rotate = w.rot ? `${w.rot.toFixed(3)}deg` : ""
    s.width = `${w.p.w.toFixed(1)}px`
    s.height = w.auto ? "" : `${w.p.h.toFixed(1)}px`
    // a content-sized window keeps the slot's height limit; a tiled one is as tall as its tile
    s.maxHeight = w.auto ? "" : "none"
  }

  /** Takes the window over from CSS, exactly where it stands. */
  const adopt = (w: Win) => {
    const r = w.el.getBoundingClientRect()
    w.p = { x: r.left - frame.sx, y: r.top - frame.sy, w: r.width, h: r.height }
    w.t = { ...w.p }
    w.v = zero()
    w.auto = w.fit
    w.placed = true
    w.el.dataset.placed = ""
    w.el.style.inset = "0 auto auto 0"
    paint(w)
  }

  /** Hands the window back to CSS: it's in its slot again. */
  const release = (w: Win) => {
    const s = w.el.style
    s.inset = s.translate = s.rotate = s.width = s.height = s.maxHeight = ""
    s.removeProperty("--at-x")
    s.removeProperty("--at-y")
    delete w.el.dataset.placed
    delete w.el.dataset.held
    delete w.el.dataset.moving
    w.placed = false
    w.live = false
    w.auto = w.fit
    w.rot = 0
    w.v = zero()
  }

  const setPlace = (w: Win, place: Place) => {
    if (w.place === place) return
    w.place = place
    w.options.onPlace?.(place)
  }

  const rest = (w: Win) => {
    w.live = false
    delete w.el.dataset.moving
    if (w.place === "home") {
      release(w)
      return
    }
    // out of a tile and settled: the content sets the height again
    if (w.fit && w.place === "free") w.auto = true
    paint(w)
  }

  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000 || STEP, MAX_FRAME)
    last = now
    let busy = false
    for (const w of wins.values()) {
      if (!w.placed || !w.live) continue
      const held = !!w.drag?.live
      let moving = held
      if (!held)
        for (const k of KEYS) {
          const damping = k === "w" || k === "h" ? CRITICAL : DAMPING
          for (let left = dt; left > 0; left -= STEP) {
            const step = Math.min(left, STEP)
            w.v[k] += (-STIFFNESS * (w.p[k] - w.t[k]) - damping * w.v[k]) * step
            w.p[k] += w.v[k] * step
          }
          if (Math.abs(w.v[k]) > 0.6 || Math.abs(w.p[k] - w.t[k]) > 0.25) moving = true
          else {
            w.p[k] = w.t[k]
            w.v[k] = 0
          }
        }
      // In the hand, a window leans into the move, like something hanging from the pointer.
      let lean = 0
      if (held && w.drag && !still.matches) {
        const d = w.drag
        if (now - d.trail[d.trail.length - 1].t > HELD_STILL_MS) d.vx = d.vy = 0
        const limit = clamp((LEAN_LIMIT * FULL_HEIGHT) / w.tall, LEAN_LIMIT, LEAN_LIMIT * 2)
        lean = clamp(d.vx * LEAN, -limit, limit)
      }
      w.rot += (lean - w.rot) * (1 - Math.exp(-dt * 11))
      if (Math.abs(w.rot) > 0.01) moving = true
      else if (!held) w.rot = 0
      if (moving) {
        busy = true
        paint(w)
      } else rest(w)
    }
    raf = busy ? requestAnimationFrame(tick) : 0
  }
  const wake = (w: Win) => {
    w.live = true
    w.el.dataset.moving = ""
    if (raf) return
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }

  /** Sends a window to a box. It springs there, or under reduced motion is simply there. */
  const settle = (w: Win, to: Partial<Box>) => {
    Object.assign(w.t, to)
    // the genie into the dock is aimed from where the window will be (see .win in index.css)
    w.el.style.setProperty("--at-x", `${w.t.x}px`)
    w.el.style.setProperty("--at-y", `${w.t.y}px`)
    if (still.matches) {
      w.p = { ...w.t }
      w.v = zero()
      w.rot = 0
      rest(w)
    } else wake(w)
  }

  /** From here on the window has a height of its own to spring from. */
  const fixHeight = (w: Win) => {
    if (!w.auto) return
    w.p.h = w.t.h = w.el.offsetHeight
    w.auto = false
  }

  const goHome = (w: Win) => {
    const h = w.fit ? (w.auto ? w.p.h : naturalHeight(w)) : frame.height
    setPlace(w, "home")
    settle(w, { x: 0, y: 0, w: frame.width, h })
  }
  const tileTo = (w: Win, side: Side) => {
    fixHeight(w)
    setPlace(w, side)
    settle(w, tileBox(side))
  }

  const showGhost = (zone: Zone | null) => {
    if (zone === ghostZone) return
    ghostZone = zone
    ghost.hidden = !zone
    if (!zone) return
    const b =
      zone === "top"
        ? { x: GAP - frame.sx, y: GAP - frame.sy, w: frame.vw - 2 * GAP, h: frame.vh - 2 * GAP }
        : tileBox(zone)
    ghost.style.translate = `${Math.round(b.x)}px ${Math.round(b.y)}px`
    ghost.style.width = `${Math.round(b.w)}px`
    ghost.style.height = `${Math.round(b.h)}px`
  }

  const point = (e: PointerEvent) => ({ x: e.clientX - frame.sx, y: e.clientY - frame.sy })
  const zoneAt = (e: PointerEvent): Zone | null =>
    e.clientX < SIDE_ZONE ? "left" : e.clientX > frame.vw - SIDE_ZONE ? "right" : e.clientY < TOP_ZONE ? "top" : null

  const begin = (w: Win, d: Drag) => {
    frame = measure()
    // held by the spot that was pressed, not by where the pointer had got to once it counted as a drag
    const at = { x: d.x0 - frame.sx, y: d.y0 - frame.sy }
    d.from = { place: w.place, placed: w.placed, box: { ...w.t }, auto: w.auto }
    if (!w.placed) adopt(w)
    if (w.place === "left" || w.place === "right") {
      // Pulled out of its tile, it takes its own size back, with the same spot of the bar under the pointer.
      const grab = (at.x - w.p.x) / w.p.w
      w.p.w = w.t.w = frame.width
      if (w.fit) w.auto = true
      else w.p.h = w.t.h = frame.height
      w.p.x = at.x - grab * frame.width
    }
    w.v = zero()
    w.tall = Math.max(w.el.offsetHeight, 1)
    d.dx = at.x - w.p.x
    d.dy = at.y - w.p.y
    d.live = true
    w.el.dataset.held = ""
    wake(w)
  }

  const add: WindowDesk["add"] = (id, el, options = {}) => {
    cleanups.get(id)?.()
    const bar = el.querySelector<HTMLElement>(".win-bar")
    const w: Win = {
      el,
      fit: el.classList.contains("fit") || !options.tiles,
      options,
      place: "home",
      placed: false,
      p: zero(),
      v: zero(),
      t: zero(),
      auto: true,
      rot: 0,
      tall: FULL_HEIGHT,
      live: false,
      drag: null,
    }
    wins.set(id, w)

    const press = (e: PointerEvent) => {
      // the window's own buttons keep their clicks, and a full-screen window has nowhere to go
      if (e.button !== 0 || w.drag || interactive(e.target) || el.matches(BUSY)) return
      w.drag = {
        pointer: e.pointerId,
        live: false,
        x0: e.clientX,
        y0: e.clientY,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        zone: null,
        trail: [{ t: e.timeStamp, x: e.clientX, y: e.clientY }],
        from: { place: w.place, placed: w.placed, box: zero(), auto: w.auto },
      }
      try {
        // so the window keeps following when the pointer outruns its title bar
        bar?.setPointerCapture(e.pointerId)
      } catch {
        // the pointer is already gone; the press ends on its own
      }
    }
    /** Puts the held window under the pointer and notes which edge zone, if any, the pointer is in. */
    const follow = (d: Drag, e: PointerEvent) => {
      const at = point(e)
      w.p.x = w.t.x = at.x - d.dx
      w.p.y = w.t.y = at.y - d.dy
      d.zone = w.options.tiles ? zoneAt(e) : null
    }
    const move = (e: PointerEvent) => {
      const d = w.drag
      if (!d || e.pointerId !== d.pointer) return
      if (!d.live) {
        if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < SLOP) return
        begin(w, d)
      }
      follow(d, e)
      d.trail.push({ t: e.timeStamp, x: e.clientX, y: e.clientY })
      while (d.trail.length > 2 && e.timeStamp - d.trail[0].t > 90) d.trail.shift()
      const first = d.trail[0]
      const secs = Math.max(e.timeStamp - first.t, 1) / 1000
      d.vx = (e.clientX - first.x) / secs
      d.vy = (e.clientY - first.y) / secs
      showGhost(d.zone)
    }
    const drop = (e: PointerEvent) => {
      const d = w.drag
      if (!d || e.pointerId !== d.pointer) return
      w.drag = null
      if (!d.live) return
      // the pointer can come up somewhere it never reported moving to
      if (e.type === "pointerup") follow(d, e)
      delete el.dataset.held
      showGhost(null)
      if (d.zone === "top") {
        // Full screen, growing out of where it was let go; behind it, the window goes back to where it was picked up.
        paint(w)
        w.options.onFill?.()
        if (!d.from.placed) release(w)
        else {
          w.auto = d.from.auto
          w.p = { ...d.from.box }
          w.t = { ...d.from.box }
          w.v = zero()
          w.rot = 0
          rest(w)
        }
        return
      }
      if (d.zone) {
        tileTo(w, d.zone)
        return
      }
      // A pointer that stopped before letting go throws nothing.
      const paused =
        e.type === "pointercancel" || still.matches || e.timeStamp - d.trail[d.trail.length - 1].t > HELD_STILL_MS
      w.v.x = paused ? 0 : clamp(d.vx, -MAX_SPEED, MAX_SPEED)
      w.v.y = paused ? 0 : clamp(d.vy, -MAX_SPEED, MAX_SPEED)
      const to = inside(w, w.p.x + w.v.x * CARRY, w.p.y + w.v.y * CARRY)
      if (nearHome(w, to)) goHome(w)
      else {
        setPlace(w, "free")
        settle(w, to)
      }
    }
    const fill = (e: MouseEvent) => {
      if (!interactive(e.target)) w.options.onFill?.()
    }

    bar?.addEventListener("pointerdown", press)
    bar?.addEventListener("pointermove", move)
    bar?.addEventListener("pointerup", drop)
    bar?.addEventListener("pointercancel", drop)
    bar?.addEventListener("dblclick", fill)
    const remove = () => {
      bar?.removeEventListener("pointerdown", press)
      bar?.removeEventListener("pointermove", move)
      bar?.removeEventListener("pointerup", drop)
      bar?.removeEventListener("pointercancel", drop)
      bar?.removeEventListener("dblclick", fill)
      if (w.drag?.live) showGhost(null)
      release(w)
      if (wins.get(id) === w) wins.delete(id)
      cleanups.delete(id)
    }
    cleanups.set(id, remove)
    return remove
  }

  /** Before a move that didn't start with a press: take the window over, and out of any tile. */
  const ready = (id: string) => {
    const w = wins.get(id)
    if (!w || w.drag || w.el.matches(BUSY)) return null
    frame = measure()
    if (!w.placed) adopt(w)
    return w
  }

  const nudge: WindowDesk["nudge"] = (id, dx, dy) => {
    const w = ready(id)
    if (!w) return
    if (w.place === "left" || w.place === "right") {
      w.t.w = frame.width
      w.t.h = w.fit ? naturalHeight(w) : frame.height
    }
    const to = inside(w, w.t.x + dx, w.t.y + dy)
    if (nearHome(w, to)) goHome(w)
    else {
      setPlace(w, "free")
      settle(w, to)
    }
  }
  const tile: WindowDesk["tile"] = (id, side) => {
    const w = ready(id)
    if (w?.options.tiles) tileTo(w, side)
  }
  const home: WindowDesk["home"] = (id) => {
    const w = ready(id)
    if (w) goHome(w)
  }
  const reset: WindowDesk["reset"] = (id) => {
    const w = wins.get(id)
    if (!w || !w.placed) return
    w.drag = null
    release(w)
    w.place = "home"
  }
  const offsetOf: WindowDesk["offsetOf"] = (id) => {
    const w = wins.get(id)
    return w?.placed ? { x: w.p.x, y: w.p.y } : null
  }

  // The screen changed size: every placed window is put straight where it now belongs, no spring.
  const refit = () => {
    frame = measure()
    for (const w of wins.values()) {
      if (!w.placed || w.drag) continue
      if (w.place === "home") {
        release(w)
        continue
      }
      if (w.place === "free") {
        if (w.options.tiles) {
          w.t.w = frame.width
          if (!w.fit) w.t.h = frame.height
        }
        Object.assign(w.t, inside(w, w.t.x, w.t.y))
      } else Object.assign(w.t, tileBox(w.place))
      w.p = { ...w.t }
      w.v = zero()
      w.el.style.setProperty("--at-x", `${w.t.x}px`)
      w.el.style.setProperty("--at-y", `${w.t.y}px`)
      paint(w)
    }
  }
  const observer = new ResizeObserver(refit)
  observer.observe(stage)
  window.addEventListener("resize", refit)

  const destroy = () => {
    observer.disconnect()
    window.removeEventListener("resize", refit)
    cancelAnimationFrame(raf)
    raf = 0
    ;[...cleanups.values()].forEach((remove) => remove())
    ghost.hidden = true
  }

  return { add, nudge, tile, home, reset, offsetOf, destroy }
}
