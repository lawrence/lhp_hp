import type { ReactNode } from "react"
import { domAnimation, LazyMotion, MotionConfig } from "motion/react"
import { About } from "@/components/About"
import { ContactActions, Footer } from "@/components/Contact"
import { Experience } from "@/components/Experience"
import { Identity } from "@/components/Identity"
import { LineBand } from "@/components/LineBand"
import { Projects } from "@/components/Projects"
import { SectionHeading } from "@/components/SectionHeading"
import { SectionNav } from "@/components/SectionNav"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { contact, sections } from "@/content"
import { useActiveSection } from "@/hooks/useActiveSection"

const sectionIds = sections.map((s) => s.id)

export default function App() {
  const [active, setActive] = useActiveSection(sectionIds)

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={250}>
          <a
            href="#about"
            className="sr-only z-50 rounded-lg bg-vice-ice px-4 py-2 font-bold text-ink focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
          >
            skip to content
          </a>
          <LineBand />

          <div className="relative z-[1] mx-auto max-w-[1200px] pr-[max(16px,env(safe-area-inset-right,0px))] pl-[max(16px,env(safe-area-inset-left,0px))] lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-18 lg:pr-[max(48px,env(safe-area-inset-right,0px))] lg:pl-[max(48px,env(safe-area-inset-left,0px))]">
            <Identity active={active} onSelect={setActive} />

            {/* phones: the same section buttons, pinned under the status bar */}
            <nav
              aria-label="On this page"
              className="sticky top-[env(safe-area-inset-top,0px)] z-20 -mx-4 mb-6 bg-background/90 px-4 py-2.5 backdrop-blur-md lg:hidden"
            >
              <SectionNav layout="row" active={active} onSelect={setActive} />
            </nav>

            <main className="pb-16 lg:py-[88px]">
              <Section id="about" title="about">
                <About />
              </Section>
              <Section id="experience" title="experience">
                <Experience />
              </Section>
              <Section id="projects" title="projects">
                <Projects />
              </Section>
              <Section id="contact" title={contact.heading}>
                <ContactActions />
              </Section>
              <Footer />
            </main>
          </div>

          <Toaster position="bottom-center" />
        </TooltipProvider>
      </MotionConfig>
    </LazyMotion>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="mb-[88px] scroll-mt-20 lg:scroll-mt-[88px]">
      <SectionHeading id={`${id}-heading`}>{title}</SectionHeading>
      {children}
    </section>
  )
}
