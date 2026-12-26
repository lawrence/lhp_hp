import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react"
import { experienceEntries, formatDuration, identity, links, notFound, sky, windows } from "@/content"
import type { WindowId } from "@/content/types"
import { copyEmail } from "@/lib/copyEmail"
import { clock, newYork, sunAt, sunTimes } from "@/lib/nycSun"
import { previewSky } from "@/lib/sky"
import { cn } from "@/lib/utils"

/** How many commands stay on screen, so the card never grows past the viewport. */
const KEEP = 4

type Target =
  | { kind: "window"; id: WindowId }
  | { kind: "home" }
  | { kind: "link"; name: string; href: string }
  | { kind: "email" }

const ALIASES: Record<string, Target> = {
  "~": { kind: "home" },
  home: { kind: "home" },
  terminal: { kind: "home" },
  me: { kind: "window", id: "about" },
  work: { kind: "window", id: "experience" },
  jobs: { kind: "window", id: "experience" },
  code: { kind: "window", id: "projects" },
  talk: { kind: "window", id: "contact" },
  "let's talk": { kind: "window", id: "contact" },
  "lets talk": { kind: "window", id: "contact" },
  resume: { kind: "link", name: "résumé.pdf", href: links.resume },
  "résumé": { kind: "link", name: "résumé.pdf", href: links.resume },
  "resume.pdf": { kind: "link", name: "résumé.pdf", href: links.resume },
  "résumé.pdf": { kind: "link", name: "résumé.pdf", href: links.resume },
  cv: { kind: "link", name: "résumé.pdf", href: links.resume },
  github: { kind: "link", name: "github", href: links.github },
  linkedin: { kind: "link", name: "linkedin", href: links.linkedin },
  email: { kind: "email" },
  mail: { kind: "email" },
}

function resolve(name: string): Target | null {
  const n = name.replace(/^(\.\/|~\/)/, "").replace(/\/$/, "") || (name ? "~" : "")
  const w = windows.find((x) => x.id === n || x.label === n || x.title === n)
  if (w) return { kind: "window", id: w.id }
  return ALIASES[n] ?? null
}

interface Entry {
  key: number
  cmd: string
  out: ReactNode
}

const Dim = ({ children }: { children: ReactNode }) => <span className="text-dim">{children}</span>

/** `ls`: every window, then the résumé. */
function Ls({ onOpen }: { onOpen: (id: WindowId) => void }) {
  return (
    <span className="flex flex-wrap gap-x-4">
      {windows.map((w) => (
        <button key={w.id} type="button" className="term-ls" onClick={() => onOpen(w.id)}>
          {w.label}/
        </button>
      ))}
      <a className="term-ls" href={links.resume} target="_blank" rel="noopener">
        résumé.pdf<span className="sr-only"> (opens in a new tab)</span>
      </a>
    </span>
  )
}

const roles = experienceEntries.filter((e) => !e.draft)

/**
 * `git log`: the roles in the experience window as a commit history, newest first. The month a role
 * started stands in for the hash, and each line opens that role.
 */
function GitLog({ onOpenRole }: { onOpenRole: (id: string) => void }) {
  return (
    <span className="term-git">
      {roles.map((e, i) => (
        <button
          key={e.id}
          type="button"
          className="term-commit"
          style={{ animationDelay: `${i * 45}ms` }}
          // Beside the windows a long company name is cut short to keep one line per commit; hover says it in full.
          title={`${e.title.toLowerCase()} · ${e.company}`}
          onClick={() => onOpenRole(e.id)}
        >
          <span aria-hidden="true" className="font-bold text-vice-pink">
            *
          </span>
          <span className="text-vice-mint tabular-nums">{e.start}</span>
          <span className="term-commit-line">
            <span className="term-commit-msg">
              {e.end === null && <span className="font-semibold text-vice-cyan">(HEAD) </span>}
              <span className="font-semibold text-foreground">{e.title.toLowerCase()}</span> ·{" "}
              <span className="text-vice-lilac">{e.company}</span>
            </span>{" "}
            <span className="whitespace-nowrap text-dim">({formatDuration(e)})</span>
            <span className="sr-only">: show in experience</span>
          </span>
        </button>
      ))}
    </span>
  )
}

/** The closest thing here to an address that isn't: the last part of the path that names a window or a link. */
function nearest(path: string): Target | null {
  for (const part of path.toLowerCase().split("/").filter(Boolean).reverse()) {
    const t = resolve(part) ?? resolve(part.replace(/\.[a-z0-9]+$/, ""))
    if (t && t.kind !== "home") return t
  }
  return null
}

const SUGGESTION = "term-ls decoration-vice-cyan/35 hover:decoration-vice-magenta"

/** A line of copy with its {slots} filled in. */
const fill = (line: string, slots: Record<string, string>) => line.replace(/\{(\w+)\}/g, (_, k: string) => slots[k] ?? "")

/**
 * `sky`: what the background is showing, which is the light over New York at this minute. With a
 * time of day after it, the background glides to that moment of today, so the rest of the day
 * can be seen without waiting for it.
 */
function skyReply(arg: string): ReactNode {
  const day = newYork()
  const { rise, noon, set } = sunTimes(day)
  if (!arg) {
    const deg = Math.round(sunAt(day.mins, day).el)
    const sun = deg === 0 ? "on the horizon" : deg > 0 ? `${deg}° up` : `${-deg}° below the horizon`
    const next = day.mins >= rise && day.mins < set ? `sunset is at ${clock(set)}` : `sunrise is at ${clock(rise)}`
    return (
      <>
        {fill(sky.now, { time: clock(day.mins), sun, next })} <Dim>{sky.hint}</Dim>
      </>
    )
  }
  if (arg === "now" || arg === "reset" || arg === "today") {
    previewSky(null)
    return <Dim>{sky.back}</Dim>
  }
  // The color peaks with the sun just above the horizon, so that's the minute shown; the time said is the real one.
  const moments: Record<string, [show: number, said: number]> = {
    sunrise: [rise + 6, rise],
    dawn: [rise + 6, rise],
    noon: [noon, noon],
    day: [noon, noon],
    sunset: [set - 8, set],
    dusk: [set - 8, set],
    night: [0, 0],
    midnight: [0, 0],
  }
  const moment = moments[arg]
  if (!moment) return <Dim>{sky.unknown}</Dim>
  previewSky(moment[0])
  return (
    <>
      {fill(sky.preview, { when: arg, time: clock(moment[1]) })} <Dim>{sky.undo}</Dim>
    </>
  )
}

/** What `cd` prints for the address in the bar when it isn't here, with the nearest real thing to click. */
function Missing({ path, onOpen }: { path: string; onOpen: (id: WindowId) => void }) {
  const t = nearest(path)
  return (
    <>
      <Dim>
        {notFound.error} {path.slice(0, 48)}
      </Dim>
      {t && (
        <span className="block">
          {notFound.suggest}{" "}
          {t.kind === "window" ? (
            <button type="button" className={SUGGESTION} onClick={() => onOpen(t.id)}>
              {windows.find((w) => w.id === t.id)?.label}
            </button>
          ) : t.kind === "link" ? (
            <a className={SUGGESTION} href={t.href} target="_blank" rel="noopener">
              {t.name}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            <button type="button" className={SUGGESTION} onClick={() => void copyEmail(links.email)}>
              email<span className="sr-only">: copy the address</span>
            </button>
          )}
          ?
        </span>
      )}
    </>
  )
}

type Props = {
  onOpen: (id: WindowId) => void
  /** Opens experience at one role, for `git log`. */
  onOpenRole: (id: string) => void
  onReplay: () => void
  /** The address that isn't here, when the page came up as a 404: the log opens on what `cd` says about it. */
  missing?: string | null
  /** Leaves the 404 for the real page. */
  onHome?: () => void
}

/**
 * The last line of the terminal is a real prompt. It answers a handful of commands, and `cd`
 * opens the same windows the footer does, so the keyboard has a short way to every section.
 */
export function Shell({ onOpen, onOpenRole, onReplay, missing, onHome }: Props) {
  const inputId = useId()
  const [value, setValue] = useState("")
  const [entries, setEntries] = useState<Entry[]>(() =>
    missing
      ? [
          { key: -2, cmd: `cd ${missing.slice(0, 48)}`, out: <Missing path={missing} onOpen={onOpen} /> },
          { key: -1, cmd: "ls", out: <Ls onOpen={onOpen} /> },
        ]
      : [],
  )
  const past = useRef<string[]>([])
  const back = useRef(-1)
  const count = useRef(0)
  const logRef = useRef<HTMLDivElement>(null)

  const formRef = useRef<HTMLFormElement>(null)

  // Keep the newest reply and the prompt in view: the log scrolls on a wide screen, the window body on a phone.
  useEffect(() => {
    const log = logRef.current
    if (log) {
      // A reply taller than the log (git log) starts on its first line; anything shorter sits at the bottom.
      const newest = log.lastElementChild as HTMLElement | null
      const tall = newest !== null && newest.offsetHeight > log.clientHeight
      log.scrollTop = tall ? newest.offsetTop - log.offsetTop : log.scrollHeight
    }
    const body = formRef.current?.closest(".win-body")
    if (body && entries.length) body.scrollTop = body.scrollHeight
  }, [entries])

  const go = (t: Target): ReactNode => {
    switch (t.kind) {
      case "window":
        onOpen(t.id)
        return <span className="sr-only">opened {windows.find((w) => w.id === t.id)?.title}</span>
      case "home":
        if (onHome) {
          onHome()
          return null
        }
        // You're typing into the terminal, so it's already the window in front.
        return <Dim>you're already home.</Dim>
      case "link":
        window.open(t.href, "_blank", "noopener")
        return <Dim>opening {t.name} in a new tab</Dim>
      case "email":
        void copyEmail(links.email)
        return <span className="text-vice-mint">{links.email}</span>
    }
  }

  const help = (
    <span className="grid grid-cols-[auto_1fr] gap-x-4">
      {[
        ["ls", "list what's here"],
        ["cd <window>", "open a window"],
        ["resume", "open my résumé"],
        ["email", "copy my email"],
        ["git log", "my history, as commits"],
        ["sky", sky.help],
        ["clear", "clear the screen"],
      ].map(([c, d]) => (
        <span key={c} className="contents">
          <span className="text-vice-mint">{c}</span>
          <span>{d}</span>
        </span>
      ))}
    </span>
  )

  function run(raw: string): ReactNode | "clear" {
    const line = raw.trim().toLowerCase()
    const [cmd, ...rest] = line.split(/\s+/)
    const arg = rest.join(" ")
    switch (cmd) {
      case "help":
      case "?":
      case "man":
        return help
      case "ls":
      case "ll":
      case "dir":
        return <Ls onOpen={onOpen} />
      case "cd":
      case "open":
      case "cat": {
        if (!arg) return go({ kind: "home" })
        if (arg === "..") return <Dim>this is as far up as it goes.</Dim>
        const t = resolve(arg)
        return t ? go(t) : <Dim>no such window: {arg.slice(0, 24)}. try ls.</Dim>
      }
      case "clear":
      case "cls":
        return "clear"
      case "git":
        if (rest[0] === "log") return <GitLog onOpenRole={onOpenRole} />
        return (
          <Dim>
            only <span className="text-vice-mint">git log</span> works here.
          </Dim>
        )
      case "sky":
        return skyReply(arg)
      case "whoami":
        return <span className="font-semibold text-vice-pink">{identity.name}</span>
      case "pwd":
        return "~/lare.me"
      case "echo":
        return raw.trim().slice(5)
      case "replay":
        onReplay()
        return null
      case "hi":
      case "hey":
      case "hello":
        return <span className="text-vice-lav">(hey yourself!)</span>
      case "exit":
      case "quit":
      case "logout":
        return <Dim>this one stays open. try ls.</Dim>
      case "sudo":
        if (/\bhire\b/.test(arg))
          return (
            <>
              <span className="text-vice-mint">permission granted.</span> {go({ kind: "window", id: "contact" })}
            </>
          )
        return <Dim>nice try.</Dim>
    }
    const t = resolve(line)
    if (t) return go(t)
    return (
      <Dim>
        command not found: {cmd.slice(0, 24)}. try <span className="text-vice-mint">help</span>.
      </Dim>
    )
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const raw = value
    setValue("")
    back.current = -1
    if (!raw.trim()) return
    past.current = [raw, ...past.current.filter((p) => p !== raw)].slice(0, 20)
    const out = run(raw)
    if (out === "clear") {
      setEntries([])
      return
    }
    setEntries((list) => [...list, { key: count.current++, cmd: raw.trim(), out }].slice(-KEEP))
  }

  // Up and down walk back through what you've typed, like a shell.
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return
    const n = past.current.length
    if (!n) return
    e.preventDefault()
    back.current = e.key === "ArrowUp" ? Math.min(back.current + 1, n - 1) : back.current - 1
    setValue(back.current < 0 ? "" : past.current[back.current])
    if (back.current < -1) back.current = -1
  }

  return (
    <div className={cn("flex min-h-0 flex-col", !missing && "mt-1.5 lg:mt-[22px]")}>
      <div ref={logRef} role="log" aria-label="terminal output" className="term-log">
        {entries.map((x) => (
          <div key={x.key} className="term-entry">
            <p className="term-cmd">
              <span aria-hidden="true" className="text-vice-mint">
                $
              </span>{" "}
              <span className="break-all">{x.cmd}</span>
            </p>
            {x.out != null && x.out !== "" && <div className="term-reply">{x.out}</div>}
          </div>
        ))}
      </div>
      <form ref={formRef} className="term-cmd term-prompt shrink-0" onSubmit={submit}>
        <label htmlFor={inputId} className="sr-only">
          type a command, or help for the list
        </label>
        <span aria-hidden="true" className="text-vice-mint">
          $
        </span>
        <span className="relative flex min-w-0 flex-1">
          <input
            id={inputId}
            className="term-input"
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              back.current = -1
            }}
            onKeyDown={onKeyDown}
            placeholder="try help"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            maxLength={80}
          />
          <span aria-hidden="true" className="term-cursor blink" />
        </span>
      </form>
    </div>
  )
}
