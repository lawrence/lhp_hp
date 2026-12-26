import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react"
import { domAnimation, LazyMotion, MotionConfig } from "motion/react"
import { About } from "@/components/About"
import { AppWindow, MOVE_HINT_ID } from "@/components/AppWindow"
import { ContactDialog } from "@/components/Contact"
import { DesktopFiles } from "@/components/DesktopFiles"
import { Dock, type DockItem } from "@/components/Dock"
import { Experience } from "@/components/Experience"
import { PhotoWindow, usePhotoWindow } from "@/components/PhotoWindow"
import { Projects } from "@/components/Projects"
import { Sky } from "@/components/Sky"
import { ReplayButton, TerminalCard, TerminalOutput } from "@/components/Terminal"
import { Toaster } from "@/components/ui/sonner"
import { consoleHello, dock, experienceEntries, notFound, projects, terminal, windows } from "@/content"
import type { WindowDef, WindowId } from "@/content/types"
import { useDesktop } from "@/hooks/useDesktop"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { useTerminal } from "@/hooks/useTerminal"
import { showFavicon } from "@/lib/favicon"
import { missingPath } from "@/lib/missingPath"
import { showRole } from "@/lib/showRole"
import { cn } from "@/lib/utils"
import { createWindowDesk, type WindowDesk } from "@/lib/windowDesk"

const SECTION_IDS: WindowId[] = windows.map((w) => w.id)
const PHONE_IDS: WindowId[] = ["home", ...SECTION_IDS]
const win = (id: WindowDef["id"]) => windows.find((w) => w.id === id)!

const roles = experienceEntries.filter((e) => !e.draft)
const firstYear = Math.min(...roles.map((e) => Number(e.start.slice(0, 4))))

type Origins = Partial<Record<WindowId, { x: number; y: number }>>

/**
 * lare.me as a small desktop. Wide screens: the terminal card on the left, the windows on the right,
 * the Dock-style footer under them. Windows open one at a time in the same slot, and any of them can
 * be dragged out of it by the title bar, thrown, and tiled against a side of the screen
 * (lib/windowDesk), so several can be up at once. Phones: the terminal is the first window, with its
 * own button in the footer, and windows stay put. At an address that isn't here (a 404), the terminal
 * says so instead of printing the card, and a wide screen starts on the bare desktop so that message
 * is what you see. Behind all of it, the background is the sky over New York at this minute (Sky).
 */
export default function App() {
  const wide = useMediaQuery("(min-width: 1024px)")
  const [missing, setMissing] = useState(missingPath)
  // Wide screens open on experience (role, company, dates are what recruiters scan first); phones open on the terminal.
  const desktop = useDesktop(wide ? SECTION_IDS : PHONE_IDS, wide ? "experience" : "home", {
    bare: wide && missing !== null,
    roomy: wide,
  })
  const term = useTerminal(terminal.commands)

  const stageRef = useRef<HTMLDivElement>(null)
  const ghostRef = useRef<HTMLDivElement>(null)
  const experienceScroll = useRef<HTMLDivElement>(null)
  const buttons = useRef(new Map<WindowId, HTMLButtonElement>())
  const [origins, setOrigins] = useState<Origins>({})

  const buttonRef = useCallback((id: WindowId, el: HTMLButtonElement | null) => {
    if (el) buttons.current.set(id, el)
    else buttons.current.delete(id)
  }, [])

  // Aim each window's genie effect at its own footer button, in px from the stage corner every window shares.
  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const measure = () => {
      const s = stage.getBoundingClientRect()
      const next: Origins = {}
      buttons.current.forEach((b, id) => {
        const r = b.getBoundingClientRect()
        next[id] = { x: Math.round(r.left + r.width / 2 - s.left), y: Math.round(r.top + r.height / 2 - s.top) }
      })
      setOrigins(next)
      // Toasts rise just above the dock, centered on its column, instead of landing on top of it.
      const root = document.documentElement.style
      root.setProperty("--dock-clear", `${Math.round(window.innerHeight - s.bottom)}px`)
      root.setProperty("--dock-center-right", `${Math.round(window.innerWidth - (s.left + s.width / 2))}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [wide])

  // On a wide screen the windows can be picked up and moved. A phone has room for one, so there they stay put.
  const [desk, setDesk] = useState<WindowDesk | null>(null)
  useEffect(() => {
    if (!wide || !stageRef.current || !ghostRef.current) return
    const made = createWindowDesk(stageRef.current, ghostRef.current)
    setDesk(made)
    return () => {
      made.destroy()
      setDesk(null)
    }
  }, [wide])

  // Esc inside a window sends focus back to its dock button, so the keyboard never has to tab through
  // the whole window to reach the next one. In full screen, Esc leaves full screen first (useDesktop).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      const target = e.target as HTMLElement
      if (target.closest("input, textarea")) return
      const win = target.closest<HTMLElement>(".win")
      if (!win || win.classList.contains("fs")) return
      buttons.current.get(win.id.replace(/^win-/, "") as WindowId)?.focus()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  // The photo window belongs to what it was opened from. From about, it goes as soon as about leaves
  // or takes the whole screen; from its file on the bare desktop, as soon as a window comes up.
  const photo = usePhotoWindow(desk)
  const aboutHere = desktop.isUp("about") && !desktop.isLeaving("about") && !desktop.isFullscreen("about")
  const hostHere = photo.host === "about" ? aboutHere : !desktop.anyShown
  const photoOnDesktop = photo.shown && photo.host === "desktop"
  const { dismiss: dismissPhoto } = photo
  useEffect(() => {
    if (!hostHere) dismissPhoto()
  }, [hostHere, dismissPhoto])

  // A window's footer button brings it up. Pressed again while the window is in front but has been
  // moved, it sends the window back to its slot: the way home that needs no dragging.
  const openFromDock = (id: WindowId) => {
    if (desk && desktop.isFront(id) && desktop.isLoose(id) && !desktop.isLeaving(id)) desk.home(id)
    desktop.open(id)
  }

  // On a wide screen the terminal stays beside the window, so focus stays in it while you keep typing.
  const openFromShell = (id: WindowId) => desktop.open(id, { focus: !wide })

  // `git log` in the terminal: each line opens experience at that role.
  const openRole = (id: string) => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const smooth = desktop.isUp("experience") && !still
    openFromShell("experience")
    showRole(id, experienceScroll.current, smooth)
  }

  // hire() in the browser console opens let's talk, the way `sudo hire` does in the terminal (see lib/consoleHello).
  const { open: openWindow } = desktop
  useEffect(() => {
    window.hire = () => {
      openWindow("contact")
      return consoleHello.granted
    }
    return () => {
      delete window.hire
    }
  }, [openWindow])

  // A 404 says so in the tab too. Leaving it (replay, or `cd` with nowhere to go) puts the real page
  // back: the address, the intro, and on a wide screen the window it normally opens on.
  useEffect(() => {
    if (!missing) return
    const title = document.title
    document.title = notFound.title
    return () => {
      document.title = title
    }
  }, [missing])
  // The tab's icon follows along: it types its name while the intro prints, and reads 404 here.
  const printed = terminal.commands.filter((_, i) => term.output(i)).length
  const typed = term.done ? null : printed
  useEffect(() => {
    showFavicon({ typed, missing: missing !== null })
  }, [typed, missing])

  const { replay } = term
  const goHome = () => {
    window.history.replaceState(null, "", import.meta.env.BASE_URL)
    setMissing(null)
    replay()
    if (wide) openWindow("experience", { focus: false })
  }
  const shell = { term, onOpen: openFromShell, onOpenRole: openRole, missing, onHome: goHome }

  const items: DockItem[] = [
    ...(wide ? [] : [{ id: "home" as const, label: "~", ariaLabel: "terminal" }]),
    ...windows.map((w) => ({ id: w.id, label: w.label })),
  ]

  const skipToDock = (e: MouseEvent) => {
    e.preventDefault()
    const up = items.find((i) => desktop.isFront(i.id)) ?? items[0]
    buttons.current.get(up.id)?.focus()
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <a href="#dock" className="skip-link" onClick={skipToDock}>
          skip to sections
        </a>
        {/* behind it all: the light over New York right now, and the skyline */}
        <Sky drift={wide} />
        <div className="desk">
          {wide && (
            <aside
              aria-label="Lawrence Park"
              // a window can be dropped on top of the card; a press or a tab into it brings it back up
              className={cn("desk-side", desktop.sideFront && "front")}
              onPointerDownCapture={desktop.raiseSide}
              onFocusCapture={desktop.raiseSide}
            >
              <TerminalCard {...shell} />
            </aside>
          )}

          <div className="desk-main">
            <div ref={stageRef} className="stage">
              {wide && (
                <>
                  {/* the outline of where a window dragged to an edge of the screen would land */}
                  <div ref={ghostRef} className="win-ghost" aria-hidden="true" hidden />
                  <p id={MOVE_HINT_ID} hidden>
                    {dock.moveHint}
                  </p>
                </>
              )}
              {!desktop.anyShown && (
                <>
                  {/* the photo window would sit half over the line, so the line waits until it's gone */}
                  {!photoOnDesktop && <p className="stage-empty">{dock.empty}</p>}
                  <DesktopFiles onOpenPhoto={() => photo.open("desktop")} photoOpen={photoOnDesktop} />
                </>
              )}

              {!wide && (
                <AppWindow
                  id="home"
                  desktop={desktop}
                  label="terminal"
                  title={terminal.title}
                  titleClassName="font-semibold text-faint"
                  fit
                  origin={origins.home}
                  action={<ReplayButton onClick={missing ? goHome : term.replay} />}
                  bodyClassName="px-[18px] pt-5 pb-[22px]"
                >
                  <TerminalOutput {...shell} />
                </AppWindow>
              )}

              <AppWindow
                id="about"
                desktop={desktop}
                desk={desk}
                label={win("about").label}
                title={win("about").title}
                kind={win("about").kind}
                tone="notes"
                fit
                origin={origins.about}
                className={photo.shown ? "behind" : undefined}
                bodyClassName="px-5 py-[22px] lg:px-[30px] lg:pt-[26px] lg:pb-[30px]"
              >
                <About onOpenPhoto={() => photo.open("about")} photoOpen={photo.shown && photo.host === "about"} />
              </AppWindow>

              <PhotoWindow photo={photo} desk={desk} />

              <AppWindow
                id="experience"
                desktop={desktop}
                desk={desk}
                label={win("experience").label}
                title={win("experience").title}
                kind={win("experience").kind}
                origin={origins.experience}
                toolbar={
                  <>
                    <span className="text-dim">{roles.length} roles</span>
                    <span className="tracking-[0.04em] text-vice-mint">{firstYear} — present</span>
                  </>
                }
                bodyRef={experienceScroll}
                bodyClassName="pt-[22px] pr-[18px] pb-6 pl-3.5 lg:pt-[26px] lg:pr-[26px] lg:pb-7 lg:pl-[22px]"
              >
                <Experience scrollRef={experienceScroll} />
              </AppWindow>

              <AppWindow
                id="projects"
                desktop={desktop}
                desk={desk}
                label={win("projects").label}
                title={win("projects").title}
                kind={win("projects").kind}
                origin={origins.projects}
                toolbar={
                  <>
                    <span className="text-vice-mint">~/projects</span>
                    <span className="text-dim">{projects.length} items</span>
                  </>
                }
                bodyClassName="px-[18px] py-[22px] lg:px-[26px] lg:pt-[26px] lg:pb-7"
              >
                <Projects />
              </AppWindow>

              <AppWindow
                id="contact"
                desktop={desktop}
                desk={desk}
                label={win("contact").title}
                title={win("contact").title}
                tone="dialog"
                fit
                origin={origins.contact}
                bodyClassName="px-5 py-[26px] lg:p-[30px]"
              >
                <ContactDialog />
              </AppWindow>
            </div>

            <Dock items={items} desktop={desktop} onOpen={openFromDock} buttonRef={buttonRef} />
          </div>
        </div>

        <Toaster
          position="bottom-right"
          offset={{
            bottom: "var(--dock-clear, 120px)",
            right: "calc(var(--dock-center-right, 50vw) - var(--width) / 2)",
          }}
          mobileOffset={{ bottom: "var(--dock-clear, 110px)" }}
        />
      </MotionConfig>
    </LazyMotion>
  )
}
