import rawConfig from './avatar-motion.config.json';

export const MOTION_CONFIG = rawConfig;
export type CharacterName = keyof typeof MOTION_CONFIG.characters;
type Profile = (typeof MOTION_CONFIG.characters)[CharacterName];
type Vec = { x: number; y: number };
export type PointerSample = Vec & { active: boolean; movedAt: number };
type Sample = Vec & { t: number; near: number };
export type EventName = 'blink' | 'click' | 'hop' | 'adjustGlasses' | 'glint' | 'grunt' | 'wink' | 'curlWave' | 'glance';
const G = MOTION_CONFIG.global;
const L = MOTION_CONFIG.polish;
const A = MOTION_CONFIG.anatomy;
const clamp = (v: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));
const radians = (v: number) => v * Math.PI / 180;

/** Exact mass=1 damped oscillator; critical and underdamped cases are both stable. */
export class Spring {
  constructor(public value = 0, public velocity = 0) {}
  step(target: number, dt: number, stiffness: number, damping: number) {
    const w = Math.sqrt(stiffness), z = damping / (2 * w), y = this.value - target;
    if (Math.abs(z - 1) < .002) {
      const e = Math.exp(-w * dt), c = this.velocity + w * y;
      this.value = target + (y + c * dt) * e;
      this.velocity = (this.velocity - w * c * dt) * e;
    } else if (z < 1) {
      const a = damping / 2, b = Math.sqrt(stiffness - a * a), e = Math.exp(-a * dt);
      const c = Math.cos(b * dt), s = Math.sin(b * dt), q = (this.velocity + a * y) / b;
      this.value = target + e * (y * c + q * s);
      this.velocity = e * (this.velocity * c - (a * this.velocity + stiffness * y) / b * s);
    } else {
      const d = Math.sqrt(damping * damping - 4 * stiffness), r1 = (-damping + d) / 2, r2 = (-damping - d) / 2;
      const a = (this.velocity - r2 * y) / (r1 - r2), b = y - a;
      this.value = target + a * Math.exp(r1 * dt) + b * Math.exp(r2 * dt);
      this.velocity = a * r1 * Math.exp(r1 * dt) + b * r2 * Math.exp(r2 * dt);
    }
    return this.value;
  }
}

function ease(progress: number, curve = G.expressionCurve) {
  const [x1,y1,x2,y2] = curve;
  const bez = (t: number, a: number, b: number) => 3*(1-t)*(1-t)*t*a + 3*(1-t)*t*t*b + t*t*t;
  let lo=0,hi=1;
  for (let i=0;i<14;i++) { const t=(lo+hi)/2; if (bez(t,x1,x2)<progress) lo=t;else hi=t; }
  return progress <= 0 ? 0 : progress >= 1 ? 1 : bez((lo+hi)/2,y1,y2);
}

type PolishFrame = { light?: Vec; speed?: number; stationaryMs?: number };
/** Host-sampled timelines. Each segment uses the same cubic curve as the editor recipe. */
function sampleCurve(ageMs: number, points: readonly (readonly number[])[]) {
  if (ageMs < 0 || ageMs > points[points.length-1][0]) return 0;
  for(let i=1;i<points.length;i++) if(ageMs<=points[i][0]) {
    const [t0,v0]=points[i-1], [t1,v1]=points[i];
    return v0+(v1-v0)*ease((ageMs-t0)/(t1-t0),L.surfaceCurve);
  }
  return points[points.length-1][1];
}

/** Separate surface-light clock, gestures and personality actions; no DOM or timers. */
class AvatarPolish {
  private now=0;
  private lx=new Spring(L.lightNeutral[0]); private ly=new Spring(L.lightNeutral[1]);
  private hotx=new Spring(L.lightNeutral[0]); private hoty=new Spring(L.lightNeutral[1]);
  private hoverAt=Infinity; private wasHover=false; private actionAt=-Infinity;
  private glintAt=-Infinity; private lastGlint=0; private flashAt=-Infinity; private flickerAt=-Infinity;
  private singleAt=Infinity; private singleOpen=false; private clickAt=-Infinity;
  private spinQueued=false; private spinAt=Infinity; private spinning=false;
  private socialAt=Infinity; private socialEnd=-Infinity; private social:Vec={x:0,y:0};
  private batAwayAt=Infinity; private batDone=false; private lastAim:Vec={x:0,y:0}; private stillMs=0;
  private batReturnUntil=-Infinity;
  private lastFun=-Infinity;
  constructor(private character:CharacterName) {}
  click(desiredOpen:boolean) {
    this.flashAt=this.now;
    if(this.now-this.clickAt<=L.clickWindowMs/1000) {
      this.singleAt=Infinity;this.clickAt=-Infinity;this.spinQueued=true;return false;
    }
    this.clickAt=this.now;this.singleAt=this.now+L.clickWindowMs/1000;this.singleOpen=!desiredOpen;
    return undefined;
  }
  flash(){this.flashAt=this.now;}
  glance(aim:Vec,delayMs=0){this.social=aim;this.socialAt=this.now+delayMs/1000;this.socialEnd=this.socialAt+L.socialHoldMs/1000;}
  step(dt:number, input:{target:Vec;present:boolean;active:boolean;near:number;distance:number;hover:boolean;reduced:boolean;head:Vec;isOpen:boolean;plateBusy:boolean;random:()=>number;frame:PolishFrame}) {
    this.now+=dt;
    const {target,present,active,near,distance,hover,reduced,head,isOpen,plateBusy,frame}=input;
    const events:EventName[]=[]; let openRequest:boolean|undefined;
    if(this.now>=this.singleAt){openRequest=this.singleOpen;this.singleAt=Infinity;}
    if(this.spinQueued&&!isOpen&&!plateBusy){this.spinQueued=false;this.spinning=true;this.spinAt=this.now;}
    if(this.spinning&&(reduced||this.now-this.spinAt>=L.spinMs/1000)){this.spinning=false;openRequest=true;}
    if(hover&&!this.wasHover){this.hoverAt=this.now;this.flickerAt=this.now;}
    if(!hover)this.hoverAt=Infinity;
    this.wasHover=hover;
    this.stillMs=Math.hypot(target.x-this.lastAim.x,target.y-this.lastAim.y)>G.drift?0:this.stillMs+dt*1000;
    this.lastAim={...target};
    const stationary=frame.stationaryMs??this.stillMs;
    const cooldown=L.funCooldownMs[this.character]/1000;
    const dwell=(this.now-this.hoverAt)*1000;
    const canAct=!reduced&&this.now-this.lastFun>cooldown;
    if(canAct) {
      let act=false;
      if(this.character==='Kratos'&&near>=L.kratosNear&&dwell>=L.kratosDwellMs) {
        // One probability check per cooldown, rather than one per animation frame.
        this.lastFun=this.now;act=input.random()<L.kratosChance;
        if(act)events.push('grunt');
      }
      if(this.character==='Milo'&&present&&distance<L.miloNearRadius&&(frame.speed??0)>L.miloSpeedPxS){act=true;events.push('hop');}
      if(this.character==='Juno'&&hover&&dwell>L.junoDwellMs&&stationary>L.junoStillMs){act=true;events.push('wink','curlWave');}
      if(this.character==='Otis'&&hover&&dwell>L.otisDwellMs){act=true;events.push('adjustGlasses');}
      if(act){this.actionAt=this.now;this.lastFun=this.now;}
    }
    const age=(this.now-this.actionAt)*1000;
    const socialActive=!reduced&&this.now>=this.socialAt&&this.now<this.socialEnd;
    let gazeOverride:Vec|undefined=socialActive?this.social:undefined;
    let snapBack=false;
    if(this.character==='Batman') {
      if(active){this.batAwayAt=Infinity;this.batDone=false;}
      if(!reduced&&!active&&!this.batDone&&stationary>=L.batmanIdleMs&&this.batAwayAt===Infinity)this.batAwayAt=this.now;
      const awayAge=(this.now-this.batAwayAt)*1000;
      if(awayAge>=0&&awayAge<L.batmanAwayMs)gazeOverride={x:L.batmanAwayX,y:L.batmanAwayY};
      else if(awayAge>=L.batmanAwayMs){this.batReturnUntil=this.now+L.batmanReturnMs/1000;this.batDone=true;this.batAwayAt=Infinity;events.push('blink');}
      snapBack=this.now<this.batReturnUntil;
    }
    // Pointer remains a light source while stationary, even after gaze returns to idle.
    const pointer=present?(frame.light??target):{x:L.lightNeutral[0],y:L.lightNeutral[1]};
    const desired={x:clamp(pointer.x-head.x*L.headLightCompensation),y:clamp(pointer.y-head.y*L.headLightCompensation)};
    const [k,c]=L.lightSpring,[hk,hc]=L.hotspotSpring;
    const x=this.lx.step(desired.x,dt,k,c),y=this.ly.step(desired.y,dt,k,c);
    const hotx=this.hotx.step(x,dt,hk,hc),hoty=this.hoty.step(y,dt,hk,hc);
    const length=Math.hypot(x,y,L.lightZ),dir=[x/length,y/length,L.lightZ/length];
    const facets=Object.fromEntries(Object.entries(L.facetNormals).map(([name,n])=>['facet'+name,clamp(L.facetAmbient+L.facetDiffuse*(n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]),0,1)*L.facetOpacity]));
    // Metal sheen counter-travels; the cowl's local edge catch follows the light.
    const glintLeft=Math.exp(-Math.pow((x-L.glintCenters[1])/L.glintWidth,2));
    const glintRight=Math.exp(-Math.pow((x-L.glintCenters[0])/L.glintWidth,2));
    const maxGlint=Math.max(glintLeft,glintRight);
    if(present&&!reduced&&maxGlint>=L.glintThreshold&&this.lastGlint<L.glintThreshold&&this.now-this.glintAt>L.glintCooldownMs/1000){this.glintAt=this.now;events.push('glint');}
    this.lastGlint=maxGlint;
    const nod=this.character==='Kratos'?sampleCurve(age,L.nodCurve)*radians(L.kratosNodDegrees):0;
    const wiggle=this.character==='Milo'?sampleCurve(age,L.wiggleCurve)*radians(L.hairWiggleDegrees):0;
    const wink=this.character==='Juno'?sampleCurve(age,L.winkCurve):0;
    const curl=this.character==='Juno'?sampleCurve(age,L.wiggleCurve)*radians(L.curlWaveDegrees):0;
    const squint=this.character==='Otis'?sampleCurve(age,L.squintCurve):0;
    return {events,openRequest,gazeOverride,snapBack,values:{
      lightX:x*100,lightY:y*100,hotspotX:hotx*100,hotspotY:hoty*100,
      ...facets,rimLeft:L.rimBase+Math.max(0,-x)*L.rimGain,rimRight:L.rimBase+Math.max(0,x)*L.rimGain,
      skinRimLeft:Math.max(0,x)*L.skinRimGain,skinRimRight:Math.max(0,-x)*L.skinRimGain,
      jawShade:L.jawShadeBase+Math.max(0,-y)*L.jawShadeGain,
      glintLeft:present?glintLeft:0,glintRight:present?glintRight:0,
      earGlintLeft:present?glintRight:0,earGlintRight:present?glintLeft:0,
      environmentX:head.x*L.environmentTravelPx+(reduced?0:Math.sin(this.now*2*Math.PI/(L.environmentPeriodMs/1000))*L.environmentDriftPx),
      eyeGlow:L.eyeGlowBase+near*L.eyeGlowGain,eyeGlowWidth:1+near*L.eyeGlowWiden,
      repulsor:reduced?0:sampleCurve((this.now-this.flashAt)*1000,L.flashCurve),
      hudFlicker:reduced?0:sampleCurve((this.now-this.flickerAt)*1000,L.flickerCurve),
      plateSpin:!reduced&&this.spinning?sampleCurve((this.now-this.spinAt)*1000,L.spinCurve)*radians(L.spinDegrees):0,
      funNod:reduced?0:nod,hairWiggle:reduced?0:wiggle,curlWave:reduced?0:curl,
      curlWave2:reduced?0:sampleCurve(age-L.curlStaggerMs,L.wiggleCurve)*radians(L.curlWaveDegrees),
      curlWave3:reduced?0:sampleCurve(age-2*L.curlStaggerMs,L.wiggleCurve)*radians(L.curlWaveDegrees),
      winkAmount:reduced?0:wink,extraSquint:reduced?0:squint,
      contactScale:1,
    }};
  }
}

/** DOM-independent motion engine. All scheduling uses seconds, never frame counts. */
export class AvatarMotionEngine {
  readonly profile: Profile;
  readonly springs = Object.fromEntries(['ex','ey','rx','ry','hx','hy','sx','sy','glasses','brow','earx','eary','curl1','curl2','curl3'].map(k=>[k,new Spring()]));
  private history: Sample[] = [{x:0,y:0,t:0,near:0}];
  private seed: number;
  private now=0; private hover=false; private leaveAt=Infinity;
  private blinkAt=0; private blinkBusyUntil=0; private doubleAt=Infinity; private jumpAt=-10;
  private glassesAt=Infinity; private greetUntil=0; private nodAt=-10;
  private expression=0; private expressionFrom=0; private expressionTarget=0; private expressionAt=0;
  private targetWasActive=false; private lastTarget: Vec={x:0,y:0};
  private plateTarget=false; private plateDesired=false; private plateBusyUntil=0;
  private reduced=false;
  private polish:AvatarPolish;
  events: EventName[]=[];
  outputs: Record<string,number|boolean>={};
  constructor(readonly character: CharacterName, seedOffset=0) {
    this.polish=new AvatarPolish(character);
    this.profile=MOTION_CONFIG.characters[character];this.seed=(this.profile.seed^seedOffset)>>>0;
    this.blinkAt=this.randomRange(this.profile.blinkIntervalMs)/1000;
    if ('glassesIntervalMs' in this.profile) this.glassesAt=this.randomRange(this.profile.glassesIntervalMs)/1000;
  }
  private random() { this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296; }
  private randomRange(pair: readonly number[]) { return pair[0]+this.random()*(pair[1]-pair[0]); }
  private delayed(delayMs: number) {
    const t=this.now-delayMs/1000;
    for(let i=this.history.length-1;i>=0;i--) if(this.history[i].t<=t) return this.history[i];
    return this.history[0] ?? {x:0,y:0,t:0,near:0};
  }
  greet() { this.events.push('click');this.greetUntil=this.now+G.greetMs/1000;if(this.character==='Milo'&&!this.reduced)this.events.push('hop'); }
  toggleFaceplate() { if(this.character!=='Iron Man')return;this.events.push('click');this.polish.flash();this.plateDesired=!this.plateDesired; }
  interact(detail=1) {
    if(this.character!=='Iron Man'){this.greet();return;}
    if(detail===0){this.toggleFaceplate();return;}
    this.events.push('click');const request=this.polish.click(this.plateDesired);
    if(request!==undefined)this.plateDesired=request;
  }
  glance(x:number,y:number,delayMs=0){this.polish.glance({x,y},delayMs);this.events.push('glance');}
  setFaceplate(open: boolean) { if(this.character==='Iron Man')this.plateDesired=open; }
  private blink() {
    if(this.now<this.blinkBusyUntil)return;
    this.events.push('blink');this.blinkBusyUntil=this.now+this.profile.blinkMs.reduce((a,b)=>a+b,0)/1000;
    this.blinkAt=this.now+this.randomRange(this.profile.blinkIntervalMs)/1000;
    if(this.random()<G.doubleBlinkChance)this.doubleAt=this.blinkBusyUntil+G.doubleBlinkGapMs/1000;
  }
  step(dt: number, target: Vec, distance: number, active: boolean, reduced = false, present=active, frame:PolishFrame={}) {
    dt=Math.min(dt,G.maxDeltaMs/1000);this.now+=dt;this.reduced=reduced;
    const p=this.profile, wasHover=this.hover;
    if(present && distance<=G.hoverEnter) {this.hover=true;this.leaveAt=Infinity;}
    else if(!present || distance>G.hoverExit) {
      if(this.hover && this.leaveAt===Infinity)this.leaveAt=this.now+G.hoverLeaveMs/1000;
      if(this.now>=this.leaveAt)this.hover=false;
    } else this.leaveAt=Infinity;
    if(!wasHover && this.hover) {this.nodAt=this.now;if(this.character==='Milo'&&!reduced)this.events.push('hop');}
    const near=present?clamp(1-distance/2,0,1):0;
    const polish=this.polish.step(dt,{target,present,active,near,distance,hover:this.hover,reduced,head:{x:this.springs.hx.value,y:this.springs.hy.value},isOpen:this.plateTarget,plateBusy:this.now<this.plateBusyUntil,random:()=>this.random(),frame});
    this.events.push(...polish.events.filter(e=>e!=='blink'));
    if(polish.events.includes('hop'))this.nodAt=this.now;
    if(polish.events.includes('blink'))this.blink();
    if(polish.openRequest!==undefined)this.plateDesired=polish.openRequest;
    const tracking=active||!!polish.gazeOverride;
    const trackTarget=polish.gazeOverride??target;
    const gain=p.gazeGain*(reduced?G.reducedGain:1);
    const aim={x:tracking?clamp(trackTarget.x)*gain:0,y:tracking?clamp(trackTarget.y)*gain:0};
    this.history.push({...aim,t:this.now,near});
    while(this.history.length>2 && this.history[1].t<this.now-G.historyMs/1000)this.history.shift();
    if(active && this.targetWasActive && Math.hypot(aim.x-this.lastTarget.x,aim.y-this.lastTarget.y)>G.gazeJump && this.now-this.jumpAt>G.jumpBlinkCooldownMs/1000) {this.blink();this.jumpAt=this.now;}
    this.lastTarget=aim;this.targetWasActive=active;
    const closedMask=this.character==='Iron Man'&&!this.plateTarget;
    if(!closedMask && this.now>=this.blinkAt)this.blink();
    if(!closedMask && this.now>=this.doubleAt) {this.doubleAt=Infinity;this.blink();this.doubleAt=Infinity;}
    if(this.now>=this.glassesAt && 'glassesIntervalMs' in p) {this.events.push('adjustGlasses');this.glassesAt=this.now+this.randomRange(p.glassesIntervalMs)/1000;}
    if(this.now>=this.plateBusyUntil && this.plateTarget!==this.plateDesired) {
      this.plateTarget=this.plateDesired;this.plateBusyUntil=this.now+(this.plateTarget?G.plateOpenMs:G.plateCloseMs)/1000;
    }
    const engaged=this.hover || this.now<this.greetUntil;
    const desiredExpression=engaged?100:0;
    if(desiredExpression!==this.expressionTarget) {this.expressionFrom=this.expression;this.expressionTarget=desiredExpression;this.expressionAt=this.now;}
    this.expression=this.expressionFrom+(this.expressionTarget-this.expressionFrom)*ease(clamp((this.now-this.expressionAt-G.expressionAnticipationMs/1000)/(p.expressionMs/1000),0,1));
    const eyeAim=tracking?this.delayed(p.gazeLagMs):aim;
    const rightAim=tracking?this.delayed(p.gazeLagMs+G.perEyeLagMs):aim;
    const headAim=tracking?this.delayed(p.gazeLagMs+p.headLagMs):aim;
    const secondaryAim=tracking?this.delayed(p.gazeLagMs+p.headLagMs+('secondaryLagMs' in p?p.secondaryLagMs:G.secondaryLagMs)):aim;
    const eyeSpring=tracking?p.eyeSpring:G.neutralSpring, headSpring=polish.snapBack?L.batmanReturnSpring:tracking?p.headSpring:G.neutralSpring;
    const drift=active||reduced?0:G.drift;
    const phase=p.seed*.031;
    const left={x:this.springs.ex.step(eyeAim.x,dt,eyeSpring[0],eyeSpring[1])+Math.sin(this.now*Math.PI*2*G.driftHz[0]+phase)*drift,
      y:this.springs.ey.step(eyeAim.y,dt,eyeSpring[0],eyeSpring[1])+Math.cos(this.now*Math.PI*2*G.driftHz[1]+phase)*drift};
    const right={x:this.springs.rx.step(rightAim.x,dt,eyeSpring[0],eyeSpring[1])+Math.sin(this.now*Math.PI*2*G.driftHz[1]+phase+1.8)*drift,
      y:this.springs.ry.step(rightAim.y,dt,eyeSpring[0],eyeSpring[1])+Math.cos(this.now*Math.PI*2*G.driftHz[0]+phase+2.1)*drift};
    const convergence='convergence' in p?near*near*p.convergence:0;
    left.x+=convergence;right.x-=convergence;
    // Radial clamp, not separate rectangular X/Y clipping; preserves margin at diagonal extremes.
    for(const eye of [left,right]) {const length=Math.hypot(eye.x,eye.y);if(length>1){eye.x/=length;eye.y/=length;}}
    const gx=(left.x+right.x)/2,gy=(left.y+right.y)/2;
    const hx=this.springs.hx.step(headAim.x,dt,headSpring[0],headSpring[1]);
    const hy=this.springs.hy.step(headAim.y,dt,headSpring[0],headSpring[1]);
    const sk=p.secondarySpring;
    const sx=this.springs.sx.step(secondaryAim.x,dt,sk[0],sk[1]);
    const sy=this.springs.sy.step(secondaryAim.y,dt,sk[0],sk[1]);
    const earAim=tracking?this.delayed(p.gazeLagMs+p.headLagMs+A.earLagMs):aim;
    const earX=this.springs.earx.step(earAim.x,dt,A.earSpring[0],A.earSpring[1]);
    const earY=this.springs.eary.step(earAim.y,dt,A.earSpring[0],A.earSpring[1]);
    const earLag=clamp((earX-hx)*A.earGain+(earY-hy)*.015,-radians(A.earMaxDegrees),radians(A.earMaxDegrees));
    const hairSway=clamp((sx-hx)*A.hairGain[this.character],-radians(A.hairMaxDegrees),radians(A.hairMaxDegrees));
    const hairLift=clamp((sy-hy)*2*p.secondaryGain,-A.hairMaxLiftPx,A.hairMaxLiftPx);
    const curls=A.curlSprings.map(([k,c],i)=>this.springs[('curl'+(i+1)) as keyof typeof this.springs].step(hairSway,dt,k,c));
    const brow=this.springs.brow.step(this.delayed('browLagMs' in p?p.browLagMs:0).near,dt,100,20);
    const nodAge=this.now-this.nodAt;
    const nodDuration=G.nodMs/1000;
    const nod=p.nodDegrees && engaged && nodAge<nodDuration?Math.sin(Math.PI*nodAge/nodDuration)*radians(p.nodDegrees):0;
    const glasses='glassesSpring' in p?this.springs.glasses.step(Math.max(0,hy)*p.glassesDownPx+near*p.glassesNearPx,dt,p.glassesSpring[0],p.glassesSpring[1]):0;
    const pupilScale=Math.min(G.maxPupilRatio,(p.pupilRatio+p.dilation*near)*p.magnification)/p.pupilRatio;
    this.outputs={gazeX:gx*100,gazeY:gy*100,headTurn:clamp(hx)*100,headPitch:clamp(hy)*100,
      leftEyeOffsetX:(left.x-gx)*100,leftEyeOffsetY:(left.y-gy)*100,rightEyeOffsetX:(right.x-gx)*100,rightEyeOffsetY:(right.y-gy)*100,
      proximity:near*100,hover:this.hover,expression:this.expression,isOpen:this.plateTarget,
      secondaryX:reduced?0:clamp((sx-hx)*p.secondaryGain,-G.secondaryLimits[0],G.secondaryLimits[0]),secondaryY:reduced?0:clamp((sy-hy)*G.secondaryYScale*p.secondaryGain,-G.secondaryLimits[1],G.secondaryLimits[1]),
      earLeft:reduced?0:earLag,earRight:reduced?0:earLag*.88,
      hairSway:reduced?0:hairSway,hairLift:reduced?0:hairLift,
      curlFollow1:reduced?0:curls[0],curlFollow2:reduced?0:curls[1],curlFollow3:reduced?0:curls[2],
      headRoll:reduced?0:hx*radians(p.rollDegrees),headNod:reduced?0:nod,
      breathY:reduced?1:1+Math.sin(this.now*2*Math.PI/(p.breathMs/1000))*p.breathAmount,
      pupilScale,glassesY:glasses,browLift:this.character==='Juno'?-brow*3:0,
      moustache:!reduced&&this.character==='Otis'&&engaged?Math.sin(this.now*Math.PI*2*G.moustacheHz)*radians('moustacheDegrees' in p?p.moustacheDegrees:0)*this.expression/100:0,
      ...polish.values};
    if(this.character==='Milo') {
      const age=(this.now-this.nodAt)*1000;
      const height=reduced?0:Math.max(0,-sampleCurve(age,L.hopHeightCurve))*('hopPx' in p?p.hopPx:0);
      this.outputs.contactScale=1-height/L.contactHeightPx*L.contactScaleGain;
    }
    return this.outputs;
  }
  drainEvents() {const events=this.events;this.events=[];return events;}
}

// Structural public API avoids nominal/private type conflicts between Canvas and WebGL2 packages.
export type AvatarRiveRuntime = {
  readonly viewModelInstance?: {
    number(path:string):{value:number}|null;
    boolean(path:string):{value:boolean}|null;
    trigger(path:string):{trigger():void}|null;
  }|null;
  stateMachineInputs(name:string):Array<{name:string;value:number|boolean;fire():void}>|undefined;
  play():void;pause():void;
};
export type MotionHandle={dispose():void;setPaused(value:boolean):void;setReducedMotion(value:boolean):void;greet():void;interact(detail?:number):void;toggleFaceplate():void;setFaceplate(value:boolean):void};
type Peer={engine:AvatarMotionEngine;element:HTMLElement;paused:boolean;distance:number;present:boolean};
const peers=new Map<symbol,Peer>();let nextSocialAt=Infinity;
function coordinateGlance(now:number,owner:symbol,reduced:boolean) {
  const eligible=[...peers.entries()].filter(([,p])=>!p.paused);
  if(eligible[0]?.[0]!==owner)return;
  const allFar=eligible.every(([,p])=>!p.present||p.distance>L.socialFarRadius);
  if(reduced||!allFar){nextSocialAt=Infinity;return;}
  if(nextSocialAt===Infinity)nextSocialAt=now+L.socialIntervalMs[0]+Math.random()*(L.socialIntervalMs[1]-L.socialIntervalMs[0]);
  if(now<nextSocialAt||eligible.length<2)return;
  const a=eligible[Math.floor(Math.random()*eligible.length)][1];
  const center=(p:Peer)=>{const r=p.element.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};};
  const ca=center(a);
  const candidates=eligible.map(([,p])=>p).filter(p=>p!==a).sort((p,q)=>Math.hypot(center(p).x-ca.x,center(p).y-ca.y)-Math.hypot(center(q).x-ca.x,center(q).y-ca.y));
  const b=candidates[0],cb=center(b),length=Math.max(1,Math.hypot(cb.x-ca.x,cb.y-ca.y));
  const x=(cb.x-ca.x)/length*L.socialGazeGain,y=(cb.y-ca.y)/length*L.socialGazeGain;
  a.engine.glance(x,y);b.engine.glance(-x,-y,L.socialDelayMs);
  nextSocialAt=now+L.socialIntervalMs[0]+Math.random()*(L.socialIntervalMs[1]-L.socialIntervalMs[0]);
}
/** Works with the installed react-webgl2 runtime, or @rive-app/canvas's Rive object. */
export function attachAvatarMotion(rive: AvatarRiveRuntime, element: HTMLElement, character: CharacterName, options: {
  stateMachine?:string; aliases?:Record<string,string>; onOpenChange?:(open:boolean)=>void;onCue?:(event:EventName)=>void;
}={}): MotionHandle {
  const engine=new AvatarMotionEngine(character,G.randomizeRuntimeSeed?Math.floor(Math.random()*0xffffffff):0),vm=rive.viewModelInstance;
  const inputs=rive.stateMachineInputs(options.stateMachine??'Avatar')??[];
  const numbers=new Map<string,{value:number}|null>(),bools=new Map<string,{value:boolean}|null>();
  const name=(key:string)=>options.aliases?.[key]??key;
  if(character==='Iron Man')engine.setFaceplate(vm?.boolean(name('isOpen'))?.value??false);
  const number=(key:string,value:number)=>{if(!numbers.has(key))numbers.set(key,vm?.number(name(key))??inputs.find(i=>i.name===name(key)) as {value:number}??null);const field=numbers.get(key);if(field)field.value=value;};
  const boolean=(key:string,value:boolean)=>{if(!bools.has(key))bools.set(key,vm?.boolean(name(key))??inputs.find(i=>i.name===name(key)) as {value:boolean}??null);const field=bools.get(key);if(field)field.value=value;};
  const fire=(key:string)=>{const input=inputs.find(i=>i.name===name(key));if(input)input.fire();else vm?.trigger(name(key))?.trigger();};
  for(const required of ['gazeX','gazeY','headTurn','expression'])if(!vm?.number(name(required))&&!inputs.some(i=>i.name===name(required)))throw new Error(`Avatar ${character} is missing ${required}. Load avatars.riv?v=anatomy-5 and follow the editor contract.`);
  let pointer:PointerSample={x:0,y:0,active:false,movedAt:performance.now()};
  let speed=0;
  const peerId=Symbol(character),peer:Peer={engine,element,paused:false,distance:Infinity,present:false};peers.set(peerId,peer);
  let paused=false,reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches,raf=0,last=0;
  let open:boolean|undefined=undefined;
  const move=(e:PointerEvent)=>{const now=performance.now(),elapsed=now-pointer.movedAt;speed=pointer.active&&elapsed>0?Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)/elapsed*1000:0;pointer={x:e.clientX,y:e.clientY,active:true,movedAt:now};};
  const exit=()=>{pointer.active=false;};
  const up=(e:PointerEvent)=>{if(e.pointerType==='touch')exit();};
  const visibility=()=>{last=0;if(document.hidden){exit();rive.pause();}else if(!paused)rive.play();};
  const frame=(now:number)=>{
    const dt=last?Math.min((now-last)/1000,G.maxDeltaMs/1000):0;last=now;
    if(!paused&&!document.hidden){
      const box=element.getBoundingClientRect();
      const dx=pointer.x-box.left-box.width/2,dy=pointer.y-box.top-box.height*G.faceCenterY;
      const distance=Math.hypot(dx/(box.width*G.hoverRadiusX),dy/(box.height*G.hoverRadiusY));
      const active=pointer.active&&now-pointer.movedAt<G.idleAfterMs;
      const face=(element.querySelector('.la-face')??element).getBoundingClientRect();
      peer.distance=distance;peer.present=pointer.active;coordinateGlance(now,peerId,reduced);
      const light={x:clamp((pointer.x-face.x-face.width/2)/(face.width*L.lightRange[0])),y:clamp((pointer.y-face.y-face.height*G.faceCenterY)/(face.height*L.lightRange[1]))};
      const values=engine.step(dt,{x:dx/G.gazeRangePx,y:dy/G.gazeRangePx},distance,active,reduced,pointer.active,{light,speed:speed*Math.exp(-(now-pointer.movedAt)/L.speedDecayMs),stationaryMs:now-pointer.movedAt});
      for(const [key,value]of Object.entries(values))if(typeof value==='boolean')boolean(key,value);else number(key,value);
      for(const event of engine.drainEvents()){fire(event);options.onCue?.(event);}
      if(values.isOpen!==open){open=Boolean(values.isOpen);options.onOpenChange?.(open);}
      element.dataset.lookX=Number(values.gazeX).toFixed(2);element.dataset.lookY=Number(values.gazeY).toFixed(2);
      element.dataset.expression=Number(values.expression).toFixed(2);element.dataset.hover=String(values.hover);
      if(character==='Iron Man')element.dataset.maskOpen=String(values.isOpen);
      element.dataset.lightX=Number(values.lightX).toFixed(2);element.dataset.lightY=Number(values.lightY).toFixed(2);
      element.dataset.earLeft=Number(values.earLeft).toFixed(4);element.dataset.earRight=Number(values.earRight).toFixed(4);
      element.dataset.hairSway=Number(values.hairSway).toFixed(4);element.dataset.hairLift=Number(values.hairLift).toFixed(3);
      element.dataset.plateSpin=Number(values.plateSpin).toFixed(3);element.dataset.wink=Number(values.winkAmount).toFixed(2);
    }
    raf=requestAnimationFrame(frame);
  };
  window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerdown',move,{passive:true});
  window.addEventListener('pointerup',up,{passive:true});window.addEventListener('pointercancel',exit);
  window.addEventListener('blur',exit);document.documentElement.addEventListener('pointerleave',exit);
  document.addEventListener('visibilitychange',visibility);raf=requestAnimationFrame(frame);
  return {dispose(){peers.delete(peerId);if(!peers.size)nextSocialAt=Infinity;cancelAnimationFrame(raf);window.removeEventListener('pointermove',move);window.removeEventListener('pointerdown',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',exit);window.removeEventListener('blur',exit);document.documentElement.removeEventListener('pointerleave',exit);document.removeEventListener('visibilitychange',visibility);},
    setPaused(value){paused=value;peer.paused=value;last=0;if(value)rive.pause();else if(!document.hidden)rive.play();},setReducedMotion(value){reduced=value;},
    greet(){engine.greet();},interact(detail=1){engine.interact(detail);},toggleFaceplate(){engine.toggleFaceplate();},setFaceplate(value){engine.setFaceplate(value);}};
}
