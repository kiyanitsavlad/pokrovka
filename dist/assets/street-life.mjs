import {citizenBuilder} from './citizens.mjs';
import * as THREE from './vendor/three.mjs?v=20261201-realism';

// Dimensions are local metres. Both vehicles and pedestrians face -Z in model space.
import {carRoad,busRoad,busPull,ahead,crossingZ as crossings,shelterZ} from './roads.mjs';
const asphaltY=.008;
const paint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.11});
const enamel=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.36});
const colours=new Map(), geometryCache=new Map();
const black='#283039', silver='#b8c2c5', rubber='#292d31';
const formats=[
  {name:'Седан',length:4.46,height:1.47,cabin:[1.22,.49,-.61,-1.35],paint:'#718787'},
  {name:'Хетчбэк',length:3.96,height:1.52,cabin:[1.57,1.16,-.46,-1.22],paint:'#a9564b'},
  {name:'Универсал',length:4.68,height:1.57,cabin:[1.85,1.46,-.52,-1.34],paint:'#4f6d89'},
  {name:'Такси',length:4.52,height:1.48,cabin:[1.26,.59,-.57,-1.32],paint:'#daaa3b'},
  {name:'Кроссовер',length:4.43,height:1.68,cabin:[1.62,1.19,-.48,-1.33],paint:'#b1aea7'},
];
const blend=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function unit(p) { const k=1/(Math.hypot(...p)||1); return p.map(v=>v*k); }
function colorValue(hex) {
  if(!colours.has(hex)) colours.set(hex,new THREE.Color(hex));
  return colours.get(hex);
}

// Bake panel joins rather than emit one WebGL object per primitive. Lofts retain the folds in the coachwork.
class Model {
  constructor() { this.positions=[]; this.normals=[]; this.colors=[]; }
  tri(a,b,c,hex,aim,normals) {
    let n=cross(sub(b,a),sub(c,a));
    if(dot(n,n)<1e-12) return;
    if(aim && dot(n,aim)<0) { [b,c]=[c,b]; if(normals) normals=[normals[0],normals[2],normals[1]]; n=n.map(x=>-x); }
    n=unit(n); const color=colorValue(hex);
    for(const [i,p] of [a,b,c].entries()) {
      this.positions.push(...p); this.normals.push(...(normals?.[i]??n)); this.colors.push(color.r,color.g,color.b);
    }
  }
  quad(a,b,c,d,hex,aim) { this.tri(a,b,c,hex,aim); this.tri(a,c,d,hex,aim); }
  box(x,y,z,w,h,l,hex) {
    const a=w/2,b=h/2,c=l/2;
    const p=[[-a,-b,-c],[a,-b,-c],[a,b,-c],[-a,b,-c],[-a,-b,c],[a,-b,c],[a,b,c],[-a,b,c]].map(v=>[v[0]+x,v[1]+y,v[2]+z]);
    for(const [i,j,k,n] of [[3,2,1,0],[4,5,6,7],[0,4,7,3],[1,2,6,5],[2,3,7,6],[0,1,5,4]]) this.quad(p[i],p[j],p[k],p[n],hex);
  }
  rod(a,b,ra,rb,hex,slices=7,caps=true) {
    const axis=unit(sub(b,a)), u=unit(cross(axis,Math.abs(axis[1])<.85?[0,1,0]:[0,0,1])), v=cross(axis,u);
    const first=[],last=[],normals=[];
    for(let i=0;i<slices;i++) {
      const t=Math.PI*2*i/slices,n=u.map((x,j)=>x*Math.cos(t)+v[j]*Math.sin(t));
      normals.push(n); first.push(a.map((x,j)=>x+n[j]*ra)); last.push(b.map((x,j)=>x+n[j]*rb));
    }
    for(let i=0;i<slices;i++) {
      const j=(i+1)%slices,ni=normals[i],nj=normals[j];
      this.tri(first[i],first[j],last[j],hex,ni,[ni,nj,nj]); this.tri(first[i],last[j],last[i],hex,ni,[ni,nj,ni]);
      if(caps) { this.tri(a,first[j],first[i],hex,axis.map(x=>-x)); this.tri(b,last[i],last[j],hex,axis); }
    }
  }
  oval(x,y,z,rx,ry,rz,hex,slices=8,stacks=5) {
    const point=(i,j)=>{const t=Math.PI*i/stacks,a=Math.PI*2*j/slices;return [x+rx*Math.sin(t)*Math.cos(a),y+ry*Math.cos(t),z+rz*Math.sin(t)*Math.sin(a)];};
    const normal=p=>unit([(p[0]-x)/rx**2,(p[1]-y)/ry**2,(p[2]-z)/rz**2]);
    for(let i=0;i<stacks;i++) for(let j=0;j<slices;j++) {
      const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
      const na=normal(a),nb=normal(b),nc=normal(c),nd=normal(d);
      if(i>0) this.tri(a,b,d,hex,nb,[na,nb,nd]);
      if(i<stacks-1) this.tri(b,c,d,hex,nb,[nb,nc,nd]);
    }
  }
  shell(rings,hex) {
    const sides=16;
    const verts=rings.map(([z,w,y0,y1])=>{
      const r=Math.min(.14,(y1-y0)*.24,w*.17),row=[];
      for(const [cx,cy,angle] of [[-w+r,y0+r,Math.PI],[w-r,y0+r,1.5*Math.PI],[w-r,y1-r,0],[-w+r,y1-r,.5*Math.PI]])
        for(let i=0;i<4;i++){const a=angle+i*Math.PI/6;row.push([cx+r*Math.cos(a),cy+r*Math.sin(a),z]);}
      return row;
    });
    for(let k=0;k<verts.length-1;k++)for(let i=0;i<sides;i++){
      const j=(i+1)%sides,r=verts[k],q=verts[k+1],n=[(r[i][0]+r[j][0])/2,(r[i][1]+r[j][1]-rings[k][2]-rings[k][3])/2,0];
      this.quad(r[i],q[i],q[j],r[j],hex,n);
    }
    for(const [k,d] of [[0,-1],[verts.length-1,1]]){
      const row=verts[k],o=[0,(rings[k][2]+rings[k][3])/2,rings[k][0]];
      for(let i=0;i<sides;i++)this.tri(o,row[i],row[(i+1)%sides],hex,[0,0,d]);
    }
  }

  build(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.normals,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    g.computeBoundingBox();g.computeBoundingSphere();return g;
  }
}
function mesh(g,material,name) {
  const m=new THREE.Mesh(g,material);m.name=name;m.castShadow=true;m.receiveShadow=true;return m;
}
function cached(key,compose) {
  if(!geometryCache.has(key)){const model=new Model();compose(model);geometryCache.set(key,model.build());}
  return geometryCache.get(key);
}
function wheel(b,s,z,axle,r,detail) {
  const n=detail?32:20,x=s*axle,y=r+.01;
  const at=(xx,rr,a)=>[xx,y+rr*Math.cos(a),z+rr*Math.sin(a)];
  const profile=[[x-s*.103,r*.85],[x-s*.072,r],[x+s*.068,r],[x+s*.106,r*.83],[x+s*.108,r*.60],[x+s*.109,r*.47]];
  const shades=['#34393b',rubber,'#313739','#343a3c',silver];
  for(let k=0;k<profile.length-1;k++) for(let i=0;i<n;i++) {
    const a=i*Math.PI*2/n,c=(i+1)*Math.PI*2/n,[u,r1]=profile[k],[v,r2]=profile[k+1];
    b.quad(at(u,r1,a),at(u,r1,c),at(v,r2,c),at(v,r2,a),shades[k],k>=3?[s,0,0]:[0,Math.cos((a+c)/2),Math.sin((a+c)/2)]);
  }
  // Closed inside of the tyre, visible under the chassis.
  const inside=x-s*.103;
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,c=2*Math.PI*(i+1)/n;
    b.tri([inside,y,z],at(inside,r*.85,a),at(inside,r*.85,c),rubber,[-s,0,0]);
  }
  const face=x+s*.109;
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,c=(i+1)*2*Math.PI/n;
    b.tri([face,y,z],at(face,r*.47,a),at(face,r*.47,c),'#536064',[s,0,0]);
  }
  if(detail)for(let i=0;i<6;i++) {
    const a=i*2*Math.PI/6,f=face+s*.003;
    b.quad(at(f,.04,a-.48),at(f,r*.48,a-.21),at(f,r*.48,a+.13),at(f,.04,a+.48),silver,[s,0,0]);
  }
}
function carModel(variant,detail) {
  return cached('car'+variant+detail,b=>{
    const f=formats[variant],h=f.length/2,roof=f.height,w=variant===4?.92:.88,hood=variant===4?.9:.8;
    b.shell([[-h,.67,.39,hood-.11],[-h+.18,w*.89,.32,hood+.015],[-h+.53,w*.99,.31,hood+.072],[-1,w,.31,hood+.09],[.65,w,.32,hood+.075],[h-.28,w*.95,.34,hood+.05],[h,w*.79,.42,hood-.01]],f.paint);
    const [rear,rearTop,frontTop,front]=f.cabin,rb=hood+.055,tw=w*.75,bw=w*.925;
    const base=[[-bw,rb,front],[bw,rb,front],[bw,rb,rear],[-bw,rb,rear]];
    const top=[[-tw,roof-.046,frontTop],[tw,roof-.046,frontTop],[tw,roof-.047,rearTop],[-tw,roof-.047,rearTop]];
    b.quad(base[0],base[1],top[1],top[0],'#718e9a',[0,1,-1]);b.quad(base[2],base[3],top[3],top[2],'#38515f',[0,.3,1]);
    b.quad(...top,f.paint,[0,1,0]);
    for(const s of [-1,1]) {
      const a=s<0?0:1,c=s<0?3:2;
      b.quad(base[a],top[a],top[c],base[c],s<0?'#526f7f':'#3c5664',[s,0,0]);
      const point=(u,t)=>[s*(blend(bw,tw,t)+.009),blend(rb,roof-.046,t),blend(blend(front,rear,u),blend(frontTop,rearTop,u),t)];
      const panel=(u,v,p,q,hex)=>b.quad(point(u,p),point(v,p),point(v,q),point(u,q),hex,[s,.1,0]);
      panel(0,.045,0,1,f.paint);panel(.945,1,0,1,f.paint);panel(.452,.497,.01,.99,black);panel(.016,.975,.017,.054,silver);
      if(variant===2||variant===4)panel(.79,.824,0,1,black);
      // A stamped shoulder under each wheel arch and door handle closes the gap to the tapered sill.
      b.box(s*(w-.036),hood-.07,-.07,.116,.034,.142,silver);
      b.box(s*(w-.036),hood-.07,.97,.116,.034,.143,silver);
      b.box(s*(w-.026),.38,.08,.096,.065,Math.min(2.65,h*1.22),black);
      b.rod([s*(bw-.068),rb+.14,front+.23],[s*(w+.08),rb+.13,front+.28],.027,.037,black,5);
      b.oval(s*(w+.101),rb+.143,front+.29,.088,.065,.118,f.paint,detail?8:5,3);
      // Recesses overlap the solid end sections. Illuminated lenses are flush to the trim.
      b.box(s*.508,hood-.17,-h+.006,.307,.106,.064,black);
      b.box(s*.508,hood-.17,-h-.022,.269,.070,.020,'#eeebcd');
      b.box(s*.525,hood-.14,h+.004,.277,.145,.05,'#641e25');
      b.box(s*.525,hood-.135,h+.028,.24,.093,.01,'#c74338');
      b.box(s*.525,hood-.148,h+.031,.22,.022,.008,'#f8ae82');
      // Curved wheel-arch lip outlines the stamped body panel above each tyre.
      for(const z of [-h*.59,h*.59]) {
        const r=(variant===4?.346:.311)+.065,cy=(variant===4?.346:.311)+.01;
        for(let i=0;i<16;i++) {
          const a=Math.PI*.10+i*Math.PI*.80/16, q=a+Math.PI*.80/16;
          const A=[s*(w+.014),cy+Math.sin(a)*r,z+Math.cos(a)*r],B=[s*(w+.014),cy+Math.sin(q)*r,z+Math.cos(q)*r];
          const inset=v=>[s*(w-.159),v[1]-.023,v[2]];
          b.quad(A,inset(A),inset(B),B,variant===4?black:f.paint,[0,1,0]);
          b.rod(A,B,.026,.026,variant===4?black:f.paint,5);
        }
      }
      if(detail){
        b.rod([s*(w+.006),.43,.16],[s*(w+.006),hood-.075,.20],.009,.009,'#414f50',4,false);
        b.rod([s*bw,rb,front],[s*tw,roof-.046,frontTop],.027,.023,f.paint,6);
        b.rod([s*tw,roof-.046,frontTop],[s*tw,roof-.047,rearTop],.022,.027,f.paint,6);
      }
    }
    for(const s of [-1,1]){
      b.box(0,.55,s*(h+.009),.43,.107,.032,'#d8d9cc');
    }
    b.box(0,.443,-h+.025,1.23,.089,.092,black);
    b.box(0,hood-.164,-h-.004,.731,.076,.044,black);
    b.box(0,.452,h+.001,1.19,.079,.062,black);
    b.box(0,.295,0,1.49,.145,f.length-.55,'#25272a');
    if(variant===3){
      b.shell([[-.19,.18,roof-.056,roof+.05],[-.12,.187,roof-.055,roof+.114],[.14,.16,roof-.056,roof+.10],[.19,.15,roof-.056,roof+.038]],'#edbb51');
      for(let i=0;i<4;i++)for(const s of [-1,1])b.box(s*(w+.004),hood-.053,-.65+i*.12,.032,.042,.063,'#393e3e');
    }
    if(variant===2||variant===4)for(const s of [-1,1]){
      const x=s*tw*.83;
      for(const z of [frontTop+.11,rearTop-.12])b.box(x,roof-.022,z,.058,.081,.12,black);
      b.rod([x,roof+.008,frontTop+.08],[x,roof+.008,rearTop-.09],.022,.023,silver,6);
    }
  });
}

function busModel(detail) {
  return cached('electricbus'+detail,b=>{
    const w=1.16, half=5.16, blue='#0879bc', belt='#182a36', window='#3f5b69', accent='#c9e6ef';
    b.shell([[-half,.97,.42,2.68],[-half+.23,w*.97,.31,2.85],[-half+.55,w,.30,2.92],[half-.42,w,.31,2.91],[half-.13,w*.97,.38,2.82],[half,w*.86,.48,2.70]],blue);
    b.shell([[-3.41,.73,2.89,3.04],[-2.92,.83,2.90,3.18],[1.9,.82,2.90,3.18],[2.42,.74,2.89,3.04]],'#acb8b9');
    b.shell([[2.61,.75,2.90,3.02],[2.82,.77,2.90,3.09],[3.83,.76,2.90,3.08],[4.03,.67,2.89,3.01]],'#6c8490');
    // The dark front fascia follows the bowed corners below a pale roof lip.
    b.quad([-.88,.99,-half-.012],[.88,.99,-half-.012],[.95,2.54,-half+.005],[-.95,2.54,-half+.005],belt,[0,.04,-1]);
    b.quad([-.81,1.14,-half-.021],[.81,1.14,-half-.021],[.88,2.17,-half-.013],[-.88,2.17,-half-.013],'#627f8a',[0,.04,-1]);
    b.quad([-.82,2.20,-half-.022],[.82,2.20,-half-.022],[.86,2.47,-half-.020],[-.86,2.47,-half-.020],'#222e30',[0,0,-1]);
    const letters=['10001 11110','11011 00001','10101 00110','10001 00001','10001 11110'];
    const pitch=.046;
    letters.forEach((row,j)=>[...row].forEach((bit,i)=>{
      if(bit==='1') {const x=(i-5)*pitch,y=2.42-j*.038,z=-half-.025;
        b.quad([x-.016,y-.012,z],[x+.016,y-.012,z],[x+.016,y+.012,z],[x-.016,y+.012,z],'#f5c16b',[0,0,-1]);}
    }));
    for(const s of [-1,1]) {
      const face=s*(w+.004), side=(u,v,h,t,hex,offset=0)=>b.quad([face+s*offset,h,u],[face+s*offset,h,v],[face+s*offset,t,v],[face+s*offset,t,u],hex,[s,0,0]);
      side(-4.68,4.69,1.03,2.66,belt);
      for(let i=0;i<7;i++) {
        const z0=-4.60+i*1.32, z1=z0+1.255;
        const serviceDoor=s===1 && (i===0||i===3||i===6);
        if(serviceDoor) {
          side(z0,z1,.40,2.56,'#2a3a41',.011);
          for(const k of [0,1]) {
            const lo=z0+.045+k*.608;
            side(lo,lo+.53,.65,2.34,'#546d78',.017);
            side(lo+.052,lo+.458,.71,1.00,'#476579',.021);
          }
          side(z0+.06,z1-.06,.425,.452,'#d2c378',.017);
        } else {
          side(z0,z1,1.12,2.49,i%3===0?'#647e88':window,.006);
          side(z0+.03,z1-.03,2.04,2.065,belt,.011);
          side(z0+.06,z0+.105,2.07,2.48,'#9aa6a3',.012);
          side(z0,z1,1.062,1.086,accent,.012);
        }
      }
      // Original sweep, following the lower body, with continuous joints around the rear wheel.
      const stripeZ=[-4.66,-3.62,-2.3,-1.05,.42,1.65,3.03,4.63], stripeY=[.65,.62,.52,.51,.57,.75,.85,.85];
      for(let j=0;j<stripeZ.length-1;j++){
        const u=stripeZ[j],v=stripeZ[j+1],lo=stripeY[j],hi=stripeY[j+1],x=face+s*.009;
        b.quad([x,lo,u],[x,hi,v],[x,hi+.055,v],[x,lo+.055,u],accent,[s,0,0]);
      }
      for(const z of [-3.03,3.00])for(let i=0;i<18;i++) {
        const a=i*Math.PI/18,q=(i+1)*Math.PI/18,r=.49;
        b.rod([s*(w+.012),.442+Math.sin(a)*r,z+Math.cos(a)*r],[s*(w+.012),.442+Math.sin(q)*r,z+Math.cos(q)*r],.025,.025,belt,5);
      }
      b.rod([s*1.00,2.58,-4.70],[s*1.37,2.56,-4.96],.029,.028,black,6);
      b.box(s*1.37,2.414,-4.96,.092,.28,.177,black);
      b.box(s*.716,.761,-half-.015,.328,.118,.044,'#192a35');
      b.rod([s*.58,.78,-half-.041],[s*.86,.78,-half-.041],.022,.022,'#f1f3df',8);
      b.rod([s*.86,.78,-half-.041],[s*.86,.705,-half-.041],.021,.021,'#f1f3df',8);
      b.box(s*.822,.94,half+.010,.16,.71,.049,belt);
      for(let j=0;j<3;j++)b.rod([s*.822,1.18-j*.21,half+.031],[s*.822,1.18-j*.21,half+.047],.064,.064,['#dc4e42','#e6af47','#dbded8'][j],16);
    }
    b.quad([-.75,1.49,half+.011],[.75,1.49,half+.011],[.82,2.50,half+.012],[-.82,2.50,half+.012],window,[0,0,1]);
    for(let j=0;j<5;j++) b.box(-.43,.72+j*.067,half+.011,.68,.028,.021,'#3b5869');
    b.box(.01,.59,-half-.014,.52,.117,.038,'#d8dccb');
    if(detail){
      b.rod([-.62,1.19,-half-.034],[.10,1.40,-half-.034],.016,.012,black,5);
      b.rod([.05,1.18,-half-.035],[.65,1.42,-half-.035],.015,.011,black,5);
      for(let j=0;j<6;j++) b.box(0,3.098,2.90+j*.15,1.14,.025,.055,'#66818a');
    }
  });
}

const vehicleGlassMaps=new Map();
function reflectiveGlass(title='',aspect=2) {
  const key=title+aspect;
  if(vehicleGlassMaps.has(key))return vehicleGlassMaps.get(key);
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024/aspect);
  const c=canvas.getContext('2d');c.scale(1,canvas.height/512);const g=c.createLinearGradient(0,0,180,512);
  g.addColorStop(0,'#697f8a');g.addColorStop(.42,'#354e5c');g.addColorStop(.75,'#263944');g.addColorStop(1,'#172a33');
  c.fillStyle=g;c.fillRect(0,0,1024,512);
  // Reflected opposite façades and trees, subtle enough to retain the dark window band.
  for(let i=0;i<11;i++) {
    const x=i*102-35,y=78+Math.sin(i*1.7)*44;
    c.fillStyle=i%2?'rgba(181,183,163,.16)':'rgba(172,192,193,.14)';
    c.beginPath();c.moveTo(x,y);c.lineTo(x+89,y-23);c.lineTo(x+102,410);c.lineTo(x+8,439);c.closePath();c.fill();
    c.fillStyle='rgba(18,35,44,.20)';for(let j=0;j<4;j++)for(let k=0;k<3;k++)c.fillRect(x+18+k*23,y+24+j*67,11,30);
  }
  c.fillStyle='rgba(196,216,218,.08)';c.beginPath();c.moveTo(0,18);c.lineTo(1024,0);c.lineTo(1024,43);c.lineTo(0,131);c.fill();
  c.setTransform(1,0,0,1,0,0);
  if(title){c.font=`500 ${Math.round(Math.min(canvas.height*.60,1024/(title.length*.56)))}px Arial, sans-serif`;c.fillStyle='#f0f3f4';c.textAlign='center';c.textBaseline='middle';c.fillText(title,512,canvas.height*.55,985);}
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  map.userData.lettering=true;
  const m=new THREE.MeshStandardMaterial({map,roughness:.20,metalness:.27,envMapIntensity:.85});vehicleGlassMaps.set(key,m);return m;
}
const labelMaterials=new Map();
function transportLabel(title,subtitle='',bg='#172d39',color='#f6fafb',width=1024,height=160) {
  const key=[title,subtitle,bg,color,width,height].join('|');
  if(labelMaterials.has(key))return labelMaterials.get(key);
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
  ctx.fillStyle=color;ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.font=`600 ${Math.round(height*(subtitle?.45:.60))}px Arial, sans-serif`;
  ctx.fillText(title,width/2,height*(subtitle?.38:.51),width*.94);
  if(subtitle){ctx.font=`${Math.round(height*.18)}px Arial, sans-serif`;ctx.fillText(subtitle,width/2,height*.80,width*.94);}
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;map.userData.lettering=true;
  const m=new THREE.MeshStandardMaterial({map,roughness:.45,metalness:.08});labelMaterials.set(key,m);return m;
}
// A single soft footprint per actor follows translation and yaw in both renderers.
const shadowMaterials=new Map();
function addContact(root,width,length,level,person=false){
  if(!shadowMaterials.has(person)){
    const c=document.createElement('canvas');c.width=128;c.height=256;
    const g=c.getContext('2d'),im=g.createImageData(128,256);
    for(let i=0;i<128*256;i++){
      const u=Math.abs((i%128+.5)/64-1),v=Math.abs(((i>>7)+.5)/128-1);
      const q=person?Math.hypot(u,v):(u**5+v**6)**.2;
      const t=Math.max(0,Math.min(1,(1-q)/(person?.78:.38)));
      im.data.set([7,10,19,(person?158:224)*t*t*(3-2*t)],i*4);
    }
    g.putImageData(im,0,0);
    const map=new THREE.CanvasTexture(c);map.userData.shade=true;map.userData.contact=true;
    map.colorSpace=THREE.SRGBColorSpace;
    shadowMaterials.set(person,new THREE.MeshBasicMaterial({map,transparent:true,opacity:.83,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  }
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(width,length).rotateX(-Math.PI/2),shadowMaterials.get(person));
  shadow.name='Контактная тень';shadow.position.y=level;shadow.renderOrder=1;root.add(shadow);
}
function addVehicleDetails(root,bus,variant,detail) {
  const f=formats[variant],h=bus?5.16:f.length/2,w=bus?1.16:variant===4?.92:.88;
  const r=bus?.432:variant===4?.346:.311, axle=bus?w-.055:w-.075;
  const wheels=[];
  root.userData.vehicle={bus,variant,h,w,r};
  addContact(root,2*w+.71,2*h+.84,.034);
  for(const z of bus?[-3.03,3.00]:[-h*.59,h*.59])for(const side of [-1,1]){
    const geo=cached(`rolling-wheel-${bus}-${variant}-${side}-${detail}`,b=>{
      wheel(b,side,0,0,r,detail);
    });
    // Centre geometry at the axle so rotation cannot move the contact patch sideways.
    const centered=geo.clone().translate(0,-r-.01,0);
    const roll=mesh(centered,enamel,'Колесо');
    const steering=new THREE.Group();steering.position.set(side*axle,r-.002,z);steering.add(roll);root.add(steering);
    wheels.push({roll,steering,front:z<0,r});
  }
  const panel=(name,material,width,height,x,y,z,yaw=0)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(width,height),material);m.position.set(x,y,z);m.rotation.y=yaw;m.name=name;root.add(m);return m;
  };
  const glass=reflectiveGlass();
  if(bus) {
    // White lettering on the dark window band matches the Moscow electric bus references.
    panel('Это электробус · левый борт',reflectiveGlass('Это электробус.',5.61),7.8,1.39,-1.187,1.77,.12,-Math.PI/2);
    panel('Это электробус · заднее стекло',reflectiveGlass('Это электробус.',1.52),1.47,.97,0,1.98,h+.027);
    const route=transportLabel('м3  СЕРЕБРЯНЫЙ БОР','','#142128','#ffc66b',1024,128);
    const display=panel('Маршрут м3',route,1.61,.255,0,2.34,-h-.038,Math.PI);
    display.material.emissive=new THREE.Color('#ffffff');display.material.emissiveMap=display.material.map;display.material.emissiveIntensity=.30;
    panel('Маршрут сбоку',route,1.57,.22,1.188,2.32,-3.96,Math.PI/2);
    for(const side of [-1,1])panel('Бортовой номер',transportLabel('430325','','#0879bc','#ffffff',512,128),.63,.18,side*1.188,.88,3.98,side*Math.PI/2);
    panel('Номер электробуса',transportLabel('А 325 УН 799','','#e9dfb9','#26303b',512,128),.48,.105,0,.59,-h-.037,Math.PI);
    panel('Лобовое стекло',glass,1.57,.94,0,1.65,-h-.026,Math.PI);
    for(const side of [-1,1]){
      panel('Электрический привод',transportLabel('Питается от батареи на крыше','','#0879bc','#e8f3fa',1024,128),2.13,.19,side*1.19,.79,.05,side*Math.PI/2);
    }
    // Glazing reflections: individual bays remain visible on the door side.
    for(let i=0;i<7;i++)if(![0,3,6].includes(i))panel('Стекло электробуса',glass,1.10,1.20,1.181,1.78,-4.68+i*1.332+.61,Math.PI/2);
  }else {
    const [rear,rearTop,frontTop,front]=f.cabin, roof=f.height,w0=w*.925,wt=w*.75,rb=(variant===4?.9:.8)+.055;
    const g=new Model();g.quad([-w0,rb,front-.008],[w0,rb,front-.008],[wt,roof-.046,frontTop-.008],[-wt,roof-.046,frontTop-.008],'#ffffff',[0,1,-1]);
    const frontGeo=g.build(),frontUV=[];for(let i=0;i<frontGeo.attributes.position.count;i++){const a=frontGeo.attributes.position,t=(a.getY(i)-rb)/(roof-.046-rb);frontUV.push((a.getX(i)/blend(w0,wt,t)+1)/2,t);}frontGeo.setAttribute('uv',new THREE.Float32BufferAttribute(frontUV,2));root.add(mesh(frontGeo,glass,'Лобовое стекло'));
    for(const side of [-1,1]){
      const model=new Model(),point=(u,t)=>[side*(blend(w0,wt,t)+.012),blend(rb,roof-.046,t),blend(blend(front,rear,u),blend(frontTop,rearTop,u),t)];
      for(const [a,b] of [[.06,.44],[.51,.92]])model.quad(point(a,.10),point(b,.10),point(b,.93),point(a,.93),'#ffffff',[side,0,0]);
      const geom=model.build(),count=geom.attributes.position.count;
      const uv=[];for(let i=0;i<count;i++){const a=geom.attributes.position,t=(a.getY(i)-rb)/(roof-.046-rb);uv.push((a.getZ(i)-blend(front,frontTop,t))/(blend(rear,rearTop,t)-blend(front,frontTop,t)),t);}
      geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));root.add(mesh(geom,glass,'Боковые стёкла'));
    }
    const license=transportLabel(['М 214 ОК 777','К 673 АМ 799','Е 482 КТ 177','В 516 ТА 799','А 324 РЕ 777'][variant],'','#eee9d9','#202b32',512,128);
    panel('Номер автомобиля',license,.40,.093,0,.55,-h-.030,Math.PI);
    panel('Задний номер',license,.40,.093,0,.55,h+.030);
    if(variant===3)for(const side of [-1,1])panel('Такси',transportLabel('ТАКСИ','','#daaa3b','#27313a',512,128),.44,.105,side*(w+.019),.61,-.23,side*Math.PI/2);
  }
  return wheels;
}

const seatedHipHeight=.739;
const personModel=citizenBuilder({cached,mesh});

export function createStreetLife({scene,solid,groundHeight,obstacles,low=false,software=false,courts=false}) {
  const detail=!low&&!software, vehicles=[],signals=[];
  const red=new THREE.MeshStandardMaterial({color:'#e65043',emissive:'#ed4138',emissiveIntensity:1});
  const amber=new THREE.MeshStandardMaterial({color:'#f5bb45',emissive:'#eea53e',emissiveIntensity:1});
  const green=new THREE.MeshStandardMaterial({color:'#5ece99',emissive:'#77db98',emissiveIntensity:.8});
  const lampGeo=new THREE.CircleGeometry(.097,12), nightLights=[];
  let populated=false;
  function addMesh(g,material,name,x,y,z,angle=0) {
    const m=mesh(g,material,name);m.position.set(x,y,z);m.rotation.y=angle;scene.add(m);return m;
  }
  function signal(x,z,yaw) {
    const y=groundHeight(x,z);
    addMesh(cached('signal',b=>{
      b.rod([0,0,0],[0,2.94,0],.062,.046,'#545c5f',7);
      b.box(0,2.91,0,.347,.85,.19,'#273234');
      for(let i=0;i<3;i++) {
        const h=3.16-i*.25;
        b.rod([0,h,-.104],[0,h,-.127],.105,.097,'#354045',10);
        b.box(0,h+.107,-.142,.221,.033,.122,'#2b3739');
      }
    }),paint,'Светофор',x,y,z,yaw);
    const bulbs=[red,amber,green].map((mat,i)=>{
      const offset=-.132;
      const m=addMesh(lampGeo,mat,'Сигнал',x+Math.sin(yaw)*offset,y+3.16-i*.25,z+Math.cos(yaw)*offset,yaw+Math.PI);
      m.userData.streetActor=true;return m;
    });signals.push(bulbs);solid(x,z,.16,.16);
  }
  function crossingSign(x,z,yaw) {
    const g=cached('crossing-sign',b=>{
      b.rod([0,0,0],[0,2.71,0],.039,.039,'#8e9694',7);
      b.box(0,2.43,0,.57,.57,.055,'#becb4b');
      b.box(0,2.43,-.036,.45,.45,.023,'#376e9b');
      b.tri([-.198,2.262,-.053],[0,2.634,-.053],[.198,2.262,-.053],'#e6e6d8',[0,0,-1]);
      b.oval(0,2.51,-.058,.026,.03,.009,black,6,3);
      const limb=(x1,y1,x2,y2)=>b.rod([x1,y1,-.060],[x2,y2,-.060],.011,.012,black,5);
      limb(0,2.477,-.021,2.39);limb(-.021,2.39,-.077,2.31);limb(-.021,2.39,.062,2.31);limb(-.006,2.461,.057,2.418);
    });
    addMesh(g,paint,'Пешеходный переход',x,groundHeight(x,z),z,yaw);solid(x,z,.10,.10);
  }
  // The right lane continues out of the centre. The left arrow and the
  // bus silhouette show the permitted opposing movement at street level.
  function laneSigns(){
    const cv=document.createElement('canvas');cv.width=cv.height=256;
    const c=cv.getContext('2d');c.fillStyle='#2060a2';c.fillRect(0,0,256,256);
    c.fillStyle=c.strokeStyle='#f6fbf7';c.lineWidth=7;
    c.beginPath();c.roundRect(6,6,244,244,12);c.stroke();
    c.fillRect(124,23,6,210);c.fillRect(179,86,20,129);
    function head(x,y,dir){
      c.beginPath();c.moveTo(x,y);c.lineTo(x-37,y+dir*68);
      c.lineTo(x,y+dir*54);c.lineTo(x+37,y+dir*68);c.closePath();c.fill();
    }
    head(189,35,1);head(66,227,-1);c.fillRect(56,143,20,36);
    c.beginPath();c.roundRect(30,34,72,92,11);c.fill();
    for(const i of [36,82])c.fillRect(i,121,14,12);
    c.fillStyle='#2060a2';c.fillRect(37,54,58,43);c.fillRect(48,41,36,6);
    for(const i of [43,89]){c.beginPath();c.arc(i,111,6,0,Math.PI*2);c.fill()}
    const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    const material=new THREE.MeshStandardMaterial({map,roughness:.65});
    const board=new THREE.PlaneGeometry(.795,.795);
    const frame=cached('contra-flow',b=>{
      b.rod([0,0,0],[0,2.77,0],.047,.037,'#686d6e',10);
      b.box(0,2.72,.059,.812,.812,.053,'#828889');
      for(const h of [2.47,2.97])b.box(0,h,.024,.665,.044,.035,'#5e6464');
    });
    for(const z of [6.8,-73.88,-140.04]){
      const x=4.62,y=groundHeight(x,z);
      addMesh(frame,paint,'Опора знака',x,y,z);
      addMesh(board,material,'Встречная полоса общественного транспорта',x,y+2.72,z+.09);
      solid(x,z,.13,.13);
    }
  }
  function shelter() {
    const x=-5.92,z=shelterZ,y=groundHeight(x,z);
    const g=cached('bus-shelter',b=>{
      for(const u of [-1.84,0,1.84])b.rod([-.63,0,u],[-.63,2.39,u],.049,.044,'#4c595c',6);
      b.box(-.64,1.22,0,.045,.085,3.82,silver);b.box(-.64,.30,0,.045,.066,3.82,silver);
      b.box(0,2.43,0,1.78,.096,4.09,'#49595c');b.box(0,2.482,0,1.72,.025,3.98,'#bfc6c5');
      for(const v of [-1,1]) {b.box(-.26,.245,v,.095,.45,.13,black);b.box(-.41,.58,v,.055,.41,.09,black);}
      for(let j=0;j<4;j++)b.box(-.38+j*.082,.49,0,.076,.048,2.69,'#92795c');
      b.box(-.43,.74,0,.058,.145,2.65,'#a48967');
      b.box(-.59,1.55,1.2,.09,.78,.52,'#e6e2d1');
      for(let i=0;i<7;i++)b.box(-.537,1.80-i*.08,1.19,.018,.021,.32-i%3*.045,'#546977');
      b.box(.71,2.35,1.68,.041,.19,.09,black);b.box(.71,2.12,1.68,.06,.39,.43,'#307fac');b.box(.749,2.11,1.68,.018,.171,.244,'#e6eadd');
    });
    addMesh(g,paint,'Павильон остановки',x,y,z);solid(x-.26,z,.53,2.70);solid(x-.64,z,.1,3.84);
  }
  function parkedCar(x,z,k) {
    const variant=((k%formats.length)+formats.length)%formats.length;
    const root=addMesh(carModel(variant,true),enamel,formats[variant].name,x,asphaltY,z);
    addVehicleDetails(root,false,variant,true);
    solid(x,z,1.87,formats[variant].length);
  }
  let wash;
  function headlightWash(root,halfLength){
    if(!wash){
      const c=document.createElement('canvas');c.width=128;c.height=192;
      const ctx=c.getContext('2d'),im=ctx.createImageData(128,192);
      for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
        const f=j/192,a=Math.abs(i/64-1);
        const t=(a-.39)/(.14+.46*(1-f));
        const alpha=Math.pow(1-Math.abs(2*f-1)**2,.9)*Math.exp(-t*t)*Math.max(0,Math.min(1,(1-a)*5));
        im.data.set([255,222,144,Math.round(148*alpha)],(j*128+i)*4);
      }
      ctx.putImageData(im,0,0);
      const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
      map.userData.glow=map.userData.shade=true;
      wash=new THREE.MeshBasicMaterial({map,transparent:true,opacity:.31,depthWrite:false,blending:THREE.AdditiveBlending});
    }
    const patch=new THREE.Mesh(new THREE.PlaneGeometry(3.24,4.38).rotateX(-Math.PI/2),wash);
    patch.name='Ближний свет';patch.position.set(0,.042,-halfLength-2.11);root.add(patch);
    nightLights.push(patch);
  }
  function movingVehicle(type,variant,path,d,speed) {
    const bus=type==='bus';
    const root=addMesh(bus?busModel(detail):carModel(variant,true),enamel,bus?'Городской электробус':formats[variant].name,0,0,0);
    root.userData.streetActor=true;
    const wheels=addVehicleDetails(root,bus,variant,true);
    root.geometry.computeBoundingBox();
    const {min,max}=root.geometry.boundingBox;
    const length=2*Math.max(-min.z,max.z), halfWidth=Math.max(-min.x,max.x);
    const footprint=Array.from({length:bus?4:2},()=>({minX:0,maxX:0,minZ:0,maxZ:0}));
    obstacles?.push(...footprint);
    // Share geometry only for vehicles with identical mounting dimensions.
    const {h}=root.userData.vehicle,hood=variant===4?.9:.8;
    const lights=(front,name,color)=>{
      const geo=cached('optics/'+type+'/'+variant+'/'+(front?'front':'rear'),b=>{
        for(const s of [-1,1]){
          if(bus){
            if(front)b.box(s*.72,.772,-h-.043,.286,.055,.022,'#fff5cd');
            else b.box(s*.822,1.18,h+.047,.108,.089,.012,'#ff4538');
          }else if(front)b.box(s*.508,hood-.17,-h-.033,.258,.06,.008,'#ffefba');
          else b.box(s*.525,hood-.127,h+.035,.223,.061,.008,'#ff3831');
        }
      });
      const lamp=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,toneMapped:false}));
      lamp.name=name;lamp.visible=false;root.add(lamp);return lamp
    };
    const headlights=lights(true,'Фары',0xfff0cc);
    nightLights.push(headlights);headlightWash(root,h);
    const brakeLights=lights(false,'Стоп-сигналы',0xff3f24);
    const v={root,path,length,halfWidth,d,speed,cruise:speed,bus,footprint,stopped:false,wait:0,wheels,turn:0,braking:0,brakeLights};
    root.userData.mileage=0;vehicles.push(v);poseVehicle(v);
  }
  function poseVehicle(v) {
    const p=v.path.at(v.d),r=v.root;
    r.position.set(p.x,asphaltY,p.z);
    const delta=p.yaw-r.rotation.y;
    r.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta));
    v.footprint.forEach((f,i)=>{
      const slice=v.length/v.footprint.length;
      const along=(i+.5-v.footprint.length/2)*slice;
      const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw),x=p.x+sin*along,z=p.z+cos*along;
      const dx=Math.abs(cos)*v.halfWidth+Math.abs(sin)*slice/2,dz=Math.abs(sin)*v.halfWidth+Math.abs(cos)*slice/2;
      Object.assign(f,{minX:x-dx,maxX:x+dx,minZ:z-dz,maxZ:z+dz,obb:{x,z,cos,sin,hw:v.halfWidth,hl:slice/2},moving:true});
    });
  }
  // Three kinds of street use share one rig, ground contact and collision disc.
  const residents=[],crossers=[];
  let inCourt=false;

  function actor(style,role,x,z,angle,seated=false){
    const seatOffset=inCourt?.503:.479;
    const p=personModel(residents.length+Number(inCourt),seated,detail,seatOffset,scene.userData.handheld),o=p.root;
    if(inCourt)o.userData.courtyard=true;
    o.userData.streetActor=true;o.userData.activity=role;
    o.name=role;o.rotation.y=angle;
    const foot=groundHeight(x,z),level=seated?seatOffset-seatedHipHeight*o.scale.y:0;
    o.position.set(x,foot+level,z);
    addContact(o,seated?1.27:.95,seated?1.24:.86,(.021-level)/o.scale.y,true);
    if(seated)o.children.at(-1).position.z=-.22;
    const disc={circle:{cx:x,cz:z,r:.241},moving:true};
    obstacles?.push(disc);scene.add(o);
    Object.assign(p,{shadow:o.children.at(-1),phase:style*3+x,style,seated,role,angle,disc,s:0,pause:0,walked:0});
    residents.push(p);
    return p;
  }
  function prop(p,key,fn){
    const item=mesh(cached('prop/'+key,fn),paint,key);
    p.root.add(item);return item;
  }
  function coffee(p){
    // Position relative to wrist so the lid and the cup move with the hand.
    const cup=mesh(cached('coffee-to-go',b=>{
      b.rod([0,-.055,0],[0,.081,0],.035,.051,'#f8e7c7',10);
      b.rod([0,.076,0],[0,.093,0],.054,.054,'#382f2a',10);
      b.rod([0,-.026,0],[0,.03,0],.041,.048,'#994731',10);
    }),paint,'Кофе с собой');
    cup.position.set(-.053,-.29,-.119);cup.rotation.x=-1.27;
    const hand=p.limbs[1];
    hand.forearm.add(cup);p.cup=cup;hand.arm.rotation.x=.14;hand.forearm.rotation.x=1.13;
  }
  function sit(style,x,z,yaw,work=false){
    const p=actor(style,work?'За ноутбуком':'Читает',x,z,yaw,true);
    if(work)prop(p,'Ноутбук',b=>{
      b.box(0,.894,-.32,.391,.019,.249,'#a6aeb1');
      b.box(0,.908,-.334,.351,.012,.143,'#43444b');
      b.box(0,1.018,-.438,.392,.237,.016,'#879699');
      b.box(0,1.018,-.425,.363,.203,.013,'#c4daea');
      for(let j=0;j<4;j++)b.box(-.07,1.063-.027*j,-.416,.15,.008,.009,'#394d61');
      b.box(0,1.018,-.449,.043,.039,.01,'#dae5e5');
    });
    else prop(p,'Открытый конспект',b=>{
      b.box(0,.895,-.316,.432,.022,.265,'#943f2e');
      for(const sign of [-1,1]){
        b.box(sign*.105,.911,-.315,.201,.015,.254,'#f6e6c6');
        for(let j=0;j<6;j++)b.box(sign*.11,.920,-.395+.027*j,.148,.004,.004,'#585268');
      }
    });
  }
  function talk(style,x,z,yaw,drink=false){
    const p=actor(style,'Разговор',x,z,yaw);if(drink)coffee(p);
    return p;
  }
  // Waypoint = x, z, dwell seconds, optional gaze, optional order/pickup event.
  function stroll(style,role,speed,nodes,phase=0){
    const [x,z]=nodes[phase],next=nodes[(phase+1)%nodes.length];
    const p=actor(style,role,x,z,Math.atan2(x-next[0],z-next[1]));
    if(!nodes[phase][2]){
      p.s=1;for(const limb of p.limbs){
        limb.leg.rotation.x=.27*Math.sin(p.phase)*limb.side;
        limb.arm.rotation.x=-limb.leg.rotation.x*.73;
      }
    }
    Object.assign(p,{nodes,speed,index:phase,pause:nodes[phase][2]||0});
    if(role==='За кофе'){coffee(p);p.cup.visible=false;p.limbs[1].arm.rotation.x=p.limbs[1].forearm.rotation.x=0}
    if(p.pause&&nodes[phase][3]!=null)p.root.rotation.y=nodes[phase][3];
    return p;
  }
  function street(){
    // Work, rest and conversation, clear of the main five-metre path.
    sit(2,12.05,-129.15,Math.PI,true);sit(4,23.5,-123.38,0);
    sit(5,14.33,-123.35,0,true);sit(1,29.52,-129.27,Math.PI);
    talk(6,27.32,-124.18,-1.36,true);talk(8,28.55,-124.47,1.73);
    talk(4,16.3,-131.78,-1.83);talk(0,17.4,-131.49,1.26,true);
    talk(7,12.01,-120.44,-2.36);
    stroll(11,'За кофе',1.17,[[21.09,-131.285,5.6,0,'collect'],[21.25,-129.49],[22.87,-128.54],[26.28,-128.23],[30.94,-127.6,2.4,-1.57,'drop'],[28.02,-128.14],[23.74,-128.5],[21.69,-129.2],[21.09,-130.48]]);
    stroll(9,'С занятий',1.28,[[18.83,-125.43],[8.2,-125.43],[6.58,-124.89,2,1.55],[7.54,-125.36],[30.72,-125.43,4.7,-1.57],[29.21,-125.43]]);
    stroll(3,'К кампусу',.94,[[14.55,-126.91],[26.28,-126.91],[30.17,-126.9,5.6,-1.57],[23.4,-126.91],[6.93,-126.91,2.6,1.57]]);
    stroll(10,'Афиши',.85,[[16.53,-120.38],[15.41,-120.41,6.6,Math.PI],[13.46,-120.45,5.7,Math.PI],[16.6,-120.41],[18.45,-120.07,3,.94]]);
    // The kiosk and the amphitheatre are linked by the same pedestrian route.
    stroll(12,'На бульвар',1.14,[[16.71,-136.47],[16.67,-133.07],[15.66,-132.1],[9.25,-132.17,4,1.5],[16.6,-133.06],[16.8,-140.79],[21.4,-142.49,6.3,-.74]]);
    for(const [i,z] of crossings.entries()){
      const p=stroll(i?5:13,'На переходе',1.56,[
        [-5.36,z,1.25,-1.57],[5.49,z],[5.8,z+3.46,3.8,-1.52],[5.49,z,.55,1.57],[-5.36,z],[-6.71,z-.66,5.45,1.41]
      ],i?3:0);
      p.crossZ=z;crossers.push(p);
    }
    for(const [style,x,a,b,v,start] of [
      [0,-5.45,6,-12,1.08,-1],[1,5.555,-11.82,4,.87,-7.72],[3,-5.51,-37,-18,.96,-35],
      [2,5.55,-47,-34,1.02,-44],[4,-5.45,-74,-101.04,1,-82],[5,38.4,-72,-77,.62,-72.6],
      [9,5.84,-77,-101,1.28,-92.85],[12,-5.48,-40,-49,.96,-41],[7,5.89,-21,-32,1.07,-23],
      [2,5.65,-139.5,-174,1.24,-145],[1,-5.7,-135,-178,1.09,-161],[14,-5.53,-104,-112,.92,-107.4],
      [15,-5.54,-121,-134.25,1.07,-126.39],[4,5.95,-64.8,-58.72,.81,-62.71]
    ])stroll(style,'Прогулка',v,[[x,start],[x,b,1.65],[x,a,2.82]]);
    talk(5,-6.63,3.68,-1.49,true);talk(10,-6.64,4.87,-.81);
    talk(2,6.92,-16.34,1.09,true);talk(7,6.4,-17.5,2.69);
    talk(0,10.06,-70.21,-.57);talk(5,14.14,-70.22,-.12,true);
    talk(4,-5.96,-101.86,-1.82);
    talk(6,21.04,-140.96,-1.84);talk(3,22.17,-140.73,1.42,true);
    talk(5,-18.54,-126.96,2.25);talk(2,-19.42,-126.38,-.88,true);
  }
  function peopleStep(dt,time,player,phase){
    for(const p of residents){
      const o=p.root,at=o.position;
      let yaw=p.angle,step=0;
      const pulse=time*1.63+p.phase;
      if(p.nodes){
        const {nodes,index}=p,[x,z,wait,look,event]=nodes[index],next=(index+1)%nodes.length;
        const [tx,tz]=nodes[next],dx=tx-at.x,dz=tz-at.z,d=Math.hypot(dx,dz);
        yaw=Math.atan2(-dx,-dz);
        const entering=p.crossZ && (index===0||index===3);
        if(entering&&!p.crossing&&p.pause<=0){
          // Don't step off the kerb if a bus is still clearing the signal.
          const clear=phase>14.2&&phase<17.5&&vehicles.every(v=>Math.abs(v.root.position.z-z)>v.length*.5+1.12);
          if(clear)p.crossing=true;
          else p.pause=.18;
        }
        if(p.pause>0){
          yaw=look??yaw;
          p.pause=Math.max(0,p.pause-dt);
          if(event&&p.pause<1.1)p.cup.visible=event==='collect';
        }else if(d>0){
          step=Math.min(d,p.speed*dt);
          const sx=dx/d,sz=dz/d;
          const aheadOf=(u,v,r)=>u*u+v*v<r*r&&sx*u+sz*v>.015;
          if(player&&aheadOf(player.x-at.x,player.z-at.z,.71))step=0;
          for(const q of residents){
            if(q===p||Math.abs(q.root.position.x-at.x)>.67)continue;
            const a=q.root.position;
            if(aheadOf(a.x-at.x,a.z-at.z,.64)){step=0;break}
          }
          at.x+=step*sx;at.z+=step*sz;
          if(step>=d-1e-7){
            at.x=tx;at.z=tz;p.index=next;p.pause=nodes[next][2]||0;p.crossing=false;
          }
        }
        p.walked+=step;
        const y=groundHeight(at.x,at.z);
        at.y+=(y-at.y+(p.lastLift||0))*(1-Math.exp(-dt*22));
      }else if(p.role==='Разговор')yaw+=Math.sin(pulse*.57)*.117;
      const disc=p.disc;
      Object.assign(disc,{minX:at.x-.241,maxX:at.x+.241,minZ:at.z-.241,maxZ:at.z+.241});
      disc.circle.cx=at.x;disc.circle.cz=at.z;
      const old=o.rotation.y;
      o.rotation.y+=Math.atan2(Math.sin(yaw-old),Math.cos(yaw-old))*(1-Math.exp(-8*dt));
      p.s+=((step>0?1:0)-p.s)*(1-Math.exp(-dt*14));
      const gait=Math.sin(p.walked*6.37+p.phase)*.334*p.s;
      // The root follows the stance leg; avoid making the contact shadow bob.
      if(!p.seated){
        const lift=p.s*(.817*(Math.cos(gait)-1)+.113*Math.abs(Math.sin(gait)));
        o.position.y+=lift-(p.lastLift||0);p.lastLift=lift;
        p.shadow.position.y=(.021-lift)/o.scale.y;
      }
      const resting=!p.nodes||p.pause>0;
      const weight=p.seated?.22:resting?.84:.40;
      p.head.rotation.y=weight*(.17*Math.sin(pulse*.49)+.084*Math.sin(pulse*1.17));
      p.head.rotation.x=(p.seated?-.34:.012)+weight*.063*Math.cos(pulse*1.3);
      p.head.rotation.z=.019*weight*Math.sin(pulse);
      for(const limb of p.limbs){
        const s=limb.side;
        if(!p.seated){
          const swing=Math.max(0,Math.cos(p.walked*6.37+p.phase)*s);
          const bend=.667*swing*swing*p.s;
          limb.leg.rotation.x=gait*s+.49*bend;
          limb.calf.rotation.x=-bend;
        }
        const carry=p.cup?.visible&&s===1,lag=1-Math.exp(-dt*12);
        const gesture=resting&&s===-1?Math.max(0,Math.sin(.73*pulse))**3:0;
        const upper=p.seated?.015*Math.sin(2.3*pulse+s):carry?.14+.028*Math.sin(pulse)
          :-.105-gait*s*.73+.19*gesture+.044*Math.sin(.53*pulse+s);
        const lower=p.seated?.009*Math.sin(pulse*1.7+s):carry?1.13+.037*Math.sin(.8*pulse)
          :.112+.09*Math.sin(.73*pulse+s)+.95*gesture;
        limb.arm.rotation.x+=(upper-limb.arm.rotation.x)*lag;
        limb.forearm.rotation.x+=(lower-limb.forearm.rotation.x)*lag;
        if(carry)p.cup.rotation.x=-limb.arm.rotation.x-limb.forearm.rotation.x;
      }
    }
  }
  function courtyardLife(){
    // Serial 41 is reserved for the original garden visitor. A seated actor
    // faces local -Z, the seat builder points its open side along local +Z.
    inCourt=true;
    sit(2,-28.08,10.43,-Math.PI/2);
    actor(1,'На сеансе',-28.04,-32.949,0,true);
    actor(3,'На сеансе',-24.65,-30.954,0,true);
    actor(4,'На сеансе',-25.42,-30.954,0,true);
    sit(6,-32.01,-103.08,Math.PI,true);
    sit(3,-22.95,-153.15,Math.PI/2);
    sit(8,30.49,9.21,-Math.PI/2);
    sit(4,38.01,-26.173,-Math.PI/2);
    sit(5,37.19,-58.365,0);
    sit(2,39.58,-116.101,Math.PI,true);
    sit(7,39.45,-139.39,Math.PI);
    sit(4,27.28,-181.799,Math.PI);
    talk(3,34.129,1.56,2.77,true);talk(7,33.32,2.62,-.69);
    talk(9,-27.907,-62.349,Math.PI);
    talk(6,39.134,-151.954,-Math.PI/2,true);
    stroll(11,'За цветами',.93,[[20.98,3.54,1.9,1.56],[26.88,3.42],[27.5,.161],[29.832,.21],[31.27,-2.628,5.9,0],[30.112,.317],[27.329,.439],[26.97,2.65],[23.36,3.44]],4);
    stroll(9,'За книгой',.96,[[-20.398,8.893],[-20.382,2.94],[-22.15,2.7],[-25.232,1.22,5.4,0],[-22.5,2.891],[-20.41,3.71],[-20.584,10.78,1.5,1.56]]);
    stroll(1,'К читальному залу',1.04,[[-28.68,-112.465,1.6,1.57],[-28.376,-106.261],[-28.34,-100.53],[-21.491,-101.478,5.9,3.14],[-27.98,-101.14],[-28.63,-106.523]]);
    stroll(5,'В сад',1.01,[[24.891,-40.772],[25.868,-44.42],[25.342,-48.11],[25.346,-55.89],[28.056,-58.105,2.5,-1.66],[25.57,-55.55],[25.65,-46.25],[25.61,-41.3,1.4,1.59]]);
    stroll(3,'У оранжереи',.87,[[36.971,-91.249,1.9,-1.6],[36.955,-100.97],[37.18,-106.08],[40.242,-105.113,3.1,-3.14],[36.993,-105.63],[36.997,-96.89]]);
    stroll(2,'На выставку',.82,[[33.949,-139.15,2.42,1.4],[34.325,-144.08],[34.065,-150.889],[33.835,-154.24],[36.886,-155.85,4,0],[33.837,-154.31],[33.982,-144.76]]);
    inCourt=false;
  }
  function populate(seat){
    if(populated)return;populated=true;
    laneSigns();shelter();for(const z of crossings){signal(4.45,z+1.5,Math.PI);signal(-4.47,z-1.48,0);}
    crossingSign(4.49,-12.95,Math.PI);crossingSign(-4.52,-17.45,0);
    movingVehicle('car',3,carRoad,carRoad.along(-7),4.9);movingVehicle('car',1,carRoad,carRoad.along(-66),4.25);
    movingVehicle('bus',0,busRoad,busRoad.along(-119),3.70);
    movingVehicle('car',2,carRoad,carRoad.along(-150),4.52);
    movingVehicle('car',0,carRoad,carRoad.span+82,4.68);
    movingVehicle('car',4,carRoad,carRoad.length-78,4.14);
    street();
    const visitor=personModel(residents.length,true,detail,seat.y-groundHeight(seat.x,seat.z),scene.userData.handheld).root;
    visitor.name='Посетитель Морозовского сада';
    visitor.position.set(seat.x,seat.y-seatedHipHeight*visitor.scale.y,seat.z);
    visitor.rotation.y=seat.yaw;
    scene.add(visitor);
    if(courts)courtyardLife();
    update(0,0,null,0);
  }
  function update(dt,time,player,night=0){
    // Resolve traffic at <= 1/60 s, independent of render rate and long mobile frames.
    if(dt>1/60+.00001){const n=Math.ceil(dt*60);for(let i=0;i<n;i++)update(dt/n,time-dt+(i+1)*dt/n,player,night);return;}

    const phase=((time%20)+20)%20,light=phase<12?2:phase<14?1:0;
    for(const lights of signals)lights.forEach((m,i)=>{m.visible=i===light;});
    for(const m of nightLights)m.visible=night>.42;
    for(const v of vehicles) {
      const r=v.root, path=v.path, p=path.at(v.d);
      const half=v.length*.5;
      let target=v.cruise, clearance=Infinity;
      function stopIn(space){
        const gap=Math.max(0,space);
        clearance=Math.min(clearance,gap);
        target=Math.min(target,Math.sqrt(4.6*gap),gap*1.65);
      }
      // Slow down ahead of tight bends, including both ends of Pokrovka.
      for(const q of [p,path.at(v.d+2),path.at(v.d+5)])if(q.k)
        target=Math.min(target,Math.sqrt((v.bus?1.18:1.55)/Math.abs(q.k)));
      for(const other of vehicles)if(other!==v){
        const gap=ahead(v,other)-(v.length+other.length)*.5;
        if(gap<21)stopIn(gap-(v.bus?2.45:1.8));
      }
      // A red light matters only before the stop line. Let vehicles already on the crossing clear it.
      for(const [i,d] of path.crossings.entries()){
        if(light===2&&!crossers[i].crossing)continue;
        const stop=d-v.d-half-2.46;
        if(stop>=-.005&&stop<14)stopIn(stop);
      }
      if(v.bus&&!v.stopped&&v.d<=busPull&&busPull-v.d<14){
        const dist=busPull-v.d;stopIn(dist);
        if(dist<.055){v.wait+=dt;if(v.wait>=4)v.stopped=true;}
      }
      function playerGap(pose){
        const dx=player.x-pose.x,dz=player.z-pose.z,c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
        const u=Math.abs(dx*c-dz*s),w=Math.abs(dx*s+dz*c);
        return Math.hypot(Math.max(0,u-v.halfWidth),Math.max(0,w-half));
      }
      const close=player&&Math.hypot(p.x-player.x,p.z-player.z)<half+14;
      if(close){
        const along=-(player.x-p.x)*Math.sin(p.yaw)-(player.z-p.z)*Math.cos(p.yaw);
        if(along>0||p.k)for(let step=.32;step<=11;step+=.32){
          const q=path.at(v.d+step);
          if(playerGap(q)<.54&&playerGap(q)<playerGap(p)){
            stopIn(step-.36);break;
          }
        }
      }
      const oldSpeed=v.speed;
      if(dt>0){
        v.speed=target<v.speed?Math.max(target,v.speed-dt*3.6):Math.min(target,v.speed+dt*(v.bus?.85:1.4));
      }
      let travel=Math.min(v.speed*dt,clearance);
      if(close&&travel>0){
        const minGap=Math.min(.374,playerGap(p)-.00000001);
        const free=advance=>playerGap(path.at(v.d+advance))>=minGap;
        if(!free(travel)){
          let lo=0,hi=travel;
          for(let j=0;j<12;j++){const mid=(lo+hi)/2;if(free(mid))lo=mid;else hi=mid;}
          travel=lo;
        }
      }
      if(travel<v.speed*dt-.00001)v.speed=0;
      v.d=path.wrap(v.d+travel);r.userData.mileage+=travel;
      if(v.bus&&v.d>path.span){v.stopped=false;v.wait=0}
      if(dt>0)v.braking=(oldSpeed-v.speed)/dt;
      const desired=Math.atan(-(v.bus?5.8:2.55)*path.at(v.d+1.05).k);
      v.turn+=(desired-v.turn)*(1-Math.exp(-7*dt));
      for(const wheel of v.wheels){wheel.roll.rotation.x-=travel/wheel.r;if(wheel.front)wheel.steering.rotation.y=v.turn;}
      v.brakeLights.visible=v.braking>.25||v.speed<.04;
      poseVehicle(v);
    }
    peopleStep(dt,time,player,phase);
  }
  return {parkedCar,populate,update,vehicles};
}
