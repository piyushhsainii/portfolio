import React, { useEffect, useRef, useState } from 'react';
import { Alignment, Fit, Layout, RuntimeLoader, useRive } from '@rive-app/react-webgl2';
import { ArrowDown, ArrowUpRight, Eye, Pause, Play, RotateCcw } from 'lucide-react';
import './SignalNoise.css';

RuntimeLoader.setWasmUrl(new URL('../node_modules/@rive-app/webgl2/rive.wasm', import.meta.url).href);
type Point = { x: number; y: number };

function SignalLight({ stopped }: { stopped: boolean }) {
  const [failed, setFailed] = useState(false);
  const { rive, RiveComponent } = useRive({
    src: '/animations/signal-noise.riv?v=3', artboard: 'Signal Light', stateMachine: 'Signal', autoplay: true,
    layout: new Layout({ fit: Fit.Fill, alignment: Alignment.Center }), onLoadError: () => setFailed(true),
  });
  useEffect(() => { if (stopped) rive?.pause(); else rive?.play(); }, [rive, stopped]);
  return failed ? null : <RiveComponent style={{ width: '100%', height: '100%' }}/>;
}

type Cell = { x: number; y: number; light: number; seed: number; glyph: string };
const glyphs = '.:+0123456789#';
const hash = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function AsciiPortrait({ paused, reduced, revealed, target, lastInput, lightLayer, position }: {
  paused: boolean; reduced: boolean; revealed: boolean;
  target: React.MutableRefObject<Point>; lastInput: React.MutableRefObject<number>;
  lightLayer: React.MutableRefObject<HTMLDivElement | null>; position: React.MutableRefObject<Point>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) { setFailed(true); return; }
    const image = new Image();
    let disposed = false, frame = 0, width = 0, height = 0, previous = 0, drawn = 0, elapsed = 0;
    let visible = true, cells: Cell[] = [];
    const stopped = paused || reduced;
    const paint = () => {
      context.clearRect(0, 0, width, height);
      context.font = '9px ui-monospace, Consolas, monospace';
      context.textBaseline = 'middle'; context.textAlign = 'center';
      const mobile = width < 700;
      const lightX = position.current.x * width, lightY = position.current.y * height;
      const radius = Math.min(width, height) * (mobile ? .46 : .39);
      for (const cell of cells) {
        const distance = Math.hypot(cell.x - lightX, cell.y - lightY);
        const influence = Math.exp(-(distance * distance) / (radius * radius * .65));
        const ink = cell.light > .025;
        const leftFade = mobile ? 1 : Math.min(1, Math.max(0, (cell.x / width - .20) / .28));
        const alpha = ink
          ? Math.pow(cell.light, .55) * (revealed ? 1.45 : .54 + influence * .85) * leftFade
          : (.07 + influence * .15) * Math.exp(-Math.pow((cell.x / width - .58) / .38, 2));
        if (alpha < .008) continue;
        context.fillStyle = `rgba(${Math.round(174 + influence * 68)},${Math.round(169 + influence * 66)},${Math.round(195 + influence * 59)},${alpha})`;
        const flicker = !stopped && influence < .15 && cell.seed > .8;
        const glyph = flicker ? glyphs[Math.floor(hash(cell.seed, Math.floor(elapsed * 1.6)) * glyphs.length)] : cell.glyph;
        context.fillText(glyph, cell.x, cell.y);
      }
      if (lightLayer.current) {
        lightLayer.current.style.left = `${position.current.x * 100}%`;
        lightLayer.current.style.top = `${position.current.y * 100}%`;
      }
    };
    const rebuild = () => {
      const rect = surface.getBoundingClientRect(); width = rect.width; height = rect.height;
      if (!width || !height) return;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      surface.width = Math.round(width * dpr); surface.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const stepX = width < 600 ? 7 : 8, stepY = 10;
      const cols = Math.ceil(width / stepX), rows = Math.ceil(height / stepY);
      const sampler = document.createElement('canvas'); sampler.width = cols; sampler.height = rows;
      const sample = sampler.getContext('2d', { willReadFrequently: true });
      if (!sample) return;
      const mobile = width < 700;
      const portraitHeight = height * (mobile ? .78 : 1.52);
      const portraitWidth = portraitHeight * image.naturalWidth / image.naturalHeight;
      const left = width * (mobile ? .55 : .70) - portraitWidth / 2;
      const top = mobile ? height * .24 : -height * .25;
      sample.drawImage(image, left / stepX, top / stepY, portraitWidth / stepX, portraitHeight / stepY);
      const pixels = sample.getImageData(0, 0, cols, rows).data;
      cells = [];
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        const offset = (row * cols + col) * 4;
        const light = (pixels[offset] * .2126 + pixels[offset + 1] * .7152 + pixels[offset + 2] * .0722) / 255;
        const seed = hash(col, row);
        if (light < .025 && seed < .83) continue;
        cells.push({ x: col * stepX + stepX / 2, y: row * stepY + stepY / 2, light, seed, glyph: glyphs[Math.min(glyphs.length - 1, Math.floor((light * .4 + seed * .6) * (glyphs.length - 1)))] });
      }
      paint();
    };
    const tick = (now: number) => {
      frame = 0;
      const dt = previous ? Math.min((now - previous) / 1000, .05) : 0;
      previous = now;
      if (visible && !document.hidden) {
        elapsed += dt;
        if (!stopped) {
          const idle = now - lastInput.current > 2600;
          const next = idle ? { x: .66 + Math.sin(elapsed * .18) * .10, y: .355 + Math.cos(elapsed * .23) * .025 } : target.current;
          const blend = 1 - Math.exp(-dt * 3.4);
          position.current.x += (next.x - position.current.x) * blend;
          position.current.y += (next.y - position.current.y) * blend;
        }
        if (now - drawn > 1000 / 30) { paint(); drawn = now; }
      }
      if (!stopped) frame = requestAnimationFrame(tick);
    };
    const resize = new ResizeObserver(() => { if (image.complete && image.naturalWidth) rebuild(); });
    resize.observe(surface);
    const intersection = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; }
      if (visible && !stopped && !frame && image.naturalWidth) { previous = 0; frame = requestAnimationFrame(tick); }
    });
    intersection.observe(surface);
    image.onload = () => { if (disposed) return; rebuild(); if (!stopped && !frame) frame = requestAnimationFrame(tick); };
    image.onerror = () => { if (!disposed) setFailed(true); };
    image.src = '/signal-noise/portrait-photographic.png';
    return () => { disposed = true; cancelAnimationFrame(frame); resize.disconnect(); intersection.disconnect(); };
  }, [paused, reduced, revealed, target, lastInput, lightLayer, position]);
  return failed ? <img className="sn-portrait-fallback" src="/signal-noise/portrait-photographic.png" alt=""/> : <canvas ref={canvas} className="sn-ascii"/>;
}

export default function SignalNoise() {
  const [paused, setPaused] = useState(false), [revealed, setRevealed] = useState(false);
  const [touch, setTouch] = useState(() => matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(true);
  const hero = useRef<HTMLElement>(null);
  const target = useRef({ x: .645, y: .36 }), position = useRef({ x: .645, y: .36 });
  const lastInput = useRef(-Infinity), lightLayer = useRef<HTMLDivElement>(null);
  const stopped = paused || reduced;
  useEffect(() => {
    const title = document.title; document.title = 'Signal / Noise — An interactive light study';
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches); media.addEventListener('change', change);
    const observer = new IntersectionObserver(entries => setVisible(entries[0].isIntersecting));
    if (hero.current) observer.observe(hero.current);
    return () => { document.title = title; media.removeEventListener('change', change); observer.disconnect(); };
  }, []);
  const track = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') setTouch(true);
    if (stopped) return;
    const rect = event.currentTarget.getBoundingClientRect();
    target.current = { x: Math.max(.05, Math.min(.95, (event.clientX - rect.left) / rect.width)), y: Math.max(.08, Math.min(.92, (event.clientY - rect.top) / rect.height)) };
    lastInput.current = performance.now();
  };
  const keyboard = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const directions: Record<string, Point> = { ArrowLeft: {x:-.08,y:0}, ArrowRight:{x:.08,y:0}, ArrowUp:{x:0,y:-.08}, ArrowDown:{x:0,y:.08} };
    const direction = directions[event.key];
    if (!direction || stopped) return;
    event.preventDefault(); target.current = { x: Math.max(.05, Math.min(.95, position.current.x + direction.x)), y: Math.max(.08, Math.min(.92, position.current.y + direction.y)) }; lastInput.current = performance.now();
  };
  return <div className="sn-page" data-touch={touch}>
    <header className="sn-nav"><a className="sn-logo" href="#signal-top" aria-label="Aura home">AURA</a><nav aria-label="Concept navigation"><a href="#study">The study</a><a href="/brand-case-study">Aether <ArrowUpRight size={14}/></a></nav><a className="sn-contact" href="mailto:sainipiyush8860@gmail.com">Let’s talk <ArrowUpRight size={15}/></a></header>
    <main>
      <section ref={hero} className="sn-hero" id="signal-top" aria-labelledby="sn-title" onPointerMove={track} onPointerDown={track}>
        <div className="sn-art" role="img" tabIndex={0} onKeyDown={keyboard} aria-label="A photographic portrait formed from ASCII characters. Move your pointer, drag, or use arrow keys here to guide the revealing light. Motion can be paused with the control below.">
          <div ref={lightLayer} className={`sn-light${stopped?' is-still':''}`} aria-hidden="true"><img className="sn-light-poster" src="/animations/signal-noise.png?v=3" alt=""/>{!reduced&&<SignalLight stopped={paused || !visible}/>}</div>
          <AsciiPortrait paused={paused} reduced={reduced} revealed={revealed} target={target} position={position} lastInput={lastInput} lightLayer={lightLayer}/>
        </div>
        <div className="sn-hero-copy"><p className="sn-kicker"><span/> INTERACTIVE LIGHT STUDY / 001</p><h1 id="sn-title">Signal <span>/ Noise</span></h1><p className="sn-description">Interactive light study</p><a className="sn-explore" href="#study"><span><ArrowDown size={19}/></span> Explore</a></div>
        <div className="sn-art-caption" aria-hidden="true"><span>FIG. 001</span><span>FORM, FOUND IN THE FIELD</span><span>./01</span></div>
        <div className="sn-hero-bottom"><p><span className="sn-status-dot"/>{reduced?'A quiet view. Motion reduced.':paused?'A moment, held still.':<><span className="sn-pointer-hint">Move your cursor to find the signal</span><span className="sn-touch-hint">Touch and drag to find the signal</span></>}</p><div className="sn-controls"><button type="button" aria-pressed={revealed} onClick={()=>setRevealed(value=>!value)}>{revealed?<RotateCcw size={15}/>:<Eye size={16}/>} {revealed?'Return to noise':'Reveal portrait'}</button>{!reduced&&<button type="button" aria-pressed={paused} onClick={()=>setPaused(value=>!value)}>{paused?<Play size={14}/>:<Pause size={14}/>} {paused?'Resume motion':'Pause motion'}</button>}</div></div>
      </section>
      <section className="sn-study" id="study" aria-labelledby="sn-study-title"><div className="sn-study-heading"><p className="sn-kicker">THE IDEA BEHIND THE INTERACTION</p><h2 id="sn-study-title">Clarity is something<br/>you discover.</h2><p>A field of characters holds an image just beneath the surface. Your curiosity brings it into focus.</p></div><div className="sn-notes"><article><span className="sn-note-symbol" aria-hidden="true">.:+#</span><div><h3>Noise becomes form.</h3><p>Thousands of small characters build one portrait. In the shadows, they feel scattered. In the light, a face emerges.</p></div></article><article><span className="sn-note-symbol" aria-hidden="true">( · )</span><div><h3>The light follows your lead.</h3><p>Move slowly, change direction, or let go. The light responds with a little weight, then drifts gently on its own.</p></div></article><article><span className="sn-note-symbol" aria-hidden="true">[ II ]</span><div><h3>Make room for stillness.</h3><p>Pause the motion or reveal the whole portrait. A quiet composition remains when reduced motion is preferred.</p></div></article></div></section>
      <section className="sn-closing" aria-labelledby="sn-closing-title"><div><p className="sn-kicker">AN EXPLORATION BY PIYUSH SAINI</p><h2 id="sn-closing-title">What could your<br/>brand reveal?</h2></div><a className="sn-explore" href="mailto:sainipiyush8860@gmail.com"><span><ArrowUpRight size={20}/></span> Start a conversation</a></section>
    </main><footer className="sn-footer"><a href="/">Piyush Saini <ArrowUpRight size={14}/></a><p>Signal / Noise — Concept study, 2026</p><a href="#signal-top">Back to the light <ArrowUpRight size={14}/></a></footer>
  </div>;
}
