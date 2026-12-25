import {paving} from './court-plan.mjs';
import {campusLawn} from './roads.mjs';

const clamp=x=>Math.min(1,Math.max(0,x));
const tau=2*Math.PI;
const gardenBeds=[[34,-83,9.9,7.2],[39.2,-68.5,10.5,3.9],[42.9,-78,4.9,11.4]];
const contains=(x,z,[u,v,w,h])=>Math.abs(x-u)<w*.5&&Math.abs(z-v)<h*.5;
export function footing({x,z},indoors=false){
  if(indoors)return 'stone';
  if(Math.abs(x)<4.16)return 'asphalt';
  if(x>27&&x<46&&z>=-89&&z<=-66)return gardenBeds.some(b=>contains(x,z,b))?'grass':'stone';
  const [l,r,b,t]=campusLawn;
  if((x>=l&&x<=r&&z>=b&&z<=t)||contains(x,z,[41.4,-27.6,5.8,5.1]))return 'grass';
  if(x>4.16&&x<33.65&&z<-119&&z>-136)return 'stone';
  // Each paved path overwrites the planting below it in court-ground.
  for(let i=paving.length-1;i>=0;i--){
    const layer=paving[i];
    if(contains(x,z,layer))return layer[4]==='grass'?'grass':layer[4]==='court'?'asphalt':'stone';
  }
  return 'stone';
}

// The compact district uses faster traversal than real-world walking.
// Integrate the cadence from motion *after* collision resolution. Never
// trigger a step on a key press, a camera turn or a position restore.
export function createGait(random=Math.random){
  let phase,leg,timeSince,still,variation,weight,bob;
  function reset(){
    phase=.69;leg=1;timeSince=1;still=1;variation=1;weight=bob=0;
  }
  reset();
  function advance(dt,travel,walking=true){
    if(!(dt>0))return null;
    const speed=walking?Math.min(7,travel/dt):0;
    const running=clamp((speed-3.85)/3.15);
    const strength=clamp(speed/2.5);
    weight+=(strength-weight)*(1-Math.exp(-dt*17));
    timeSince+=dt;
    let contact=null;
    if(speed>.12){
      still=0;
      const cadence=(1.68*Math.min(1,(speed/3.85)**.68)+running*.94)*variation;
      phase+=cadence*dt;
      if(phase>=1){
        phase%=1;
        if(timeSince>=.30){
          timeSince=0;leg=-leg;
          variation=1+(random()-.5)*.064;
          contact={leg,running,strength,rate:(leg<0?.98:1.02)+(random()-.5)*.063,
             gain:(.64+.36*strength+.19*running)*(.94+random()*.12)};
        }
      }
    }else{
      still+=dt;
      if(still>.18){phase=.69;variation=1}
    }
    bob=-Math.cos(phase*tau)*weight*(.013+.009*running);
    return contact;
  }
  return {advance,reset,get bob(){return bob}};
}

// The heel rolls onto a padded sole. Shape the contact noise before
// normalising, so a quieter mix is not needed to hide sharp peaks.
const profiles={
  stone:   {heel:135,sole:255,grain:860,cutoff:640,brush:.115,level:.036},
  asphalt: {heel:119,sole:223,grain:750,cutoff:555,brush:.175,level:.033},
  grass:   {heel:100,sole:187,grain:940,cutoff:735,brush:.30, level:.023}
};
export function soleSample(rate,surface,variant){
  const cfg=profiles[surface],data=new Float32Array(Math.ceil(.245*rate));
  let seed=3819+variant*379;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function band(freq,q){
    const w=tau*Math.min(.39,freq/rate),alpha=Math.sin(w)/(2*q);
    const a=2*Math.cos(w)/(1+alpha),b=(1-alpha)/(1+alpha),g=alpha/(1+alpha);
    let x1=0,x2=0,y1=0,y2=0;
    return x=>{const y=g*(x-x2)+a*y1-b*y2;x2=x1;x1=x;y2=y1;y1=y;return y};
  }
  const pitch=.90+.19*rand(),soft=surface==='grass';
  const heel=band(cfg.heel*pitch,1.05),sole=band(cfg.sole*pitch,.84),grit=band(cfg.grain,1.06);
  const lag=.026+.015*rand(),roll=.48+.14*rand(),texture=.78+rand()*.41;
  const delay=.009+.012*rand(),attack=(soft?.015:.009)+.004*rand();
  const decay=.037+.009*rand(),dragStart=.024*rand();
  // Two real poles, no resonant peak. Apply only to the shoe samples.
  const k=1-Math.exp(-tau*cfg.cutoff*pitch/rate);
  const pulse=(t,r,d)=>t<=0?0:(1-Math.exp(-t/r))**2*Math.exp(-t/d);
  let a=0,b=0,power=0,peak=0;
  for(let i=0;i<data.length;i++){
    const t=i/rate,h=t-delay;
    const weight=pulse(h,attack,decay);
    const toe=pulse(h-lag,.017,.041)*roll;
    const pressure=heel(2*rand()-1)*(weight+toe*.63)
                  +sole(2*rand()-1)*(.36*weight+toe*.64);
    const drag=pulse(t-dragStart,.024,soft?.066:.044)*texture;
    const friction=grit(2*rand()-1)*cfg.brush*drag;
    a+=k*(pressure+friction-a);
    b+=k*(a-b);
    const value=b*clamp((data.length-1-i)/(.046*rate));
    data[i]=value;power+=value*value;peak=Math.max(peak,Math.abs(value));
  }
  const gain=Math.min(.39/peak,cfg.level/Math.sqrt(power/data.length));
  for(let i=0;i<data.length;i++)data[i]*=gain;
  return data;
}

export const defaultStepVolume=70;
export function shoes(ctx,output){
  const bank=new Map(),active=new Set();
  let pair=0;
  function play(contact,surface,volume=defaultStepVolume){
    const level=clamp(volume/100);
    if(!level)return;
    const variant=pair*2+Number(contact.leg>0);
    if(contact.leg>0)pair=(pair+1)%4;
    const key=surface+variant;
    if(!bank.has(key)){
      const sample=soleSample(ctx.sampleRate,surface,variant);
      const b=ctx.createBuffer(1,sample.length,ctx.sampleRate);
      b.getChannelData(0).set(sample);bank.set(key,b);
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner?.();
    source.buffer=bank.get(key);
    source.playbackRate.value=contact.rate*(1+.1*contact.running);
    gain.gain.value=level*contact.gain;
    source.connect(gain);
    if(pan){pan.pan.value=contact.leg*.09;gain.connect(pan).connect(output)}
    else gain.connect(output);
    active.add(source);
    source.onended=()=>{active.delete(source);source.disconnect();gain.disconnect();pan?.disconnect()};
    source.start();
  }
  function stop(){
    for(const s of active){s.disconnect();s.stop()}
    active.clear();
  }
  return {play,stop};
}
