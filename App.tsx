import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Github, Mail } from "lucide-react";
import { Project } from "./types";
import { EXPERIENCES, PROJECTS, USER_DATA } from "./constants";
import ProjectModal from "./components/ProjectModal";
import WorkProjectsSection from "./components/WorkProjectsSection";
import ExperienceItem from "./components/ExperienceItem";
import DesignWorkSection from "./components/DesignWorkSection";
import CreativeStrategySection from "./components/CreativeStrategySection";

const showStrandvaleCaseStudy = false;
const panels = [["projects", "Projects"], ["work", "Work"], ["design", "Design"]] as const;
type PortfolioPanel = typeof panels[number][0];
const InteractiveLight = lazy(() => import("./components/InteractiveLight"));
const BrandCaseStudyHero = lazy(() => import("./components/BrandCaseStudyHero"));
const GoodCompanyHero = lazy(() => import("./components/GoodCompanyHero"));
const SignalNoise = lazy(() => import("./components/SignalNoise"));
const LookAlive = lazy(() => import("./components/LookAlive"));
const RipVaultReveal = lazy(() => import("./components/RipVaultReveal"));

const App: React.FC = () => {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [activePanel, setActivePanel] = useState<PortfolioPanel>("projects");
  const handleProjectClick = useCallback((project: Project) => setSelectedProject(project), []);
  const closeProjectModal = useCallback(() => setSelectedProject(null), []);
  const scrollArea = useRef<HTMLElement>(null);
  const navigation = useRef<HTMLDivElement>(null);
  const goTo = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
  }, []);

  useEffect(() => {
    const area = scrollArea.current;
    const nav = navigation.current;
    if (!area || !nav) return;
    let frame = 0;
    const sync = () => {
      area.style.setProperty("--section-offset", `${nav.offsetHeight + 30}px`);
      const boundary = nav.getBoundingClientRect().bottom + 40;
      let current: PortfolioPanel = "projects";
      for (const [id] of panels) {
        if ((document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= boundary) current = id;
      }
      setActivePanel(current);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    };
    area.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      area.removeEventListener("scroll", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  if (["/ripvault", "/pack-reveal"].includes(window.location.pathname)) {
    return <Suspense fallback={<div style={{ minHeight: "100vh", background: "#0c0d12" }} />}><RipVaultReveal /></Suspense>;
  }

  if (["/look-alive", "/avatars"].includes(window.location.pathname)) {
    return <Suspense fallback={<div style={{ minHeight: "100vh", background: "#fff" }} />}><LookAlive /></Suspense>;
  }

  if (["/signal-noise", "/signal"].includes(window.location.pathname)) {
    return <Suspense fallback={<div style={{ minHeight: "100vh", background: "#08090b" }} />}><SignalNoise /></Suspense>;
  }

  if (["/good-company", "/pet-care"].includes(window.location.pathname)) {
    return <Suspense fallback={<div style={{ minHeight: "100vh", background: "#fff8ef" }} />}><GoodCompanyHero /></Suspense>;
  }

  if (["/brand-case-study", "/aether"].includes(window.location.pathname)) {
    return <Suspense fallback={<div style={{ minHeight: "100vh", background: "#05030a" }} />}><BrandCaseStudyHero /></Suspense>;
  }

  if (window.location.pathname === "/light") {
    return <main style={{ minHeight: "100vh", background: "#050309", color: "#c6b6dd", display: "grid", alignContent: "center" }}><Suspense fallback={<p style={{ textAlign: "center" }}>Loading light…</p>}><InteractiveLight /></Suspense><p style={{ textAlign: "center", fontSize: 13, padding: "24px" }}>Move your pointer across the light · Built in Rive <a href="/" style={{ marginLeft: 24, color: "#a992d0" }}>Back to portfolio ↗</a></p></main>;
  }

  return (
    <div className="portfolio-shell min-h-screen bg-white text-zinc-950 lg:h-screen lg:overflow-hidden">
      <div className="portfolio-grid mx-auto grid min-h-screen max-w-[1720px] grid-cols-1 lg:h-screen lg:grid-cols-[minmax(360px,0.76fr)_minmax(0,1.55fr)]">
        <aside className="portfolio-intro relative flex flex-col border-b border-zinc-200 px-7 py-8 sm:px-10 lg:h-screen lg:border-b-0 lg:border-r lg:px-12 lg:py-9 xl:px-16">
          <div className="flex items-center justify-end gap-2 text-xs font-medium text-zinc-600"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.1)]" />Available for select projects</div>

          <div className="portfolio-intro-body my-12 sm:my-16 lg:my-auto lg:py-12">
            <img src={USER_DATA.avatarUrl} alt={USER_DATA.name} className="mb-5 h-[76px] w-[76px] rounded-full border border-zinc-200 bg-zinc-100 object-cover" />
            <p className="text-xl font-semibold tracking-tight">{USER_DATA.name}</p>
            <a href={USER_DATA.contact.x} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm text-zinc-500 transition hover:text-black">@piyushsainii</a>

            <h1 className="portfolio-intro-title mt-9 max-w-xl text-[clamp(2rem,4vw,3.35rem)] leading-[1.08] tracking-[-0.055em] text-zinc-500">I build <span className="font-semibold text-zinc-950">products and websites</span> that turn good ideas into things people love using.</h1>
            <p className="portfolio-intro-description mt-6 max-w-lg text-[15px] leading-7 text-zinc-600">I bring design, engineering, and creative strategy together—from useful products and polished websites to research-led campaigns that give brands a clear direction.</p>

            <div className="portfolio-intro-actions mt-7 flex flex-wrap gap-3">
              <a href="https://calendly.com/sainipiyush8860/bizpilot-demo" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700">Book my call <ArrowUpRight size={16} /></a>
              <a href="#projects" onClick={(event) => { event.preventDefault(); goTo("projects"); }} className="inline-flex items-center gap-2 rounded-full bg-zinc-100 px-5 py-3 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-200">Explore projects <ArrowDown size={15} /></a>
            </div>
          </div>

          <div className="portfolio-intro-contact mt-auto pb-3">
            <h2 className="text-lg font-semibold tracking-tight">Have a project in mind? Let’s chat.</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={USER_DATA.contact.x} target="_blank" rel="noreferrer" className="rounded-full bg-zinc-100 px-4 py-2 text-sm text-zinc-700 transition hover:bg-zinc-200">X / Twitter</a>
              <a href={USER_DATA.contact.linkedin} target="_blank" rel="noreferrer" className="rounded-full bg-zinc-100 px-4 py-2 text-sm text-zinc-700 transition hover:bg-zinc-200">LinkedIn</a>
              <a href={USER_DATA.contact.contra} target="_blank" rel="noreferrer" className="rounded-full bg-zinc-100 px-4 py-2 text-sm text-zinc-700 transition hover:bg-zinc-200">Contra</a>
              <a href="mailto:sainipiyush8860@gmail.com" className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-4 py-2 text-sm text-zinc-700 transition hover:bg-zinc-200"><Mail size={14} />Email</a>
              <a href={USER_DATA.contact.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 transition hover:bg-zinc-200"><Github size={15} /></a>
            </div>
          </div>
        </aside>

        <main ref={scrollArea} className="work-scroll min-h-0 scroll-smooth px-5 py-7 sm:px-9 sm:py-9 lg:h-screen lg:overflow-y-auto lg:px-10 xl:px-14">
          <div ref={navigation} className="sticky top-0 z-20 -mx-5 -mt-7 mb-8 border-b border-zinc-100 bg-white/95 px-5 pb-4 pt-7 backdrop-blur sm:-mx-9 sm:px-9 lg:-mx-10 lg:px-10 xl:-mx-14 xl:px-14">
            <nav className="flex w-fit max-w-full flex-wrap rounded-3xl bg-zinc-100 p-1 text-sm" aria-label="Portfolio sections">
              {panels.map(([panel, label]) => (
                <a key={panel} href={`#${panel}`} aria-current={activePanel === panel ? "location" : undefined} onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); goTo(panel); }} className={`rounded-full px-5 py-2 transition-colors ${activePanel === panel ? "bg-zinc-950 font-medium text-white shadow-sm" : "text-zinc-500 hover:text-zinc-950"}`}>
                  {label}
                </a>
              ))}
            </nav>
          </div>
          <section id="projects" className="pb-16" style={{ scrollMarginTop: "var(--section-offset, 110px)" }}>
            <WorkProjectsSection projects={PROJECTS} onProjectClick={handleProjectClick} shouldAnimateOnMount />
          </section>
          <section id="work" className="border-t border-zinc-200 py-12" style={{ scrollMarginTop: "var(--section-offset, 110px)" }}>
            <h2 className="mb-7 text-3xl font-semibold tracking-[-0.04em] text-zinc-950 sm:text-4xl">Work experience</h2>
            <ol className="max-w-3xl space-y-4">
              {EXPERIENCES.map((experience) => (
                <li key={experience.id}>
                  <ExperienceItem experience={experience.id === "e1" ? { ...experience, duration: "Current" } : experience} />
                </li>
              ))}
            </ol>
          </section>
          <section id="design" className="border-t border-zinc-200 py-12" style={{ scrollMarginTop: "var(--section-offset, 110px)" }}>
            <DesignWorkSection />
            {showStrandvaleCaseStudy && <details id="strandvale-case-study" className="mt-12 border-t border-zinc-200 pt-6" style={{ scrollMarginTop: "var(--section-offset, 110px)" }}>
              <summary className="cursor-pointer text-lg font-semibold">STRANDVALE creative case study</summary>
              <div className="mt-6"><CreativeStrategySection /></div>
            </details>}
          </section>
          <footer className="border-t border-zinc-200 py-8 text-sm text-zinc-500">{USER_DATA.name} · Building products and websites with care.</footer>
        </main>
      </div>
      <ProjectModal project={selectedProject} onClose={closeProjectModal} />
    </div>
  );
};

export default App;
