import {parkingBays,parking,east,west,median,walkZ,crossingZ,laneMarks,shelterZ} from './roads.mjs';
import * as THREE from './vendor/three.mjs?v=20261201-realism';

// Street furniture is in metres. Flat detail stays below the walking surface clearance.
export function addStreetSurfaces({scene,box,floor,instance,mat,software=false}) {
  const iron=new THREE.MeshStandardMaterial({color:'#3e4444',roughness:.79,metalness:.26});
  const dark=new THREE.MeshStandardMaterial({color:'#383b3b',roughness:.97});
  const joint=new THREE.MeshStandardMaterial({color:'#85847d',roughness:.97});
  const patch=mat.bitumen.clone();patch.color.set('#dededb');
  const ring=new THREE.RingGeometry(.265,.325,32).rotateX(-Math.PI/2);
  const cover=new THREE.CircleGeometry(.266,32).rotateX(-Math.PI/2);
  for(const [x,z] of [[.15,-23],[-1.35,-75],[1.2,-112],[.15,-163]]) {
    const rim=new THREE.Mesh(ring,joint);rim.position.set(x,.029,z);rim.receiveShadow=true;rim.userData.groundLayer=.029;scene.add(rim);
    const disk=new THREE.Mesh(cover,iron);disk.position.set(x,.032,z);disk.receiveShadow=true;disk.userData.groundLayer=.032;scene.add(disk);
    for(let i=-3;i<=3;i++) {
      const a=i*.063,l=2*Math.sqrt(.238**2-a*a);
      box(x+a,.035,z,.014,.006,l,dark);
      box(x,.035,z+a,l,.006,.014,dark);
    }
  }
  // Kerbstone joints, dark drainage slots and small repair patches break up large repeated planes.
  for(const side of [-1,1]) {
    for(let z=9;z>-181;z-=1.4) {
      if((z<-56&&z>-70)||(z<-119&&z>-136))continue;
      box(side*4.20,.150,z,.19,.008,.013,joint);
    }
    for(const z of [-18,-42,-78,-105,-151,-174]) {
      floor(side*4.0,z,.31,.59,.028,dark);
      for(let j=0;j<7;j++)box(side*4.0,.034,z-.25+j*.083,.29,.010,.030,iron);
    }
  }
  for(const [x,z,w,l] of [[-1.88,-40,1.3,2.4],[.4,-95,1.0,1.65],[-1.9,-153,1.25,2.0]]) {
    floor(x,z,w,l,.026,patch);
    for(const side of [-1,1])box(x+side*w/2,.028,z,.015,.006,l,dark);
  }
  // The narrow edge lane contains the parked cars. Terminate bay lines
  // before the crossings and keep the turn-through lanes unobstructed.
  const faded=new THREE.MeshStandardMaterial({color:'#aaa99f',roughness:1});
  for(const [z] of parkingBays){
    for(const dir of [-1,1]){
      floor(parking-.022,z+dir*2.965,2.053,.075,.026,faded);
      floor(parking-1.005,z+dir*2.562,.077,.809,.026,faded);
    }
    floor(parking-1.005,z,.077,.988,.026,faded);
  }
  // Unbroken divider between the general lane and the contraflow bus
  // lane. Leave space for the five zebras. No transparent paint layers.
  let start=-195;
  for(const z of [...walkZ].reverse().concat(30)){
    const end=z-1.42;
    floor(median,(start+end)/2,.115,end-start,.022,mat.paint);
    start=z+1.42;
  }
  for(const z of crossingZ){
    floor(east,z+2.03,2.79,.235,.023,mat.paint);
    floor(west,z-2.03,3.01,.235,.023,mat.paint);
  }
  const glyph=pts=>new THREE.Shape(pts.map(([x,y])=>new THREE.Vector2(x,y)));
  // Local up points to -Z, hence the arrows and А have opposite orientation.
  const arrow=glyph([[-.089,-1.69],[.089,-1.69],[.089,.57],[.438,.145],[.438,.604],[0,1.69],[-.438,.604],[-.438,.145],[-.089,.57]]);
  const letter=glyph([[-.61,1.47],[-.37,1.47],[-.274,.718],[.274,.718],[.37,1.47],[.61,1.47],[.164,-1.47],[-.164,-1.47]]);
  letter.holes.push(glyph([[-.22,.373],[0,-1.028],[.22,.373]]));
  const symbol=shape=>new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2);
  const a=symbol(arrow),b=symbol(letter);
  function stripe(geo,name,x,z){
    const o=new THREE.Mesh(geo,mat.paint);o.position.set(x,.023,z);
    o.name=name;o.userData.groundLayer=.023;scene.add(o);
  }
  for(const z of laneMarks){
    stripe(b,'А · в центр',west,z);
    if(z!==-31&&z!==-86&&z!==-155)stripe(a,'Из центра',east,z);
  }
  // Yellow edge zigzag beside the stop, facing inbound traffic.
  const yellow=new THREE.MeshStandardMaterial({color:'#e4ae44',roughness:1});
  for(let i=0;i<8;i++){
    const o=floor(-3.59,shelterZ+(i-3.5)*1.58,.116,Math.hypot(.736,1.58),.024,yellow);
    o.rotation.y=(i%2?1:-1)*Math.atan2(.736,1.58);
  }
  // Low-contrast tactile granite at the two signalised crossings.
  const tactile=new THREE.MeshStandardMaterial({color:'#c6be9e',roughness:.88});
  const stud=new THREE.CylinderGeometry(.018,.021,.009,software?6:10);
  for(const z of crossingZ)for(const side of [-1,1]) {
    floor(side*4.63,z,.58,1.44,.156,tactile);
    for(let i=0;i<5;i++)for(let j=0;j<12;j++)instance(stud,tactile,side*(4.39+i*.115),.165,z-.63+j*.115,1,1,1);
  }
}
