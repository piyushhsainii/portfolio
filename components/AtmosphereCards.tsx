import React, { useEffect, useRef, useState } from 'react';
import { Alignment, Fit, Layout, useRive } from '@rive-app/react-webgl2';
import { ArrowUpRight, X } from 'lucide-react';
import './AtmosphereCards.css';

const services = [
  { number:'01', title:'Digital experiences', summary:'Immersive websites built to move people.', outcome:'A clear, responsive home for your brand.', includes:['Art direction','Website design','React development'], action:'View website services', detail:'A distinctive home for your brand, from the first impression to the final interaction. Art direction, responsive design, and development come together with purposeful motion that makes the experience memorable.', deliverables:'Web design · React development · Interactive motion' },
  { number:'02', title:'Brand in motion', summary:'An identity that feels alive in every interaction.', outcome:'A consistent identity across every touchpoint.', includes:['Motion direction','Rive animation','Brand guidelines'], action:'View motion services', detail:'Turn the character of your brand into a visual language that moves. Atmospheric lighting, interactive states, and reusable Rive animations bring consistency and personality to your digital touchpoints.', deliverables:'Motion identity · Rive animation · Component integration' },
];

function CardMotion({ active, pointerX }: { active: boolean; pointerX: number }) {
  const [failed, setFailed] = useState(false);
  const target = useRef({ active, pointerX });
  target.current = { active, pointerX };
  const position = useRef(50);
  const direction = useRef(1);
  const { rive, RiveComponent } = useRive({ src:'/animations/atmosphere-card.riv?v=capped-tracking-4', stateMachine:'Card', autoplay:true, layout:new Layout({fit:Fit.Fill,alignment:Alignment.Center}), onLoadError:()=>setFailed(true) });
  useEffect(()=>{const input=rive?.stateMachineInputs('Card').find(i=>i.name==='Hovered');if(input)input.value=active;},[rive,active]);
  useEffect(() => {
    const input = rive?.stateMachineInputs('Card').find(i => i.name === 'PointerX');
    if (!input) return;
    // Native poses span x=40..560. The original idle sweep crossed 400 units in 6s.
    const idleSpeed = (400 / 520) * 100 / 6;
    const hoverSpeed = idleSpeed * 1.3;
    const idleMin = (100 - 40) / 520 * 100;
    const idleMax = (500 - 40) / 520 * 100;
    let frame = 0;
    let previous: number | undefined;
    input.value = position.current;
    const tick = (now: number) => {
      // Discard suspended-tab time instead of jumping on the first resumed frame.
      const elapsed = previous === undefined ? 0 : Math.min((now - previous) / 1000, .05);
      previous = now;
      if (target.current.active) {
        const delta = target.current.pointerX - position.current;
        const movement = Math.sign(delta) * Math.min(Math.abs(delta), hoverSpeed * elapsed);
        position.current += movement;
        if (movement !== 0) direction.current = Math.sign(movement);
      } else {
        if (position.current >= idleMax) direction.current = -1;
        if (position.current <= idleMin) direction.current = 1;
        position.current += direction.current * idleSpeed * elapsed;
      }
      input.value = position.current;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [rive]);
  return failed ? null : <RiveComponent style={{width:'100%',height:'100%'}}/>;
}

function ServiceCard({ service, onExplore, reduced }: { service: typeof services[number]; onExplore: () => void; reduced: boolean }) {
  const [active, setActive] = useState(false);
  const [pointerX,setPointerX]=useState(50);
  const track=(event:React.PointerEvent<HTMLElement>)=>{const bounds=event.currentTarget.getBoundingClientRect();setPointerX(Math.max(0,Math.min(100,(event.clientX-bounds.left)/bounds.width*100)));setActive(true);};
  return <article className={`atmosphere-card${active?' is-active':''}`} onPointerEnter={track} onPointerMove={track} onPointerLeave={()=>setActive(false)} onPointerDown={track} onPointerUp={event=>{if(event.pointerType!=='mouse')setActive(false);}} onFocusCapture={()=>setActive(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setActive(false);}}>
    <div className="atmosphere-card-motion" aria-hidden="true"><img src="/animations/atmosphere-card.png" alt=""/>{!reduced&&<CardMotion active={active} pointerX={pointerX}/>}</div>
    <div className="atmosphere-card-content"><h3>{service.title}</h3><p>{service.summary}</p><ul className="atmosphere-card-includes" aria-label="What’s included">{service.includes.map(item=><li key={item}>{item}</li>)}</ul><p className="atmosphere-card-outcome">{service.outcome}</p><button type="button" aria-haspopup="dialog" onClick={onExplore}>{service.action} <ArrowUpRight size={19}/></button></div>
  </article>;
}

export default function AtmosphereCards() {
  const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [selected,setSelected]=useState(services[0]);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
  return <section id="services" className="atmosphere-services" aria-labelledby="atmosphere-services-title">
    <div className="atmosphere-services-heading"><h2 id="atmosphere-services-title">Ideas with an atmosphere.</h2><p>Two ways to bring your next chapter to life.</p></div>
    <div className="atmosphere-cards-grid">{services.map(service=><ServiceCard key={service.number} service={service} reduced={reduced} onExplore={()=>{setSelected(service);dialog.current?.showModal();}}/>)}</div>
    <dialog ref={dialog} className="atmosphere-service-dialog" aria-labelledby="service-dialog-title" onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}><button className="atmosphere-dialog-close" onClick={()=>dialog.current?.close()} aria-label="Close service details"><X size={21}/></button><p className="atmosphere-services-eyebrow">AETHER</p><h2 id="service-dialog-title">{selected.title}</h2><p>{selected.detail}</p><p className="atmosphere-deliverables">{selected.deliverables}</p><a href={`mailto:sainipiyush8860@gmail.com?subject=${encodeURIComponent(selected.title+' project enquiry')}`}>Discuss your project <ArrowUpRight size={17}/></a></dialog>
  </section>;
}
