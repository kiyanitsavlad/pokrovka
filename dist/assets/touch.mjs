export function phoneView(){
 return matchMedia('(pointer:coarse), (max-width:760px), (max-height:540px)').matches||
   (navigator.maxTouchPoints>0&&Math.min(innerWidth,innerHeight)<=1024);
}

// Walk to the ring, run beyond it. Use hysteresis so a shaky thumb does
// not toggle the speed at the boundary. All distances are in CSS pixels.
export function stickVector(dx,dy,radius,wasRunning=false){
 const distance=Math.hypot(dx,dy),reach=distance/radius;
 if(reach<=.14)return {x:0,z:0,run:false,u:0,v:0};
 const force=Math.min(1,(reach-.14)/.53);
 const throwPx=Math.min(distance,radius*.54);
 return {x:dx*force/distance,z:dy*force/distance,run:reach>=(wasRunning?.86:1.04),
    u:dx*throwPx/distance,v:dy*throwPx/distance};
}

export function steer(node,joystick,enabled){
 let touch=null,rect;
 const clear=()=>{
   const held=touch;touch=null;
   joystick.x=joystick.z=0;joystick.run=false;
   node.firstElementChild.style.transform='';
   node.classList.remove('running','moving');
   if(held!==null&&node.hasPointerCapture(held))node.releasePointerCapture(held);
 };
 const move=e=>{
   if(touch!==e.pointerId||!enabled())return;
   const {x,z,run,u,v}=stickVector(e.clientX-rect.left-rect.width*.5,
     e.clientY-rect.top-rect.height*.5,rect.width*.5,joystick.run);
   joystick.x=x;joystick.z=z;joystick.run=run;
   node.classList.toggle('running',run);node.classList.toggle('moving',!!(x||z));
   node.firstElementChild.style.transform=`translate3d(${u}px,${v}px,0)`;
 };
 node.onpointerdown=e=>{
   if(touch!==null||!enabled()||e.button!==0)return;
   e.preventDefault();rect=node.getBoundingClientRect();touch=e.pointerId;
   node.setPointerCapture(touch);move(e);
 };
 node.onpointermove=move;
 node.onpointerup=node.onpointercancel=node.onlostpointercapture=e=>{if(e.pointerId===touch)clear()};
 node.oncontextmenu=e=>e.preventDefault();
 return clear;
}

export function pixelBudget(w,h,dpr,quality,scale){
 const [ceiling,pixels]=quality==='high'?[1.6,940000]:quality==='low'?[.86,285000]:[1.23,535000];
 return Math.max(.25,Math.min(dpr||1,ceiling,Math.sqrt(pixels/Math.max(1,w*h)))*scale);
}

// Adapt to actual presentation intervals, including work queued on the GPU.
// Change resolution in discrete steps and allow longer to raise than lower it.
export function governor(){
 let average=0,slow=0,fast=0,level=10,skip=10;
 return {
   get scale(){return level*.1},
   reset(){average=slow=fast=0;level=10;skip=10},
   sample(ms){
     if(ms<=0||ms>250||skip>0){if(skip>0)skip--;return false}
     average=average?.88*average+.12*ms:ms;
     slow=average>39?slow+1:0;fast=average<35?fast+1:0;
     const next=slow>=15?Math.max(6,level-1):fast>=85?Math.min(10,level+1):level;
     if(next===level)return false;
     level=next;skip=10;fast=slow=average=0;return true;
   }
 }
}


// Map graphics use 820 × 360 coordinates. Separate buttons in CSS pixels
// while keeping the route anchored at the exact coordinates underneath.
export function phonePins(anchors,viewer,width,cap=40){
 const scale=width/820, height=360*scale;
 const diameter=Math.min(cap,width>=505?40:width>=345?35:width>=287?32:width>=252?28:24);
 const edge=diameter/2+1;
 const used=viewer?[[viewer[0]*scale,viewer[1]*scale,edge+9]]:[];
 const pins=[];
 for(const [x,y] of anchors){
   const u=x*scale,v=y*scale;
   let best=Infinity,point=[u,v];
   for(let radius=0;radius<=Math.max(width,height);radius+=3){
     const n=radius?Math.max(12,Math.ceil(radius*2)):1;
     for(let i=0;i<n;i++){
       const t=i*Math.PI*2/n;
       const a=Math.max(edge,Math.min(width-edge,u+radius*Math.cos(t)));
       const b=Math.max(edge,Math.min(height-edge,v+radius*Math.sin(t)));
       if(used.some(([px,py,sep])=>Math.abs(a-px)<sep&&Math.abs(b-py)<sep))continue;
       const score=(a-u)**2+(b-v)**2;
       if(score<best){point=[a,b];best=score}
     }
     if(Number.isFinite(best))break;
   }
   if(!Number.isFinite(best)&&diameter>16)return phonePins(anchors,viewer,width,diameter-2);
   used.push([...point,diameter+2]);pins.push(point.map(c=>c/scale));
 }
 return {pins,diameter}
}

