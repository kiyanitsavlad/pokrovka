import * as THREE from './vendor/three.mjs?v=20261201-realism';

const TAU = Math.PI * 2;
const species = [
  { height: 6.9, radius: 1.95, stem: .15, crown: .62, colours: ['#33472e','#456137','#607b41','#79944e','#8fa05a'] }, // small-leaved lime
  { height: 7.45, radius: 1.53, stem: .113, crown: .69, colours: ['#3e5735','#566f3c','#6d8c47','#8fa256','#a1ad63'] }, // birch
  { height: 6.2, radius: 2.08, stem: .157, crown: .64, colours: ['#364b35','#425c3b','#5f7543','#7a894b','#8f9a5d'] }, // maple
  { height: 5.35, radius: 1.87, stem: .155, crown: .58, colours: ['#334537','#4c6743','#69854b','#819454','#95a361'] }, // orchard trees
];
function random(seed) {
  let state = seed >>> 0;
  return () => ((state = (Math.imul(state,1664525)+1013904223) >>> 0) / 4294967296);
}
function vector(x,y,z) { return new THREE.Vector3(x,y,z); }
function middle(a,b,k=.5) { return a.clone().lerp(b,k); }
function material(colour, options={}) {
  return new THREE.MeshStandardMaterial({color:colour,roughness:.9,...options});
}
function texture(w,h,paint) {
  const el=document.createElement('canvas'); el.width=w;el.height=h;
  paint(el.getContext('2d'),w,h);
  const map=new THREE.CanvasTexture(el);
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  return map;
}

// Each patch is an original cut-out painting of compound twigs. Several tilted patches
// branch out in depth; along the edge of the crown the sky is visible between leaves.
function paintTwigs(kind, alternate) {
  const shape=species[kind], rng=random(70341+kind*233+alternate*1347);
  return texture(256,256,(ctx,w,h)=>{
    ctx.lineCap='round'; ctx.lineJoin='round';
    const clusters=[];
    function twig(ax,ay,bx,by,wide) {
      ctx.strokeStyle=wide>1.5?'#5b5741':'#586344'; ctx.lineWidth=wide;
      ctx.beginPath();ctx.moveTo(ax,ay);
      ctx.quadraticCurveTo((ax+bx)*.5+(rng()-.5)*10,(ay+by)*.5,bx,by);ctx.stroke();
    }
    const cx=125+(rng()-.5)*16;
    const stalk=(t)=>[cx+Math.sin(t*2.1)*11,(.97-t*.91)*h];
    for(let row=1; row<=10;row++) {
      const t=row/11;
      const [x,y]=stalk(t), previous=stalk(t-.1);
      twig(...previous,x,y,2.9*(1-t)+.6);
      for(const side of [-1,1]) {
        const reach=w*(.09+.29*Math.pow(Math.sin(t*Math.PI),.67))*(.78+rng()*.3);
        const dx=reach*side, dy=-20-t*9-rng()*15;
        twig(x,y,x+dx*.93,y+dy,1.8*(1-t*.58));
        for(let k=1;k<=4;k++) {
          const p=k/4.2;
          const a=x+dx*p+(rng()-.5)*9, b=y+dy*p+(rng()-.5)*9;
          const endX=a+side*(5+rng()*13),endY=b-8-rng()*12;
          twig(a,b,endX,endY,.9);
          clusters.push([endX,endY,side,1]);
          if(k%2) clusters.push([a+side*7,b+3,side,-1]);
        }
      }
    }
    // Draw dark inside leaves first and sunlit tips last to preserve depth within each twig.
    for(let layer=0;layer<3;layer++) for(const [x,y,side,tilt] of clusters) {
      const count=(kind===1?13:10)-layer*2;
      for(let i=0;i<count;i++) {
        const a=rng()*TAU, rr=Math.sqrt(rng());
        const px=x+Math.cos(a)*rr*12+side*layer*1.8,py=y+Math.sin(a)*rr*12-layer*1.75;
        const theta=a*.58+tilt*.63+side*.3;
        const len=kind===1?2.7+rng()*2.3:3.3+rng()*3.45;
        const width=kind===2?len*.77:len*(.39+rng()*.17);
        const ux=Math.cos(theta)*len, uy=Math.sin(theta)*len;
        const vx=-Math.sin(theta)*width, vy=Math.cos(theta)*width;
        const tone=Math.min(4,Math.max(0,layer+Math.floor(rng()*2.75)-(py>183?1:0)));
        ctx.fillStyle=shape.colours[tone];
        ctx.beginPath();ctx.moveTo(px-ux,py-uy);
        ctx.quadraticCurveTo(px+vx,py+vy,px+ux,py+uy);
        ctx.quadraticCurveTo(px-vx,py-vy,px-ux,py-uy);ctx.fill();
      }
    }
  });
}

function barkAlbedo(kind) {
  const rng=random(1081+kind*113);
  const map=texture(128,256,(ctx,w,h)=>{
    const birch=kind===1;
    ctx.fillStyle=birch?'#b3b19b':['#706754','#5a5647','#665d4e','#655b48'][kind];
    ctx.fillRect(0,0,w,h);
    for(let i=0;i<(birch?200:450);i++) {
      const x=rng()*w,y=rng()*h;
      const len=birch?3+rng()*18:5+rng()*37;
      ctx.strokeStyle=birch?(rng()<.6?'#53554c99':'#e2e0c8bb'):(rng()<.58?'#312e284c':'#b0a38166');
      ctx.lineWidth=.7+rng()*1.35;ctx.beginPath();ctx.moveTo(x,y);
      if(birch){ctx.quadraticCurveTo(x+len*.4,y+1.2,x+len,y-1);}
      else {ctx.bezierCurveTo(x+1.3,y+len*.28,x-1.2,y+len*.63,x+.5,y+len);}
      ctx.stroke();
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.userData.tile=kind===1?'birch':'bark';
  return map;
}

// A single indexed mesh contains all the tapered branches of one species/variant.
function branching(kind,variant,low) {
  const shape=species[kind], rng=random(9974+kind*83+variant*317);
  const verts=[],indices=[],uv=[],clusters=[];
  const {height:h,radius:r,stem}=shape;
  function sweep(points,radii,n) {
    const start=verts.length/3;
    let length=0;
    for(let k=0;k<points.length;k++) {
      const p=points[k]; if(k)length+=points[k-1].distanceTo(p);
      const direction=points[Math.min(k+1,points.length-1)].clone().sub(points[Math.max(0,k-1)]).normalize();
      const axis=vector(0,0,1);
      if(Math.abs(direction.z)>.92) axis.set(1,0,0);
      const u=axis.cross(direction).normalize(), v=direction.clone().cross(u).normalize();
      for(let j=0;j<=n;j++){
        const a=j/n*TAU, rad=radii[k]*(1+.08*Math.cos(a*3+variant));
        const q=p.clone().addScaledVector(u,Math.cos(a)*rad).addScaledVector(v,Math.sin(a)*rad);
        verts.push(q.x,q.y,q.z);uv.push(j/n,length*.7);
        if(k<points.length-1&&j<n){const i=start+k*(n+1)+j;indices.push(i,i+1,i+n+1,i+1,i+n+2,i+n+1);}
      }
    }
  }
  const bend=(rng()-.5)*.47;
  const spine=[vector(0,0,0),vector(.023,h*.15,-.03),vector(bend*.44,h*.38,.065),
    vector(bend,h*.60,-.005),vector(bend+.025,h*.78,.16),vector(bend+.09,h*.94,.15)];
  sweep(spine,[stem*1.4,stem,stem*.91,stem*.60,stem*.34,.019],low?6:9);
  const branches=low?7:10;
  for(let j=0;j<branches;j++){
    const t=j/(branches-1),a=variant*1.36+j*2.399+(rng()-.5)*.4;
    const start=middle(spine[2],spine[4],t*.90);
    const rad=r*(.69+.36*Math.sin(t*Math.PI))*(.88+.16*rng());
    const y=h*(shape.crown-.18+t*.40)+(rng()-.5)*.25;
    const tip=vector(Math.cos(a)*rad,y+.63,Math.sin(a)*rad);
    const mid=middle(start,tip,.53);mid.y-=.18;
    sweep([start,mid,tip],[stem*(.49-t*.23),stem*(.26-t*.12),.014],low?4:6);
    const split=middle(mid,tip,.27);
    const fork=vector(Math.cos(a+.45)*rad*.97,y+.89,Math.sin(a+.45)*rad*.97);
    sweep([split,fork],[.033,.009],low?3:4);
    const width=r*(.84+.13*rng())*(.93-t*.14), length=h*(.28+rng()*.043);
    clusters.push({p:middle(tip,fork).multiply(new THREE.Vector3(.91,1,.91)),a:a+rng()*.65,
      tilt:(rng()-.5)*.4, width,height:length,alt:j%2});
  }
  clusters.push({p:vector(bend,h*.89,.13),a:variant+1.5,tilt:.08,width:r*1.04,height:h*.26,alt:1});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  return {g,clusters};
}

// Tilt the edges back so that bouquets have a curved surface and tolerate grazing views.
const bouquet=(()=>{
  const geometry=new THREE.PlaneGeometry(1,1,2,2),p=geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,.13-.51*x*x-.23*y*y);}
  geometry.computeVertexNormals();return geometry;
})();
function leafMaterial(kind,alternate,sharedWind) {
  const map=paintTwigs(kind,alternate);map.userData.foliageCutout=true;
  const m=material(0xffffff,{map,side:THREE.DoubleSide,alphaTest:.32,alphaToCoverage:true,roughness:.98});
  m.userData.foliage=true;
  m.onBeforeCompile=shader=>{
    shader.uniforms.uLeafTime=sharedWind;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uLeafTime;');
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 base=instanceMatrix[3].xyz;
        float flutter=sin(base.x*.54+base.z*.27+uLeafTime*1.16+uv.y*.9);
        transformed.x += flutter*(uv.y*.012+.0035);
        transformed.z += (sin(base.z*.43+uLeafTime*.79)*.013 + flutter*.006)*uv.y;
      #endif`);
  };
  m.customProgramCacheKey=()=> 'twig-breeze-v1'; return m;
}

function displayMap(width,height,draw) {
  const map=texture(width,height,draw);map.userData.lettering=true;return material('#ffffff',{map,roughness:.84});
}
function discMap() {
  return displayMap(256,256,(c,w)=>{
    c.fillStyle='#968e7e';c.fillRect(0,0,w,w);
    const cx=w/2;
    c.fillStyle='#715b43';c.beginPath();c.arc(cx,cx,118,0,TAU);c.fill();
    const rng=random(1323);
    for(let i=0;i<1100;i++){c.fillStyle=rng()>.5?'#373a2b80':'#a1916e77';c.fillRect(7+rng()*243,7+rng()*243,1+rng()*3,2);}
    c.strokeStyle='#444a42';c.lineWidth=8;
    for(const r of [39,58,81,108,119]){c.beginPath();c.arc(cx,cx,r,0,TAU);c.stroke();}
    c.lineWidth=4.4;
    for(let j=0;j<36;j++){
      const a=TAU*j/36;c.beginPath();c.moveTo(cx+39*Math.cos(a),cx+39*Math.sin(a));
      c.lineTo(cx+119*Math.cos(a),cx+119*Math.sin(a));c.stroke();
    }
  });
}
function plaqueAlbedo() {
  return displayMap(384,512,(c,w,h)=>{
    const wash=c.createLinearGradient(0,0,w,h);wash.addColorStop(0,'#544b3d');wash.addColorStop(.48,'#5b5141');wash.addColorStop(1,'#393b34');
    c.fillStyle=wash;c.fillRect(0,0,w,h);c.strokeStyle='#a89572';c.lineWidth=4;c.strokeRect(14,14,w-28,h-28);
    const line='#c9b28c';c.strokeStyle=line;c.lineWidth=4;c.lineJoin='round';c.lineCap='round';
    // Incised silhouette of the lost multi-tiered church, drawn for the game.
    function bulb(x,y,size){c.beginPath();c.moveTo(x-size,y);c.bezierCurveTo(x-1.3*size,y-size*.7,x-size*.48,y-size*.82,x,y-size*1.5);c.bezierCurveTo(x+size*.3,y-size*.78,x+1.3*size,y-size*.7,x+size,y);c.closePath();c.stroke();
      c.beginPath();c.moveTo(x,y-size*1.45);c.lineTo(x,y-size*2.26);c.moveTo(x-size*.30,y-size*1.92);c.lineTo(x+size*.30,y-size*1.92);c.stroke();}
    for(const [x,y,s] of [[115,178,11],[161,145,11],[200,120,14],[244,148,11],[273,178,10]]){
      bulb(x,y,s);c.strokeRect(x-s*.7,y+2,s*1.4,25);c.beginPath();c.moveTo(x-s-7,y+28);c.lineTo(x+s+7,y+28);c.stroke();}
    c.strokeRect(135,202,129,45);c.strokeRect(106,251,179,16);c.strokeRect(114,269,161,33);
    for(let i=0;i<7;i++){const x=122+i*21;c.beginPath();c.moveTo(x,294);c.lineTo(x,281);c.quadraticCurveTo(x+5,272,x+10,281);c.lineTo(x+10,294);c.stroke();}
    c.fillStyle='#ddccaa';c.textAlign='center';c.font='bold 24px Georgia';c.fillText('ЗДЕСЬ СТОЯЛ ХРАМ',w/2,357);
    c.font='21px Georgia';c.fillText('УСПЕНИЯ ПРЕСВЯТОЙ',w/2,398);c.fillText('БОГОРОДИЦЫ НА ПОКРОВКЕ',w/2,431,w-40);
    c.font='19px Georgia';c.fillText('1696 — 1936',w/2,475);
  });
}

// Keep this formula alongside garden() when changing the dimensions of the stair flight.
export function formalGardenHeight(x,z) {
  if(x<23||x>46||z< -89||z> -66) return 0;
  if(x>=27) return .66;
  if(z< -76||z> -71||x<23.82) return 0;
  return Math.min(5,1+Math.floor((x-23.82)/.60))*.11;
}

export function createGardenArt(ctx) {
  const {scene,box,instance,solid,floor,mat,shade,groundHeight,roofBlock,wallSign,lamp}=ctx;
  const low=Boolean(ctx.fewerDetails||ctx.low||ctx.software);
  const wind={value:0}; const trunks=new Map();
  const leaves=species.map((s,i)=>[leafMaterial(i,0,wind),leafMaterial(i,1,wind)]);
  const bark=species.map((s,i)=>material(i===1?'#f3f0dd':'#e0dbca',{map:barkAlbedo(i)}));
  const iron=material('#334242',{roughness:.62,metalness:.3}), ash=material('#6c6556');
  const granite=material('#aaa8a0'), black=material('#424744'), blackTrim=material('#454b48');
  const basalt=material('#3e413e',{roughness:.67,metalness:.11});
  const timber=['#866445','#987551','#9f7e5e'].map(c=>material(c,{map:mat.wood?.map??null}));
  const bronze=material('#4c5749',{metalness:.43,roughness:.61});
  const bronzeLight=material('#6c705c',{metalness:.42,roughness:.60});
  const disc=discMap(), plaque=plaqueAlbedo();
  const net=new THREE.PlaneGeometry(1,1), ring=new THREE.TorusGeometry(.5,.060,5,16);
  const trunkPipe=new THREE.CylinderGeometry(.45,.50,1,low?7:10), smooth=new THREE.SphereGeometry(1,low?9:14,low?6:9);
  const cylinder=new THREE.CylinderGeometry(.5,.5,1,low?16:28);
  const cone=new THREE.ConeGeometry(.5,1,8);
  const shrubs=Array.from({length:3},(_,i)=>leaves[(i+2)%4][0]);
  const bedStone=material('#b2a494'),light=material('#dfd7c2'), clay=material('#a7775c');
  const half=Math.PI/2;
  const board=(x,y,z,w,h,face,angle=0)=>instance(net,face,x,y,z,w,h,1,0,angle);
  const sphere=(m,x,y,z,rx,ry,rz,ax=0,ay=0,az=0)=>instance(smooth,m,x,y,z,rx,ry,rz,ax,ay,az);
  function beam(a,b,diameter,m,width=diameter) {
    const d=b.clone().sub(a),len=d.length(), mid=middle(a,b);
    if(len<.001)return;
    const rot=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(vector(0,1,0),d.divideScalar(len)));
    instance(trunkPipe,m,mid.x,mid.y,mid.z,diameter,len,width,rot.x,rot.y,rot.z);
  }
  function solidMesh(positions,indices,m,uv) {
    if(!positions.length)return;
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    if(uv)geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    if(indices)geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
    const mesh=new THREE.Mesh(geo,m);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }
  function tree(x,z,scale=1,y=groundHeight(x,z),accent=0) {
    const garden=x>26&&x<47&&z> -89&&z< -66;
    const seed=Math.abs(Math.round(x*991+z*401));
    const kind=garden?([0,2,3,1,3,0][(accent+seed)%6]):([0,0,1,2,0,2][(accent+seed)%6]);
    const variant=seed%3;const key=kind*3+variant;
    if(!trunks.has(key))trunks.set(key,branching(kind,variant,low));
    const {g,clusters}=trunks.get(key);const heading=(seed%47)*.136;
    const cos=Math.cos(heading),sin=Math.sin(heading);
    instance(g,bark[kind],x,y,z,scale,scale,scale,0,heading);
    for(const [index,c] of clusters.entries()) {
      const px=x+scale*(c.p.x*cos+c.p.z*sin),py=y+scale*c.p.y,pz=z+scale*(-c.p.x*sin+c.p.z*cos);
      const yaw=c.a+heading;
      instance(bouquet,leaves[kind][c.alt],px,py,pz,c.width*scale,c.height*scale,scale,-.22+c.tilt,yaw,.13*Math.sin(index));
      // Crossed at branch level; crown volumes can be seen from all directions and from below.
      instance(bouquet,leaves[kind][1-c.alt],px,py+.04*scale,pz,c.width*.96*scale,c.height*.91*scale,scale,.32+c.tilt,yaw+1.52,-.14*Math.sin(index+.1));
    }
    if(Math.abs(x)>4.4&&Math.abs(x)<7.25&&y>=.12) {
      const w=Math.max(.83,1.27*scale);
      floor(x,z,w,w,y+.008,disc);
    }
    if(shade)floor(x+.18*scale,z+.28*scale,3.85*scale,4.0*scale,y+.012,shade);
    solid(x,z,Math.max(.26,2.2*species[kind].stem*scale),Math.max(.26,2.2*species[kind].stem*scale));
  }
  function shrub(x,y,z,size,kind=0) {
    const rng=random(Math.abs(Math.floor(x*878+z*363))+kind);
    const n=low?3:5;
    for(let i=0;i<n;i++) {
      const a=i*2.399+rng()*.66,r=(.08+.19*rng())*size;
      const xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;
      instance(bouquet,shrubs[kind%3],xx,y+size*.39,zz,size*(.62+rng()*.15),size*(.69+rng()*.10),size,.14+rng()*.4,a,rng()*.35-.17);
      if(i<2)beam(vector(x,y-.007,z),vector(xx,y+size*.31,zz),.018,ash);
    }
  }
  function bench(x,y,z,alongZ=false) {
    // Local +Z points out from the seat. A bench on the south sidewalk
    // faces -X. Keep the opposite side and garden seats facing +X.
    const angle=alongZ===-1?-half:alongZ?half:0;
    const plankCentre=.478, plankThickness=.076;
    function local(u,v){return [x+u*Math.cos(angle)+v*Math.sin(angle),z-u*Math.sin(angle)+v*Math.cos(angle)];}
    const leg=(u,v,h)=>{const [xx,zz]=local(u,v);return vector(xx,y+h,zz);};
    for(const u of [-.70,.70]) {
      beam(leg(u,-.27,.017),leg(u,-.16,.44),.069,iron);
      beam(leg(u,.27,.017),leg(u,.16,.44),.069,iron);
      beam(leg(u,-.19,.41),leg(u,-.33,.91),.051,iron);
      beam(leg(u,-.18,.43),leg(u,.20,.43),.062,iron);
      for(const v of [-.27,.27]) {const [xx,zz]=local(u,v);box(xx,y+.023,zz,.14,.04,.10,iron,0,angle);}
    }
    for(let j=0;j<4;j++) {
      const [xx,zz]=local(0,-.195+.13*j);
      box(xx,y+plankCentre,zz,1.98,plankThickness,.105,timber[j%3],0,angle);
    }
    for(let j=0;j<3;j++) {
      const [xx,zz]=local(0,-.236-j*.029);
      box(xx,y+.630+j*.112,zz,2.00,.087,.058,timber[(j+1)%3],0,angle);
    }
    for(const u of [-.78,.78]) {
      beam(leg(u,.15,.48),leg(u,.13,.66),.036,iron);
      beam(leg(u,.13,.66),leg(u,-.22,.69),.043,iron);
    }
    solid(x,z,alongZ?.56:2.02,alongZ?2.02:.56);
    const [seatX,seatZ]=local(-.30,.02);
    return {x:seatX,y:y+plankCentre+plankThickness/2,z:seatZ,yaw:angle+Math.PI};
  }
  function planter(x,z,hue=0) {
    const y=groundHeight(x,z);box(x,y+.19,z,.65,.36,1.38,basalt);
    box(x,y+.37,z,.69,.071,1.43,blackTrim);box(x,y+.414,z,.60,.022,1.33,mat.dirt);
    for(let i=0;i<3;i++)shrub(x+(i%2?.055:-.055),y+.415,z+(i-1)*.41,.59+.06*((hue+i)%3),(hue+i)%3);
    solid(x,z,.69,1.43);
  }
  // The memorial is on the surviving clergy-house facade. Keep the pavement in front of it open.
  function memorial() {
    const x=-8.14, z=-84.66;
    box(x+.092,1.83,z,.11,.94,.71,bronze);
    board(x+.154,1.83,z,.615,.841,plaque,half);
    for(const y of [1.47,2.19])for(const edge of [-.27,.27])
      sphere(bronzeLight,x+.174,y,z+edge,.017,.019,.019);
  }
  function garden() {
    const base=.66;
    box(36.5,.32,-77.5,19,.64,23,mat.edge);
    floor(36.5,-77.5,19,23,base,mat.pavers,3.3);
    floor(23.14,-73.5,1.36,4.97,.01,mat.terracotta,2.4);
    for(let step=0;step<5;step++) {
      const x=23.82+step*.60, w=step===4?.78:.6, h=.11*(step+1);
      box(x+w*.5,h*.5,-73.5,w,h,5,mat.stone);
      floor(x+w*.5,-73.5,w-.014,4.97,h+.004,mat.terracotta,2.6);
      box(x+.022,h-.019,-73.5,.044,.035,4.99,light);
    }
    for(const z of [-76.08,-70.92]) {
      for(let j=0;j<5;j++) {
        const x=23.19+j*.80,h=.60+j*.108;
        box(x,h*.5,z,.8,h,.35,mat.shell); box(x,h+.035,z,.82,.07,.43,light);
      }
      solid(24.79,z,4,.36);
      for(const x of [22.96,26.77]) {
        box(x,.64,z,.46,1.28,.46,mat.shell);box(x,1.32,z,.57,.10,.55,light);
      }
      beam(vector(23.04,.94,z),vector(26.77,1.55,z),.048,iron);
    }
    function ironFence(x,a,b) {
      const n=Math.ceil((b-a)/.32);
      box(x,base+.15,(a+b)/2,.19,.3,b-a,mat.edge);
      for(const h of [.45,1.31]) box(x,base+h,(a+b)/2,.055,.058,b-a,iron);
      for(let j=0;j<=n;j++){
        const z=a+(b-a)*j/n;
        box(x,base+.86,z,.039,.99,.039,iron);
        if(!(j%2))instance(cone,iron,x,base+1.4,z,.083,.155,.083);
      }
      solid(x,(a+b)/2,.18,b-a);
    }
    ironFence(27.08,-89,-76.04);ironFence(27.08,-70.97,-66);
    ironFence(45.97,-89,-66);
    for(const z of [-76.065,-70.95]) {
      box(26.98,1.49,z,.47,1.65,.48,mat.shell);
      box(26.98,2.36,z,.58,.13,.61,light);
      sphere(granite,26.98,2.51,z,.13,.13,.13);
    }
    wallSign('МОРОЗОВСКИЙ САД',26.725,1.79,-76.065,.41,.25,-half,'dark');
    // Enclose the planting with continuous edgings and retain the cross paths to the mission.
    const beds=[[34,-83,9.9,7.2],[39.2,-68.5,10.5,3.9],[42.9,-78,4.9,11.4]];
    beds.forEach(([x,z,w,h],k)=>{
      floor(x,z,w,h,.692,mat.lawn,3.3);
      for(const s of [-1,1]){
        box(x+s*w*.5,.703,z,.098,.082,h+.06,bedStone);
        box(x,.704,z+s*h*.5,w,.08,.092,bedStone);
      }
      const n=low?5:8;
      for(let i=0;i<n;i++){
        const t=(i+.5)/n;
        const xx=x+(t-.5)*(w-.45), zz=z+(k%2?1:-1)*(h*.5-.46);
        shrub(xx,.70,zz,.65+Math.sin(i*1.54)*.091,(i+k)%3);
      }
    });
    for(const [i,[x,z,s]] of [[30.3,-84.1,1.12],[34,-82.6,.90],[37.3,-85.7,1.18],[37.4,-69.1,.92],[42.2,-68,1.03],[43.2,-77.1,1.15],[43.7,-81.6,.85],[29.1,-68.8,.91]].entries())
      tree(x,z,s,.69,i);
    bench(39.1,base,-76.9,true);
    const occupiedSeat=bench(33,base,-78.77);
    lamp(36.6,-73.9,3.15);lamp(29.4,-77.5,3.23);
    // A tall wall behind the garden screens the yard at the border.
    box(46.27,1.47,-77.5,.42,2.94,22.95,mat.brick);
    box(46.27,2.98,-77.5,.54,.11,22.98,mat.stone);
    for(let j=0;j<9;j++)shrub(45.67,base,-87.7+j*2.53,1.06+(j%3)*.27,j%3);
    return occupiedSeat;
  }
  function amphitheaterDetails(bowl,rings) {
    const x=bowl.x,z=bowl.z, base=rings[0].height;
    // The exposed fragment sits against pigmented concrete. Its irregular upper edge remains visible.
    box(x,-.59,z-4.03,16.13,2.05,.43,basalt);
    box(x,.477,z-4.03,16.22,.08,.50,blackTrim);
    solid(x,z-4.03,16.15,.43);
    const rng=random(51132);
    const limestone=['#cec6aa','#c0baa3','#d1c6aa','#b7ad95','#bebba9'].map(c=>material(c));
    const rockBatches=limestone.map(()=>({positions:[],indices:[]}));
    const sizes=[.82,.46,.68,.94,.53,.74,.57,.96,.62,.8,.69,.51];
    for(let j=0;j<6;j++) {
      const start=x-4.85+.19*j,end=x+4.63-.36*j;
      let xx=start;
      for(let n=0;xx<end-.10;n++) {
        const w=Math.min(end-xx,sizes[(n+j*3)%sizes.length]*(.83+.30*rng()));
        const h=.21+.026*rng(),y=base+.10+j*.20;
        const zz=z-3.23+(.5-rng())*.20;
        const pos=[],idx=[];const lut=[[0,0],[1,0],[1,1],[0,1]];
        for(let layer=0;layer<2;layer++)for(const [u,v] of lut){
          pos.push(xx+u*w+(.5-rng())*.052, y+(layer-.5)*h+(.5-rng())*.060,zz+(v-.5)*(.55+rng()*.22));
        }
        idx.push(4,6,5,4,7,6);
        for(let face=0;face<4;face++){const b=(face+1)%4;idx.push(face,b+4,b,face,face+4,b+4);}
        const batch=rockBatches[(n+j)%limestone.length],offset=batch.positions.length/3;
        batch.positions.push(...pos);batch.indices.push(...idx.map(index=>index+offset));
        xx+=w+.013;
      }
    }
    rockBatches.forEach((batch,index)=>solidMesh(batch.positions,batch.indices,limestone[index]));
    solid(x-.12,z-3.23,9.4,.76);
    // Timber strips follow the curve. A central aisle and the eastern ramp stay clear.
    for(let level=1;level<rings.length-1;level++) {
      const {height,outer}=rings[level];
      for(const [a,b] of [[.52,1.28],[1.88,2.65]]) {
        for(let line=0;line<3;line++) {
          const rad=outer-.23-line*.111;
          const n=Math.ceil((b-a)*rad/.82);
          for(let i=0;i<n;i++){
            const mid=a+(i+.5)*(b-a)/n,len=2*rad*Math.sin((b-a)/(2*n))-.012;
            box(x+rad*Math.cos(mid),height+.033,z+rad*Math.sin(mid),.096,.066,len,timber[(i+line)%3],0,-mid);
          }
        }
      }
    }
    wallSign('СТЕНА БЕЛОГО ГОРОДА',x+2.1,.11,z-3.80,2.08,.25,0,'dark');
  }
  function boulevard() {
    // A small promenade on the planted island; maintain clearance between the kerb and seating.
    floor(-24.5,-133.4,12.1,1.36,.021,mat.pathStone,3.1);
    for(const x of [-28.8,-20.2]) {
      bench(x,.018,-135.42);
      planter(x+1.57,-135.40,1);
    }
    for(const x of [-28.7,-26.4,-24.1,-21.8])shrub(x,.03,-132.05,.70,0);
    // Sand and timber elements in a sheltered side courtyard, outside the historical garden.
    floor(41.4,-27.6,5.8,5.1,.037,mat.gravel,2.7);
    for(const d of [-1,1]){
      box(41.4+d*2.9,.073,-27.6,.11,.14,5.2,timber[1]);
      box(41.4,.071,-27.6+d*2.55,5.84,.14,.11,timber[2]);
    }
    for(const s of [-1,1]) {
      for(const foot of [-1,1])
        beam(vector(41.4+s*1.03,.027,-27.6+foot*.67),vector(41.4+s*1.03,2.03,-27.6),.098,timber[1]);
      solid(41.4+s*1.03,-27.6,.16,1.42);
    }
    beam(vector(40.31,2.03,-27.6),vector(42.49,2.03,-27.6),.11,timber[0]);
    for(const s of [-1,1])
      beam(vector(41.4+s*.26,1.99,-27.60),vector(41.4+s*.26,.55,-27.60),.024,iron);
    box(41.4,.51,-27.6,.67,.075,.29,timber[1]);
  }
  return {tree,shrub,bench,planter,memorial,garden,amphitheaterDetails,boulevard,update(time){wind.value=time;}};
}
