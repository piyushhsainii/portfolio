import { decodeImage, EventType, type Rive, type Event as RiveRuntimeEvent } from '@rive-app/webgl2';
import config from './ripvault.config.json';

export const REVEAL_CONFIG=config;
export type RevealPhase='loading'|'pack'|'opening'|'slab'|'revealing'|'complete'|'error';
export type RevealOutcome={packImage:string;cardImage:string;year:string;category:string;grade:string;name?:string};
export type RevealCue='pack_tear'|'slab_ready'|'tap_reveal'|'line_1'|'line_2'|'line_3'|'badge'|'banner'|'card_reveal'|'mythic_burst'|'complete';
export type CueRecord={name:RevealCue;atMs:number;tier:number;fast:boolean;reduced:boolean};
type DecodedImage=Awaited<ReturnType<typeof decodeImage>>;
export type RevealImageLoader=(url:string,signal:AbortSignal)=>Promise<DecodedImage>;
const aborted=()=>new DOMException('Cancelled','AbortError');
function missing(message:string):never{console.warn('[RIPVault] '+message);throw new Error(message);}
export function validateReveal(tier:number,outcome:RevealOutcome) {
  if(!Number.isInteger(tier)||tier<1||tier>6)throw new Error('Choose a rarity from 1 to 6.');
  for(const key of ['packImage','cardImage','year','category','grade'] as const) {
    if(typeof outcome[key]!=='string'||!outcome[key].trim())missing(`Missing ${key}. Prepare every image and text value before Open.`);
    if(!key.endsWith('Image')&&outcome[key].length>60)throw new Error(`${key} must contain 1–60 characters.`);
  }
}
/** Fit, never crop, into the template's known image dimensions. */
async function loadImage(url:string,signal:AbortSignal):Promise<DecodedImage> {
  const response=await fetch(url,{signal});if(!response.ok)throw new Error('Could not load the selected artwork.');
  const blob=await response.blob();if(blob.size>12*1024*1024)throw new Error('Choose an image smaller than 12 MB.');
  const image=await createImageBitmap(blob);
  try {
    const [w,h]=config.imageSize,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image preparation is unavailable.');
    const scale=Math.min(w/image.width,h/image.height),dw=image.width*scale,dh=image.height*scale;
    ctx.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh);
    const png=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Could not prepare the image.')),'image/png'));
    if(signal.aborted)throw aborted();
    return await decodeImage(new Uint8Array(await png.arrayBuffer()));
  } finally {image.close();}
}
type ReadyWait={resolve:()=>void;reject:(error:Error)=>void;timer?:ReturnType<typeof setTimeout>;remaining:number;started:number};
/** All animation and sound-cue timing is owned by the native file. */
export class PackRevealController {
  private phase:RevealPhase='loading';private tier=1;private fast=false;private reduced=false;private startAt=0;
  private pending:AbortController|null=null;private serial=0;private disposed=false;private ready=false;private acceptCues=false;
  private images:DecodedImage[]=[];private owned=new Set<DecodedImage>();private retired:DecodedImage[]=[];
  private allocations=0;private releases=0;private violations:string[]=[];private seen=new Set<RevealCue>();
  private committed:RevealOutcome|null=null;private records:CueRecord[]=[];private waiting:ReadyWait|null=null;
  private inputs:ReturnType<Rive['stateMachineInputs']>;
  private vm:NonNullable<Rive['viewModelInstance']>;
  private prepared:NonNullable<ReturnType<NonNullable<Rive['viewModelInstance']>['trigger']>>;
  constructor(private rive:Rive,private callbacks:{onPhase?:(phase:RevealPhase)=>void;onCue?:(cue:CueRecord)=>void;onError?:(message:string)=>void}={},private imageLoader:RevealImageLoader=loadImage,private direct=false) {
    if(!rive.viewModelInstance)missing('Missing PackReveal view model. Load reveal.riv?v=3 with autoBind: true.');
    this.vm=rive.viewModelInstance!;this.inputs=rive.stateMachineInputs(config.stateMachine);
    for(const name of ['open','reveal','reset'])if(!this.inputs?.some(i=>i.name===name))missing(`Missing Rive trigger: ${name}`);
    for(const name of ['year','category','grade'])if(!this.vm.string(name))missing(`Missing Rive text binding: ${name}`);
    for(const name of ['packImage','cardImage'])if(!this.vm.image(name))missing(`Missing Rive image binding: ${name}`);
    for(const name of ['fast','reducedMotion'])if(!this.vm.boolean(name))missing(`Missing Rive boolean: ${name}`);
    if(this.direct&&!this.vm.number('stage'))missing('Missing direct stage binding.');
    if(!this.vm.number('tier'))missing('Missing Rive tier binding.');
    const prepared=this.vm.trigger('prepared');if(!prepared)missing('Missing native preparation acknowledgement. Refresh the matching v3 .riv.');
    this.prepared=prepared!;this.prepared.on(this.onPrepared);
    rive.on(EventType.RiveEvent,this.onEvent);document.addEventListener('visibilitychange',this.onVisibility);
  }
  private emitPhase(phase:RevealPhase){if(this.disposed)return;this.phase=phase;this.callbacks.onPhase?.(phase);}
  private fire(name:string){this.inputs?.find(i=>i.name===name)?.fire();}
  private warn(message:string){this.violations.push(message);console.warn('[RIPVault] '+message);}
  private track(image:DecodedImage){this.owned.add(image);this.allocations++;return image;}
  private release(image:DecodedImage){if(this.owned.delete(image)){image.unref();this.releases++;}}
  private stopWaiting(){const wait=this.waiting;if(!wait)return;this.waiting=null;if(wait.timer)clearTimeout(wait.timer);wait.reject(aborted());}
  private armWatchdog(){
    const wait=this.waiting;if(!wait||document.hidden)return;
    wait.started=performance.now();wait.timer=setTimeout(()=>{
      if(this.waiting!==wait)return;this.waiting=null;this.ready=false;this.emitPhase('error');
      const message='The animation did not acknowledge preparation. Please refresh.';this.warn(message);this.callbacks.onError?.(message);wait.reject(new Error(message));
    },wait.remaining);
  }
  private onVisibility=()=>{
    const wait=this.waiting;
    if(document.hidden){this.rive.pause();if(wait?.timer){clearTimeout(wait.timer);wait.timer=undefined;wait.remaining=Math.max(1,wait.remaining-(performance.now()-wait.started));}}
    else {this.rive.play();this.armWatchdog();}
  };
  private onPrepared=()=>{
    const wait=this.waiting;if(this.disposed||!wait)return;
    this.waiting=null;if(wait.timer)clearTimeout(wait.timer);
    // Retain old image handles until the new bindings have crossed a native reset.
    this.retired.forEach(image=>this.release(image));this.retired=[];this.ready=true;wait.resolve();
  };
  private acknowledgeReset(){
    this.stopWaiting();this.ready=false;this.acceptCues=false;this.records=[];this.seen.clear();this.emitPhase('loading');
    return new Promise<void>((resolve,reject)=>{this.waiting={resolve,reject,remaining:config.prepareTimeoutMs,started:performance.now()};this.armWatchdog();this.fire('reset');});
  }
  private bindCommitted(){
    if(!this.committed||this.images.length!==2)missing('An image or metadata is missing. Prepare both decoded images before Open/Reveal.');
    validateReveal(this.tier,this.committed);
    for(const key of ['year','category','grade'] as const)this.vm.string(key)!.value=this.committed[key];
    this.vm.image('packImage')!.value=this.images[0];this.vm.image('cardImage')!.value=this.images[1];
    const stage=this.vm.number('stage');if(stage)stage.value=this.direct?1:0;
    this.vm.number('tier')!.value=this.tier;this.vm.boolean('fast')!.value=this.fast;this.vm.boolean('reducedMotion')!.value=this.reduced;
  }
  private onEvent=(event:RiveRuntimeEvent)=>{
    const name=(event.data as {name?:string}|undefined)?.name;
    if(this.disposed||!this.acceptCues||!name||!config.events.includes(name))return;
    const cue:CueRecord={name:name as RevealCue,atMs:Math.round(performance.now()-this.startAt),tier:this.tier,fast:this.fast,reduced:this.reduced};
    const expected=this.direct?['pack_tear','card_reveal','complete']:config.events.filter(n=>n!=='mythic_burst'||this.tier===6);
    if(expected[this.records.length]!==name)this.warn(`Unexpected cue order: ${name}, expected ${expected[this.records.length]??'end of run'}.`);
    this.records.push(cue); // Raw history preserves duplicates so QA cannot hide them.
    if(this.seen.has(cue.name)){this.warn(`Duplicate native cue: ${name}`);return;}this.seen.add(cue.name);
    if(name==='pack_tear')this.emitPhase('opening');if(name==='slab_ready')this.emitPhase('slab');
    if(this.direct&&name==='card_reveal')this.emitPhase('revealing');
    if(name==='tap_reveal')this.emitPhase('revealing');if(name==='complete')this.emitPhase('complete');
    this.callbacks.onCue?.(cue);
  };
  get state(){return this.phase;}
  get cueHistory(){return [...this.records];}
  get stats(){return{liveImages:this.owned.size,retiredImages:this.retired.length,allocations:this.allocations,releases:this.releases,ready:this.ready,violations:[...this.violations]};}
  async prepare(outcome:RevealOutcome,tier:number,fast:boolean,reduced=this.reduced) {
    validateReveal(tier,outcome);
    if(['opening','slab','revealing'].includes(this.phase))throw new Error('Finish this reveal before changing its outcome.');
    const serial=++this.serial;this.pending?.abort();this.stopWaiting();const abort=new AbortController();this.pending=abort;
    this.ready=false;this.acceptCues=false;this.reduced=reduced;this.emitPhase('loading');
    const settled=await Promise.allSettled([this.imageLoader(outcome.packImage,abort.signal),this.imageLoader(outcome.cardImage,abort.signal)]);
    const decoded=settled.filter((r):r is PromiseFulfilledResult<DecodedImage>=>r.status==='fulfilled').map(r=>this.track(r.value));
    if(this.disposed||serial!==this.serial){decoded.forEach(i=>this.release(i));throw aborted();}
    const failed=settled.find((r):r is PromiseRejectedResult=>r.status==='rejected');
    if(failed){decoded.forEach(i=>this.release(i));this.emitPhase('error');const message=failed.reason instanceof Error?failed.reason.message:'Could not prepare artwork.';this.warn(message);this.callbacks.onError?.(message);throw new Error(message);}
    this.retired.push(...this.images);this.images=decoded;this.committed={...outcome};this.tier=tier;this.fast=fast;
    this.bindCommitted();await this.acknowledgeReset();
    if(this.disposed||serial!==this.serial)throw aborted();this.emitPhase('pack');
  }
  open(){
    if(this.phase!=='pack'||!this.ready)return false;
    this.bindCommitted();this.records=[];this.seen.clear();this.startAt=performance.now();this.acceptCues=true;this.emitPhase('opening');this.fire('open');return true;
  }
  reveal(){if(this.phase!=='slab'||!this.ready)return false;this.bindCommitted();this.emitPhase('revealing');this.fire('reveal');return true;}
  async reset(){if(this.disposed)return;this.bindCommitted();await this.acknowledgeReset();if(!this.disposed)this.emitPhase('pack');}
  async cancel(){this.pending?.abort();++this.serial;this.stopWaiting();this.acceptCues=false;if(this.committed)await this.reset();else this.emitPhase('loading');}
  async setReducedMotion(value:boolean){
    this.reduced=value;this.vm.boolean('reducedMotion')!.value=value;
    if(this.phase==='loading'||!this.committed)return;await this.cancel();
  }
  dispose(){
    this.disposed=true;++this.serial;this.pending?.abort();this.stopWaiting();this.prepared.off(this.onPrepared);
    document.removeEventListener('visibilitychange',this.onVisibility);this.rive.off(EventType.RiveEvent,this.onEvent);
    [...this.owned].forEach(i=>this.release(i));this.images=[];this.retired=[];
  }
}

/** Original host-synthesized demo sound. No audio assets or AudioEvents are in the .riv. */
export class RevealAudio {
  private context:AudioContext|null=null;private enabled=true;private voices=0;
  setEnabled(value:boolean){this.enabled=value;if(!value)void this.context?.suspend();}
  async unlock(){if(!this.enabled)return;this.context??=new AudioContext();if(this.context.state==='suspended')await this.context.resume();}
  play(cue:CueRecord){
    const c=this.context;if(!this.enabled||!c||c.state!=='running'||this.voices>=config.sound.voiceLimit)return;
    if(cue.name==='complete'||cue.name==='tap_reveal'||(cue.reduced&&cue.name==='mythic_burst'))return;
    const t=c.currentTime,g=c.createGain();g.gain.value=config.sound.master;g.connect(c.destination);
    const finish=()=>{g.disconnect();this.voices--;};this.voices++;
    if(cue.name==='pack_tear'){
      const n=Math.round(c.sampleRate*config.sound.noiseMs/1000),b=c.createBuffer(1,n,c.sampleRate),samples=b.getChannelData(0);
      for(let i=0;i<n;i++)samples[i]=(Math.random()*2-1)*Math.pow(1-i/n,2)*.45;
      const src=c.createBufferSource(),filter=c.createBiquadFilter();filter.type='highpass';filter.frequency.value=1500;src.buffer=b;src.connect(filter);filter.connect(g);src.onended=()=>{src.disconnect();filter.disconnect();finish();};src.start();return;
    }
    const notes:Record<string,number>={slab_ready:130.81,line_1:523.25,line_2:659.25,line_3:783.99,badge:392+cue.tier*65.4,banner:261.63,card_reveal:523.25,mythic_burst:1046.5};
    const tones=cue.name==='card_reveal'&&cue.tier>=5?[1,1.25,1.5,2]:[1];let left=tones.length;
    tones.forEach((ratio,i)=>{
      const osc=c.createOscillator(),env=c.createGain();osc.type='sine';osc.frequency.value=(notes[cue.name]??440)*ratio;
      const start=t+i*.025,duration=cue.fast?.09:cue.name==='card_reveal'?.32:config.sound.cueDurationMs/1000;
      env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(.24/tones.length,start+.008);env.gain.exponentialRampToValueAtTime(.001,start+duration);
      osc.connect(env);env.connect(g);osc.onended=()=>{osc.disconnect();env.disconnect();if(!--left)finish();};osc.start(start);osc.stop(start+duration+.01);
    });
  }
  dispose(){void this.context?.close();this.context=null;}
}
