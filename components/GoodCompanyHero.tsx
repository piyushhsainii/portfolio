import React, { useEffect, useRef, useState } from 'react';
import { Alignment, Fit, Layout, RuntimeLoader, useRive } from '@rive-app/react-webgl2';
import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
import './GoodCompanyHero.css';

RuntimeLoader.setWasmUrl(new URL('../node_modules/@rive-app/webgl2/rive.wasm', import.meta.url).href);

const questions = [
  { title: 'How big is your best friend?', options: ['Small', 'Medium', 'Large'] },
  { title: 'What does a good day look like?', options: ['Easy strolls', 'Everyday adventures', 'Always playing'] },
  { title: 'A little more of what?', options: ['Walk time', 'Play time', 'Coat care'] },
];
const kits = [
  { title: 'For your everyday adventures.', items: 'A comfortable lead, a portable bowl, and a little pouch for the essentials.' },
  { title: 'For their playful side.', items: 'A bounce-ready ball, a tug toy, and a pouch for little rewards.' },
  { title: 'For a little fresh-start feeling.', items: 'A gentle brush, an absorbent towel, and a washable care mat.' },
];

function Paw() {
  return <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><ellipse cx="7" cy="10" rx="3.8" ry="5" transform="rotate(-25 7 10)"/><ellipse cx="15" cy="6" rx="3.5" ry="4.8"/><ellipse cx="24" cy="10" rx="3.8" ry="5" transform="rotate(25 24 10)"/><path d="M7 23c0-5 5-11 9-11s10 6 10 11c0 6-7 2-10 2s-9 4-9-2Z"/></svg>;
}

function Pip({ onCaption, onComplete, reduced }: { onCaption: (caption: string) => void; onComplete: (done: boolean) => void; reduced: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const figure = useRef<HTMLDivElement>(null);
  const boneHit = useRef<HTMLButtonElement>(null);
  const brushHit = useRef<HTMLButtonElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const dragging = useRef<number | null>(null);
  const { rive, RiveComponent } = useRive({
    src: '/good-company/pip-good-day.riv?v=good-day-8', artboard: 'Pip Good Day',
    stateMachine: 'Pip Good Day', autoBind: true, autoplay: true, dispatchPointerExit: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
    onLoad: () => setLoaded(true), onLoadError: () => setFailed(true),
  });
  useEffect(() => {
    if (!rive || !loaded) return;
    const preference = rive.viewModelInstance?.boolean('reducedMotion');
    if (preference) preference.value = reduced;
  }, [rive, loaded, reduced]);
  useEffect(() => {
    if (!rive || !loaded) return;
    const vm = rive.viewModelInstance;
    const caption = vm?.string('caption');
    const done = vm?.boolean('complete');
    const completeTrigger = vm?.viewModel('ring')?.trigger('complete');
    const updateCaption = () => onCaption(caption?.value ?? '');
    const updateDone = () => onComplete(done?.value ?? false);
    const completion = () => onComplete(true);
    caption?.on(updateCaption); done?.on(updateDone); completeTrigger?.on(completion);
    updateCaption();updateDone();
    return () => { caption?.off(updateCaption); done?.off(updateDone); completeTrigger?.off(completion); };
  }, [rive, loaded, onCaption, onComplete]);
  useEffect(() => {
    if (!rive || !loaded) return;
    let frame = 0;
    const vm = rive.viewModelInstance;
    const bone = vm?.viewModel('bone');
    const brush = vm?.viewModel('brush');
    const pip = vm?.viewModel('pip');
    const ring = vm?.viewModel('ring');
    const bx = bone?.number('x'), by = bone?.number('renderY'), bs = bone?.string('state');
    const rx = brush?.number('x'), ry = brush?.number('y');
    const state = pip?.string('state');
    const hintScale = vm?.number('hintScale');
    const play = ring?.number('play'), care = ring?.number('care'), rest = ring?.number('rest');
    const animate = () => {
      // Rendering hit regions only: Luau owns all simulation and progression.
      for (const [element, x, y] of [[boneHit.current, bx?.value, by?.value], [brushHit.current, rx?.value, ry?.value]] as const) {
        if (element && x !== undefined && y !== undefined) { element.style.left = `${x / 6.4}%`; element.style.top = `${y / 6.4}%`; }
      }
      if (boneHit.current) { boneHit.current.disabled = bs?.value === 'carried'; boneHit.current.style.pointerEvents = bs?.value === 'carried' ? 'none' : ''; }
      if (hint.current) hint.current.hidden = (hintScale?.value ?? 1) < .5;
      if (figure.current) {
        figure.current.dataset.state = state?.value ?? '';
        figure.current.dataset.boneState = bs?.value ?? '';
        figure.current.dataset.play = String(play?.value ?? 0);
        figure.current.dataset.care = String(care?.value ?? 0);
        figure.current.dataset.rest = String(rest?.value ?? 0);
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [rive, loaded]);
  const forward = (event: React.PointerEvent<HTMLButtonElement>, type: string) => {
    const canvas = figure.current?.querySelector('canvas');
    // This installed Rive runtime listens to mouse/touch DOM events, not
    // PointerEvent. Pointer capture above normalizes mouse, pen and touch;
    // forwarding the runtime's mouse form preserves the canonical coordinates.
    const mouseType: Record<string, string> = {pointerdown:'mousedown',pointermove:'mousemove',pointerup:'mouseup',pointerleave:'mouseout',pointerout:'mouseout'};
    canvas?.dispatchEvent(new MouseEvent(mouseType[type] ?? type, { bubbles: true, cancelable: true, clientX: event.clientX, clientY: event.clientY, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
  };
  const handlers = (command: number) => ({
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault();event.stopPropagation();const field = rive?.viewModelInstance?.number('command');if (field) field.value = command; }
    },
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => { event.preventDefault();dragging.current = event.pointerId;event.currentTarget.setPointerCapture(event.pointerId);forward(event, 'pointerdown'); },
    onPointerMove: (event: React.PointerEvent<HTMLButtonElement>) => {
      if (dragging.current !== event.pointerId) return;
      const box = figure.current!.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
        forward(event, 'pointerleave');forward(event, 'pointerout');dragging.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      } else forward(event, 'pointermove');
    },
    onPointerUp: (event: React.PointerEvent<HTMLButtonElement>) => { if (dragging.current === event.pointerId) forward(event, 'pointerup');dragging.current = null;if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); },
    onPointerCancel: (event: React.PointerEvent<HTMLButtonElement>) => { forward(event, 'pointerleave');dragging.current = null; },
  });
  return <div ref={figure} className="gc-pip gc-good-day" data-rive-status={failed ? 'error' : loaded ? 'ready' : 'loading'}>
    <div className="gc-canvas" aria-hidden="true"><RiveComponent style={{ width: '100%', height: '100%', touchAction: 'pan-y' }} /></div>
    <span className="gc-ring-label">Pip’s Good Day</span><span className="gc-throw-hint" ref={hint}>Throw Pip the bone</span>
    {loaded && !failed && <><button ref={boneHit} className="gc-prop-hit gc-bone-hit" aria-label="Throw Pip the bone. Drag and flick, or press Enter." style={{left:'27.2%',top:'83.6%'}} {...handlers(1)}/><button ref={brushHit} className="gc-prop-hit gc-brush-hit" aria-label="Brush Pip. Drag across his back, or press Enter." style={{left:'86.7%',top:'58.6%'}} {...handlers(2)}/></>}
    {!loaded && !failed && <span className="gc-loading" role="status">Pip is on his way…</span>}
    {failed && <p className="gc-loading" role="alert">Pip couldn’t load. <button onClick={() => window.location.reload()}>Try again</button></p>}
  </div>;
}

export default function GoodCompanyHero() {
  const [caption, setCaption] = useState('');
  const [complete, setComplete] = useState(false);
  const [dialog, setDialog] = useState<'routine' | 'approach' | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const oldTitle = document.title;
    document.title = 'Good Company — Everyday care for very good dogs';
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => { document.title = oldTitle; query.removeEventListener('change', update); };
  }, []);
  useEffect(() => {
    if (dialog && !dialogRef.current?.open) {
      opener.current = document.activeElement as HTMLElement;
      dialogRef.current?.showModal();
    } else if (!dialog) {
      dialogRef.current?.close();
      opener.current?.focus();
    }
  }, [dialog]);
  const openRoutine = () => { setAnswers([]); setStep(0); setDialog('routine'); };
  const choose = (answer: number) => {
    const next = [...answers.slice(0, step), answer];
    setAnswers(next);
    setStep(step + 1);
  };
  return <div className={`gc-page${complete ? ' gc-day-complete' : ''}`}>
    <a className="gc-skip" href="#gc-main">Skip to content</a>
    <header className="gc-header">
      <a className="gc-wordmark" href="/good-company" aria-label="Good Company home"><Paw/><span>good company<span className="gc-logo-dot">.</span></span></a>
      <nav aria-label="Main navigation"><a href="#gc-pip-scene">Meet Pip</a><button onClick={() => setDialog('approach')}>Our approach</button></nav>
      <button className="gc-nav-cta" onClick={openRoutine}>Find their routine <ArrowUpRight size={17}/></button>
    </header>
    <main id="gc-main" className="gc-main">
      <section className="gc-hero" aria-labelledby="gc-title">
        <div className="gc-copy">
          <p className="gc-intro">For the very good dog in your life.</p>
          <h1 id="gc-title">Good days.<br/>Great company.</h1>
          <p className="gc-description">A little play. A little care. A well-earned rest.<br className="gc-desktop-break"/> Good care is a rhythm of little moments.</p>
          <div className="gc-actions"><button className="gc-primary" onClick={openRoutine}>Find their routine <ArrowRight size={19}/></button><a className="gc-secondary" href="#gc-pip-scene">Meet Pip <ArrowUpRight size={17}/></a></div>
          <p className="gc-small-note">Made for muddy paws and ordinary magic.</p>
        </div>
        <div className="gc-scene" id="gc-pip-scene">
          <Pip onCaption={setCaption} onComplete={setComplete} reduced={reduced}/>
          <div className="gc-scene-caption" aria-live="polite" aria-atomic="true">{caption}</div>
        </div>
      </section>
    </main>
    <footer className="gc-footer"><span>Good care starts with the little things.</span><span>A pet-care brand concept, made with love.</span></footer>
    <dialog className="gc-dialog" ref={dialogRef} onCancel={() => setDialog(null)} onClick={event => { if (event.target === event.currentTarget) setDialog(null); }} aria-labelledby="gc-dialog-title">
      <div className="gc-dialog-inner">
        <button className="gc-close" aria-label="Close dialog" onClick={() => setDialog(null)}><X size={24}/></button>
        {dialog === 'approach' ? <><Paw/><h2 id="gc-dialog-title">Care that fits real life.</h2><p>Good Company is a fictional pet-care brand built around the everyday moments: a favourite walk, a quick brush, one more game of fetch.</p><p>Our idea is simple: useful essentials, a little personality, and more time well spent with your dog.</p><button className="gc-primary" onClick={openRoutine}>Find their routine <ArrowRight size={18}/></button></> : step < questions.length ? <><p className="gc-dialog-intro">A routine that feels like them.</p><h2 id="gc-dialog-title">{questions[step].title}</h2><div className="gc-choices">{questions[step].options.map((option, index) => <button key={option} onClick={() => choose(index)}>{option}<ArrowRight size={18}/></button>)}</div>{step > 0 && <button className="gc-back" onClick={() => setStep(step - 1)}>Back</button>}<p className="gc-dialog-note">Just everyday accessories. No account needed.</p></> : <><p className="gc-dialog-intro">A little kit, just for them.</p><h2 id="gc-dialog-title">{kits[answers[2]].title}</h2><p>{kits[answers[2]].items}</p><p>Chosen for your {questions[0].options[answers[0]].toLowerCase()} dog and their love of {questions[1].options[answers[1]].toLowerCase()}.</p><p className="gc-dialog-note">An illustrative routine for this concept brand.</p><button className="gc-primary" onClick={() => setDialog(null)}>Spend a moment with Pip <ArrowRight size={18}/></button><button className="gc-back" onClick={() => setStep(0)}>Try another routine</button></>}
      </div>
    </dialog>
  </div>;
}
