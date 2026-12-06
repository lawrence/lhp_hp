import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react"
import { domAnimation, LazyMotion, MotionConfig } from "motion/react"
import { About } from "@/components/About"
import { AppWindow } from "@/components/AppWindow"
import { ContactDialog } from "@/components/Contact"
import { Dock, type DockItem } from "@/components/Dock"
import { Experience } from "@/components/Experience"
import { PhotoWindow, usePhotoWindow } from "@/components/PhotoWindow"
import { Projects } from "@/components/Projects"
import { ReplayButton, TerminalCard, TerminalOutput } from "@/components/Terminal"
import { Toaster } from "@/components/ui/sonner"
import { dock, experienceEntries, projects, terminal, windows } from "@/content"
import type { WindowDef, WindowId } from "@/content/types"
import { useDesktop } from "@/hooks/useDesktop"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { useTerminal } from "@/hooks/useTerminal"

const SECTION_IDS: WindowId[] = windows.map((w) => w.id)
const PHONE_IDS: WindowId[] = ["home", ...SECTION_IDS]
const win = (id: WindowDef["id"]) => windows.find((w) => w.id === id)!

const roles = experienceEntries.filter((e) => !e.draft)
const firstYear = Math.min(...roles.map((e) => Number(e.start.slice(0, 4))))

type Origins = Partial<Record<WindowId, string>>

/**
 * lare.me as a small desktop. Wide screens: the terminal card on the left, one window at a time on
 * the right, the Dock-style footer under it. Phones: the terminal is the first window, with its own
 * button in the footer.
 */
export default function App() {
  const wide = useMediaQuery("(min-width: 1024px)")
  // Wide screens open on experience (role, company, dates are what recruiters scan first); phones open on the terminal.
  const desktop = useDesktop(wide ? SECTION_IDS : PHONE_IDS, wide ? "experience" : "home")
  const term = useTerminal(terminal.commands)

  const stageRef = useRef<HTMLDivElement>(null)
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
        next[id] = `${Math.round(r.left + r.width / 2 - s.left)}px ${Math.round(r.top + r.height / 2 - s.top)}px`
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

  // The photo window belongs to about: it goes as soon as about leaves, or takes the whole screen.
  const photo = usePhotoWindow()
  const aboutHere = desktop.isUp("about") && !desktop.isLeaving("about") && !desktop.isFullscreen("about")
  const { dismiss: dismissPhoto } = photo
  useEffect(() => {
    if (!aboutHere) dismissPhoto()
  }, [aboutHere, dismissPhoto])

  // On a wide screen the terminal stays beside the window, so focus stays in it while you keep typing.
  const openFromShell = (id: WindowId) => desktop.open(id, { focus: !wide })

  const items: DockItem[] = [
    ...(wide ? [] : [{ id: "home" as const, label: "~", ariaLabel: "terminal" }]),
    ...windows.map((w) => ({ id: w.id, label: w.label })),
  ]

  const skipToDock = (e: MouseEvent) => {
    e.preventDefault()
    const up = items.find((i) => desktop.isUp(i.id)) ?? items[0]
    buttons.current.get(up.id)?.focus()
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <a href="#dock" className="skip-link" onClick={skipToDock}>
          skip to sections
        </a>
        <div className="desk">
          {wide && (
            <aside aria-label="Lawrence Park" className="desk-side">
              <TerminalCard term={term} onOpen={openFromShell} />
            </aside>
          )}

          <div className="desk-main">
            <div ref={stageRef} className="stage">
              {!desktop.anyShown && <p className="stage-empty">{dock.empty}</p>}

              {!wide && (
                <AppWindow
                  id="home"
                  desktop={desktop}
                  label="terminal"
                  title={terminal.title}
                  titleClassName="font-semibold text-faint"
                  fit
                  origin={origins.home}
                  action={<ReplayButton onClick={term.replay} />}
                  bodyClassName="px-[18px] pt-5 pb-[22px]"
                >
                  <TerminalOutput term={term} onOpen={openFromShell} />
                </AppWindow>
              )}

              <AppWindow
                id="about"
                desktop={desktop}
                label={win("about").label}
                title={win("about").title}
                kind={win("about").kind}
                tone="notes"
                fit
                origin={origins.about}
                className={photo.shown ? "behind" : undefined}
                bodyClassName="px-5 py-[22px] lg:px-[30px] lg:pt-[26px] lg:pb-[30px]"
              >
                <About onOpenPhoto={photo.open} photoOpen={photo.shown} />
              </AppWindow>

              <PhotoWindow photo={photo} />

              <AppWindow
                id="experience"
                desktop={desktop}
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

            <Dock items={items} desktop={desktop} buttonRef={buttonRef} />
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
