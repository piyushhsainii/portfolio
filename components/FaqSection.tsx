import React, { useEffect, useState } from 'react';
import { Alignment, Fit, Layout, useRive } from '@rive-app/react-webgl2';
import { Plus, ArrowUpRight } from 'lucide-react';
import './FaqSection.css';

const questions=[
  {q:'What can we create together?',a:'Brand identities, responsive websites, and interactive motion. We can build an experience from the ground up or bring a fresh perspective to an existing brand. The scope starts with what your business actually needs.'},
  {q:'How does a project begin?',a:'With a conversation about your goals, audience, and the challenge you want to solve. From there, we agree on the scope, deliverables, schedule, and budget before design work begins.'},
  {q:'How long does a project take?',a:'It depends on the scope, the content, and how much we’re creating together. We’ll agree on a realistic schedule at the start, with clear milestones and space for feedback.'},
  {q:'Can you work with our existing identity?',a:'Yes. We can extend your existing visual language into a new website or motion system, or help refine the parts that need attention. We’ll establish what to keep and where there’s room to evolve.'},
  {q:'Will the animation work on mobile?',a:'We design for more than a cursor. Depending on the interaction, motion can respond to touch, play gently on its own, or become a still composition when someone prefers reduced motion. Device and accessibility checks are part of the build.'},
  {q:'What happens after launch?',a:'The handoff includes the agreed source files, assets, and guidance for using your new experience. Any ongoing support or further development is discussed as part of the project scope.'},
];

function QuestionGlow({active}:{active:boolean}){
  const {rive,RiveComponent}=useRive({src:'/animations/faq-glow.riv',stateMachine:'FAQ',autoplay:true,layout:new Layout({fit:Fit.Fill,alignment:Alignment.Center})});
  useEffect(()=>{const input=rive?.stateMachineInputs('FAQ').find(i=>i.name==='Active');if(input)input.value=active;},[rive,active]);
  return <RiveComponent style={{height:'100%',width:'100%'}}/>;
}

export default function FaqSection(){
  const [open,setOpen]=useState<number|null>(null);
  const [hover,setHover]=useState<number|null>(null);
  const [focus,setFocus]=useState<number|null>(null);
  const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
  return <section className="aether-faq" id="faq" aria-labelledby="faq-title"><div className="faq-intro"><h2 id="faq-title">A little clarity<br/>goes a long way.</h2><p>A few things you might be wondering<br/>before we make something together.</p><a href="#inquiry">Have another question? <ArrowUpRight size={15}/></a></div><div className="faq-list">{questions.map((item,index)=>{const expanded=open===index;const active=expanded||hover===index||focus===index;return <article key={item.q} className={`faq-item${expanded?' is-open':''}${active?' is-active':''}`} onPointerEnter={()=>setHover(index)} onPointerLeave={()=>setHover(null)}><div className="faq-hitbox-glow" aria-hidden="true">{!reduced&&<QuestionGlow active={active}/>}</div><h3><button id={`faq-question-${index}`} aria-expanded={expanded} aria-controls={`faq-answer-${index}`} onFocus={()=>setFocus(index)} onBlur={()=>setFocus(null)} onClick={()=>setOpen(expanded?null:index)}>{item.q}<Plus size={20} aria-hidden="true"/></button></h3><div id={`faq-answer-${index}`} role="region" aria-labelledby={`faq-question-${index}`} hidden={!expanded} className="faq-answer"><p>{item.a}</p></div></article>;})}</div></section>;
}
