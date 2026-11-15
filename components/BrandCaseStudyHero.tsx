import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Plus, Command, Layers, Sparkles, Circle } from 'lucide-react';
import InteractiveLight from './InteractiveLight';
import './BrandCaseStudyHero.css';
import AtmosphereCards from './AtmosphereCards';
import ProcessSection from './ProcessSection';
import FaqSection from './FaqSection';
import ProjectInquiry from './ProjectInquiry';
import './BrandCaseStudyRefinements.css';

/** A fictional client presentation using the real CLI-authored Rive animation. */
export default function BrandCaseStudyHero() {
  const hero = useRef<HTMLElement>(null);
  const [activeSection, setActiveSection] = useState('top');
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = Math.min(1, window.scrollY / (hero.current?.offsetHeight || 700));
      hero.current?.style.setProperty('--scroll-dim', motion.matches ? '1' : String(1 - progress * 0.55));
      hero.current?.style.setProperty('--scroll-shift', motion.matches ? '0px' : `${progress * 45}px`);
      const approach = document.getElementById('approach');
      const experience = document.getElementById('experience');
      setActiveSection(approach && approach.getBoundingClientRect().top < Math.max(180, window.innerHeight * 0.6) ? 'approach' : experience && experience.getBoundingClientRect().top < 240 ? 'experience' : 'top');
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update(); window.addEventListener('scroll', scroll, { passive: true }); motion.addEventListener('change', update);
    return () => { window.removeEventListener('scroll', scroll); motion.removeEventListener('change', update); cancelAnimationFrame(frame); };
  }, []);
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Aether — Brand in Motion · Piyush Saini';
    return () => { document.title = previousTitle; };
  }, []);
  return <div className="aether-page">
    <header className="aether-nav">
      <a className="aether-logo" href="#top" aria-label="Aether home"><span className="aether-symbol">✳</span> AETHER</a>
      <nav aria-label="Case study navigation"><a href="#experience" aria-current={activeSection === 'experience' ? 'location' : undefined}>Experience</a><a href="#approach" aria-current={activeSection === 'approach' ? 'location' : undefined}>The approach</a><a href="/" aria-label="View Piyush Saini’s portfolio">Portfolio <ArrowUpRight size={14}/></a></nav>
      <a className="aether-contact" href="#inquiry">Let’s build something <ArrowUpRight size={15}/></a>
    </header>
    <main>
      <section ref={hero} className="aether-hero" id="top" aria-labelledby="aether-headline">
        <div className="aether-art"><InteractiveLight src="/animations/aether-hero.riv?v=soft-6" poster="/animations/aether-hero.png?v=soft-6" label="Aether light experience. Move, tap, or drag to guide the beam; it sweeps automatically when idle."/><div className="aether-wordmark" aria-hidden="true">AETHER</div></div>
        <div className="aether-intro">
          <p className="aether-eyebrow"><span/> INDEPENDENT THINKING. EXTRAORDINARY POSSIBILITIES.</p>
          <h1 id="aether-headline">Where good ideas<br/>find their atmosphere.</h1>
          <p className="aether-description">A new identity for a creative workspace where people connect, ideas take shape, and shared ambition becomes extraordinary possibility.</p>
          <a className="aether-discover" href="#experience">Explore the experience <ArrowDown size={14}/></a>
          <p className="aether-interaction-hint"><span className="aether-mouse-hint">Move your cursor to guide the light</span><span className="aether-touch-hint">Tap or drag to guide the light</span><span className="aether-motion-hint">A quiet view, with motion reduced</span></p>
        </div>
      </section>
      <section className="aether-experience" id="experience" aria-labelledby="experience-title">
        <p className="aether-section-label">01 / BRAND IN MOTION</p>
        <div className="aether-browser">
          <div className="aether-browser-bar"><div className="aether-dots"><i/><i/><i/></div><span>aether.studio / workspace</span><ArrowUpRight size={16}/></div>
          <div className="aether-workspace">
            <aside className="aether-app-sidebar" aria-hidden="true"><span className="aether-symbol">✳</span><Command size={18}/><Layers size={18}/><Sparkles size={18}/><span className="aether-avatar">A</span></aside>
            <div className="aether-app-main">
              <div className="aether-app-heading"><div><p>YOUR SPACE TO THINK BIG</p><h2 id="experience-title">A little space. Infinite possibility.</h2></div><span className="aether-member">Creative workspace <Circle size={8} fill="currentColor"/></span></div>
              <div className="aether-app-grid">
                <article className="aether-feature-card"><p><Sparkles size={16}/> A NEW PERSPECTIVE</p><h3>Your next big idea<br/>starts with a little room.</h3><span className="aether-card-tag">Aether / Open canvas <ArrowUpRight size={18}/></span><div className="aether-orbit" aria-hidden="true"/></article>
                <article className="aether-project-card"><span className="aether-card-kicker">COLLECTIVE ENERGY</span><h3>Good things happen<br/>between people.</h3><div className="aether-avatars" aria-hidden="true"><span>MK</span><span>JL</span><span>AS</span><span>+8</span></div><p>Different perspectives.<br/>One shared possibility.</p></article>
              </div>
              <div className="aether-app-bottom"><span><Plus size={16}/> A fresh canvas for what comes next</span><span>Made for the way you think ↗</span></div>
            </div>
          </div>
        </div>
        <dl className="aether-project-meta"><div><dt>CLIENT</dt><dd>Aether Studio</dd></div><div><dt>SCOPE</dt><dd>Identity · Digital experience · Motion</dd></div><div><dt>PROJECT</dt><dd>Brand concept / 2026</dd></div><div><dt>DESIGN & DEVELOPMENT</dt><dd>Piyush Saini</dd></div></dl>
      </section>
      <section className="aether-approach" id="approach" aria-labelledby="approach-title">
        <div className="aether-approach-intro"><h2 id="approach-title">An identity you<br/>can feel.</h2><p>A concept for a creative workspace, built around the energy between people and ideas.</p><ul className="aether-disciplines" aria-label="Project deliverables"><li>Visual identity</li><li>Interactive direction</li><li>Digital experience</li></ul></div>
        <div className="aether-case-story">
          <article><h3>The challenge</h3><p>Make a digital workspace feel as welcoming and distinctive as the place itself. A static identity could describe the space, but it couldn’t express its collective energy.</p></article>
          <article><h3>The approach</h3><p>Give the identity a living signature: a soft beam that follows curiosity. Carry the same light, typography, and violet palette through the website and product concept.</p></article>
          <article><h3>The concept outcome</h3><p>A connected identity, workspace interface, and reusable motion system. Pointer, touch, idle, and reduced-motion states show how the idea adapts to different visitors.</p></article>
          <p className="aether-concept-note">Independent concept study. Aether is fictional; this demonstrates a design system, rather than measured business results.</p>
        </div>
      </section>
      <AtmosphereCards />
      <ProcessSection />
      <FaqSection />
      <ProjectInquiry />
    </main>
    <footer className="aether-footer"><div><a className="aether-logo" href="#top">✳ AETHER</a><p>Independent concept · Brand, digital & motion</p></div><a className="aether-text-link" href="/">Design & development by Piyush Saini <ArrowUpRight size={16}/></a><a className="aether-text-link" href="#top">Back to top <ArrowUpRight size={16}/></a></footer>
  </div>;
}
