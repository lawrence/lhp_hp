/*
  Where the sun is over New York, and the light that makes. Sums only, no DOM: lib/sky.ts paints the
  page's background with them, and the terminal's `sky` command reads them out.
*/

const LAT = 40.7128
const LON = -74.006
const RAD = Math.PI / 180
const DAY = 1440

const PARTS = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hourCycle: "h23",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
})

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const wrap = (m: number) => ((m % DAY) + DAY) % DAY

export interface NewYorkDay {
  /** Minutes since midnight on New York's clock. */
  mins: number
  /** How far New York's clock is from UTC, in minutes (-300 in winter, -240 in summer). */
  offset: number
  /** The day of the year on New York's calendar, 1 to 366. */
  doy: number
}

/** New York's clock and calendar at an instant, wherever the visitor is. */
export function newYork(at = new Date()): NewYorkDay {
  const p = Object.fromEntries(PARTS.formatToParts(at).map((x) => [x.type, x.value]))
  const mins = (Number(p.hour) % 24) * 60 + Number(p.minute)
  const offset = ((mins - (at.getUTCHours() * 60 + at.getUTCMinutes()) + 2160) % DAY) - 720
  const doy = Math.floor((Date.UTC(+p.year, +p.month - 1, +p.day) - Date.UTC(+p.year, 0, 0)) / 864e5)
  return { mins, offset, doy }
}

/**
 * The sun over New York at a minute of that day (NOAA's short solar equations): `el` is its height
 * above the horizon in degrees, `ha` its hour angle, negative before solar noon and positive after.
 */
export function sunAt(mins: number, day: Pick<NewYorkDay, "offset" | "doy">) {
  const utc = wrap(mins - day.offset)
  const g = ((2 * Math.PI) / 365) * (day.doy - 1 + (utc / 60 - 12) / 24)
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const dec =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g)
  const ha = wrap(utc + eq + 4 * LON) / 4 - 180
  const cz = Math.sin(LAT * RAD) * Math.sin(dec) + Math.cos(LAT * RAD) * Math.cos(dec) * Math.cos(ha * RAD)
  return { el: 90 - Math.acos(clamp(cz, -1, 1)) / RAD, ha }
}

/** The sun counts as up from the moment its top edge clears the horizon, the way almanacs time sunrise. */
const UP = -0.833

/** Sunrise, solar noon and sunset on that day, in minutes on New York's clock. */
export function sunTimes(day: Pick<NewYorkDay, "offset" | "doy">) {
  let rise = 0
  let set = 0
  let noon = 720
  let best = -90
  let before = sunAt(0, day).el
  for (let m = 1; m < DAY; m++) {
    const el = sunAt(m, day).el
    if (el > UP && before <= UP) rise = m
    if (el <= UP && before > UP) set = m
    if (el > best) {
      best = el
      noon = m
    }
    before = el
  }
  return { rise, noon, set }
}

/** A minute of the day the way the site writes times: "4:34 pm". */
export function clock(mins: number) {
  const m = Math.round(wrap(mins)) % DAY
  const h = Math.floor(m / 60)
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`
}

type Rgb = [number, number, number]
const hex = (s: string): Rgb => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as Rgb

/*
  The light, keyed to the sun's height: Vice colors over the same charcoal, never a bright sky. `k`
  is how much color there is at all (none at night, most as the sun crosses the horizon), `stars`
  how many stars are out.
*/
const STOPS: { el: number; hor: Rgb; mid: Rgb; k: number; stars: number }[] = [
  { el: -18, hor: hex("#afafd7"), mid: hex("#afafd7"), k: 0, stars: 1 },
  { el: -9, hor: hex("#d7afff"), mid: hex("#afafd7"), k: 0.2, stars: 0.75 },
  { el: -3.5, hor: hex("#ff87d7"), mid: hex("#d7afff"), k: 0.46, stars: 0.3 },
  { el: 0.5, hor: hex("#ffafd7"), mid: hex("#ff87d7"), k: 0.62, stars: 0 },
  { el: 6, hor: hex("#ffafd7"), mid: hex("#d7afff"), k: 0.4, stars: 0 },
  { el: 16, hor: hex("#afffff"), mid: hex("#87ffff"), k: 0.2, stars: 0 },
  { el: 75, hor: hex("#afffff"), mid: hex("#87ffff"), k: 0.15, stars: 0 },
]

export interface Light {
  /** The color along the horizon, and the one higher up. */
  hor: Rgb
  mid: Rgb
  k: number
  stars: number
  /** The one bright yellow line, only while the sun is within a few degrees of the horizon. */
  glint: number
  /** 0 by day, 1 once it's dark: when the skyline's windows are on. */
  night: number
}

export function lightAt(el: number): Light {
  const last = STOPS.length - 1
  const i = clamp(
    STOPS.findIndex((s) => s.el > el),
    1,
    last,
  )
  const [a, b] = el > STOPS[last].el ? [STOPS[last - 1], STOPS[last]] : [STOPS[i - 1], STOPS[i]]
  const f = clamp((el - a.el) / (b.el - a.el), 0, 1)
  const mix = (x: number, y: number) => x + (y - x) * f
  // lights come on through dusk: from the sun a little above the horizon to the end of civil twilight
  const dusk = clamp((3 - el) / 9, 0, 1)
  return {
    hor: a.hor.map((c, j) => mix(c, b.hor[j])) as Rgb,
    mid: a.mid.map((c, j) => mix(c, b.mid[j])) as Rgb,
    k: mix(a.k, b.k),
    stars: mix(a.stars, b.stars),
    glint: 0.85 * Math.exp(-Math.pow((el - 0.4) / 2.6, 2)),
    night: dusk * dusk * (3 - 2 * dusk),
  }
}
