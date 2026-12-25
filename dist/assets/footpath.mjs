import {bounds,canWalk,groundHeight,distanceTo} from './walk-state.mjs';
import {spots} from './catalog.mjs';
import {walkZ} from './roads.mjs';
import {arrival} from './navigation.mjs';

export const reach=5.1;
export const atStop=(p,id)=>!!p&&!!spots[id-1]&&distanceTo(p,spots[id-1])<reach;

// The objective can change while the feet and the camera stay exactly where they were.
// If a vehicle has since occupied the saved position, nudge to a free patch nearby.
// A save from before positions were recorded resumes at the last completed location.
export function routeOrigin(seq,records,pose,obstacles){
 const base=spots[(records.at(-1)?.id||seq[0])-1];
 if(pose&&['x','z','yaw','pitch'].every(k=>Number.isFinite(pose[k]))){
   const {x,z,yaw,pitch}=pose;
   if(canWalk(x,z,obstacles))return {x,z,yaw,pitch};
   for(let d=.2;d<6;d+=.2)for(let k=0;k<32;k++){
     const a=x+d*Math.cos(k*Math.PI/16),b=z+d*Math.sin(k*Math.PI/16);
     if(canWalk(a,b,obstacles)&&Math.abs(groundHeight(a,b)-groundHeight(x,z))<=.4)return {x:a,z:b,yaw,pitch};
   }
 }
 return arrival(base,obstacles);
}

// A half-metre pedestrian graph. The reverse search runs once per destination.
// Temporary road traffic is handled by the scene, not baked into the route.
const step=.5,W=Math.round((bounds.zMax-bounds.zMin)/step),H=Math.round((bounds.xMax-bounds.xMin)/step),N=W*H;
const cell=(x,z)=>Math.floor((x-bounds.xMin)/step)*W+Math.floor((z-bounds.zMin)/step);
const point=k=>({x:bounds.xMin+(Math.floor(k/W)+.5)*step,z:bounds.zMin+(k%W+.5)*step});
const directions=[1,-1,W,-W,W+1,W-1,1-W,-1-W];
function grid(obstacles){
 const cost=new Uint8Array(N),height=new Float32Array(N);
 cost.fill(1);
 for(const o of obstacles){
   if(o.moving)continue;
   const left=Math.max(0,Math.floor((o.minX-.6-bounds.xMin)/step)),right=Math.min(H-1,Math.floor((o.maxX+.6-bounds.xMin)/step));
   const top=Math.max(0,Math.floor((o.minZ-.6-bounds.zMin)/step)),bottom=Math.min(W-1,Math.floor((o.maxZ+.6-bounds.zMin)/step));
   for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
     const k=i*W+j,{x,z}=point(k);
     const dx=Math.max(o.minX-x,x-o.maxX,0),dz=Math.max(o.minZ-z,z-o.maxZ,0);
     if(dx*dx+dz*dz<.46**2)cost[k]=0;
   }
 }
 for(let k=0;k<N;k++){
   if(!cost[k])continue;
   if(k<W||k>=N-W||k%W===0||k%W===W-1){cost[k]=0;continue}
   const {x,z}=point(k);
   height[k]=groundHeight(x,z);
   // Prefer sidewalk and marked crossings even when a diagonal across the road is shorter.
   if(Math.abs(x)<4.16)cost[k]=walkZ.some(v=>Math.abs(v-z)<.91)?2:24;
   else if(!cost[k-1]||!cost[k+1]||!cost[k-W]||!cost[k+W])cost[k]=2;
 }
 return {cost,height};
}
function closest(p,allowed){
 const from=cell(p.x,p.z);
 if(allowed(from))return from;
 let best=-1,length=Infinity;
 for(let r=1;r<=8;r++){
   for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
     if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;
     const j=from+a*W+b;
     if(!allowed(j))continue;
     const d=distanceTo(point(j),p);
     if(d<length){length=d;best=j}
   }
   if(length<=r*step)break;
 }
 return best;
}
function tree({cost,height},goal){
 const source=closest(goal,k=>!!cost[k]);
 const next=new Int32Array(N).fill(-1),dist=new Float64Array(N).fill(Infinity);
 if(source<0)return next;
 const heap=[],index=new Int32Array(N).fill(-1);
 const set=(i,k)=>{heap[i]=k;index[k]=i};
 function push(k){
   let i=index[k]<0?heap.length:index[k];
   while(i>0){
     const j=(i-1)>>1;
     if(dist[heap[j]]<=dist[k])break;
     set(i,heap[j]);i=j;
   }
   set(i,k);
 }
 function pop(){
   const first=heap[0],end=heap.pop();index[first]=-1;
   if(heap.length){
     let i=0;
     while(2*i+1<heap.length){
       let j=2*i+1;
       if(j+1<heap.length&&dist[heap[j+1]]<dist[heap[j]])j++;
       if(dist[end]<=dist[heap[j]])break;
       set(i,heap[j]);i=j;
     }
     set(i,end);
   }
   return first;
 }
 dist[source]=0;next[source]=source;push(source);
 while(heap.length){
   const i=pop();
   for(let a=0;a<8;a++){
     const j=i+directions[a];
     if(!cost[j]||height[i]-height[j]>.4)continue;
     if(a>3){
       const x=i+(j>i?W:-W),z=i+j-x;
       if(!cost[x]||!cost[z]||height[x]-height[j]>.4||height[z]-height[j]>.4||height[i]-height[x]>.4||height[i]-height[z]>.4)continue;
     }
     const d=dist[i]+(cost[i]+cost[j])*(a>3?1.41421356:1);
     if(d>=dist[j])continue;
     next[j]=i;dist[j]=d;push(j);
   }
 }
 return next;
}
export function makeGuide(obstacles){
 const graph=grid(obstacles);
 let target,next,first,trail;
 return (p,id)=>{
   const goal=spots[id-1];
   if(target!==id){target=id;next=tree(graph,goal);first=null}
   const k=closest(p,i=>next[i]>=0);
   if(first!==k){
     first=k;trail=[];
     for(let i=k;i>=0&&next[i]!==i;i=next[i]){
       const j=next[i];
       if(i===k)trail.push(point(i));
       if(j-i!==next[j]-j)trail.push(point(j));
     }
     trail.push(goal);
   }
   const path=[{x:p.x,z:p.z},...trail];
   let length=0,aim=goal;
   for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i],d=distanceTo(a,b);
     if(length<3.5&&length+d>=3.5){
       const t=(3.5-length)/d;aim={x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z)};
     }
     length+=d;
   }
   return {path,length,angle:Math.atan2(aim.x-p.x,p.z-aim.z)-p.heading};
 };
}
