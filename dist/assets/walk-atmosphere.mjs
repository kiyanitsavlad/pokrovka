import * as THREE from './vendor/three.mjs?v=20261201-realism';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function hash(x,y){let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y);
  let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
function cloud(x,z){
  let n=0,s=.56;
  for(let i=0;i<5;i++){n+=s*noise(x,z);const nx=x*1.91-z*.6;z=z*1.91+x*.6+19;x=nx+11;s*=.49;}
  return n;
}
function panorama(){
  const day=document.createElement('canvas'),dusk=document.createElement('canvas');
  const w=day.width=dusk.width=768,h=day.height=dusk.height=256;
  const c=day.getContext('2d'),e=dusk.getContext('2d'),a=c.createImageData(w,h),b=e.createImageData(w,h);
  for(let j=0;j<h;j++){
    const phi=(.5-(j+.5)/h)*Math.PI,up=Math.sin(phi),radius=Math.cos(phi);
    const grade=Math.pow(clamp(up),.53);
    for(let i=0;i<w;i++){
      const theta=((i+.5)/w-.5)*Math.PI*2,x=Math.cos(theta)*radius,z=Math.sin(theta)*radius;
      const px=x/(.13+Math.max(0,up))*2.15+13,pz=z/(.13+Math.max(0,up))*2.15-8;
      const f=up>0?cloud(px,pz):0;
      const density=clamp((f-.435)*5.7)*clamp(up*12);
      const depth=clamp((f-.49)*3.4+.26*(noise(px-.12,pz+.10)-.5));
      const glow=Math.pow(clamp(x*(-.62)+z*.57+up*.54),23);
      const sun=Math.pow(clamp((x*(-.62)+z*.57+up*.54)/.99945),1800);
      const off=4*(j*w+i);
      for(let k=0;k<3;k++){
        const sky=[211-138*grade,226-79*grade,233-30*grade][k];
        const clouds=[249-54*depth,246-48*depth,233-30*depth][k];
        const evening=[255-229*grade,168-126*grade,135-42*grade][k];
        const after=[245-128*depth,143-54*depth,131+17*depth][k];
        a.data[off+k]=sky+(clouds-sky)*density+glow*[33,21,3][k]+sun*80;
        b.data[off+k]=evening+(after-evening)*density+glow*[47,26,3][k];
      }
      a.data[off+3]=b.data[off+3]=255;
    }
  }
  c.putImageData(a,0,0);e.putImageData(b,0,0);return {day,dusk};
}
export function installAtmosphere(scene,sun,hemi,software){
  const {day,dusk}=panorama();const composite=document.createElement('canvas');composite.width=day.width;composite.height=day.height;
  const ctx=composite.getContext('2d');const tex=new THREE.CanvasTexture(composite);
  tex.mapping=THREE.EquirectangularReflectionMapping;tex.colorSpace=THREE.SRGBColorSpace;
  const env=new THREE.CanvasTexture(day);env.mapping=THREE.EquirectangularReflectionMapping;env.colorSpace=THREE.SRGBColorSpace;
  // Read the animated sky canvas directly. Otherwise a cached environment cube can stay in daylight.
  let dome;
  if(!software){
    tex.mapping=THREE.UVMapping;tex.repeat.x=-1;tex.offset.x=1;
    const material=new THREE.MeshBasicMaterial({map:tex,fog:false,side:THREE.BackSide,depthWrite:false,toneMapped:false});
    dome=new THREE.Mesh(new THREE.SphereGeometry(195,64,32),material);
    dome.renderOrder=-9999;dome.frustumCulled=false;scene.add(dome);
    scene.background=null;scene.environment=env;scene.environmentIntensity=.45;
  }
  scene.add(sun.target);sun.shadow.camera.left=sun.shadow.camera.bottom=-36;sun.shadow.camera.right=sun.shadow.camera.top=36;
  sun.shadow.camera.near=1;sun.shadow.camera.far=160;sun.shadow.normalBias=.042;sun.shadow.bias=-.00016;sun.shadow.mapSize.set(1536,1536);
  const lamps=[],lightWindows=[];
  let last=-1,night=0;
  function prepare(){
    const seen=new Set();
    scene.traverse(o=>{
      if(!o.isMesh||!o.material||o===dome)return;
      const m=o.material;
      if(!m.transparent&&!m.isShaderMaterial){o.castShadow=!o.userData.groundLayer && !o.isSprite && !m.isMeshBasicMaterial;o.receiveShadow=true;}
      if(seen.has(m))return;seen.add(m);
      if(m.emissive && m.emissive.getHex()!==0)lamps.push([m,m.emissiveIntensity]);
      else if(m.isMeshStandardMaterial && m.map?.userData?.glazing && seen.size%3===0){lightWindows.push(m);}
    });
  }
  function update(dt,t,p,mode='day',weather='clear'){
    const target=mode==='cycle'?.5-.5*Math.cos(t/64):mode==='evening'?1:0;
    night+=(target-night)*(1-Math.exp(-dt*2));
    if(Math.abs(night-target)<.004)night=target;
    if(dome)dome.position.set(p.x,1.66,p.z);
    const grade=Math.round(night*40)+(weather==='overcast'?41:0);
    scene.userData.cloudy=weather==='overcast';
    if(grade!==last){
      last=grade;ctx.globalAlpha=1;ctx.drawImage(day,0,0);
      ctx.globalAlpha=night;ctx.drawImage(dusk,0,0);ctx.globalAlpha=1;
      if(scene.userData.cloudy){
        const clouds=ctx.createLinearGradient(0,0,0,composite.height*.66);
        clouds.addColorStop(0,'rgb('+[121-67*night,136-76*night,152-67*night].map(Math.round).join(',')+')');
        clouds.addColorStop(1,'rgb('+[213-65*night,217-67*night,222-52*night].map(Math.round).join(',')+')');
        ctx.fillStyle=clouds;ctx.globalAlpha=.78;ctx.fillRect(0,0,composite.width,composite.height);ctx.globalAlpha=1;
      }
      tex.needsUpdate=true;
      // Each lighting step has a revision so software views can refresh their sky cache.
      scene.environmentIntensity=(scene.userData.cloudy?.37:.45)*(1-.62*night);
      scene.userData.skyImage=composite;scene.userData.skyRevision=grade;
      scene.userData.night=night;
      scene.fog.color.set('#d7d9d0').lerp(new THREE.Color('#a09aaa'),night);
      for(const [m,i] of lamps)m.emissiveIntensity=m.userData.streetLamp?night*(i+1.55):i+night*1.55;
      for(const m of lightWindows){m.emissive.set('#c78443');m.emissiveIntensity=.6*night;}
    }
    const overcast=weather==='overcast';
    scene.fog.density=overcast?.009:.0048;
    sun.intensity=(overcast?.92:2.45)*(1-night*.77);hemi.intensity=1.48-night*.41;
    hemi.color.set('#dfedff').lerp(new THREE.Color('#b9c7ef'),night);
    sun.color.set('#ffe4be').lerp(new THREE.Color('#ffaa77'),night);
    const x=Math.round(p.x/3)*3,z=Math.round(p.z/3)*3;
    sun.target.position.set(x,0,z);sun.position.set(x-46,49-night*22,z+43);
    return night;
  }
  update(1,0,{x:0,z:0});return {prepare,update,sun};
}
