// All dimensions are local metres. Heading is measured from -Z towards +X.
// Eastbound traffic goes away from Kitay-Gorod. Only transit runs west.
export const east=.59, west=-2.49, parking=3.10, median=-.87;
export const parkingBays=[[-20.2,2],[-33.2,1],[-42.6,3],[-102.5,0]];
export const laneMarks=[-5,-31,-63,-86,-126,-155,-176];
// Long planting beds flank a car-free axis, shared by the scene and both maps.
export const beds=[[12.95,-130.31,5.86,1.94],[13.07,-122.29,5.6,1.76],
 [22.8,-122.24,6.14,1.88],[29.24,-130.45,4.35,1.95],[11.68,-134.68,4.32,1.62]];
export const walkZ=[-15.4,-54.4,-71.1,-117.7,-136.9];
export const crossingZ=[-54.4,-117.7], shelterZ=-99.1;
const startZ=30,endZ=-198,span=startZ-endZ,turnRadius=15;
const eastReturn=65,westReturn=-56;
// The two return streets are behind the outer row of buildings. Each
// vehicle follows one continuous loop, with no reset in the player's sight.
export const asphalt=[
 [-4.16,4.16,endZ,startZ,.008],
 [westReturn-4,eastReturn+4,endZ-turnRadius-4,endZ,.008],
 [westReturn-4,eastReturn+4,startZ,startZ+turnRadius+4,.008],
 [eastReturn-4,eastReturn+4,endZ,startZ,.008],
 [westReturn-4,westReturn+4,endZ,startZ,.008]
];
export const campusLawn=[33.65,44.75,-135.90,-131.14];
export function onRoad(x,z){
 return asphalt.some(([l,r,b,t])=>x>=l&&x<=r&&z>=b&&z<=t);
}

function route(bus){
 const from=bus?endZ:startZ,dir=bus?1:-1,lane=bus?west:east;
 const returnX=bus?westReturn:eastReturn;
 let x=lane,z=from,a=bus?Math.PI:0,length=0;
 const parts=[];
 function pose(p,d){
  const u=p.a+d*p.k;
  const dx=p.k?(Math.cos(p.a)-Math.cos(u))/p.k:d*Math.sin(p.a);
  const dz=p.k?(Math.sin(p.a)-Math.sin(u))/p.k:-d*Math.cos(p.a);
  return {x:p.x+dx,z:p.z+dz,yaw:-u,k:p.k};
 }
 function append(ds,k=0){
  if(ds<=0)throw Error('Invalid segment length');
  const p={x,z,a,k,from:length,to:length+ds};
  parts.push(p);const q=pose(p,ds);
  x=q.x;z=q.z;a=-q.yaw;length+=ds;
 }
 function arc(angle,radius){append(Math.abs(angle)*radius,Math.sign(angle)/radius)}
 function cornerPair(){
   arc(Math.PI/2,turnRadius);
   append(Math.abs(returnX-lane)-2*turnRadius);
   arc(Math.PI/2,turnRadius);
 }
 append(span);
 cornerPair();
 append(span);
 cornerPair();
 if(Math.hypot(x-lane,z-from)>.00001||Math.abs(Math.cos(a)+dir)>1e-6)throw Error('Open road');
 const wrap=d=>d>=0&&d<length?d:((d%length)+length)%length;
 function at(d){
    d=wrap(d);
    let lo=0,hi=parts.length-1;
    while(lo<hi){const j=(lo+hi)>>1;if(parts[j].to<=d)lo=j+1;else hi=j}
    const p=parts[lo];return pose(p,d-p.from);
 }
 const along=z=>(z-from)*dir;
 const crossings=crossingZ.map(along);
 return {length,parts,crossings,wrap,at,along,span,dir,lane};
}
export const carRoad=route(false),busRoad=route(true);
export const busPull=busRoad.along(shelterZ);
export function ahead(v,other){
 return v.path===other.path?v.path.wrap(other.d-v.d):Infinity;
}
