import React, { useEffect, useRef, useState } from 'react';
import { Alignment, Fit, Layout, RuntimeLoader, useRive } from '@rive-app/react-webgl2';
import { PackRevealController, REVEAL_CONFIG, RevealAudio, type RevealPhase } from '../lib/ripvault-reveal';
import './RipVaultReveal.css';

RuntimeLoader.setWasmUrl(new URL('../node_modules/@rive-app/webgl2/rive.wasm', import.meta.url).href);
const { artboard, stateMachine, tiers, outcomes } = REVEAL_CONFIG;

function stageOutcome(tier: number) {
  const outcome = outcomes[tier >= 2 && tier <= 4 ? 1 : 0];
  return { ...outcome, packImage: '/ripvault/stage-pack.webp', cardImage: `/ripvault/stage-card-${tier}.webp` };
}

export default function RipVaultReveal() {
  const [tier, setTier] = useState(1);
  const [phase, setPhase] = useState<RevealPhase>('loading');
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const controller = useRef<PackRevealController | null>(null);
  const audio = useRef<RevealAudio | null>(null);
  const surface = useRef<HTMLDivElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const outcome = stageOutcome(tier);
  const busy = phase === 'opening' || phase === 'revealing';
  const complete = phase === 'complete';
  const canvasHidden = complete || phase === 'loading' || phase === 'error';

  const { rive, RiveComponent } = useRive({
    src: '/ripvault/reveal.riv?v=stage-1', artboard, stateMachine, autoBind: true, autoplay: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
    onLoad: () => setLoaded(true),
    onLoadError: () => { setError('The pack could not load.'); setPhase('error'); },
  });

  useEffect(() => {
    const title = document.title;
    document.title = 'RIPVault';
    const player = new RevealAudio();
    audio.current = player;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(preference.matches);
    preference.addEventListener('change', change);
    return () => {
      document.title = title;
      preference.removeEventListener('change', change);
      player.dispose();
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    if (!rive || !loaded) return;
    try {
      const current = new PackRevealController(rive, {
        onPhase: setPhase,
        onCue: cue => {
          audio.current?.play(cue);
          if (surface.current) surface.current.dataset.cues = current.cueHistory.map(entry => entry.name).join(',');
        },
        onError: setError,
      }, undefined, true);
      controller.current = current;
      return () => { current.dispose(); controller.current = null; };
    } catch (cause) {
      setError(String(cause));
      setPhase('error');
    }
  }, [rive, loaded]);

  useEffect(() => {
    const current = controller.current;
    if (!current) return;
    let active = true;
    const prepare = async () => {
      try {
        if (['opening', 'revealing', 'slab'].includes(current.state)) await current.cancel();
        if (active) await current.prepare(stageOutcome(tier), tier, false, reduced);
      } catch (cause) {
        if (active && !(cause instanceof DOMException && cause.name === 'AbortError')) setError(String(cause));
      }
    };
    setError('');
    void prepare();
    return () => { active = false; };
  }, [tier, reduced, rive, loaded]);

  function interact() {
    const current = controller.current;
    if (current?.state === 'pack') {
      void audio.current?.unlock().catch(() => {});
      current.open();
    } else if (current?.state === 'complete') {
      void current.reset().catch(cause => {
        if (!(cause instanceof DOMException && cause.name === 'AbortError')) setError(String(cause));
      });
    }
  }

  function resetTilt() {
    const card = action.current;
    if (!card) return;
    for (const [property, value] of [['--rx', '0deg'], ['--ry', '0deg'], ['--mx', '50%'], ['--my', '50%'], ['--sx', '0px'], ['--sy', '10px']]) {
      card.style.setProperty(property, value);
    }
    delete card.dataset.tilting;
  }

  function tilt(event: React.PointerEvent<HTMLButtonElement>) {
    if (!complete || reduced || event.pointerType === 'touch') return;
    const card = event.currentTarget;
    const bounds = card.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    const y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
    card.dataset.tilting = 'true';
    card.style.setProperty('--rx', `${(0.5 - y) * 24}deg`);
    card.style.setProperty('--ry', `${(x - 0.5) * 28}deg`);
    card.style.setProperty('--mx', `${x * 100}%`);
    card.style.setProperty('--my', `${y * 100}%`);
    card.style.setProperty('--sx', `${(0.5 - x) * 24}px`);
    card.style.setProperty('--sy', `${10 + (0.5 - y) * 14}px`);
  }

  useEffect(resetTilt, [complete, reduced]);

  const label = tiers[tier - 1].name.toLowerCase();
  return <main className="rv-page">
    <div className="rv-experience" style={{ '--tier-color': `#${tiers[tier - 1].color}` } as React.CSSProperties}>
      <div ref={surface} className="rv-canvas" data-phase={phase} data-tier={tier} aria-busy={busy || phase === 'loading'}>
        <RiveComponent className={`rv-rive${canvasHidden ? ' rv-rive-hidden' : ''}`}/>
        {(phase === 'revealing' || complete) && !reduced && <div className="rv-burst" aria-hidden="true" key={tier}>
          {tier >= 4 && <span className="rv-ribbon"/>}
          {Array.from({length: tier === 1 ? 4 : 12}, (_, i) => {
            const angle = i * 2.39996;
            return <i key={i} style={{
              '--dx': `${Math.cos(angle) * (85 + i * 7)}px`,
              '--dy': `${Math.sin(angle) * (100 + i * 8)}px`,
              '--turn': `${110 + i * 53}deg`,
              '--spark': tier === 6 ? `hsl(${i * 47} 84% 57%)` : 'var(--tier-color)',
            } as React.CSSProperties}/>;
          })}
        </div>}
        <button ref={action} type="button"
          className={complete ? 'rv-card-target' : 'rv-pack-target'}
          aria-label={complete ? 'Open another pack' : 'Open the pack'}
          aria-disabled={phase !== 'pack' && !complete}
          onClick={interact} onPointerMove={tilt} onPointerLeave={resetTilt} onBlur={resetTilt}>
          {complete && <span className="rv-card">
            <img src={outcome.cardImage} alt={`${outcome.name}, ${label}`} draggable={false}/>
            <span className="rv-foil" aria-hidden="true"/>
          </span>}
        </button>
        {error && <span className="rv-error" role="alert">{error}</span>}
      </div>
      <div className="rv-rarities" role="group" aria-label="Card rarity">
        {tiers.map(option => <button type="button" key={option.id} aria-pressed={tier === option.id}
          disabled={busy} onClick={() => {
            if (tier !== option.id) {
              setPhase('loading');
              setTier(option.id);
            }
          }}
          style={{ '--rarity': `#${option.color}` } as React.CSSProperties}>
          <span aria-hidden="true"/>{option.name.toLowerCase()}
        </button>)}
      </div>
      <span className="rv-a11y-status" aria-live="polite">{complete ? `${outcome.name}, ${label}. Select the card to open another pack.` : ''}</span>
    </div>
  </main>;
}
