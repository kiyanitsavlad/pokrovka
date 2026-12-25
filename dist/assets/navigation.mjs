import {paving} from './court-plan.mjs';
import {beds,walkZ,asphalt,campusLawn,east,west,median,laneMarks} from './roads.mjs';
import {canWalk,groundHeight} from './walk-state.mjs';
import {spots} from './catalog.mjs';

// World metres. The top of both maps is -X, and Pokrovka runs to the right (-Z).
const pixels=3.72;
export const project=({x,z})=>[410-(z+83)*pixels,180+(x-6)*pixels];
export const bearing=direction=>Math.atan2(direction.x,-direction.z);
export function arrival(s,obstacles,pose){
  const valid=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&canWalk(x,z,obstacles);
  if(pose?.id===s.id&&valid(pose.x,pose.z)&&Number.isFinite(pose.yaw)&&Number.isFinite(pose.pitch))
    return {x:pose.x,z:pose.z,yaw:pose.yaw,pitch:pose.pitch};
  const x=s.x+s.dx,z=s.z+s.dz;
  function face(a,b){
    return {x:a,z:b,yaw:Math.atan2(a-s.x,b-s.z),pitch:(s.pitch??.128)+Math.atan2(groundHeight(x,z)-groundHeight(a,b),Math.max(3,Math.hypot(a-s.x,b-s.z)))};
  }
  if(valid(x,z))return face(x,z);
  // A vehicle can occupy a saved waypoint. Search locally before widening to the whole stop.
  for(let i=1;i<=29;i++)for(let j=0;j<48;j++){
    const a=x+.28*i*Math.cos(j*Math.PI/24),b=z+.28*i*Math.sin(j*Math.PI/24);
    const d=Math.hypot(a-s.x,b-s.z);
    if(d>2.3&&d<5&&valid(a,b))return face(a,b);
  }
  return face(s.x,s.z);
}
function disk(c,x,y,r,color,border,width=1){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
}
let base,blocks;
function background(obstacles){
  if(base&&blocks===obstacles)return base;
  blocks=obstacles;
  const cv=base=document.createElement('canvas');cv.width=1640;cv.height=720;
  const c=cv.getContext('2d');c.scale(2,2);
  c.fillStyle='#13273a';c.fillRect(0,0,820,360);
  c.lineCap=c.lineJoin='round';
  function rect(x0,x1,z0,z1,color,r=2){
    let [a,b]=project({x:x0,z:z1});c.fillStyle=color;c.beginPath();c.roundRect(a,b,(z1-z0)*pixels,(x1-x0)*pixels,r);c.fill();
  }
  function street(x,z,u,v,width,color){
    c.strokeStyle=color;c.lineWidth=pixels*width;c.beginPath();c.moveTo(...project({x,z}));c.lineTo(...project({x:u,z:v}));c.stroke();
  }
  for(const [x,z,u,v,width] of [[0,19,0,-185,15.9],[-37,-63,49,-63,14],[-37,-127.6,49,-127.6,17],[20,-63,20,-28,5],[19,-73,29,-73,5],[14,-128,24,-155,7],[15,-70,15,-58,6],[9,-110,10,-127,6]])street(x,z,u,v,width,'#32465b');
  for(const [x0,x1,z0,z1] of asphalt.slice(0,1))rect(x0,x1,Math.max(-185,z0),Math.min(19,z1),'#51677a',0);
  for(const [x,z,w,d,k] of paving){
    const color={warm:'#364757',path:'#5c7285',grass:'#23574e',brick:'#70534d',court:'#296765'}[k];
    rect(x-w/2,x+w/2,z-d/2,z+d/2,color,1);
  }
  rect(27,46,-89,-66,'#215b50');rect(20,28,-39,-27,'#26594e');rect(-33,-17,-136,-130,'#23554b');rect(...campusLawn,'#23554b');
  rect(4.16,33.65,-136,-119,'#42566b',0);
  street(5.3,-126,32,-126,2.4,'#687d89');
  for(const [x,z,w,h] of beds)rect(x-w/2,x+w/2,z-h/2,z+h/2,'#268075',2.4);
  for(let r=9;r>4;r--)disk(c,...project({x:24,z:-155}),pixels*r,'#344e5b','#578083',1);
  for(const b of obstacles||[]){
    if(b.court){
      if(b.court==='Дерево')disk(c,...project({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2}),3.6,'#408976');
      else if(b.court==='Цветник'||Math.max(b.maxX-b.minX,b.maxZ-b.minZ)>2.25)rect(b.minX,b.maxX,b.minZ,b.maxZ,b.court==='Цветник'?'#30826c':'#192e42',.58);
    }else if(!b.circle&&!b.obb&&b.maxZ-b.minZ>2.3&&b.maxX-b.minX>2.3){
      rect(b.minX,b.maxX,b.minZ,b.maxZ,'#30445a');rect(b.minX+.32,b.maxX-.32,b.minZ+.32,b.maxZ-.32,'#22364b');
    }
  }
  rect(-4.16,median,-184,17,'#415e77',0);
  street(median,17,median,-184,.24,'#c7dce697');
  for(const z of laneMarks){
    for(const dir of [-1,1])street(east+dir*.68,z+.48,east,z-.58,.31,'#dee7edc9');
    c.save();c.fillStyle='#b4d7ed';c.font='bold 8px Arial';c.textAlign='center';c.textBaseline='middle';
    c.fillText('А',...project({x:west,z}));c.restore();
  }
  for(let z of walkZ)for(let x=-3.4;x<4;x+=1.15)rect(x,x+.56,z-.96,z+.96,'#7990a1',0);
  return cv;
}
function arrow(c,x,y,p,r,reach,mark){
  c.save();c.translate(x,y);c.rotate(p.heading);
  const a=p.halfFov,gradient=c.createRadialGradient(0,0,0,0,0,reach);
  gradient.addColorStop(0,'#76ffe6c9');gradient.addColorStop(1,'#5ffddf0c');
  c.beginPath();c.moveTo(0,0);c.arc(0,0,reach,-a,a);c.closePath();c.fillStyle=gradient;c.fill();
  c.strokeStyle='#9bffef70';c.lineWidth=.85;c.stroke();
  if(mark){c.restore();mark();c.save();c.translate(x,y);c.rotate(p.heading)}
  c.scale(r,r);c.beginPath();c.moveTo(1,0);c.lineTo(-.78,.71);c.lineTo(-.48,0);c.lineTo(-.78,-.71);c.closePath();
  c.strokeStyle='#082237';c.lineJoin='round';c.lineWidth=.49;c.stroke();c.fillStyle='#51fbd5';c.fill();c.strokeStyle='#d2fff3';c.lineWidth=.105;c.stroke();c.restore();
}
function routeLine(c,path,dx=0,dy=0){
  if(!path?.length)return;
  c.save();c.translate(dx,dy);c.beginPath();c.lineJoin='round';c.lineCap='round';
  for(const [i,p] of path.entries())c[i?'lineTo':'moveTo'](...project(p));
  c.strokeStyle='#122a3a';c.lineWidth=5;c.stroke();
  c.strokeStyle='#ffcb6b';c.lineWidth=2.8;c.stroke();c.restore();
}
export function navDisplay(canvas,p,id,obstacles,path){
  const c=canvas.getContext('2d'),[u,v]=project(p),cx=120,cy=90;
  c.setTransform(2,0,0,2,0,0);c.fillStyle='#0a1b2b';c.fillRect(0,0,240,180);
  c.drawImage(background(obstacles),cx-u,cy-v,820,360);
  routeLine(c,path,cx-u,cy-v);
  let goal;
  for(const s of spots){
    let [x,y]=project(s);x-=u;y-=v;
    if(s.id!==id){disk(c,cx+x,cy+y,3.8,'#ddeaf4','#142a3e',1.8);continue}
    const k=Math.max(1,Math.abs(x)/107,Math.abs(y)/77),a=cx+x/k,b=cy+y/k;
    if(!path&&Math.hypot(x,y)>30){
      c.save();c.setLineDash([3,5]);c.strokeStyle='#ffcf79cd';c.lineWidth=1.6;
      c.beginPath();c.moveTo(cx,cy);c.lineTo(a,b);c.stroke();c.restore();
    }
    if(!path||k===1)goal=()=>{disk(c,a,b,6.1,'#ffb84e','#0f263c',1.8);disk(c,a,b,2.4,'#653c19')};
  }
  arrow(c,cx,cy,p,9,65,goal);
  c.fillStyle='#0a1b2bcc';c.fillRect(6,151,84,22);c.fillStyle='#e2ecf6';c.font='bold 12px sans-serif';c.fillText('10 м',54,166);
  c.beginPath();c.moveTo(12,159);c.lineTo(12,164);c.lineTo(12+pixels*10,164);c.lineTo(12+pixels*10,159);c.lineWidth=1.5;c.strokeStyle='#e2ecf6';c.stroke();
}
// Preserve the anchor when a number would cover the viewer. Only the button moves.
export function labelPositions(p){
 const anchors=spots.map(project),pins=anchors.map(q=>q.slice());
 if(!p)return pins;
 const [x,y]=project(p);
 for(let i=0;i<anchors.length;i++){
   const [u,v]=anchors[i];if(Math.hypot(u-x,v-y)>=34)continue;
   const a=Math.atan2(v-y,u-x);
   let best=Infinity;
   for(let j=0;j<36;j++){
     const angle=a+Math.PI*j/18;
     const X=x+39*Math.cos(angle),Y=y+39*Math.sin(angle);
     if(X<20||X>800||Y<20||Y>340)continue;
     if(pins.some(([tx,ty],k)=>k!==i&&Math.hypot(X-tx,Y-ty)<41))continue;
     const score=Math.hypot(X-u,Y-v)+(Math.abs(Y-158)<22?22:0);
     if(score<best){best=score;pins[i]=[X,Y]}
   }
 }
 return pins;
}
export function atlasDisplay(canvas,p,obstacles,pins,path){
  const c=canvas.getContext('2d');c.drawImage(background(obstacles),0,0);
  c.scale(2,2);c.fillStyle='#e3edf6';c.font='bold 12px sans-serif';c.textAlign='center';
  for(let [name,z] of [['М А Р О С Е Й К А',-24],['П О К Р О В К А',-93]])c.fillText(name,...project({x:1.1,z}));
  routeLine(c,path);
  if(p){
    for(let i=0;i<spots.length;i++){
      const [x,y]=project(spots[i]),[u,v]=pins[i];if(x===u&&y===v)continue;
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle='#ffcf70';c.lineWidth=2;c.stroke();
      disk(c,x,y,3,'#ffce67');
    }
    arrow(c,...project(p),p,10,53);
  }
}
