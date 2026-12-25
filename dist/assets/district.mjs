import {phoneView,steer,pixelBudget,governor} from './touch.mjs';
import {compactDistrict} from './handheld.mjs';
import {createGait} from './footsteps.mjs';
import {reach} from './footpath.mjs';
import {arrival,bearing} from './navigation.mjs';
import * as T from './vendor/three.mjs?v=20261201-realism';
import {buildWorld} from './walk-world.mjs';
import {CanvasWalkRenderer} from './walk-canvas.mjs';
import {cityAudio} from './walk-sound.mjs';
import {groundHeight,movePlayer,distanceTo,clamp,walkingStep} from './walk-state.mjs';
import {exhibit} from './field.mjs';
import {spots} from './catalog.mjs';
import {evening} from './evening.mjs';
export function street(host,ui,onEnter,settings){
 const mobile=phoneView(),budget=governor();
 const antialias=!mobile;
 const camera=new T.PerspectiveCamera(67,1,.12,215);
 const audio=cityAudio(settings),gait=createGait(),canvas=document.createElement('canvas');
 let r,soft=false;
 try{
  let ctx=canvas.getContext('webgl2',{alpha:false,antialias,powerPreference:mobile?'default':'high-performance'});
  if(ctx){const ext=ctx.getExtension('WEBGL_debug_renderer_info'),hw=ext?ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';
  if(!/swiftshader|llvmpipe/i.test(hw))r=new T.WebGLRenderer({canvas,context:ctx,antialias})}
 }catch{}
 const w=buildWorld(mobile||!r,!r,spots,evening,mobile);
 let optimize=mobile&&r?compactDistrict(w):null;
 const drawExhibit=exhibit(w.scene);
 let isExhibit=false;
 const show=(spot,result,data,after)=>{if(result&&!isExhibit)p.pitch=-.205;isExhibit=!!result;drawExhibit(spot,result,data,after);moved=performance.now()};
 if(!r){r=new CanvasWalkRenderer(w.scene);soft=true}
 else{r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.18;r.shadowMap.type=T.PCFSoftShadowMap}
 let view=r.domElement;
 const direction=new T.Vector3(),viewInfo={heading:0,halfFov:0};
 let releaseStick=null;
 let last=0,draw=0,t=0,active=false,frame=0,target=null,near=null;
 const p={x:0,z:3,yaw:0,pitch:.1},k=new Set(),v={x:0,z:0},joystick={x:0,z:0};
 let moved=performance.now(),drag=null,eye=1.66;
 let fullW=1,fullH=1,prevRatio=0,lastMode='',pending=false;
 function resolution(){
   const q=settings.quality;
   const ratio=soft?1:mobile?pixelBudget(fullW,fullH,devicePixelRatio,q,budget.scale):Math.min(devicePixelRatio,q==='high'?2:q==='low'?.78:1.26);
   if(ratio!==prevRatio){r.setPixelRatio(ratio);prevRatio=ratio}
 }
 function resize(){
   const ww=Math.max(1,host.clientWidth||innerWidth),hh=Math.max(1,host.clientHeight||innerHeight),ql=settings.quality;
   const changed=fullW!==ww||fullH!==hh||lastMode!==ql;
   if(!soft)w.atmosphere.sun.castShadow=r.shadowMap.enabled=mobile?ql==='high':ql!=='low';
   if(changed||pending){
     fullW=ww;fullH=hh;lastMode=ql;pending=false;
     budget.reset();r.quality=ql;resolution();r.setSize(ww,hh,false);
   }
   camera.aspect=ww/hh;camera.fov=ww<hh?Math.min(settings.fov+11,92):settings.fov;
   camera.updateProjectionMatrix();moved=performance.now();
 }
 const shift=()=>{
   gait.reset();k.clear();joystick.x=joystick.z=v.x=v.z=0;
   releaseStick?.();
   if(drag&&view.hasPointerCapture(drag.id))view.releasePointerCapture(drag.id);
   drag=null;
 };
 let layoutFrame=0;
 function onViewport(){
   if(!active||layoutFrame)return;
   layoutFrame=requestAnimationFrame(()=>{
     layoutFrame=0;
     if(active&&(host.clientWidth!==fullW||host.clientHeight!==fullH)){
       shift();resize();draw=-Infinity;last=performance.now()
     }
   });
 }
 addEventListener('resize',onViewport);
 if(typeof ResizeObserver==='function')new ResizeObserver(onViewport).observe(host);
 addEventListener('blur',shift);
 addEventListener('pagehide',shift);
 // Stop a pointer capture left over from an interrupted drag.
 addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)drag=null});
 addEventListener('keydown',e=>{if(!active||e.ctrlKey||e.metaKey||e.altKey)return;
 if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftRight','ShiftLeft'].includes(e.code)){k.add(e.code);e.preventDefault()}
 if(e.code==='KeyE'&&!e.repeat&&near)onEnter(near.id);
 if(e.code==='KeyH'&&!e.repeat)document.body.classList.toggle('cinema')
 });
 addEventListener('keyup',e=>k.delete(e.code));
 function bindView(){
 view.className='viewport';host.replaceChildren(view);
 view.oncontextmenu=e=>e.preventDefault();
 view.onpointerdown=e=>{if(!active||drag||e.button!==0)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};view.setPointerCapture(e.pointerId)};
 view.onpointermove=e=>{if(!active||drag?.id!==e.pointerId)return;const touch=e.pointerType==='touch'||e.pointerType==='pen';
 const scale=settings.look*.000032*(touch?clamp(990/Math.min(fullW,fullH),1.75,3.2):1);
 p.yaw-=(e.clientX-drag.x)*scale;p.pitch=clamp(p.pitch-(e.clientY-drag.y)*scale*(touch?.74:1),-1.2,1.35);
 drag.x=e.clientX;drag.y=e.clientY;moved=performance.now()};
 view.onpointercancel=view.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
 }
 bindView();
 canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();if(soft)return;
  shift();optimize?.reset();optimize=null;pending=true;soft=true;r=new CanvasWalkRenderer(w.scene);view=r.domElement;
  bindView();resize();draw=-Infinity;
 });
 const has=(a,b)=>+(k.has(a)||k.has(b));
 function tick(now){
  if(!active)return;
  frame=requestAnimationFrame(tick);
  const elapsed=now-draw;
  const interval=soft?36:mobile?(now-moved>1400&&!k.size&&!joystick.x&&!joystick.z?48:settings.quality==='low'?30:19):12;
  if(elapsed<interval)return;
  if(mobile&&!soft&&interval<30&&budget.sample(elapsed))resolution();
  if(soft&&now-moved>1200&&now-draw<100&&!k.size&&!joystick.x&&!joystick.z)return;
  const dt=clamp((now-last)/1000,0,.24);
  last=draw=now;
  const forward=has('KeyW','ArrowUp')-has('KeyS','ArrowDown')-joystick.z,right=+k.has('KeyD')-+k.has('KeyA')+joystick.x;
  const mag=Math.max(1,Math.hypot(right,forward)),speed=(has('ShiftRight','ShiftLeft')||joystick.run?7:3.85)/mag;
  const steps=Math.max(1,Math.ceil(dt*45)),h=dt/steps;
  let travel=0;
  // Sweep in short steps so a slow frame can't take the camera through a kerb, a post or a car.
  for(let i=0;i<steps;i++){
    t+=h;
    p.yaw+=(+k.has('ArrowLeft')-+k.has('ArrowRight'))*h*1.94;
    const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
    const a=walkingStep(v.x,(right*cs-forward*sn)*speed,h),b=walkingStep(v.z,(-forward*cs-right*sn)*speed,h);
    const x0=p.x,z0=p.z;
    v.x=a.velocity;v.z=b.velocity;if(a.distance||b.distance)movePlayer(p,a.distance,b.distance,w.obstacles,groundHeight);
    travel+=Math.hypot(p.x-x0,p.z-z0);
    eye+=(1.68+groundHeight(p.x,p.z)-eye)*(1-Math.exp(-h*12));
  }
  const contact=gait.advance(dt,travel,Math.hypot(forward,right)>.035);
  if(travel>.001||k.size)moved=now;
  camera.position.set(p.x,eye+(settings.bob?gait.bob:0),p.z);
  camera.rotation.set(p.pitch,p.yaw,0,'YXZ');
  camera.getWorldDirection(direction);
  viewInfo.heading=bearing(direction);viewInfo.halfFov=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect);
  near=null;let min=reach;
  const cinema=document.body.classList.contains('cinema'),candidates=[];
  for(const tag of w.tags){
   const s=tag.stop,L=distanceTo(p,s),isTarget=s.id===target;
   if(L<min){near=s;min=L}
   tag.stand.visible=!cinema&&!(isTarget&&isExhibit)&&L>.44;
   tag.sprite.visible=false;
   if(!tag.stand.visible)continue;
   tag.top.rotation.y=t*.66;
   if(L<reach||L>(isTarget?48:13))continue;
   const projected=tag.sprite.position.clone().project(camera);
   if(projected.z<0||projected.z>=1||Math.abs(projected.x)>.88||Math.abs(projected.y)>.84)continue;
   const depth=(s.x-p.x)*direction.x+(tag.sprite.position.y-camera.position.y)*direction.y+(s.z-p.z)*direction.z;
   const width=Math.min(215,innerWidth*.46,innerHeight*.32);
   const size=Math.min(5.1,width*2*depth*Math.tan(camera.fov*Math.PI/360)/innerHeight);
   if(size<=0)continue;
   tag.sprite.scale.set(size,size*146/512,1);
   candidates.push({tag,L:isTarget?0:L,x:projected.x*innerWidth/2,y:projected.y*innerHeight/2,width})
  }
  const visible=[];
  for(const c of candidates.sort((a,b)=>a.L-b.L)){
    if(visible.some(b=>Math.abs(b.x-c.x)<c.width&&Math.abs(b.y-c.y)<c.width*.28))continue;
    visible.push(c);c.tag.sprite.visible=true;
  }
  const darkness=w.atmosphere.update(dt,t,p,settings.time,settings.sky);
  w.update(dt,t,p,darkness,mobile?40:settings.quality==='low'?67:130);
  optimize?.(p,camera,settings.quality);
  if(settings.sound)audio.update(dt,t,p,false,contact,w.traffic);
  ui(p,near,soft,{...p,...viewInfo},w.obstacles);
  r.setSettled?.(now-moved>340);let start=performance.now();r.render(w.scene,camera);r.trackFrame?.(performance.now()-start)
 }
 function pause(){active=false;cancelAnimationFrame(frame);shift();audio.mute();document.body.classList.remove('cinema')}
 function start(id,node,teleport=true,pose=null){
  pause();target=id;const s=spots[id-1];
  // Resuming a paused scene must not move the camera to its objective, even in traffic.
  if(teleport){
   Object.assign(p,arrival(s,w.obstacles,pose));
   eye=groundHeight(p.x,p.z)+1.68;
  }
  if(isExhibit&&teleport)p.pitch=-.205;
  active=true;resize();releaseStick=steer(node,joystick,()=>active);if(settings.sound)audio.enable();
  w.atmosphere.update(5,t,p,settings.time,settings.sky);
  last=performance.now();draw=-Infinity;tick(last)
 }
 return {start,pause,show,obstacles:w.obstacles,get position(){return {...p,...viewInfo,id:target}},sound:()=>settings.sound?audio.enable():audio.mute(),get active(){return active}}
}