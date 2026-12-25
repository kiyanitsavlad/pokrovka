import {footing,shoes} from './footsteps.mjs';
export function cityAudio(settings={}){
  const channels=[];
  let ctx,master,road,wind,noise,steps,bird=0;
  async function enable(){
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.52;master.connect(ctx.destination);
        noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);const a=noise.getChannelData(0);let last=0;
        for(let i=0;i<a.length;i++){last=.95*last+.05*(2*Math.random()-1);a[i]=last*4;}
        function bed(f){const n=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=noise;n.loop=true;b.frequency.value=f;g.gain.value=.004;n.connect(b).connect(g).connect(master);n.start();return g;}
        road=bed(470);wind=bed(1550);steps=shoes(ctx,master);
      }
      await ctx.resume();return true;
    }catch{return false;}
  }
  function mute(){steps?.stop();ctx?.suspend().catch(()=>{});}
  // The stereo field turns with the listener. Reuse an audio voice per
  // vehicle, including those outside audible range, to avoid clicks.
  function voice(i){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    src.buffer=noise;src.loop=true;filter.type='lowpass';filter.Q.value=.34;
    gain.gain.value=0;
    const pan=ctx.createStereoPanner?.();
    src.connect(filter).connect(gain);
    if(pan)gain.connect(pan).connect(master);else gain.connect(master);
    src.start(0,(i*.537)%3);
    return {gain,src,filter,pan};
  }
  function update(dt,t,p,indoors,contact,traffic=[]){
    if(ctx?.state!=='running')return;
    const park=p.x>20&&p.z < -64&&p.z> -94,now=ctx.currentTime;
    road.gain.setTargetAtTime(indoors?.008:.023/(1+Math.abs(p.x)*.11),now,.4);
    for(const [i,v] of traffic.entries()){
      const c=channels[i]??=voice(i),q=v.root.position;
      const x=q.x-p.x,z=q.z-p.z,range=Math.hypot(x,z);
      const volume=indoors||range>=24?0:Math.min(1,(24-range)/6)/(1+.058*range*range);
      c.gain.gain.setTargetAtTime(volume*(v.bus?.021:.0085)*(1+v.speed*1.78),now,.075);
      c.pan?.pan.setTargetAtTime(.875*(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))/(range+.18),now,.045);
      c.filter.frequency.setTargetAtTime((v.bus?210:295)+v.speed*142,now,.095);
      c.src.playbackRate.setTargetAtTime((v.bus?.49:.66)+.108*v.speed,now,.11);
    }
    wind.gain.setTargetAtTime(indoors?.003:park?.08:.018,now,.4);
    if(contact)steps.play(contact,footing(p,indoors),settings.stepVolume);
    bird-=dt;
    if(park&&!indoors&&bird<0){bird=3+Math.random()*5;const n=ctx.createOscillator(),g=ctx.createGain();n.frequency.setValueAtTime(2450,now);n.frequency.exponentialRampToValueAtTime(3700,now+.085);g.gain.setValueAtTime(.012,now);g.gain.exponentialRampToValueAtTime(.0001,now+.17);n.connect(g).connect(master);n.start();n.stop(now+.18);}
  }
  return {enable,mute,update};
}
