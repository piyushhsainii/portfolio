import React, { useEffect, useRef, useState } from 'react';
import { Alignment, Fit, Layout, useRive } from '@rive-app/react-webgl2';
import { ArrowDown, ArrowUp } from 'lucide-react';
import './ProcessSection.css';
const steps=[
 {title:'Discover',summary:'First, we ask better questions.',headline:'Clarity before a single pixel.',description:'We uncover what makes your brand different and agree on what success looks like.',outcome:'A clear starting point, shared by everyone.'},
 {title:'Define',summary:'Find the thread that connects it all.',headline:'One direction. A stronger foundation.',description:'We turn your ambitions into a focused creative direction and a shared roadmap.',outcome:'A direction that feels unmistakably yours.'},
 {title:'Design',summary:'Give the idea a world of its own.',headline:'A visual language with room to move.',description:'We shape the identity, digital experience, and motion into one cohesive language.',outcome:'A cohesive experience, ready to come alive.'},
 {title:'Build',summary:'Bring it to life. Then make it last.',headline:'From a good prototype to a great experience.',description:'We develop, test, and launch the experience, with everything you need for handoff.',outcome:'A launch you can own, and a foundation to grow.'},
];
const source='/animations/process-stepper.riv?v=hover-targeted-3';
function FlowRail({step,visible}:{step:number;visible:boolean}){
 const {rive,RiveComponent}=useRive({src:source,artboard:'Process Flow',stateMachine:'Process',autoplay:visible,layout:new Layout({fit:Fit.Fill,alignment:Alignment.Center})});
 useEffect(()=>{const input=rive?.stateMachineInputs('Process').find(i=>i.name==='Step');if(input)input.value=step;},[rive,step]);
 useEffect(()=>{if(visible)rive?.play();else rive?.pause();},[rive,visible]);
 return <RiveComponent style={{width:'100%',height:'100%'}}/>;
}
// SVG keeps the requested 1.5px stroke invariant as the stage resizes.
function Illustration({step,reduced}:{step:number;visible:boolean;reduced:boolean}) {
 const secondary={opacity:.55};
 const line=(d:string,primary=false)=><path d={d} opacity={primary?1:.55}/>;
 return <div className="process-diagram-stage"><div className="process-stage-aura"/>
  <svg className={`process-diagram${reduced?' is-static':''}`} viewBox="24 24 432 212" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
   {step===0&&<>
    <g {...secondary}><rect x="34" y="28" width="120" height="40" rx="8"/><rect x="326" y="28" width="120" height="40" rx="8"/><rect x="168" y="196" width="144" height="40" rx="8"/>
     <path d="M94 68L217.11 106.79 M386 68L262.89 106.79 M240 138V196"/></g>
    <circle cx="240" cy="114" r="24"/><circle cx="240" cy="114" r="3" fill="currentColor" stroke="none"/>
    <g stroke="none" fill="currentColor" className="process-svg-label"><text x="94" y="48">Ambition</text><text x="386" y="48">Audience</text><text x="240" y="216">Opportunity</text></g>
   </>}
   {step===1&&<>
    {line('M70 46L152 46L234 130 M70 102L152 102L234 130 M70 158L152 158L234 130 M70 214L152 214L234 130')}
    {line('M246 130H410M398 118L410 130L398 142',true)}
    <g {...secondary}>{[46,102,158,214].map(y=><circle key={y} cx="64" cy={y} r="6"/>)}</g><circle cx="240" cy="130" r="6"/>
   </>}
   {step===2&&<>
    <g {...secondary}><rect x="48" y="30" width="160" height="200" rx="8"/><rect x="260" y="42" width="46" height="46" rx="6"/><circle cx="371" cy="65" r="23"/><path d="M260 154L283 110L306 154Z"/><rect x="348" y="108" width="46" height="46" rx="6"/></g>
    {line('M76 156L101 86L126 156M85 133H117',true)}<circle cx="157" cy="141" r="15"/><path d="M172 126V156"/>
    <g stroke="none"><rect x="260" y="196" width="36" height="20" rx="4" fill="currentColor"/><rect x="309" y="196" width="36" height="20" rx="4" fill="currentColor" opacity=".55"/><rect x="358" y="196" width="36" height="20" rx="4" fill="#a855f7"/></g>
   </>}
   {step===3&&<>
    {[0,1,2,3].map(i=><path key={i} opacity={i===0?1:.55} d={`M66 ${64+i*38}L196 ${26+i*38}L326 ${64+i*38}L196 ${102+i*38}Z`}/>)}
    <circle cx="390" cy="184" r="24"/><path d="M379 184L387 192L403 176"/>
   </>}
  </svg></div>;
}

type PanelLayer={key:number;step:number;exit:boolean};
export default function ProcessSection(){
 const [selected,setSelected]=useState(0),[layers,setLayers]=useState<PanelLayer[]>([{key:0,step:0,exit:false}]);
 const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [visible,setVisible]=useState(true),[travel,setTravel]=useState(240);
 const [fineHover,setFineHover]=useState(()=>window.matchMedia('(hover: hover) and (pointer: fine)').matches);
 const intentTimer=useRef<ReturnType<typeof setTimeout>|null>(null), orb=useRef<HTMLDivElement>(null);
 const clearIntent=()=>{if(intentTimer.current){clearTimeout(intentTimer.current);intentTimer.current=null;}};
 useEffect(()=>{const media=window.matchMedia('(hover: hover) and (pointer: fine)');const update=()=>{clearIntent();setFineHover(media.matches);};media.addEventListener('change',update);return()=>{media.removeEventListener('change',update);clearIntent();};},[]);
 const root=useRef<HTMLElement>(null), selectedRef=useRef(0), generation=useRef(0), cleanupTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(media.matches);media.addEventListener('change',change);const observer=new IntersectionObserver(entries=>setVisible(entries[0].isIntersecting),{rootMargin:'50px'});if(root.current)observer.observe(root.current);return()=>{observer.disconnect();media.removeEventListener('change',change);if(cleanupTimer.current)clearTimeout(cleanupTimer.current);};},[]);
 const select=(index:number)=>{if(index===selectedRef.current)return;const rowHeight=parseFloat(getComputedStyle(root.current!).getPropertyValue('--row-height'));const currentY=orb.current?new DOMMatrixReadOnly(getComputedStyle(orb.current).transform).m42:selectedRef.current*rowHeight;const duration=Math.max(240,Math.min(420,Math.abs(index*rowHeight-currentY)*.35));selectedRef.current=index;setSelected(index);setTravel(duration);if(cleanupTimer.current)clearTimeout(cleanupTimer.current);const key=++generation.current;if(reduced){setLayers([{key,step:index,exit:false}]);return;}setLayers(previous=>[{...previous[previous.length-1],exit:true},{key,step:index,exit:false}]);cleanupTimer.current=setTimeout(()=>setLayers(previous=>previous.filter(layer=>layer.key===key)),600);};
 return <section ref={root} className="aether-process" id="process" aria-labelledby="process-title" style={{'--step':selected,'--travel-ms':`${reduced?0:travel}ms`} as React.CSSProperties}>
  <div className="process-section-heading"><div><h2 id="process-title">Good work has<br/>a way of unfolding.</h2></div><p>A considered process. An open conversation.<br/>Something extraordinary, made together.<span className="process-interaction-hint" id="process-interaction-hint">{fineHover?'Hover a stage to explore.':'Tap a stage to explore.'} Or use the arrow keys.</span></p></div>
  <div className="process-layout"><div className="process-stepper">
   <div ref={orb} className="process-orb" aria-hidden="true"><div className="process-flow-rail">{!reduced&&<FlowRail step={0} visible={visible}/>}</div><i className="process-active-core"><b key={selected}/></i></div>
   <div className="process-static-nodes" aria-hidden="true">{steps.map(step=><span key={step.title}/>)}</div>
   <div className="process-steps" role="tablist" aria-label="Our four-stage process" aria-describedby="process-interaction-hint" aria-orientation="vertical">{steps.map((step,index)=><button type="button" key={step.title} id={`process-tab-${index}`} role="tab" aria-selected={selected===index} aria-controls="process-detail" tabIndex={selected===index?0:-1} className={`process-step${selected===index?' is-selected':''}`} onPointerEnter={()=>{clearIntent();if(fineHover)intentTimer.current=setTimeout(()=>{intentTimer.current=null;select(index);},70);}} onPointerLeave={clearIntent} onClick={fineHover?undefined:()=>select(index)} onFocus={()=>{clearIntent();select(index);}} onKeyDown={event=>{let next:number|undefined;if(event.key==='ArrowDown'||event.key==='ArrowRight')next=(index+1)%4;if(event.key==='ArrowUp'||event.key==='ArrowLeft')next=(index+3)%4;if(event.key==='Home')next=0;if(event.key==='End')next=3;if(next!==undefined){event.preventDefault();select(next);document.getElementById(`process-tab-${next}`)?.focus();}}}><span className="process-step-number">0{index+1}</span><span className="process-step-text"><strong>{step.title}</strong><span>{step.summary}</span></span></button>)}</div>
  </div>
  <div className="process-detail" id="process-detail" role="tabpanel" aria-labelledby={`process-tab-${selected}`} tabIndex={0}><div className="process-panel-stack">{layers.map(layer=>{const step=steps[layer.step];return <div key={layer.key} className={`process-panel-layer ${layer.exit?'is-exiting':'is-entering'}`} aria-hidden={layer.exit||undefined} inert={layer.exit||undefined}>
   <div className="process-piece process-piece-art"><div className="process-stage-label">Step {layer.step+1} of 4</div><Illustration step={layer.step} reduced={reduced} visible={visible&&!layer.exit}/></div>
   <div className="process-detail-copy"><h3 className="process-piece process-piece-headline">{step.headline}</h3><p className="process-piece process-piece-body">{step.description}</p><div className="process-outcome process-piece process-piece-outcome"><p>{step.outcome}</p></div></div>
   <button type="button" className="process-next process-piece process-piece-action" onClick={()=>select((layer.step+1)%4)}>{layer.step===3?'Back to discovery':'Explore the next step'}{layer.step===3?<ArrowUp size={16}/>:<ArrowDown size={16}/>}</button>
  </div>;})}</div></div></div>

 </section>;
}
