import * as T from './vendor/three.mjs?v=20261201-realism';
export function evening({scene,mat:m,box:b,instance,solid,floor,tree,lamp,bench,wallSign:sign,cylinder,rock,cone,groundHeight,software}){
 const pi=Math.PI;
 const warm=new T.MeshStandardMaterial({color:0xffe6a3,emissive:0xff9f23,emissiveIntensity:1.55});
 warm.userData.streetLamp=true;m.amber.userData.streetLamp=true;
 const red=new T.MeshStandardMaterial({color:0xcb3831,emissive:0xd31306,emissiveIntensity:.75});
 // Catenary lights. Merge bulbs and segments into existing material batches.
 for(let j=0;j<13;j++){
  const z=4-j*14;
  // The anchors continue to ground at breaks in the building frontage.
  if(j===5||j===9||j===10)for(let k of [-1,1]){
    const x=k*7.95;instance(cylinder,m.iron,x,3.64,z,.121,7.28,.121);
    instance(cylinder,m.iron,x,.38,z,.28,.76,.28);
    instance(rock,m.gold,x,7.29,z,.113,.113,.113);solid(x,z,.19,.19);
  }
  for(let n=0;n<16;n++){
   const x=n-8,y=5.8+.022*x*x,ang=Math.atan(.044*x+.022);
   b(x+.5,y+.022*x+.011,z,1.08,.025,.025,m.iron,0,0,ang);
   b(x,y-.1,z,.028,.2,.028,m.bronze);instance(rock,warm,x,y-.22,z,.077,.102,.077)
  }
 }
 // Metro portal, illuminated M.
 b(-7.44,1.74,11,1.14,3.22,4.68,m.slate);solid(-7.13,11,1.52,4.68);
 for(const z of [8.84,13.16]){
  b(-6.63,1.63,z,.74,3.26,.34,m.stone);
  b(-6.61,.39,z,.82,.5,.46,m.slate);
 }
 for(let k=-1;k<=1;k++){
  const z=11+1.26*k;
  b(-6.74,1.22,z,.23,2.18,1.25,m.iron);
  b(-6.6,1.38,z,.062,1.59,1.105,m.glass[k+2]);
  b(-6.54,1.215,z,.055,.06,1.14,m.edge);
  b(-6.50,1.17,z+.37,.057,.52,.057,m.gold);
  b(-6.53,2.23,z,.09,.055,1.15,warm);
 }
 b(-6.61,2.672,11,.66,.738,4.1,m.iron);
 sign('КИТАЙ-ГОРОД',-6.257,2.66,11,3.55,.603,pi/2,'dark');
 b(-6.86,3.13,11,2.07,.26,4.75,m.stone);
 b(-6.86,3.30,11,2.12,.10,4.81,m.iron);
 b(-6.10,2.98,11,.085,.044,4.21,warm);
 for(const s of [-1,1]){
  b(-6.33,3.86,11+s*.58,.21,1.15,.215,red,-s*.275);
  b(-6.33,4.02,11+s*.22,.21,.92,.19,red,s*.53);
  b(-6.33,3.406,11+s*.74,.215,.12,.43,red);
 }
 // Workshop stalls in the alley
 for(let j=0;j<3;j++){let x=11.2+3.06*j,z=-71.4;
 b(x,.5,z,2.7,.96,.96,m.wood);solid(x,z,2.7,1);
 for(let k of [-1,1])b(x+k*1.25,1.5,z,.07,2.8,.07,m.wood);
 for(let k=0;k<8;k++){b(x-1.26+k*.36,2.7,z,.36,.15,1.8,m.canopy[k%2],.18);b(x-1.23+k*.35,1.13,z,.25,.24+(k%3)*.07,.42,m.wall[k%5])}
 sign(['ГРАФИКА','КЕРАМИКА','ПЕЧАТЬ'][j],x,2.18,z+.14,2,.48,0,'light')}
 // Stepped park with sitting terraces
 floor(24,-33,8,11,.034,m.lawn,3);
 for(let i=0;i<4;i++){b(24.4+.68*i,.165*(i+1),-33,.72,.33*(i+1),9,m.stone);b(24.4+.68*i,.33*(i+1),-33,.73,.08,9,m.wood)}
 solid(25.4,-33,2.8,9);
 for(let z of [-37.7,-32,-28.3])tree(27.5,z,.82,0,2);
 bench(20.7,.06,-29.4,true);lamp(21,-36.8);
 // Historic hill. Twin flanking towers and a domed silhouette behind a wall.
 for(let x of [30,39]){instance(cylinder,m.shell,x,3.4,-54,3.2,6.8,3.2);instance(cone,m.copper,x,8,-54,3.5,3.3,3.5);instance(rock,m.gold,x,9.78,-54,.24,.28,.24);solid(x,-54,3.2,3.2)}
 b(34.5,1.75,-54,9,3.5,.55,m.shell);solid(34.5,-54,9,.55);
 b(34.5,3.6,-54,9,.2,.76,m.roof[0]);b(34.5,4,-49,7,8,7,m.shell);solid(34.5,-49,7,7);
 instance(cylinder,m.wall[0],34.5,9,-49,4,3.5,4);instance(rock,m.copper,34.5,10.8,-49,2.35,2.35,2.35);
 instance(rock,m.gold,34.5,13.14,-49,.35,.37,.35);
 b(34.5,13.92,-49,.125,1.64,.15,m.gold);b(34.5,14.20,-49,.88,.13,.15,m.gold);
 // Stone coping, window recesses, spandrels and iron gates.
 for(const x of [30,39]){
  for(const [y,w,h] of [[.28,3.42,.56],[3.75,3.31,.2],[6.58,3.36,.18],[6.84,3.53,.2]])
   instance(cylinder,y<1?m.edge:m.paint,x,y,-54,w,h,w);
  for(let i=0;i<10;i++){
    const a=pi*(i+.5)/5;
    const panel=(d,y,w,h,mat)=>b(x+Math.sin(a)*d,y,-54+Math.cos(a)*d,w,h,.085,mat,0,a);
    for(let y of [2.28,5.27]){
     panel(1.534,y,.52,1.52,m.paint);panel(1.587,y,.374,1.27,m.glass[1]);
     panel(1.631,y+.055,.402,.067,m.edge);panel(1.638,y-.718,.60,.096,m.stone);
    }
  }
 }
 for(const x of [32.15,36.85]){
   b(x,1.96,-54.39,.53,3.92,.48,m.paint);b(x,3.92,-54.39,.77,.24,.68,m.stone);
   b(x,2.74,-54.77,.25,.5,.29,warm);b(x,3.04,-54.74,.34,.12,.41,m.iron);
 }
 b(34.5,1.49,-54.312,3.86,2.98,.16,m.wood);b(34.5,3.22,-54.45,4.05,.26,.4,m.stone);
 for(let i=-6;i<=6;i++)b(34.5+i*.306,1.47,-54.417,.058,2.94,.09,m.iron);
 for(let y of [.29,1.52,2.63])b(34.5,y,-54.46,3.9,.088,.09,m.iron);
 for(let x of [32.4,34.5,36.6]){
  b(x,6.14,-52.535,.89,2.31,.14,m.paint);b(x,6.14,-52.62,.62,1.98,.088,m.glass[0]);
  b(x,6.19,-52.67,.66,.09,.06,m.edge);
 }
 b(34.5,8.05,-49,7.24,.23,7.24,m.edge);
 instance(cylinder,m.paint,34.5,8.36,-49,4.36,.31,4.36);
 // Library colonnade facing the boulevard.
 for(let k=-2;k<=2;k++){
   const z=-124.5+1.09*k;
   b(-22.22,1.87,z,.31,3.74,1,m.glass[k+2]);
   instance(cylinder,m.trim[0],-21.92,1.9,z-.5,.29,3.8,.29);
 }
 solid(-22.04,-124.5,.75,5.65);
 b(-21.81,3.88,-124.5,1.73,.19,6,m.slate);b(-20.92,3.8,-124.5,.055,.07,6,warm);
 sign('БИБЛИОТЕКА',-21.75,3.4,-124.5,4.6,.65,pi/2,'dark');
 const fixtures=scene.userData.lanterns;
 // Baked falloff on pavements, clipped to their actual elevation. The same patches work without WebGL.
 const spot=document.createElement('canvas');spot.width=spot.height=96;
 const brush=spot.getContext('2d'),wash=brush.createRadialGradient(48,48,0,48,48,48);
 for(const [r,a] of [[0,1],[.32,.68],[.74,.12],[1,0]])wash.addColorStop(r,'rgba(255,168,77,'+a+')');
 brush.fillStyle=wash;brush.fillRect(0,0,96,96);
 const map=new T.CanvasTexture(spot);map.colorSpace=T.SRGBColorSpace;map.userData.shade=map.userData.glow=true;
 const pool=new T.MeshBasicMaterial({map,transparent:true,opacity:.18,depthWrite:false,blending:T.AdditiveBlending});
 const plane=new T.PlaneGeometry(3.55,5.46).rotateX(-pi/2);
 for(const f of fixtures){
   const onPavement=groundHeight(f.x,f.z)===.15;
   if(!onPavement)continue;
   if(f.x>8){
      const size=Math.min(5.3,1.98*Math.min(f.x-4.16,33.65-f.x,f.z+136,-119-f.z));
      if(size>0.5){const spot=new T.Mesh(plane,pool);spot.position.set(f.x,.176,f.z);spot.scale.set(size/3.55,1,size/5.46);spot.renderOrder=-2;scene.add(spot);}
      continue;
   }
   const disk=new T.Mesh(plane,pool);disk.position.set(6.09*Math.sign(f.x),.167,f.z);
   disk.renderOrder=-2;scene.add(disk);
 }
 // Broader warm light at display windows and under festoons.
 for(const [x,z,w,d] of [[22.41,-131.46,7,5.3],[31.49,-126,5.38,8.36],[12.9,-120.57,7,3.32],[9.11,-126.44,6,6.6],[17.57,-126.44,6,6.6],[26.67,-126.44,6,6.6]]){
   const o=new T.Mesh(plane,pool);o.position.set(x,.166,z);o.scale.set(w/3.55,1,d/5.46);scene.add(o)
 }
 const data=scene.userData;
 data.illuminate=(p,night)=>{
   pool.opacity=.285*night;
   data.halo.opacity=night*.59;data.lampHalo.opacity=night*.53;
   if(!data.lights)return;
   const closest=fixtures.map(f=>({...f,d:Math.hypot(f.x-p.x,f.z-p.z)})).sort((a,b)=>a.d-b.d);
   for(let i=0;i<data.lights.length;i++){
    const light=data.lights[i],f=closest[i];
    light.position.set(f.x,f.y-.29,f.z);light.intensity=night*19*Math.min(1,Math.max(0,(closest[data.lights.length].d-f.d)/3));
   }
 };
 // The halo is drawn from the actual light source, with depth testing in both renderers.
 {
  const cv=document.createElement('canvas');cv.width=cv.height=128;
  const ctx=cv.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [p,a] of [[0,1],[.12,.6],[.26,.24],[.57,.062],[1,0]])g.addColorStop(p,'rgba(255,173,79,'+a+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const sprite=new T.SpriteMaterial({map:new T.CanvasTexture(cv),transparent:true,opacity:.65,depthWrite:false,blending:T.AdditiveBlending});
  for(let i=0;i<13;i++)for(let x of [-6,-3,0,3,6]){let s=new T.Sprite(sprite);s.scale.setScalar(1.7);s.position.set(x,5.58+.022*x*x,4-i*14+.055);scene.add(s)}
  for(const [x,y,z] of scene.userData.festoons||[]){const s=new T.Sprite(sprite);s.scale.setScalar(1.27);s.position.set(x,y-.05,z);scene.add(s)}
  const lampHalo=sprite.clone();data.lampHalo=lampHalo;
  for(const f of fixtures){
    const glow=new T.Sprite(lampHalo);
    glow.scale.setScalar(1.95);glow.position.set(f.x,f.y,f.z);
    if(!software){
      const offset=new T.Vector3(),center=glow.position.clone();
      glow.onBeforeRender=(renderer,scene,camera)=>{
        offset.subVectors(camera.position,center).normalize().multiplyScalar(.282);
        glow.position.copy(center).add(offset);glow.updateMatrixWorld();
      };
    }
    scene.add(glow)
  }
  scene.userData.halo=sprite;
  if(software)return;
  const lights=(scene.userData.handheld?[0,1]:[0,1,2,3]).map(n=>{const l=new T.PointLight(0xff9b43,12,10,1.9);scene.add(l);return l});scene.userData.lights=lights
 }
}