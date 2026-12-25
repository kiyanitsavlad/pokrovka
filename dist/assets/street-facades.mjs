import {createSurfaceLibrary} from "./walk-materials.mjs?v=20261201-realism";
import * as THREE from './vendor/three.mjs?v=20261201-realism';

// Fronts are built around the openings. Local u follows the frontage; d points out to the street.
// A single shared atlas depicts only what is seen *through* the recessed panes.
function noise(seed) {
  let n = seed >>> 0;
  return () => { n = (Math.imul(1664525, n) + 1013904223) >>> 0; return n / 4294967296; };
}

function glazingAtlas() {
  const size = 256, cols = 4, rows = 4;
  const canvas = document.createElement('canvas');
  canvas.width = cols * size; canvas.height = rows * size;
  const c = canvas.getContext('2d');
  const rect = (x,y,w,h,color) => { c.fillStyle = color; c.fillRect(x,y,w,h); };
  const polygon = (points, color) => {
    c.beginPath(); c.moveTo(...points[0]); points.slice(1).forEach(p => c.lineTo(...p));
    c.closePath(); c.fillStyle = color; c.fill();
  };
  const ellipse = (x,y,rx,ry,color) => {
    c.beginPath(); c.ellipse(x,y,rx,ry,0,0,2*Math.PI); c.fillStyle=color; c.fill();
  };
  const gradient = (y0,y1,colors) => {
    const g=c.createLinearGradient(0,y0,0,y1); colors.forEach(([t,col]) => g.addColorStop(t,col)); return g;
  };
  const books=['#936e5b','#938973','#af8959','#637879','#846856','#af9e72','#8e5948','#757052'];
  for (let tile=0; tile<16; tile++) {
    const rand=noise(1857 + 119*tile), shop=tile>=8;
    c.save(); c.translate((tile%cols)*size, Math.floor(tile/cols)*size); c.scale(size/192,size/192);
    c.beginPath(); c.rect(0,0,192,192); c.clip();
    const warm=tile%4===1 || tile%5===2;
    const horizon=84+Math.round(rand()*38);
    rect(0,0,192,192,gradient(0,192,shop?[[0,'#30383b'],[.42,'#59605a'],[.78,'#715e49'],[1,'#3d4642']]:warm?[[0,'#75888b'],[.43,'#8c8f87'],[.68,'#706a59'],[1,'#4a4a40']]:[[0,'#8096a2'],[.47,'#a2a9a1'],[.68,'#777f7c'],[1,'#47585b']]));
    if (shop) {
      const type=tile%4;
      // Receding side walls, ceiling and lit display cases.
      polygon([[0,0],[192,0],[152,38],[43,38]],'#3d4141');
      polygon([[0,0],[43,38],[43,153],[0,192]],'#434943');
      polygon([[192,0],[152,38],[152,153],[192,192]],'#484943');
      rect(44,39,108,108, type===1?'#78614e':'#4f5552');
      for (let shelf=0;shelf<3;shelf++) {
        const y=74+shelf*26;
        rect(40,y,115,4,'#353731'); rect(42,y,111,1.3,'#967e60');
        let x=44;
        while(x<149) {
          if (type===0 || type===3) {
            const w=2+rand()*6, h=8+rand()*13;
            rect(x,y-h,w,h,books[Math.floor(rand()*books.length)]);
            rect(x+1,y-h+2,Math.max(1,w-2),1,'rgba(235,214,166,.34)'); x+=w+1;
          } else if(type===1) {
            const w=6+rand()*7; ellipse(x+w/2,y-4,w/2,3+rand()*3.5,'#bb8e5e'); x+=w+2;
          } else {
            const w=4+rand()*6, h=6+rand()*7;
            polygon([[x+1,y-h],[x+w-1,y-h],[x+w,y-3],[x+w-2,y],[x+2,y],[x,y-3]],rand()<.6?'#c2b598':'#79908b');x+=w+3;
          }
        }
      }
      for(let j=0;j<2;j++) {
        const x=52+j*89+rand()*9, y=28+rand()*9;
        rect(x,0,1.1,y,'#292b2a');polygon([[x-3,y-1],[x+3,y-1],[x+9,y+5],[x-9,y+5]],'#242e31');
        ellipse(x,y+5,7,1.5,'#f5d99b');
        const g=c.createRadialGradient(x,y+8,0,x,y+8,27);g.addColorStop(0,'rgba(240,193,114,.21)');g.addColorStop(1,'rgba(240,193,114,0)');rect(x-27,y-19,54,54,g);
      }
      // Counter, packages and a print in the foreground of each little shop.
      rect(14,141,159,8,'#ae926d'); rect(17,149,154,41,'#564b3f');
      for(let j=0;j<4;j++) {
        const x=22+j*37, y=142, h=12+rand()*24;
        if(type===0||type===3){polygon([[x,y],[x+4,y-h],[x+21,y-h+2],[x+18,y]],books[(j+tile)%books.length]); rect(x+7,y-h+5,10,1.8,'#d6c19a');}
        else if(type===1){ellipse(x+9,y-5,10,5+rand()*3,'#c39a69');ellipse(x+8,y-6,6,1.4,'#d8b27b');}
        else {ellipse(x+9,y-14,8,12,'#a7a280');rect(x+6,y-30,6,9,'#a7a280');}
      }
    } else {
      // Curtains in asymmetric folds, blinds and the reflection of the opposite roofline.
      const curtain=tile%4, left=7+rand()*13, right=155+rand()*17;
      if(curtain!==2){
        for(const [a,b,dir] of [[0,left+18,1],[right-7,192,-1]]) {
          for(let x=a;x<b;x+=3){const d=Math.sin((x+tile*2)*.43);const shade=Math.round(126+d*18+(warm?15:0));
            polygon([[x,0],[x+3,0],[x+dir*(3+12*Math.sin(Math.PI*x/192)) +3,192],[x+dir*(3+12*Math.sin(Math.PI*x/192)),192]],`rgba(${shade+14},${shade+11},${shade},.69)`);
          }
        }
      }
      const blind=curtain===2?62+rand()*33:curtain===3?24:8;
      rect(0,0,192,blind,'rgba(124,127,114,.74)');for(let y=4;y<blind;y+=5)rect(0,y,192,1,'rgba(55,63,59,.30)');
      // Hard skyline over soft reflected sky. Vary the reflected side, never mirror an entire street photo.
      const h=horizon;
      polygon([[-6,h+16], [24,h+13],[24,h+9],[40,h+9],[62,h-5],[85,h+7],[106,h+5],[106,h-1],[114,h-1],[114,h+4],[145,h+6],[168,h-8],[194,h-17],[195,193],[-6,193]],'rgba(62,74,75,.47)');
      for(let j=0;j<11;j++){const x=j*18+rand()*4;rect(x,h+21+rand()*5,4,11,'rgba(171,168,145,.24)');}
      if(tile%3===1){
        rect(15,157,162,5,'#68685b');for(let i=0;i<9;i++){const x=19+i*18;rect(x,166,5,21,'rgba(45,55,55,.5)');}
      }
      if(tile===3||tile===5){rect(123,152,18,17,'#785646'); for(let j=0;j<14;j++){ellipse(132+(rand()-.5)*32,147-rand()*19,4+rand()*1.5,2+rand()*2,'#526457');}}
    }
    // A narrow, low-contrast second reflection and dark glazing seals give the panes depth up close.
    polygon([[0,39],[192,8],[192,25],[0,71]],shop?'rgba(165,189,196,.13)':'rgba(209,225,222,.10)');
    rect(0,0,192,192,gradient(0,192,[[0,'rgba(13,25,26,.17)'],[.20,'rgba(13,25,26,0)'],[.86,'rgba(13,25,26,0)'],[1,'rgba(13,25,26,.20)']]));
    c.lineWidth=2; c.strokeStyle='rgba(32,38,37,.7)'; c.strokeRect(1,1,190,190); c.restore();
  }
  const map=new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  map.userData.lettering=true; map.userData.glazing=true;
  return map;
}

const sq=(a,b,c,d)=>[a,b,c,d];
const uvSquare=[[0,0],[1,0],[1,1],[0,1]];
const familyStyles = [
  ['#c7b394','#e0d3b8','#a7a091','#3c5552'], ['#ab795f','#dfc6a5','#9f8b72','#794e3b'],
  ['#cbc2af','#e7dfca','#a39e8e','#424b44'], ['#c3bca6','#e4d9c0','#aa9c85','#3e5145'],
  ['#aeb6a0','#dddcc2','#949d8d','#44605a'], ['#c8ac83','#e2d0ac','#ab9980','#69513c'],
  ['#b5b4a5','#dcd9c5','#9c9e92','#524c47'], ['#bc9d8c','#e6d9c4','#aa9a87','#4e5854'],
];

function paint(color,map,parameters={}) {
  return new THREE.MeshStandardMaterial({color, map:map??null, roughness:.83, ...parameters});
}

// Per-house/per-material batches keep frustum and distance culling local to a frontage.
class SurfaceBatch {
  constructor(scene, project, name) { this.scene=scene; this.project=project; this.name=name; this.groups=new Map(); }
  face(mat, verts, uv=uvSquare) {
    if (!this.groups.has(mat)) this.groups.set(mat,{p:[],uv:[],idx:[]});
    const out=this.groups.get(mat), start=out.p.length/3;
    const mapUsesMetres=Boolean(mat.map?.userData?.tile);
    let uvCoords=uv;
    if(mapUsesMetres&&uv===uvSquare&&verts.length>=3){
      const edges=verts.slice(1,3).map(v=>v.map((k,i)=>k-verts[0][i]));
      const [a,b]=edges, normal=[Math.abs(a[1]*b[2]-a[2]*b[1]),Math.abs(a[2]*b[0]-a[0]*b[2]),Math.abs(a[0]*b[1]-a[1]*b[0])];
      const main=normal.indexOf(Math.max(...normal));
      uvCoords=verts.map(([u,y,d]) => main===2?[u/3.2,y/3.2]:main===0?[d/3.2,y/3.2]:[u/3.2,d/3.2]);
    }
    for(let i=0;i<verts.length;i++){out.p.push(...this.project(...verts[i]));out.uv.push(...(uvCoords[i]??[0,0]));}
    for(let j=2;j<verts.length;j++)out.idx.push(start,start+j-1,start+j);
  }
  panel(mat,x0,x1,y0,y1,d){if(x1-x0>.0001&&y1-y0>.0001)this.face(mat,sq([x0,y0,d],[x1,y0,d],[x1,y1,d],[x0,y1,d]));}
  // A horizontal extrusion along the facade with a profiled front (y,d pairs).
  mould(mat, u0,u1, profile, caps=false) {
    for(let i=0;i<profile.length-1;i++){
      const [y,d]=profile[i], [yt,dt]=profile[i+1];
      this.face(mat,[[u0,y,d],[u1,y,d],[u1,yt,dt],[u0,yt,dt]]);
    }
    if(caps&&profile.length>=3){
      this.face(mat,profile.map(([y,d])=>[u0,y,d]));
      this.face(mat,profile.slice().reverse().map(([y,d])=>[u1,y,d]));
    }
  }
  box(mat,u,y,d,w,h,l,back=true) {
    const a=u-w/2,b=u+w/2,lo=y-h/2,hi=y+h/2,far=d-l/2,near=d+l/2;
    this.panel(mat,a,b,lo,hi,near);
    this.face(mat,[[a,lo,far],[b,lo,far],[b,lo,near],[a,lo,near]]);
    this.face(mat,[[a,hi,near],[b,hi,near],[b,hi,far],[a,hi,far]]);
    this.face(mat,[[a,lo,far],[a,lo,near],[a,hi,near],[a,hi,far]]);
    this.face(mat,[[b,lo,near],[b,lo,far],[b,hi,far],[b,hi,near]]);
    if(back)this.face(mat,[[b,lo,far],[a,lo,far],[a,hi,far],[b,hi,far]]);
  }
  finish(detailRange=0) {
    const result=[];
    for(const [mat,g] of this.groups) {
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(g.uv,2));geo.setIndex(g.idx);geo.computeVertexNormals();geo.computeBoundingSphere();
      const mesh=new THREE.Mesh(geo,mat);mesh.name=this.name;mesh.castShadow=!detailRange;mesh.receiveShadow=true;
      if(detailRange)mesh.userData.facadeDetail=detailRange;
      this.scene.add(mesh);result.push(mesh);
    }
    return result;
  }
}

function archCurve(cx,width,spring,rise,segments) {
  const points=[];
  for(let i=0;i<=segments;i++){
    const angle=Math.PI*(1-i/segments);points.push([cx+Math.cos(angle)*width/2,spring+Math.sin(angle)*rise]);
  }
  return points;
}

function makeInscription(title,subtitle,wall='#36473e',letters='#efe4cf',format='panel') {
  const c=document.createElement('canvas');c.width=512;c.height=format==='number'?192:96;const ctx=c.getContext('2d');
  ctx.fillStyle=wall;ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle=letters;ctx.lineWidth=format==='number'?3:1;
  ctx.strokeRect(6,6,c.width-12,c.height-12);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=letters;
  ctx.font=format==='number'?'bold 65px Arial, sans-serif':'bold 44px Georgia, serif';ctx.fillText(title,c.width/2,subtitle?c.height*.40:c.height*.52,c.width-25);
  if(subtitle){ctx.font=format==='number'?'34px Arial, sans-serif':'16px Arial, sans-serif';ctx.fillText(subtitle,c.width/2,c.height*.74,c.width-25);}
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.userData.lettering=true;map.anisotropy=8;
  return paint('#ffffff',map,{roughness:.61});
}

export function createFacades({scene,solid,mat,fewerDetails=false,software=false,courts=false}) {
  const reduced=software||scene.userData.handheld;
  const surfaces=createSurfaceLibrary({low:fewerDetails,software});
  const atlas=glazingAtlas();
  const glass=paint('#ffffff',atlas,{side:THREE.DoubleSide,roughness:.43,metalness:.09,emissive:0x000000});
  const litGlass=paint('#fff6e9',atlas,{side:THREE.DoubleSide,roughness:.44,metalness:.07,emissive:'#ffdb96',emissiveMap:atlas,emissiveIntensity:.045});
  const plaster=mat.wall?.[0]?.map;
  const dresses=familyStyles.map(([wall,trim,base,joinery])=>({wall:paint(wall,plaster),trim:paint(trim,plaster),base:paint(base,plaster),join:paint(joinery,null,{roughness:.66})}));
  const common={iron:paint('#333d3b',null,{metalness:.34,roughness:.55}),zinc:paint('#6f7771',null,{roughness:.63,metalness:.34}),
    shadow:paint('#534f47'),linseed:paint('#9a8975'),pale:paint('#c9c4ad'),brass:paint('#ae8757',null,{metalness:.31,roughness:.51}),
    wood:paint('#644b3b',null,{roughness:.73}),sand:paint('#c2a778',plaster),soot:paint('#756e60',plaster),warm:paint('#e6dcc5',plaster),
    canopy:paint('#657665',null,{roughness:.91,side:THREE.DoubleSide}),canvas:paint('#d8cdb0',null,{roughness:.91,side:THREE.DoubleSide}),
    maroon:paint('#895c4e',null,{roughness:.92,side:THREE.DoubleSide}),roof:mat.roof};
  for(const d of dresses) {surfaces.attach(d.wall,"plaster");surfaces.attach(d.trim,"plaster");surfaces.attach(d.base,"stone");}
  const inscriptions=new Map();
  function sign(title,sub,hue,format='panel') {
    const key=[title,sub,hue,format].join('|');if(!inscriptions.has(key))inscriptions.set(key,makeInscription(title,sub,hue,undefined,format));return inscriptions.get(key);
  }
  // Opaque reveals have their own material. Keep wall batches single-sided and avoid bleeding from the atlas.
  const lining=paint('#766d61',null,{side:THREE.DoubleSide});
  const sealing=paint('#332f2e',null,{side:THREE.DoubleSide});
  const details=[];

  const atlasUV=(tile,u,v)=>[(tile%4+(0.006+u*.988))/4,1-(Math.floor(tile/4)+(.994-v*.988))/4];

  function building(side,start,end,requestedHeight,style,opts={}) {
    const length=end-start, half=length/2, mid=(start+end)/2, depth=opts.depth??11;
    const face=side*(opts.setback??8), districtSide=Boolean(opts.courtyard)||Math.abs(face)>25;
    const market=!districtSide&&side===1&&start < -9.4 && end>6 && style===0;
    const shape=dresses[style%dresses.length];
    const low=districtSide || reduced;
    const lotSeed=Math.round(Math.abs(start*473+style*103+side*899));
    const rand=noise(lotSeed);
    const roof=common.roof[(style+1)%common.roof.length];
    const clearance=market?3.57:districtSide?2.91:3.67;
    const levels=market?1:districtSide?Math.max(1,Math.round((requestedHeight-clearance)/3.0)):style===5&&side===1?2:Math.max(2,Math.round((requestedHeight-clearance)/3.03));
    const height=market?7.20:!districtSide&&style===5&&side===1?10.20:requestedHeight;
    const storey=(height-clearance-.25)/levels;
    const color=market?common.sand:shape.wall, trim=market?common.warm:shape.trim;
    const base=market?dresses[0].base:shape.base, join=market?common.wood:shape.join;
    const name=market?'Маросейка 6–8 · торговый ряд':'Уличный фасад';
    const radius=market?1.85:0;
    function project(u,y,d) {
      // The market's rounded terminus turns the shopfront round the corner at its open end.
      if(radius && u>half-radius && d > -radius) {
        const bend=(u-(half-radius))/radius*Math.PI/2;
        const r=Math.max(.01,radius+d);
        return [face+side*radius-side*r*Math.cos(bend),y,mid+side*(half-radius+r*Math.sin(bend))];
      }
      return [face-side*d,y,mid+side*u];
    }
    const coarse=new SurfaceBatch(scene,project,name); const fine=new SurfaceBatch(scene,project,name+' · детали');
    const roofBatch=new SurfaceBatch(scene,project,name+' · скаты');
    const addPanel=(batch,material,u0,u1,y0,y1,d)=>batch.panel(material,u0,u1,y0,y1,d);
    const edgedPanel=(batch,material,u0,u1,y0,y1,d) => {
      if(radius&&u1>half-radius) {
        const cuts=[u0,...Array.from({length:9},(_,i)=>half-radius+radius*i/8).filter(x=>x>u0&&x<u1),u1];
        for(let i=1;i<cuts.length;i++)batch.panel(material,cuts[i-1],cuts[i],y0,y1,d);
      }else batch.panel(material,u0,u1,y0,y1,d);
    };
    // A continuous inner surface is recessed behind the deepest glass. Only the walkable
    // carriageway is left open, through the full depth of the ground floor.
    function innerSkin(u0,u1,baseY,topY){
      if(u1-u0<.01)return;
      edgedPanel(coarse,sealing,u0,u1,baseY,topY,-.58);
    }
    // Pointing a mould across the curved corner also requires short, tangent-aligned runs.
    function runningMould(material,from,to,profile,batch=coarse) {
      const cuts=[from];if(radius&&to>half-radius)for(let i=0;i<=8;i++){const u=half-radius+radius*i/8;if(u>from&&u<to)cuts.push(u);}
      cuts.push(to);for(let i=1;i<cuts.length;i++)batch.mould(material,cuts[i-1],cuts[i],profile,false);
    }
    function bayCuts(){
      if(market){
        const c=-9.4-mid, points=[-half];
        for(let i=-9; i<14;i++){const x=c+(i+.5)*3.14;if(x>-half+.70&&x<half-.70)points.push(x);}
        points.push(half);return points;
      }
      const count=Math.max(3,Math.round(length/(districtSide?4.25:3.48+(style%3)*.15)));
      return Array.from({length:count+1},(_,i)=>length*i/count-half);
    }
    const cuts=bayCuts();
    const headType=style%4;
    const thresholds=[];
    const allBays=cuts.slice(0,-1).map((left,i)=>({left,right:cuts[i+1],u:(cuts[i+1]+left)/2,i}));
    const byDistance=(u)=>allBays.reduce((a,b)=>Math.abs(a.u-u)<Math.abs(b.u-u)?a:b);
    const passage=market?byDistance(3.16-mid):null;
    const mission=market?byDistance(-9.4-mid):null;
    const passageWidth=passage ? Math.min(2.64,passage.right-passage.left-.34) : 0;
    function imageFace(batch,material,verts,coord,tile){batch.face(material,verts,coord.map(([x,y])=>atlasUV(tile,x,y)));}
    function recessed({left,right,u,i},bottom,top,config){
      const {ground, door, passageway, missionDoor, tile, rounded, row, width, sill, head}=config;
      const w=width, l=u-w/2, r=u+w/2, h=head-sill;
      const rise=rounded?Math.min(w*.36,h*.24):0,spring=head-rise;
      const count=rounded?(low?6:10):1;
      const arc=rounded?archCurve(u,w,spring,rise,count):[[l,head],[r,head]];
      const front=config.front??0, sink=passageway?depth:ground?(missionDoor?.44:.49):.225;
      const surround=ground?(market?color:base):color;
      edgedPanel(coarse,surround,left,l,bottom,top,front);
      edgedPanel(coarse,surround,r,right,bottom,top,front);
      if(sill>bottom)edgedPanel(coarse,surround,l,r,bottom,sill,front);
      for(let j=1;j<arc.length;j++){
        const [x0,y0]=arc[j-1],[x1,y1]=arc[j];
        coarse.face(surround,[[x0,y0,front],[x1,y1,front],[x1,top,front],[x0,top,front]]);
        if(courts&&passageway)coarse.face(surround,[[x1,y1,-sink],[x0,y0,-sink],[x0,top,-sink],[x1,top,-sink]]);
        // Interior intrados has its own shading, independent of the plaster above.
        coarse.face(passageway?base:shape.base,[[x0,y0,front-sink],[x1,y1,front-sink],[x1,y1,front],[x0,y0,front]]);
      }
      coarse.face(passageway?base:shape.base,[[l,sill,front],[l,sill,front-sink],[l,spring,front-sink],[l,spring,front]]);
      coarse.face(passageway?base:shape.base,[[r,sill,front-sink],[r,sill,front],[r,spring,front],[r,spring,front-sink]]);
      if(!passageway)coarse.face(trim,[[l,sill,front-sink],[r,sill,front-sink],[r,sill,front],[l,sill,front]].reverse());
      if(passageway){
        // Vault spring, threshold flags and kick-stones. The back of the carriage passage is open.
        for(const sign of [-1,1]){
          coarse.box(base,u+sign*(w/2-.045),.39,-depth/2,.084,.7,depth-.1,true);
          coarse.box(trim,u+sign*w/2,spring-.08,.03,.24,.10,.32);
          fine.box(common.zinc,u+sign*(w/2-.10),.31,-.1,.19,.54,.28,true);
        }
        for(let k=1;k<4;k++){
          const at=-depth*k/4;
          for(let j=1;j<arc.length;j++) {
            const [x0,y0]=arc[j-1],[x1,y1]=arc[j];
            coarse.face(trim,[[x0,y0-.028,at-.065],[x1,y1-.028,at-.065],[x1,y1-.028,at+.065],[x0,y0-.028,at+.065]]);
          }
        }
        const lowEdge=courts?.026:.025;
        coarse.face(base,[[l,.151,.02],[r,.151,.02],[r,lowEdge,-depth],[l,lowEdge,-depth]]);
      }else{
        const d=front-sink+.012;
        // The gasket extends behind the jambs. Keep it separate from the glazed plane to avoid depth flicker.
        edgedPanel(coarse,sealing,l-.036,r+.036,sill-.022,head+.031,front-sink-.021);
        const pane=ground||((i*7+row*3+style)%5===1)?litGlass:glass;
        const verts=[[l,sill,d],[r,sill,d],...arc.slice().reverse().map(([x,y])=>[x,y,d])];
        imageFace(coarse,pane,verts,verts.map(([x,y])=>[(x-l)/w,(y-sill)/h]),tile);
        if(districtSide&&courts&&ground){
          const f=d+.043;
          coarse.box(join,u,sill+h*.68,f,w,.052,.045);
          if(!door)coarse.box(join,u,sill+h*.5,f+.006,.057,h,.049);
          else coarse.box(join,u,sill+.185,f,.927*w,.36,.065);
        }
        if(!districtSide){
          const frame=.046;const f=front-sink+.045;
          for(const edge of [l+frame/2,r-frame/2])coarse.box(join,edge,(sill+spring)/2,f,frame,spring-sill,.071);
          coarse.box(join,u,sill+.024,f,w,.048,.066);
          if(rounded){
            for(let j=1;j<arc.length;j++){
              const [x0,y0]=arc[j-1],[x1,y1]=arc[j];
              coarse.face(join,[[x0,y0-.042,f+.04],[x1,y1-.042,f+.04],[x1,y1,f+.04],[x0,y0,f+.04]]);
            }
          }else coarse.box(join,u,spring-.024,f,w,.048,.066);
          if(!missionDoor){
            const barY=ground?(door?sill+h*.77:sill+h*.72):spring-h*.25;
            coarse.box(join,u,barY,f,w-.03,ground?.068:.053,.085);
            if(!door || w>1.69)coarse.box(join,u,(sill+head)/2,f+.015,ground?.061:.052,h-.025,.073);
            if(ground&&!door&&w>2.10)for(const s of [-1,1])fine.box(join,u+s*w*.285,(sill+barY)*.5,f+.01,.037,barY-sill,.052);
            if(door){
              coarse.box(join,u,sill+.18,f+.015,w-.03,.33,.08);
              fine.box(common.brass,u+w*.28,sill+.89,f+.10,.038,.25,.073,true);
            }
          }
        }
        if(ground&&door){
          coarse.mould(base,l-.045,r+.045,[[sill-.095,front-.16],[sill-.095,front+.16],[sill-.014,front+.22],[sill,front-.12]],true);
        }
        if(missionDoor){
          // Fixed panelled front door, recessed transom above. The field exercise
          // is activated by the marker outside, the facade has no indoor portal.
          const doorY=sill+2.28, d=front-.14, timber=common.wood;
          const inset=paint('#28443f'), accent=paint('#375952');
          const frosted=paint('#526b68',null,{roughness:.48,metalness:.18});
          const rail=(y,height,depth=.087)=>coarse.box(timber,u,y,d,w-.016,height,depth);
          rail(doorY+.026,.126,.14);
          for(const s of [-1,1])coarse.box(timber,u+s*(w/2-.063),sill+1.123,d,.11,2.246,.112);
          const inner=w-.224;
          coarse.box(inset,u,sill+1.12,d-.032,inner,2.24,.088);
          for(const s of [-1,1]){
            const a=u+s*inner*.233;
            coarse.box(accent,a,sill+.496,d+.022,inner*.409,.762,.048);
            coarse.box(inset,a,sill+.496,d+.052,inner*.35,.666,.022);
            coarse.box(frosted,a,sill+1.603,d+.022,inner*.419,1.016,.046);
          }
          rail(sill+.05,.10);rail(sill+1.0,.118);
          coarse.box(timber,u,sill+1.607,d+.056,.05,1.102,.044);
          coarse.box(common.brass,r-.189,sill+1.01,d+.055,.079,.32,.034);
          coarse.box(common.brass,r-.257,sill+1.011,d+.104,.206,.04,.067);
          coarse.box(common.brass,u,sill+.149,d+.059,inner-.056,.072,.022);
          for(const side of [-1,1])coarse.box(timber,u+side*.26,doorY+.27,d,.047,.39,.066);
        }
      }
      if(ground){
        if(rounded){
          const thick=market?.17:.13;
          for(let j=0;j<count;j++){
            const a=Math.PI*(1-j/count),b=Math.PI*(1-(j+1)/count);
            const v=(angle,dt)=>[u+Math.cos(angle)*(w/2+dt),spring+Math.sin(angle)*(rise+dt),front+.074];
            fine.face(trim,[v(a,0),v(b,0),v(b,thick),v(a,thick)]);
          }
          for(const edge of [l-.05,r+.05])fine.box(trim,edge,(sill+spring)/2,front+.039,.095,spring-sill,.095);
          if(market||headType===0)fine.box(trim,u,head+.10,front+.083,.18,.22,.15);
        }
      }else{
        if(true)coarse.mould(trim,l-.14,r+.14,[[sill-.16,front-.018],[sill-.16,front+.075],[sill-.10,front+.21],[sill-.025,front+.23],[sill,front-.018]],true);
        if(market||row===0||style%2===0){
          if(!market && (headType===0 || headType===3 && i%3===1)) {
            const c=i%2?.22:.28;
            fine.face(trim,[[l-.22,head+.11,front+.12],[r+.22,head+.11,front+.12],[u,head+.11+c,front+.12]]);
            fine.mould(trim,l-.23,r+.23,[[head+.035,front],[head+.035,front+.095],[head+.09,front+.18],[head+.15,front+.18]],true);
          }else fine.mould(trim,l-.14,r+.14,[[head+.015,front-.013],[head+.025,front+.065],[head+.12,front+.13],[head+.17,front+.12]],true);
          if(!market||i%3===1)for(const edge of [l-.05,r+.05])fine.box(trim,edge,sill+h*.5,front+.025,.10,h+.14,.087);
        }
      }
    }
    const archSpan = passage ? [passage.u-passageWidth/2,passage.u+passageWidth/2] : null;
    if(scene.userData.handheld){
      // A conservative slice inside each solid wing. Never occlude across an arch.
      const screens=scene.userData.screens??=[];
      const spans=archSpan?[[-half,archSpan[0]],[archSpan[1],half]]:[[-half,half]];
      for(const [a,b] of spans){
        const z=mid+side*(a+b)/2,halfSpan=(b-a)/2-.22-radius;
        if(halfSpan>.5)screens.push({x:face+side*depth*.5,z0:z-halfSpan,z1:z+halfSpan,h:height-.5});
      }
    }
    if(archSpan){
      innerSkin(-half,archSpan[0],0,height);
      innerSkin(archSpan[1],half,0,height);
      innerSkin(archSpan[0],archSpan[1],clearance,height);
    }else innerSkin(-half,half,0,height);
    const shopNames = market ? ['БУЛОЧНАЯ','БУМАГА','БЮРО УЛИЦ','КНИГИ','ЦВЕТЫ','КОФЕ','АТЕЛЬЕ'] : ['КНИГИ','ФОТО','КАФЕ','БАГЕТ','ГАЛЕРЕЯ'];
    for(const bay of allBays) {
      const {left,right,u,i}=bay;
      const span=right-left;
      const pass=bay===passage, entry=bay===mission;
      const door=entry||pass||((i+style)%4===0);
      const wide=pass?passageWidth:entry?Math.min(1.68,span-.38):Math.min(span*(door?.53:.76),3.10);
      const sill=door?.151:.48;
      if(door)thresholds.push([u-wide/2,u+wide/2]);
      const lightwell=!market&&!districtSide && (style===2||style===6)&& i===Math.floor(allBays.length/2);
      recessed(bay,0,clearance,{ground:true,door,passageway:pass,missionDoor:entry,tile:(opts.courtyard||courts&&districtSide&&(Math.floor(i/3)+style)%3?0:8)+(style+i)%8,rounded:pass||!market&&(headType===1||headType===3),row:0,width:wide,sill,head:clearance-(pass?.24:.69)});
      if(!districtSide && !pass && (entry||i%3===1 && (opts.shop||market))) {
        const title=entry?'БЮРО УЛИЦ':opts.shop && !market?opts.shop:shopNames[i%shopNames.length];
        const width=Math.min(span-.43,title.length*.19+.42);
        coarse.box(join,u,clearance-.38,.07,width+.09,.42,.12);
        coarse.panel(sign(title,'',entry?'#345249':style%2?'#554c40':'#694e3b'),u-width/2,u+width/2,clearance-.55,clearance-.21,.139);
      }
      for(let row=0;row<levels;row++){
        const bottom=clearance+row*storey,top=row===levels-1?height:bottom+storey;
        const offset=lightwell?.32:0;
        if(offset){
          for(const edge of [left,right])coarse.box(color,edge,(bottom+top)/2,.16,.12,top-bottom,.35);
          if(row===0)coarse.box(trim,u,bottom-.043,offset/2,span+.11,.108,offset+.074);
          if(row===levels-1)coarse.box(trim,u,top+.011,offset/2,span+.11,.083,offset+.091);
        }
        recessed(bay,bottom,top,{ground:false,door:false,passageway:false,missionDoor:false,tile:(style*3+row+i)%8,rounded:!market&&row===0&&style%3===1,row,width:Math.min(span*.51,1.53),sill:bottom+.43,head:top-.51,front:offset});
        if(!districtSide && !market && row===0 && i%4===2 && [1,3,7].includes(style)){
          const w=Math.min(span-.32,2.1);
          coarse.box(trim,u,bottom+.28,.44,w,.16,.93);
          coarse.box(common.iron,u,bottom+1.09,.86,w,.056,.048);
          for(const end of [-1,1])coarse.box(common.iron,u+end*w*.47,bottom+1.09,.43,.052,.056,.90);
          for(let q=0;q<8;q++)fine.box(common.iron,u-w*.46+w*.92*q/7,bottom+.68,.86,.038,.78,.042);
        }
      }
      if(!districtSide && market && i%4===1 && !pass && !entry){
        const w=Math.min(span-.23,2.75), lo=u-w/2;
        for(let j=0;j<6;j++){
          const a=lo+w*j/6,b=lo+w*(j+1)/6,m=j%2?common.canvas:common.canopy;
          fine.face(m,[[a,clearance-.58,-.01],[b,clearance-.58,-.01],[b,clearance-.85,.91],[a,clearance-.85,.91]]);
          fine.panel(m,a,b,clearance-.99,clearance-.85,.91);
        }
      }
    }
    // Rusticated ground floor, corner quoins and vertical pilasters from street references.
    for(const edge of [-half+.19,half-.19]) {
      for(let y=.30;y<height-.4;y+=.48) {
        const width=(Math.round(y/.48)%2)?.34:.51;
        coarse.box(trim,edge,y, .048,width,.425,.09);
      }
    }
    for(let row=1;row<levels;row++) {
      const y=clearance+row*storey;
      if(style%3!==1) runningMould(trim,-half,half,[[y-.12,.005],[y-.12,.055],[y-.045,.10],[y+.025,.10],[y+.04,0]]);
    }
    if(opts.ornate||style===2||style===5) {
      for(let i=1;i<cuts.length-1;i+=2) {
        const u=cuts[i];
        coarse.box(trim,u,(height+clearance)/2,.035,.23,height-clearance-.35,.10);
        coarse.box(trim,u,height-.50,.09,.38,.16,.17);
        coarse.box(trim,u,clearance+.19,.08,.37,.20,.16);
      }
    }
    // A dressed stone plinth gives walls a clear ground contact without painting shadows on glazing.
    // The stone plinth stops at each threshold, including the open arch.
    let startU=-half;
    for(const [a,b] of [...thresholds,[half,half]]){
      if(a>startU)runningMould(base,startU,a,[[.02,.02],[.02,.09],[.30,.09],[.36,.055],[.38,0]]);
      startU=b;
    }
    runningMould(trim,-half,half,[[clearance-.115,0],[clearance-.08,.135],[clearance+.065,.15],[clearance+.13,.015]]);
    runningMould(trim,-half,half,[[height-.33,-.01],[height-.28,.105],[height-.20,.12],[height-.15,.29],[height-.08,.34],[height+.01,.34],[height+.015,-.08]]);
    const rear=-depth;
    const ridge=height+Math.min(2.08,depth*.19);
    const inset=Math.min(1.5,length*.09);
    roofBatch.face(roof,[[-half,height,.10],[half,height,.10],[half-inset,ridge,rear/2],[-half+inset,ridge,rear/2]]);
    roofBatch.face(roof,[[half,height,rear-.12],[-half,height,rear-.12],[-half+inset,ridge,rear/2],[half-inset,ridge,rear/2]]);
    for(const s of [-1,1]){
      const edge=s*half;
      roofBatch.face(roof,[[edge,height,.10],[edge,height,rear-.12],[edge-s*inset,ridge,rear/2]]);
      const sideBays=Math.max(2,Math.round(depth/2.75)), bayDepth=depth/sideBays;
      const sidePanel=(material,d0,d1,y0,y1,offset=0)=>{
        if(y1<=y0||d1<=d0)return;
        const verts=[[edge+s*offset,y0,d1],[edge+s*offset,y0,d0],[edge+s*offset,y1,d0],[edge+s*offset,y1,d1]];
        coarse.face(material,s<0?verts.reverse():verts);
      };
      sidePanel(sealing,rear,-.29,0,height,-.35);
      for(let k=0;k<sideBays;k++) {
        const d=-(k+.5)*bayDepth, lo=-(k+1)*bayDepth, hi=-k*bayDepth;
        const ww=Math.min(1.20,bayDepth*.52), a=d-ww/2,b=d+ww/2;
        for(let j=0;j<=levels;j++) {
          const bottom=j===0?0:clearance+(j-1)*storey;
          const top=j===0?clearance:j===levels?height:clearance+j*storey;
          const sill=bottom+(j===0?.85:.50),head=Math.min(top-.46,sill+(j===0?1.65:1.75));
          sidePanel(color,lo,a,bottom,top);sidePanel(color,b,hi,bottom,top);
          sidePanel(color,a,b,bottom,sill);sidePanel(color,a,b,head,top);
          const front=edge+s*.012, back=edge-s*.20;
          // An opening has four inward-facing planes, with opposite winding on opposite sides.
          // Returns go through the glass plane, even when viewed nearly parallel to the frontage.
          const inner=back-s*.03;
          for(const d0 of [a,b]){
            const verts=[[front,sill,d0],[inner,sill,d0],[inner,head,d0],[front,head,d0]];
            if((d0===a)===(s>0))verts.reverse();
            coarse.face(lining,verts);
          }
          for(const y of [sill,head]){
            const verts=[[front,y,a],[front,y,b],[inner,y,b],[inner,y,a]];
            if((y===sill)===(s>0))verts.reverse();
            coarse.face(lining,verts);
          }
          sidePanel(sealing,a-.04,b+.04,sill-.04,head+.04,-.225);
          const rect=[[back,sill,b],[back,sill,a],[back,head,a],[back,head,b]];
          if(s<0)rect.reverse(); imageFace(coarse,glass,rect,uvSquare,(style+k+j)%8);
          for (const jamb of [-1,1])coarse.box(trim,edge+s*.045,(sill+head)/2,d+jamb*(ww/2+.055),.10,head-sill+.18,.12);
          coarse.box(trim,edge+s*.07,head+.06,d,.15,.13,ww+.27);
          coarse.box(trim,edge+s*.10,sill-.065,d,.27,.14,ww+.36);
          coarse.box(join,back+s*.04,(sill+head)/2,d,.045,head-sill,.052);
          coarse.box(join,back+s*.04,head-.42,d,.045,.047,ww);
        }
      }
      coarse.box(trim,edge+s*.072,height-.15,rear/2,.22,.21,depth);
      coarse.box(base,edge+s*.04,.22,rear/2,.09,.38,depth);
    }

    if(archSpan){
      for(const [a,b] of [[-half,archSpan[0]],[archSpan[1],half]]){
        const zz=mid+side*(a+b)/2;
        solid(face+side*depth/2,zz,depth,b-a);
        coarse.face(color,[[b,0,rear],[a,0,rear],[a,height,rear],[b,height,rear]]);
      }
      coarse.face(color,[[archSpan[1],clearance,rear],[archSpan[0],clearance,rear],[archSpan[0],height,rear],[archSpan[1],height,rear]]);
    }else{
      solid(face+side*depth/2,mid,depth,length);
      coarse.face(color,[[half,0,rear],[-half,0,rear],[-half,height,rear],[half,height,rear]]);
    }
    // Courtyard elevations need the same depth and scale as the street frontage.
    // Leave the carriage opening clear on both ends.
    const rearBays=Math.max(2,Math.floor(length/3.15));
    for(let bay=0;bay<rearBays;bay++){
      const u=-half+(bay+.5)*length/rearBays;
      for(let level=0;level<levels;level++){
        const y=1.15+level*storey,h=1.48,w=1.12,d=rear-.045;
        if(courts&&level===0&&Math.abs(face)+depth<47){
          const j=side===1?bay:rearBays-bay-1;
          const z=mid+side*u;
          const skip=(side===1&&Math.abs(face+depth-19)<.001&&z>-.5&&z<6.9)
            ||(side===-1&&z< -162&&z> -165)||(side===1&&z< -26&&z> -31);
          if(!skip&&(j===Math.floor(rearBays*.31)||(rearBays>=9&&j===rearBays-2)))continue;
        }
        if(archSpan&&level===0&&u>archSpan[0]-.7&&u<archSpan[1]+.7)continue;
        imageFace(coarse,courts&&(bay*3+level+style)%4===1?litGlass:glass,[[u+w/2,y,d],[u-w/2,y,d],[u-w/2,y+h,d],[u+w/2,y+h,d]],uvSquare,(bay+level+style)%8);
        for(const s of [-1,1])coarse.box(trim,u+s*(w/2+.065),y+h/2,d-.015,.13,h+.22,.15);
        coarse.box(trim,u,y-.07,d-.08,w+.35,.14,.29);
        coarse.box(trim,u,y+h+.07,d-.015,w+.25,.13,.15);
        coarse.box(shape.join,u,y+h/2,d-.065,.055,h,.06);
      }
    }
    if(courts&&Math.abs(face)+depth<47){
       for(const [a,b] of archSpan?[[-half,archSpan[0]],[archSpan[1],half]]:[[-half,half]]){
         coarse.box(base,(a+b)*.5,.207,rear-.028,b-a,.414,.079);
         coarse.box(trim,(a+b)*.5,.439,rear-.047,b-a,.064,.129);
       }
       if(height>8.6)coarse.box(trim,0,3.27,rear-.052,length,.116,.185);
    }
    coarse.box(trim,0,height-.15,rear-.1,length,.21,.23);
    if(!districtSide){
      const down=half-(market?2.34:.31),r=.062;
      coarse.box(common.zinc,down,height*.48,.12,r*2,height*.96,r*2);
      for(let y=.70;y<height;y+=2.43)fine.box(common.iron,down,y,.12,r*2+.047,.056,r*2+.047);
      if(opts.street)coarse.panel(sign(opts.street,market?'6–8':'','#263e61','number'),-half+.46,-half+1.89,2.40,2.91,.131);
      roofBatch.box(base,-half*.45,height+1.09,rear*.39,.65,2.18,.67,true);
      roofBatch.box(common.zinc,-half*.45,height+2.18,rear*.39,.84,.17,.83,true);
    }
    if(!market && !software && style%3!==1 && length>10) {
      const count=Math.max(1,Math.floor(length/8));
      for(let k=0;k<count;k++) {
        const u=-half+(k+.5)*length/count,d=-1.40, y=height+.12;
        roofBatch.box(trim,u,y+.48,d,1.03,1.03,.72,true);
        roofBatch.panel(glass,u-.32,u+.32,y+.10,y+.85,d+.37);
        roofBatch.box(join,u,y+.48,d+.39,.045,.75,.035);
        roofBatch.face(roof,[[u-.64,y+.99,d+.46],[u,y+1.40,d+.46],[u,y+1.40,d-.63],[u-.64,y+.99,d-.63]]);
        roofBatch.face(roof,[[u,y+1.40,d+.46],[u+.64,y+.99,d+.46],[u+.64,y+.99,d-.63],[u,y+1.40,d-.63]]);
        roofBatch.face(trim,[[u-.51,y+.98,d+.38],[u+.51,y+.98,d+.38],[u,y+1.33,d+.38]]);
      }
    }
    coarse.finish();
    roofBatch.finish();
    details.push({meshes:fine.finish(50),x:face,z:mid,len:half});
  }
  building.update=(player,night=0,reach=100)=>{
    litGlass.emissiveIntensity=.045+.84*night;
    for(const {meshes,x,z,len} of details){
      const dx=player.x-x,dz=Math.max(0,Math.abs(player.z-z)-len);
      const visible=dx*dx+dz*dz<Math.min(reach,software?42:74)**2;
      for(const mesh of meshes)mesh.visible=visible;
    }

  };
  return building;
}
