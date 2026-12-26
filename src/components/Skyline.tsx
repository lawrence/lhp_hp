import type { CSSProperties } from "react"

/*
  New York along the bottom of the sky, as you'd see it looking north from the harbor: the Statue of
  Liberty out on her island, One World Trade, the Empire State and Chrysler buildings behind the
  Financial District, rooftop water tanks, and the Brooklyn Bridge off to the right. One flat
  silhouette by day. After dark (the `--night` the sky sets, 0 to 1) the windows come on, the Empire
  State's crown lights up pink, and the bridge wears its string of lights.

  The landmarks are drawn once and set down where a layout can show them. On a wide screen the
  terminal card and the windows cover most of the bottom of the page, so the landmarks stand in the
  gaps that stay open at any height: the statue and One World Trade left of the card, the Empire
  State between the card and the windows, a bridge tower right of the dock. A phone sees only the
  west end, so there they stand close together. The plain blocks between them are filled in around
  wherever the landmarks ended up.
*/

/** Where the ground is, and so how tall the drawing is. */
const GROUND = 180
const WIDTH = 1440
/** How high the bridge's deck is. */
const DECK = 148

/** Where each landmark's middle is, left to right, and the bridge's two towers. */
interface Plan {
  statue: number
  trade: number
  wall: number
  empire: number
  chrysler: number
  towers: [number, number]
}
const WIDE: Plan = { statue: 66, trade: 135, wall: 330, empire: 673, chrysler: 790, towers: [1170, 1370] }
const CLOSE: Plan = { statue: 66, trade: 205, wall: 313, empire: 410, chrysler: 501, towers: [1130, 1330] }

/*
  Each landmark as drawn: the middle it was drawn around, half its width on the ground, and the face
  its lit windows go on (left, right, top).
*/
interface Mark {
  at: number
  half: number
  d: string
  face: [number, number, number]
}
const STATUE = {
  at: 66,
  // the island, the fort and pedestal, her robe, her head and crown, the arm with the torch, the tablet
  d:
    "M34 180q4-5 12-5h40q8 0 12 5zM46 175l3-8h34l3 8zM57 167l2-21h14l2 21zM57.6 146v-2.2h16.8v2.2z" +
    "M60.4 143.8l1.7-13.3 1.2-4.2h5.4l1.2 4.2 1.7 13.3zM64 126.4a2.1 2.1 0 1 1 4 0zM63.7 122.9l-.7-2.5 1.8 1.5 1.2-2.4 1.2 2.4 1.8-1.5-.7 2.5z" +
    "M62.4 128.4l-2.9-10.6 1.5-.5 3.3 10.2zM59 118.2l-.5-2.6h2.6l-.4 2.6zM68.6 128.2l3.6 2.6-1 5-2.6-1.6z",
}
const TRADE: Mark = {
  at: 205,
  half: 17,
  // One World Trade: tapering sides, the ring at the roof, the needle
  d: "M188 180l5-118h24l5 118zM199 62v-6h12v6zM203.4 56L205 14l1.6 42z",
  face: [195, 215, 72],
}
const WALL: Mark = {
  at: 313,
  half: 11,
  // 40 Wall Street: a shaft, a setback, a pyramid roof and its spire
  d: "M302 180v-70h22v70zM306 110v-8h14v8zM306 102l7-22 7 22zM312.5 82v-12h1v12z",
  face: [305, 321, 114],
}
const EMPIRE: Mark & { crown: string } = {
  at: 410,
  half: 28,
  // the Empire State Building: the stepped base and shaft, the setbacks, the mast and the antenna
  d: "M382 180v-30h56v30zM388 150v-18h44v18zM394 132V82h32v50zM398 82V72h24v10zM402 72v-8h16v8zM405 64v-8h10v8zM407.5 56v-8h5v8zM407.5 48l2.5-6 2.5 6zM409.3 42V30h1.4v12z",
  face: [397, 423, 88],
  // the tiers that are lit at night
  crown: "M399 81V73h22v8zM403 71v-6h14v6zM406 63v-6h8v6zM408.4 55v-6h3.2v6z",
}
const CHRYSLER: Mark = {
  at: 501,
  half: 13,
  // the Chrysler Building: the shaft, the shoulders, the curved crown and its needle
  d: "M488 180v-80h26v80zM491 100v-6h20v6zM491 94c0-10 6-14 8.4-22l1.6-10 1.6 10c2.4 8 8.4 12 8.4 22z",
  face: [491, 511, 104],
}

/** The four towers, each with where this layout stands it. */
const towers = (plan: Plan): [Mark, number][] => [
  [TRADE, plan.trade],
  [WALL, plan.wall],
  [EMPIRE, plan.empire],
  [CHRYSLER, plan.chrysler],
]

/** A plain block: where it starts, how wide, how tall. */
type Block = [x: number, w: number, h: number]
type Point = [number, number]

/** The same "random" numbers every time, so the city never changes between visits. */
function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A row of plain blocks from `from` to `to`, leaving the landmarks' footprints empty, staying low
 * beside them so their outlines read, and stepping down toward the water at both ends.
 */
function row(
  plan: Plan,
  roll: () => number,
  { from, to, wide, tall, near, gaps }: { from: number; to: number; wide: Point; tall: Point; near: Point; gaps: number },
) {
  const marks: Point[] = towers(plan).map(([mark, at]) => [at, mark.half])
  const blocks: Block[] = []
  let x = from
  while (x < to - 12) {
    // step over a landmark that starts here
    const inside = marks.find(([at, half]) => x >= at - half - 1 && x < at + half)
    if (inside) {
      x = inside[0] + inside[1]
      continue
    }
    const next = Math.min(to, ...marks.map(([at, half]) => at - half).filter((edge) => edge > x))
    // too thin a sliver to be a building: the landmark starts here instead
    if (next - x < 8) {
      x = next
      continue
    }
    let w = Math.round(wide[0] + roll() * (wide[1] - wide[0]))
    if (next - (x + w) < 14) w = next - x
    let h = tall[0] + roll() * (tall[1] - tall[0])
    const mid = x + w / 2
    if (marks.some(([at]) => Math.abs(mid - at) < near[0])) h = Math.min(h, near[1])
    h = Math.min(h, 26 + (mid - from) * 0.5, 26 + (to - mid) * 0.5)
    if (roll() >= gaps) blocks.push([x, w, Math.round(h)])
    x += w
  }
  return blocks
}

const top = (h: number) => GROUND - h
const outline = (list: Block[]) => list.map(([x, w, h]) => `M${x} ${GROUND}V${top(h)}h${w}V${GROUND}z`).join("")
/** A rooftop water tank, the most New York thing on any roof: three legs, the barrel, its pointed lid. */
const tank = (x: number, roof: number) =>
  `M${x - 4.4} ${roof}v-5h1v5zM${x - 0.5} ${roof}v-5h1v5zM${x + 3.4} ${roof}v-5h1v5zM${x - 5} ${roof - 4.5}v-8.5h10v8.5zM${x - 6} ${roof - 13}L${x} ${roof - 18}L${x + 6} ${roof - 13}z`

/** A point along a cable drawn as a curve from `a`, pulled toward `c`, to `b`. */
const along = (a: Point, c: Point, b: Point, t: number): Point => [
  (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
  (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
]
const steps = (n: number) => Array.from({ length: n - 1 }, (_, i) => (i + 1) / n)

function build(plan: Plan) {
  const [west, east] = plan.towers
  /** Manhattan ends at the bridge's anchorage. */
  const shore = west - 84

  const near = row(plan, dice(7), { from: 102, to: shore, wide: [22, 38], tall: [24, 66], near: [46, 44], gaps: 0 })
  const far = row(plan, dice(23), { from: 110, to: shore + 20, wide: [26, 50], tall: [38, 94], near: [66, 56], gaps: 0.22 })
  // the anchorage, the low waterfront under the deck, and Brooklyn on the far side
  near.push([shore, 22, 34], [shore + 22, 30, 16], [shore + 52, 30, 10], [east + 26, 28, 22], [east + 54, 30, 26], [east + 84, 26, 18])
  far.push([east + 36, 34, 34], [east + 72, 38, 44])

  const marks = towers(plan).map(([, at]) => at)
  const tanks = near
    .filter(([x, w, h], i) => i % 4 === 2 && w >= 26 && h >= 36 && h <= 60 && marks.every((at) => Math.abs(x + w / 2 - at) > 50))
    .map(([x, w, h]) => tank(Math.round(x + w / 2), top(h)))
    .join("")

  /* The Brooklyn Bridge: two stone towers with their pointed arches cut through, the deck, the cables. */
  const tower = (x: number) =>
    `M${x} ${GROUND}V98h22V${GROUND}zM${x - 1.5} 102v-4h25v4z` + [x + 3.5, x + 12.5].map((a) => `M${a} ${DECK}V122l3-10 3 10V${DECK}z`).join("")
  // the deck runs on past the edge of the drawing, so a very wide screen never sees it stop
  const bridge = tower(west) + tower(east) + `M${shore} ${DECK}h3000v3.5h-3000z`
  const spans: [Point, Point, Point][] = [
    [[shore, DECK], [west - 34, 134], [west + 11, 100]],
    [[west + 11, 100], [(west + east) / 2 + 11, 196], [east + 11, 100]],
    [[east + 11, 100], [east + 62, 136], [east + 110, 146]],
  ]
  const cables = spans.map(([a, c, b]) => `M${a[0]} ${a[1]}Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`).join("")
  /** The thin wires that hang the deck from each cable. */
  const hangers = spans
    .flatMap(([a, c, b], i) =>
      steps(i === 1 ? 24 : 11).map((t) => {
        const [px, py] = along(a, c, b, t)
        return py < DECK - 1 ? `M${px.toFixed(1)} ${py.toFixed(1)}V${DECK}` : ""
      }),
    )
    .join("")
  /** The bridge's "necklace": a light every so often along the cables. */
  const necklace = spans.flatMap(([a, c, b], i) => steps(i === 1 ? 12 : 5).map((t) => along(a, c, b, t)))

  /* The lit windows: a grid over each face tall enough to have floors, most of it dark. */
  const faces: number[][] = [
    ...near.filter(([, , h]) => h >= 28).map(([x, w, h]) => [x + 3, x + w - 3, top(h) + 4]),
    ...towers(plan).map(([{ face, at: drawn }, at]) => [face[0] + at - drawn, face[1] + at - drawn, face[2]]),
  ]
  const roll = dice(41)
  const windows = { bright: "", soft: "", cool: "" }
  for (const [x0, x1, y0] of faces) {
    for (let wx = x0; wx + 2 <= x1; wx += 5) {
      for (let wy = y0; wy + 2.6 <= GROUND - 7; wy += 6) {
        const n = roll()
        if (n > 0.3) continue
        const pane = `M${wx} ${wy}h2v2.6h-2z`
        if (n < 0.16) windows.bright += pane
        else if (n < 0.26) windows.soft += pane
        else windows.cool += pane
      }
    }
  }

  return {
    far: outline(far),
    // the waterline runs well past both edges too
    near: `M-2000 ${GROUND}v-4h5440v4z${outline(near)}${tanks}`,
    bridge,
    cables,
    hangers,
    necklace,
    windows,
    move: (mark: { at: number }, to: number) => `translate(${to - mark.at} 0)`,
  }
}

const CITY = { wide: build(WIDE), close: build(CLOSE) }
const PLAN = { wide: WIDE, close: CLOSE }
const glow = (o: number) => ({ "--o": o }) as CSSProperties

/** `close` sets the landmarks near each other, for a screen that only shows the west end. */
export function Skyline({ close = false }: { close?: boolean }) {
  const city = CITY[close ? "close" : "wide"]
  const plan = PLAN[close ? "close" : "wide"]
  return (
    <svg className="skyline" viewBox={`0 0 ${WIDTH} ${GROUND}`} preserveAspectRatio="xMinYMax meet" focusable="false">
      <path className="far" d={city.far} />
      <path d={city.near} />
      <path transform={city.move(STATUE, plan.statue)} d={STATUE.d} />
      <path transform={city.move(TRADE, plan.trade)} d={TRADE.d} />
      <path transform={city.move(WALL, plan.wall)} d={WALL.d} />
      <path transform={city.move(EMPIRE, plan.empire)} d={EMPIRE.d} />
      <path transform={city.move(CHRYSLER, plan.chrysler)} d={CHRYSLER.d} />
      <path fillRule="evenodd" d={city.bridge} />
      <path className="wire" d={city.cables} strokeWidth="1.4" />
      <path className="wire" d={city.hangers} strokeWidth="0.5" />

      {/* after dark */}
      <path className="lit" d={city.windows.bright} style={glow(0.9)} />
      <path className="lit" d={city.windows.soft} style={glow(0.45)} />
      <path className="lit cool" d={city.windows.cool} style={glow(0.55)} />
      {/* the Empire State's crown in pink, and the red light on its antenna */}
      <g transform={city.move(EMPIRE, plan.empire)}>
        <path className="lit crown" d={EMPIRE.crown} style={glow(0.85)} />
        <circle className="lit warn" cx="410" cy="30.5" r="1.3" />
      </g>
      {/* her torch */}
      <circle className="lit" transform={city.move(STATUE, plan.statue)} cx="59.8" cy="114.4" r="1.6" />
      {city.necklace.map(([cx, cy], i) => (
        <circle key={i} className="lit" cx={cx.toFixed(1)} cy={cy.toFixed(1)} r="1" style={glow(0.8)} />
      ))}
      {/* the beacon on One World Trade's needle */}
      <circle className="beacon" transform={city.move(TRADE, plan.trade)} cx="205" cy="14.5" r="1.8" />
    </svg>
  )
}
