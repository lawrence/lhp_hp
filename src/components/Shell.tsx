import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react"
import { identity, links, windows } from "@/content"
import type { WindowId } from "@/content/types"
import { copyEmail } from "@/lib/copyEmail"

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

/**
 * The last line of the terminal is a real prompt. It answers a handful of commands, and `cd`
 * opens the same windows the footer does, so the keyboard has a short way to every section.
 */
export function Shell({ onOpen, onReplay }: { onOpen: (id: WindowId) => void; onReplay: () => void }) {
  const inputId = useId()
  const [value, setValue] = useState("")
  const [entries, setEntries] = useState<Entry[]>([])
  const past = useRef<string[]>([])
  const back = useRef(-1)
  const count = useRef(0)
  const logRef = useRef<HTMLDivElement>(null)

  const formRef = useRef<HTMLFormElement>(null)

  // Keep the newest reply and the prompt in view: the log scrolls on a wide screen, the window body on a phone.
  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
    const body = formRef.current?.closest(".win-body")
    if (body && entries.length) body.scrollTop = body.scrollHeight
  }, [entries])

  const go = (t: Target): ReactNode => {
    switch (t.kind) {
      case "window":
        onOpen(t.id)
        return <span className="sr-only">opened {windows.find((w) => w.id === t.id)?.title}</span>
      case "home":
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

  const ls = (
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

  const help = (
    <span className="grid grid-cols-[auto_1fr] gap-x-4">
      {[
        ["ls", "list what's here"],
        ["cd <window>", "open a window"],
        ["resume", "open my résumé"],
        ["email", "copy my email"],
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
        return ls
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
    <div className="mt-1.5 flex min-h-0 flex-col lg:mt-[22px]">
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
