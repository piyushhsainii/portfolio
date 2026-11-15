import React, { useEffect, useRef, useState } from 'react';

import { Alignment, Fit, Layout, RuntimeLoader, useRive } from '@rive-app/react-webgl2';

import { ArrowUpRight, Pause, Play } from 'lucide-react';

import './LookAlive.css';



RuntimeLoader.setWasmUrl(new URL('../node_modules/@rive-app/webgl2/rive.wasm', import.meta.url).href);



import { attachAvatarMotion, type CharacterName, type MotionHandle } from '../lib/avatar-motion';



function Avatar({ name, index, hello, paused, reduced }: {

  name: CharacterName; index: number; hello: number; paused: boolean; reduced: boolean;

}) {

  const host = useRef<HTMLButtonElement>(null);

  const motion = useRef<MotionHandle | null>(null);

  const [maskOpen, setMaskOpen] = useState(false);

  const [ready, setReady] = useState(false);

  const [error, setError] = useState(false);

  const { rive, RiveComponent } = useRive({

    src: '/look-alive/avatars.riv?v=anatomy-5', artboard: name, stateMachine: 'Avatar', autoBind: true, autoplay: true,

    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),

    onLoad: () => setReady(true), onLoadError: () => setError(true),

  });

  useEffect(() => {

    if (!rive || !ready || !host.current) return;

    const handle = attachAvatarMotion(rive, host.current, name, { onOpenChange: setMaskOpen });

    motion.current = handle;

    return () => { handle.dispose();motion.current = null; };

  }, [rive,ready,name]);

  useEffect(() => { motion.current?.setPaused(paused); }, [paused,ready,rive]);

  useEffect(() => { motion.current?.setReducedMotion(reduced); }, [reduced,ready,rive]);

  useEffect(() => { if (hello) {motion.current?.greet();if(name==='Iron Man')motion.current?.setFaceplate(true);} }, [hello,name]);

  return <button ref={host} className={`la-character la-character-${index}`} aria-label={name === 'Iron Man' ? `${maskOpen ? 'Close' : 'Open'} Iron Man's faceplate` : `Say hello to ${name}`} aria-pressed={name === 'Iron Man' ? maskOpen : undefined} title={name === 'Iron Man' ? 'Click to toggle. Double-click to spin and open.' : undefined} data-rive-status={error ? 'error' : ready ? 'ready' : 'loading'} onClick={(event) => {

    motion.current?.interact(event.detail);

  }}>

    <div className="la-face" aria-hidden="true"><RiveComponent />{!ready && !error && <span className="la-loading">Waking up...</span>}{error && <span className="la-loading">Couldn't load {name}. Refresh to try again.</span>}</div>

    <span className="la-name">{name}</span>

    {name === 'Iron Man' && <span className="la-character-hint">Click to {maskOpen ? 'close' : 'open'} the faceplate</span>}

  </button>;

}



export default function LookAlive() {

  const [hello,setHello] = useState(0);

  const [paused,setPaused] = useState(false);

  const [reduced,setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {

    const oldTitle = document.title;document.title = 'Look alive — A little character';

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');

    const preference = () => setReduced(media.matches);

    media.addEventListener('change',preference);

    return () => {

      document.title = oldTitle;media.removeEventListener('change',preference);

    };

  },[]);

  return <div className="la-page">

    <header className="la-header"><a href="/" className="la-wordmark">look alive<span aria-hidden="true">✳</span></a><button className="la-motion" onClick={() => setPaused(!paused)} aria-pressed={paused}>{paused ? <Play size={14}/> : <Pause size={14}/>} {paused ? 'Resume motion' : 'Pause motion'}</button></header>

    <main className="la-main">

      <div className="la-heading"><p>Small faces. Big feelings.</p><h1>A little character.<br/>A lot of personality.</h1><p className="la-invitation">Move your cursor. You’ve got their attention.</p></div>

      <div className="la-crew" aria-label="Six interactive characters">{(['Kratos','Iron Man','Batman','Milo','Juno','Otis'] as CharacterName[]).map((name,index) => <Avatar key={name} name={name} index={index} hello={hello} paused={paused} reduced={reduced}/>)}</div>

      <div className="la-greeting"><button className="la-hello" onClick={() => { if (paused) setPaused(false);setHello(n=>n+1); }}>Say hello <ArrowUpRight size={19}/></button><p>Or click a face. They’ll say it back.</p></div>

    </main>

    <footer className="la-footer"><span>A little more human, by design.</span><a href="/good-company">Meet Pip, too <ArrowUpRight size={14}/></a></footer>

  </div>;

}

