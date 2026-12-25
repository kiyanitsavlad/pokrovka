// Emergency mode for a failed scene load. Camera is fixed over the street.
// The ordinary software renderer is still preferred when WebGL is unavailable.
import {blocks} from './plan-blocks.mjs';
import {spots} from './catalog.mjs';
import {movePlayer,groundHeight,distanceTo} from './walk-state.mjs';
import {steer} from './touch.mjs';
import {arrival,navDisplay,project} from './navigation.mjs';
import {reach} from './footpath.mjs';

export function planWalk(host,ui,onEnter){
 const obstacles=blocks.map(([minX,maxX,minZ,maxZ,court])=>({minX,maxX,minZ,maxZ,court}));
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.className='viewport';canvas.style.objectFit='cover';
 canvas.width=480;canvas.height=360;host.replaceChildren(canvas);
 const keys=new Set(),stick={x:0,z:0},p={};
 let active=false,frame=0,last=0,clearStick,near;
 const reset=()=>{keys.clear();clearStick?.()};
 const pause=()=>{active=false;cancelAnimationFrame(frame);reset()};
 addEventListener('blur',reset);
 addEventListener('keydown',e=>{
   if(!active||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.code==='KeyE'&&!e.repeat&&near){onEnter(near.id);return}
   if(e.code.startsWith('Arrow'))e.preventDefault();
   keys.add(e.code);
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
 function tick(now){
   if(!active)return;
   frame=requestAnimationFrame(tick);
   const dt=Math.min(.12,(now-last)/1000);last=now;
   const right=stick.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft');
   const down=stick.z+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
   if(!down&&!right&&dt>0)return;
   const d=(stick.run||pressed('ShiftLeft','ShiftRight')?7:3.85)*dt/Math.max(1,Math.hypot(down,right));
   movePlayer(p,down*d,-right*d,obstacles,groundHeight);
   near=spots.find(s=>distanceTo(s,p)<reach);
   const path=ui(p,near,true,p,obstacles);
   navDisplay(canvas,p,p.id,obstacles,path);
   const [u,v]=project(p);
   ctx.fillStyle='#132237cb';
   for(const o of obstacles){
     const x=120+410-(o.maxZ+83)*3.72-u,y=90+180+(o.minX-6)*3.72-v;
     ctx.fillRect(x,y,(o.maxZ-o.minZ)*3.72,(o.maxX-o.minX)*3.72);
   }
 }
 function start(id,node,jump,pose){
   pause();
   if(jump||!p.id)Object.assign(p,arrival(spots[id-1],obstacles,pose));
   Object.assign(p,{id,heading:-Math.PI/2,halfFov:0});
   active=true;clearStick=steer(node,stick,()=>active);
   last=performance.now();tick(last);
 }
 return {start,pause,obstacles,sound(){},show(){},get position(){return {...p}},get active(){return active}};
}
