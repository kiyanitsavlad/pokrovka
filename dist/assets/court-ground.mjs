import * as T from './vendor/three.mjs?v=20261201-realism';
import {amphitheaterContour,bowl} from './walk-state.mjs';
import {paving} from './court-plan.mjs';

// Each section is drawn in world coordinates. Intersections, borders, soil and
// contact shadows share the same texture to avoid shimmering coplanar decals.
export function courtGround(scene,obs,spots,low){
 const density=scene.userData.handheld?14:low?21:34;
 let seed=127;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function paper(w,h){
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv;
 }
 const swatches={};
 for(const [type,base,tones,bx,bz] of [
  ['base','#777477',[147,144,141],6,9],['path','#625d57',[180,172,157],5,9],
  ['brick','#764f42',[162,108,84],9,18],['warm','#756961',[161,146,132],8,12],
  ['grass','#7b8b52',null,0,0],['court','#547b73',null,0,0]
 ]){
   const d=192,cv=paper(d,d),c=cv.getContext('2d');
   c.fillStyle=base;c.fillRect(0,0,d,d);
   if(tones)for(let k=0;k<bz;k++)for(let j=-1;j<bx;j++){
     const x=(j+(k%2)/2)*d/bx,z=k*d/bz,q=Math.floor((rand()-.5)*(type==='brick'?25:15));
     c.fillStyle='rgb('+tones.map(a=>a+q)+')';c.fillRect(x+.41,z+.36,d/bx-.82,d/bz-.82);
     c.fillStyle='#ffeaca38';c.fillRect(x+1,z+.78,d/bx-2,.67);
   }
   for(let j=0;j<(type==='grass'?5500:1350);j++){
     c.fillStyle=type==='grass'?(rand()>.51?'#c5bc7355':'#23472954'):rand()>.5?'#fdf0e229':'#2f1e1820';
     c.fillRect(rand()*d,rand()*d,rand()*2.2+.65,rand()*2+1);
   }
   swatches[type]=cv;
 }
 function tile(l,r,b,t,cut=false){
   const w=r-l,h=t-b,cv=paper(Math.ceil(w*density),Math.ceil(h*density)),c=cv.getContext('2d');
   c.scale(cv.width/w,cv.height/h);c.translate(-l,-b);
   const covers=(x,z,W,D)=>x+W/2>=l&&x-W/2<=r&&z+D/2>=b&&z-D/2<=t;
   const patterns={};
   for(const [name,v] of Object.entries(swatches))patterns[name]=c.createPattern(v,'repeat');
   function fill(a,y,dx,dz,key){
     c.save();c.scale(1/48,1/48);
     c.fillStyle=patterns[key];c.fillRect(a*48,y*48,dx*48,dz*48);c.restore();
   }
   const trace=(x1,z1,x2,z2,width,tint)=>{c.strokeStyle=tint;c.lineWidth=width;c.beginPath();c.moveTo(x1,z1);c.lineTo(x2,z2);c.stroke()};
   fill(l,b,w,h,'base');
   for(const [x,z,W,D,k] of paving){
     if(!covers(x,z,W+.4,D+.4))continue;
     const a=x-W/2,y=z-D/2;
     if(k!=='warm'){
       c.fillStyle='#5e5653';c.fillRect(a-.115,y-.115,W+.23,D+.23);
       c.fillStyle=k==='brick'?'#d8b98f':'#ada494';c.fillRect(a-.093,y-.093,W+.186,D+.186);
     }
     fill(a,y,W,D,k);
     if(k==='grass'){
       c.strokeStyle='#36412865';c.lineWidth=.09;c.strokeRect(a+.04,y+.04,W-.08,D-.08);
     }
     if(k==='path')for(const s of [-1,1]){
       if(W>D)trace(a,z+s*(D/2-.133),a+W,z+s*(D/2-.133),.062,'#877968');
       else trace(x+s*(W/2-.133),y,x+s*(W/2-.133),y+D,.062,'#877968');
     }
     if(k==='court'){
       c.strokeStyle='#efe4c9';c.lineWidth=.064;c.strokeRect(a+.42,y+.45,W-.84,D-.9);
       c.fillStyle='#bb6141';c.fillRect(x-1.6,y+.46,3.2,3.61);c.strokeRect(x-1.6,y+.46,3.2,3.61);
       c.beginPath();c.arc(x,y+4.07,1.58,0,Math.PI*2);c.stroke();
       c.beginPath();c.arc(x,y+1.58,3.81,0,Math.PI);c.stroke();
       for(const s of [-1,1])trace(x+3.81*s,y+.45,x+3.81*s,y+1.58,.064,'#efe4c9');
     }
   }
   function shade(x,z,rx,rz,a){
     if(!covers(x,z,rx*2,rz*2))return;
     c.save();c.translate(x,z);c.scale(rx,rz);
     const g=c.createRadialGradient(0,0,.13,0,0,1);g.addColorStop(0,'rgba(26,20,20,'+a+')');g.addColorStop(.97,'#23151200');
     c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
   }
   for(const o of obs){
     if(o.moving||o.obb||o.circle)continue;
     const W=o.maxX-o.minX,D=o.maxZ-o.minZ,x=(o.minX+o.maxX)/2,z=(o.minZ+o.maxZ)/2;
     if(!covers(x,z,W+5,D+5))continue;
     if(Math.max(W,D)>4){
       for(let j=0;j<13;j++){
         const v=(j+1)*.076;
         c.fillStyle='#2418230b';c.fillRect(o.minX-v,o.minZ-v,W+2*v,D+2*v);
       }
     }else shade(x,z,W*.84+.42,D*.78+.39,.51);
   }
   for(const [x,z,scale] of spots){
     if(!covers(x,z,9,9))continue;
     shade(x,z,2.1*scale,2.24*scale,.45);
     for(let q=0;q<45;q++){
       const u=(rand()-.5)*scale*4.4,v=(rand()-.5)*scale*4;
       shade(x+u,z+v,.38+rand()*.41,.35+rand()*.4,.11);
       c.fillStyle=['#a7804e','#857448','#72634b','#b99859'][q%4];
       c.beginPath();c.ellipse(x-u,z+v,.065,.028,rand()*6.28,0,6.29);c.fill();
     }
   }
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   const s=new T.Shape();s.moveTo(l,-b);s.lineTo(l,-t);s.lineTo(r,-t);s.lineTo(r,-b);s.closePath();
   if(cut){
     const hole=new T.Path();
     amphitheaterContour().forEach(([x,z],i)=>hole[i?'lineTo':'moveTo'](x+bowl.x,-z-bowl.z));hole.closePath();s.holes.push(hole);
   }
   const geo=new T.ShapeGeometry(s).rotateX(-Math.PI/2),{position:p,uv}=geo.attributes;
   for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-l)/w,1-(p.getZ(i)-b)/h);
   const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map:tex,roughness:.98}));
   mesh.position.y=.026;mesh.userData.groundLayer=.026;mesh.name='Мощение дворов';scene.add(mesh);
 }
 for(const [z0,z1] of [[-183.85,-136],[-136,-90],[-90,-44],[-44,17.1]]){
    tile(-35.96,-8,z0,z1);
    tile(8,47.73,z0,z1,z1===-136);
 }
 for(const [a,d] of [[-70,-56],[-136,-119]]){
   tile(-8,-4.16,a,d);tile(4.16,8,a,d);
 }
}
