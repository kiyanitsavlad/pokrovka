import * as T from './vendor/three.mjs?v=20261201-realism';
import {paving} from './court-plan.mjs';
import {courtGround} from './court-ground.mjs';
const pi=Math.PI,Q=pi/2;
const steel='#243b40',green='#1d5046',leaf='#647b40',lime='#93a657',sage='#8aa889',gold='#e3ac5b',ivory='#f2e4c4',
 rust='#b95639',navy='#253f5a',stone='#b2a897',basalt='#5a5857',wood='#a66a43',oak='#75442c',wine='#8e3938',teal='#327b79';
const palette=[rust,green,navy,gold,teal,wine];
const woodwork=[wood,'#bd7949','#b57247','#9a5935'];
const plant=['#546942','#688552','#8aa054','#7e9448','#536e46'];
const bloom=['#eea34d','#d36449','#ffe4aa','#ad91cb','#f2d5d9'];

// Static batches have a local bounding sphere. The software renderer drops
// small fittings out of view, WebGL still has only a few calls per block.
function craft(scene,low){
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,low?10:16);
 const pebble=new T.IcosahedronGeometry(1,0),bins=new Map(),paint=new Map();
 const transform=new T.Object3D(),v=new T.Vector3(),normal=new T.Matrix3(),up=new T.Vector3(0,1,0);
 const colors=new T.MeshStandardMaterial({roughness:.83,vertexColors:true});
 function add(geo,x,y,z,w,h,d,c,ry=0,rx=0,rz=0){
   const fine=Math.max(w,h,d)<.49||Math.max(Math.min(w,h),Math.min(w,d),Math.min(h,d))<.094;
   const cell=[Math.floor(x/12),Math.floor(z/12),+fine].join('/');
   if(!bins.has(cell))bins.set(cell,{p:[],n:[],rgb:[],idx:[],fine});
   const {p,n,rgb,idx}=bins.get(cell),i0=p.length/3,att=geo.attributes;
   transform.position.set(x,y,z);transform.scale.set(w,h,d);
   if(typeof ry==='number')transform.rotation.set(rx,ry,rz,'YXZ');
   else transform.quaternion.copy(ry);
   transform.updateMatrix();normal.getNormalMatrix(transform.matrix);
   if(!paint.has(c))paint.set(c,new T.Color(c));const tone=paint.get(c);
   for(let i=0;i<att.position.count;i++){
     v.fromBufferAttribute(att.position,i).applyMatrix4(transform.matrix);p.push(v.x,v.y,v.z);
     v.fromBufferAttribute(att.normal,i).applyNormalMatrix(normal);n.push(v.x,v.y,v.z);
     rgb.push(tone.r,tone.g,tone.b);
   }
   if(geo.index)for(const j of geo.index.array)idx.push(i0+j);
   else for(let j=0;j<att.position.count;j++)idx.push(i0+j);
 }
 function beam(a,b,w,c){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a)),l=v.length();
   add(cube,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,l,w,c,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
 }
 function finish(){
   for(const g of bins.values()){
     const geo=new T.BufferGeometry();geo.setIndex(g.idx);
     for(const [k,q] of [['position',g.p],['color',g.rgb],['normal',g.n]])geo.setAttribute(k,new T.Float32BufferAttribute(q,3));
     geo.computeBoundingSphere();
     const mesh=new T.Mesh(geo,colors);mesh.name=g.fine?'Фурнитура двора':'Дворовая архитектура';
     if(g.fine)mesh.userData.facadeDetail=low?28:46;
     scene.add(mesh);
   }
   bins.clear();
 }
 return {box:(...a)=>add(cube,...a),post:(x,y,z,r,h,c)=>add(tube,x,y,z,r*2,h,r*2,c),rock:(...a)=>add(pebble,...a),beam,finish,add};
}

export function buildCourts({scene,mat,box:large,solid,obstacles,tree,lamp,shrub,software,low}){
 const {box:b,post,rock,beam,finish,add}=craft(scene,low);
 const origin=obstacles.length,trees=[],lamps=[];
 let state=4317;
 const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 function hit(x,z,w,d,name='Предмет'){
   solid(x,z,w,d);obstacles.at(-1).court=name;
 }
 const warm=new T.MeshStandardMaterial({color:'#fff1c8',emissive:'#ffbc6c',emissiveIntensity:1.04});
 warm.userData.streetLamp=true;
 function glow(x,y,z,w,h,d,angle=0){large(x,y,z,w,h,d,warm,0,angle)}
 function image(w,h,draw){
   const scale=scene.userData.handheld&&w>=512?.5:1;
   const cv=document.createElement('canvas');cv.width=w*scale;cv.height=h*scale;
   const c=cv.getContext('2d');c.scale(scale,scale);draw(c,w,h);
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   return tex;
 }
 function print(title,ink=green,sub=''){
   return image(512,128,(c,w,h)=>{
     c.fillStyle=ink;c.fillRect(0,0,w,h);c.lineWidth=2;c.strokeStyle='#ffecb3ac';c.strokeRect(8,8,w-16,h-16);
     c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffefc9';
     c.font='bold '+(sub?48:57)+'px Arial, sans-serif';c.fillText(title,256,sub?49:65,459);
     if(sub){c.font='23px Arial, sans-serif';c.fillText(sub,256,94,452)}
   });
 }
 function panel(x,y,z,w,h,ang,map,lit=false,name='Вывеска'){
   const material=lit?new T.MeshBasicMaterial({map,toneMapped:false}):new T.MeshStandardMaterial({map,roughness:.84});
   if(lit)material.userData.backlit=true;
   const o=new T.Mesh(new T.PlaneGeometry(w,h),material);o.name=name;o.rotation.y=ang;
   o.position.set(x,y,z);o.userData.facadeDetail=48;scene.add(o);
 }
 function frame(x,z,ang=0){
   const s=Math.sin(ang),c=Math.cos(ang);
   const xy=(u,d)=>[x+c*u+s*d,z-s*u+c*d];
   function rect(u,y,d,W,H,D,color,pitch=0){
     const [a,k]=xy(u,d);b(a,y,k,W,H,D,color,ang,pitch);
   }
   function barrier(u,d,W,D,name){
     const [a,k]=xy(u,d);hit(a,k,W*Math.abs(c)+D*Math.abs(s),W*Math.abs(s)+D*Math.abs(c),name);
   }
   function art(u,y,d,W,H,map,light=false,name){
     const [a,k]=xy(u,d);panel(a,y,k,W,H,ang,map,light,name);
   }
   function lit(u,y,d,W,H,D){const [a,k]=xy(u,d);glow(a,y,k,W,H,D,ang)}
   return {rect,barrier,art,lit,xy};
 }
 function light(x,z,h=3.33){
   lamp(x,z,h);obstacles.at(-1).court='Фонарь';lamps.push([x,z]);
 }
 function canopy(x,z,s=1,k=0){
   tree(x,z,s,.019,k);obstacles.at(-1).court='Дерево';trees.push([x,z,s]);
 }
 function tuft(x,z,r=.64,kind=1,flowers=false,y=.028){
   for(let j=0;j<4;j++){
     const a=j*2.39,l=j===0?0:.29*r;
     rock(x+Math.sin(a)*l,y+r*.32,z+Math.cos(a)*l,.44*r,(j===0?.57:.42)*r,.47*r,plant[(kind+j)%5],a);
   }
   if(flowers)for(let k=0;k<8;k++){
     const a=k*2.39,v=(.10+rnd()*.41)*r,u=x+Math.sin(a)*v,t=z+Math.cos(a)*v,h=y+(.67+rnd()*.21)*r;
     b(u,h-.14,t,.014,.28,.014,leaf);
     rock(u,h,t,.068,.071,.061,bloom[(kind+Math.floor(k/5))%5],a);
   }
 }
 function bed(x,z,w,d,k=0,flowers=true){
   const along=w>d,span=Math.max(w,d),s=Math.min(w,d),n=Math.max(1,Math.floor(span/.79));
   hit(x,z,w,d,'Цветник');
   b(x,.139,z,w,.256,d,k%2?basalt:stone);b(x,.28,z,w+.045,.082,d+.045,k%2?wood:ivory);
   b(x,.322,z,w-.19,.041,d-.19,'#503b30');
   for(let i=0;i<n;i++){
     const j=(i+.5-n/2)*span/n;
     tuft(x+(along?j:0),z+(along?0:j),Math.min(.83,s*.74),i+k,flowers&&i%2===0,.335);
   }
 }
 function bench(x,z,a=0,len=2.04,c=steel){
   const {rect:r,barrier}=frame(x,z,a);barrier(0,-.015,len,.612,'Скамья');
   for(const s of [-1,1]){
     const u=s*(len/2-.24);
     for(let v of [-.189,.189])r(u,.243,v,.079,.454,.077,c);
     r(u,.443,0,.108,.073,.556,c);r(u,.653,-.246,.067,.622,.058,c,-.115);
     r(u,.674,.009,.081,.054,.492,c);r(u,.558,.2,.052,.223,.053,c);
   }
   for(let i=0;i<5;i++)r(0,.499,-.212+.106*i,len,.06,.098,woodwork[i%4]);
   for(let i=0;i<3;i++)r(0,.694+.118*i,-.202-.012*i,len,.104,.049,woodwork[(i+2)%4],-.1);
 }
 function bin(x,z){
   post(x,.369,z,.219,.655,steel);
   for(let i=0;i<10;i++){
     let a=i*pi/5;b(x+.214*Math.sin(a),.362,z+.214*Math.cos(a),.117,.534,.029,woodwork[i%4],a);
   }
   post(x,.701,z,.246,.066,steel);post(x,.738,z,.178,.018,'#161c1b');hit(x,z,.47,.47,'Урна');
 }
 function garland(x,z,X,Z,n=14,y=4.02){
   for(const [a,d] of [[x,z],[X,Z]]){
     post(a,y*.5,d,.054,y,steel);post(a,.3,d,.114,.59,steel);post(a,y+.04,d,.079,.13,gold);hit(a,d,.22,.22,'Стойка');
   }
   function knot(i){const t=i/n;return [x+(X-x)*t,y-.071-2.06*t*(1-t),z+(Z-z)*t]}
   for(let i=1;i<=n;i++){
     const p=knot(i);beam(knot(i-1),p,.018,steel);
     if(i!==n){b(p[0],p[1]-.065,p[2],.041,.14,.041,steel);glow(p[0],p[1]-.161,p[2],.09,.119,.09);(scene.userData.festoons??=[]).push([p[0],p[1]-.161,p[2]])}
   }
 }
 // Angular timber pergola with a shaded reading counter and climbing plants.
 function pergola(x,z,a=0,w=5.5,d=3.18){
   const {rect:r,barrier,xy,lit}=frame(x,z,a);
   for(const s of [-1,1]){
     const v=s*(d*.5-.16);
     r(0,2.748,v,w,.184,.146,oak);
     for(const side of [-1,1]){
       const u=side*(w*.5-.22);
       r(u,1.396,v,.168,2.754,.168,wood);r(u,.216,v,.203,.39,.203,steel);
       barrier(u,v,.204,.204,'Пергола');
       const p=xy(u,v),q=xy(u-side*.58,v);
       beam([p[0],2.026,p[1]],[q[0],2.708,q[1]],.096,oak);
       for(let j=0;j<4;j++)rock(p[0],2.8-j*.223,p[1],.36-j*.045,.32,.282,plant[(j+1)%5],j);
     }
   }
   const n=Math.floor(w/.31);
   for(let j=0;j<=n;j++){
     let u=(j/n-.5)*w;r(u,2.89,0,.13,.114,d+.31,woodwork[j%4]);
     if(j%3!==1){
       let p=xy(u,-d*.41);rock(p[0],2.99,p[1],.51,.231,.51+(.5*rnd()),plant[j%5],j);
     }
   }
   for(let u of [-1,1]){r(u,2.557,-d*.5+.16,.174,.32,.167,steel);lit(u,2.39,-d*.5+.16,.207,.19,.207)}
 }
 function table(x,z,a=0,chess=false){
   const {rect:r,barrier}=frame(x,z,a);
   barrier(0,0,1.67,1.23,chess?'Шахматы':'Стол');
   r(0,.413,0,.234,.774,.68,basalt);r(0,.818,0,.85,.081,1.22,oak);
   for(let i=0;i<6;i++)r(0,.866,(i-2.5)*.198,.871,.032,.187,woodwork[i%4]);
   for(let s of [-1,1]){r(s*.664,.237,0,.154,.455,.794,steel);for(let t of [-1,1])r(s*(.673+t*.091),.474,0,.17,.052,1.22,wood)}
   if(chess){
     for(let j=0;j<8;j++)for(let k=0;k<8;k++){
       const u=(j-3.5)*.081,v=(k-3.5)*.081;
       r(u,.89,v,.081,.012,.081,(k+j)%2?ivory:green);
       if((k===0||k===7)&&j%3!==0||k===2&&j===3||k===4&&j===6)r(u,.944,v,.048,.095,.044,k>3?steel:ivory);
     }
   }
 }
 function shadeCafe(x,z,c=wine){
   table(x,z);
   post(x,1.47,z,.032,2.89,steel);post(x,2.94,z,.056,.132,gold);
   const n=10;
   // Alternating stitched panels, each a nonoverlapping angular slice.
   for(let i=0;i<n;i++){
     const geo=new T.CylinderGeometry(.056,1.58,.46,1,1,true,i*2*pi/n,2*pi/n);
     const tris=Array.from(geo.index.array);geo.setIndex(tris.concat(tris.slice().reverse()));
     add(geo,x,2.656,z,1,1,1,i%2?ivory:c);
     const ang=(i+.5)*2*pi/n;
     b(x+1.502*Math.sin(ang),2.351,z+1.502*Math.cos(ang),.976,.152,.036,i%2?ivory:c,ang);
   }
   post(x+.203,.978,z+.33,.059,.19,ivory);
 }


 function windowMap(kind,variant=0){
   return image(512,256,(c,w,h)=>{
     const g=c.createLinearGradient(0,0,w,h);
     g.addColorStop(0,'#1c3038');g.addColorStop(.43,'#70442e');g.addColorStop(.86,'#34251e');g.addColorStop(1,'#182a34');
     c.fillStyle=g;c.fillRect(0,0,w,h);
     for(const x of [100,363]){
       const f=c.createRadialGradient(x,58,8,x,65,136);
       f.addColorStop(0,'#ffb4579b');f.addColorStop(1,'#ffa94200');
       c.fillStyle=f;c.fillRect(x-150,0,300,222);
     }
     for(const y of [86,151,216]){
       c.fillStyle='#bc8a50';c.fillRect(0,y,512,7);c.fillStyle='#34221b';c.fillRect(0,y+7,512,6);
       for(let x=6;x<493;){
         const t=19+rnd()*25,u=9+rnd()*9;
         if(kind==='flower'){
           const j=(x+variant)%5;
           c.fillStyle=leaf;c.fillRect(x+12,y-37,3,33);
           for(let i=0;i<5;i++){
             c.fillStyle=i%2?'#68934e':'#8caa66';c.beginPath();c.ellipse(x+12+(i%2?7:-6),y-17-i*3,9,3,i%2?-.56:.56,0,2*pi);c.fill();
           }
           c.fillStyle=bloom[j];c.beginPath();c.arc(x+14,y-39,7,0,pi*2);c.fill();c.fillStyle=j%2?rust:ivory;c.fillRect(x+3,y-13,22,13);
           x+=32;
         }else if(kind==='books'){
           c.fillStyle=[rust,ivory,'#74868c','#b08955','#9e5541','#497165','#cc914b'][(x+variant)%7];
           c.fillRect(x,y-t,u-1,t);c.fillStyle='#ffe2a087';c.fillRect(x+1,y-t+5,u-3,3);
           x+=Math.ceil(u);
         }else if(kind==='bread'){
           c.fillStyle='#da8740';c.beginPath();c.ellipse(x+25,y-14,24,11,-.28,0,pi*2);c.fill();
           c.fillStyle='#efd095';for(let i=0;i<3;i++)c.fillRect(x+14+i*10,y-18-i*2.7,3,7);
           x+=57;
         }else{
           c.fillStyle=[sage,'#bd7940','#b56c50','#efcf84'][x%4];c.fillRect(x+8,y-t,12,t*.64);
           c.beginPath();c.ellipse(x+14,y-t*.36,13,t*.39,0,0,pi*2);c.fill();x+=35;
         }
       }
     }
     for(const x of [100,363]){
       c.fillStyle='#342829';c.fillRect(x,0,3,36);c.beginPath();c.arc(x,42,19,pi,2*pi);c.fill();c.fillStyle='#ffedb9';c.fillRect(x-16,42,32,5);
     }
     for(const x of [24,306,373]){
       c.fillStyle='#eefbff15';c.beginPath();c.moveTo(x,0);c.lineTo(x+31,0);c.lineTo(x+134,256);c.lineTo(x+101,256);c.fill();
     }
   });
 }
 function shop(x,z,a,title,kind,c=green,W=4.78){
   const {rect:r,barrier,art,lit}=frame(x,z,a);
   barrier(0,0,W,2.38,title);
   r(0,1.492,0,W,2.942,2.38,c);
   r(0,.176,0,W+.1,.286,2.48,steel);
   r(0,3.012,0,W+.31,.165,2.7,steel);r(0,3.145,0,W+.2,.128,2.65,c);
   for(const side of [-1,1]){
     for(let j=0;j<13;j++)r(side*(W/2+.011),1.558,-1.08+j*.18,.05,2.61,.043,side===1?wood:oak);
     r(side*(W/2-.121),1.578,1.216,.143,2.72,.12,wood);
   }
   for(let j=-1;j<=1;j++){
     r(j*W*.304,1.549,-1.208,W*.292,1.75,.057,oak);
     r(j*W*.304,1.55,-1.25,W*.269,1.57,.052,j===0?green:wood);
     for(let k=0;k<8;k++)r(j*W*.304,1.21+k*.1,-1.28,W*.203,.047,.061,steel,.26);
   }
   const w=W-.7;
   r(0,1.635,1.206,w+.13,1.667,.113,wood);art(0,1.62,1.271,w,1.51,windowMap(kind),true,title);
   r(0,.838,1.354,w+.31,.123,.45,oak);r(0,.912,1.361,w+.34,.034,.46,wood);barrier(0,1.38,w+.2,.39,'Прилавок');
   for(let k of [-1,1])r(k*w/6,1.634,1.303,.047,1.511,.046,steel);
   for(let j=0;j<14;j++){
     const u=(j-6.5)*W/14;
     r(u,2.526,1.58,W/14,.052,.928,j%2?ivory:c,.248);r(u,2.362,2.022,W/14,.131,.043,j%2?ivory:c);
   }
   lit(0,2.321,1.368,w,.052,.081);
   r(0,2.895,1.225,Math.min(3.47,w),.503,.17,steel);art(0,2.895,1.317,Math.min(3.44,w-.02),.472,print(title,c),true,title);
   for(let k=0;k<3;k++){
     const u=-w*.32+k*w*.32;
     if(kind==='flower'){
       for(let s of [-1,0,1]){
         r(u+s*.3,1.050,1.435,.247,.245,.232,s===0?ivory:rust);
         for(let j=-1;j<=1;j++){
           const p=u+s*.3+j*.063,h=1.332+rnd()*.12;r(p,h-.121,1.433,.013,.26,.014,leaf);r(p,h,1.436,.081,.099,.098,bloom[(k+j+3)%5]);
         }
       }
     }else if(kind==='books'){
       for(let j=0;j<4;j++)r(u+.036*Math.sin(j),.959+j*.061,1.44,.399,.058,.24,palette[(j+k)%6]);
     }else{
       r(u,.966,1.428,.83,.09,.278,wood);
       for(let j=0;j<5;j++)r(u+(j-2)*.149,1.063,1.45,.117,.137,.157,kind==='bread'?gold:palette[(k+j)%6]);
     }
   }
 }
 function rack(x,z,a=0,c=rust){
   const {rect:r,barrier,xy}=frame(x,z,a);
   barrier(0,0,2.04,.641,'Велопарковка');
   const ring=new T.TorusGeometry(.341,.024,4,22);
   const p=(u,y,v=.028)=>{const [i,j]=xy(u,v);return [i,y,j]};
   for(let s of [-1,1]){
     r(s*.872,.484,-.217,.064,.94,.06,steel);
     add(ring,...p(s*.57,.381),1,1,1,'#262629',a);
     for(let k=0;k<6;k++)beam(p(s*.57,.381),p(s*.57+.335*Math.sin(k*pi/3),.381+.335*Math.cos(k*pi/3)),.008,stone);
   }
   r(0,.957,-.217,1.8,.064,.06,steel);
   for(const [u,y,v,k] of [[-.57,.38,-.166,.81],[-.57,.38,0,.33],[0,.33,-.166,.81],[0,.33,.396,.85],[-.166,.81,.396,.85],[.57,.38,.344,1.017]])beam(p(u,y),p(v,k),.043,c);
   r(-.177,.86,.025,.247,.064,.093,steel);r(.33,1.031,.028,.056,.054,.525,steel);
   r(0,.34,.026,.13,.115,.122,basalt);
 }
 function fountain(x,z){
   hit(x,z,3.13,3.13,'Фонтан');post(x,.253,z,1.55,.47,stone);post(x,.5,z,1.595,.117,ivory);
   post(x,.566,z,1.398,.024,teal);post(x,.765,z,.28,.523,basalt);
   post(x,1.05,z,.46,.12,ivory);post(x,1.28,z,.126,.42,steel);post(x,1.54,z,.242,.133,gold);
   for(let i=0;i<8;i++){
     const p=i*pi/4,s=Math.sin(p),c=Math.cos(p);
     const pt=t=>[x+s*(.113+t),1.425+.89*t-1.566*t*t,z+c*(.113+t)];
     for(let j=0;j<8;j++)beam(pt(j*.135),pt((j+1)*.135),.029,j%3===0?'#ecf8e9':'#8fcacc');
     post(x+s*1.14,.595,z+c*1.14,.123,.063,'#c7e9dc');
   }
 }
 function ping(x,z,a=0){
   const {rect:r,barrier}=frame(x,z,a);
   barrier(0,0,1.53,2.75,'Настольный теннис');
   for(let s of [-1,1]){
     r(0,.394,s*.91,1.09,.73,.208,stone);r(0,.118,s*.91,1.34,.174,.391,basalt);
     r(s*.746,.806,0,.027,.014,2.704,ivory);r(0,.805,s*1.361,1.519,.014,.026,ivory);
     r(s*.802,.881,0,.051,.23,.053,steel);
   }
   r(0,.759,0,1.53,.077,2.743,teal);r(0,.806,0,.012,.014,2.735,ivory);
   for(let j=0;j<4;j++)r(0,.827+j*.039,0,1.62,.017,.041,steel);
   r(0,.975,0,1.618,.034,.032,ivory);
 }
 function hoop(x,z){
   hit(x,z,.391,.61,'Баскетбольная стойка');
   post(x,1.52,z,.103,3.02,green);post(x,.658,z,.195,1.267,navy);
   beam([x,2.192,z],[x,3.164,z+1.06],.069,green);
   b(x,3.005,z+.5,.154,.16,1.14,green);b(x,3.203,z+1.102,1.803,1.185,.103,ivory);
   for(const s of [-1,1]){
     b(x+s*.812,3.203,z+1.16,.038,1,.022,rust);b(x,3.203+s*.5,z+1.16,1.66,.038,.022,rust);
     b(x+s*.3,3.077,z+1.16,.048,.475,.021,rust);b(x,3.077+s*.237,z+1.16,.631,.046,.021,rust);
   }
   b(x,2.879,z+1.232,.177,.066,.182,rust);
   add(new T.TorusGeometry(.238,.022,5,20),x,2.887,z+1.528,1,1,1,rust,0,Q);
   for(let j=0;j<10;j++){
     let a=j*pi/5;
     for(let k of [-.54,.54])beam([x+.224*Math.cos(a),2.884,z+1.528+.224*Math.sin(a)],[x+.151*Math.cos(a+k),2.52,z+1.528+.151*Math.sin(a+k)],.012,ivory);
   }
   for(const s of [-1,1]){b(x+4.57*s,2.077,z-.388,.094,4.1,.09,green);b(x+2.28*s,2.085,z-.388,.085,4.1,.09,green)}
   for(let k=0;k<4;k++)b(x,.19+k*1.27,z-.388,9.25,.069,.077,green);
   for(let k=-22;k<=22;k++)b(x+k*.202,2.082,z-.388,.017,3.77,.018,green);
   hit(x,z-.388,9.25,.09,'Ограждение площадки');
 }
 function greenhouse(x,z){
   const w=4.64,l=6.9;
   // Bays are closed by glazed panes. The two gables follow the roof.
   hit(x,z,w,l,'Оранжерея');
   b(x,.264,z,w,.501,l,basalt);
   for(const s of [-1,1]){
     for(let j=0;j<6;j++){
       const t=z-l*.5+(j+.5)*l/6;
       b(x+s*2.286,1.47,t,.055,2.016,l/6,j%3===1?'#77948a':'#506f68');
       b(x+s*1.143,2.978,t,2.58,.075,l/6,j%3===1?'#acc4b7':'#86a49e',0,0,-s*.426);
       b(x+s*2.319,1.457,t-l/12,.084,2.13,.076,ivory);
       beam([x+s*2.355,2.435,t-l/12],[x,3.52,t-l/12],.086,ivory);
       for(let y of [.57,1.992,2.433])b(x+s*2.316,y,t,.075,.077,l/6,ivory);
     }
     const {rect:r,art}=frame(x,z+s*l/2,s>0?0:pi);
     for(let j=-3;j<=3;j++){
       const h=3.393-Math.abs(j)*.307;
       r(j*.65,h/2,.006,.653,h,.09,'#43675c');r(j*.65-.319,h/2,.072,.054,h,.081,ivory);
     }
     for(let k of [-1,1])beam([x+s*k*2.4,2.433,z+s*(l/2+.059)],[x,3.531,z+s*(l/2+.059)],.116,ivory);
     r(0,2.435,.093,w,.125,.129,ivory);
     r(0,1.222,.087,1.622,2.36,.134,green);r(0,1.316,.177,1.398,1.598,.055,'#719790');
     r(0,1.27,.214,.064,1.98,.081,ivory);r(0,1.413,.212,1.46,.06,.076,ivory);
     r(0,2.776,.152,2.27,.563,.128,green);art(0,2.776,.224,2.24,.537,print('ОРАНЖЕРЕЯ'),true);
   }
   b(x,3.546,z,.13,.131,l+.36,green);
 }


 // Original posters printed on the exhibition boards and cinema screen.
 function poster(id,label){
   return image(768,512,(c,w,h)=>{
     const dark=[navy,green,'#592f36','#172937'][id%4],pale=['#f5c99c','#c9dfb9','#d5d9ef','#ffb77c'][id%4];
     const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,dark);grad.addColorStop(1,pale);
     c.fillStyle=grad;c.fillRect(0,0,w,h);
     c.fillStyle=pale;c.beginPath();c.arc(525,162,100,0,2*pi);c.fill();
     for(let j=0;j<3;j++){
       let x=-15;
       while(x<w){
         const q=43+rnd()*103,y=175+j*97+rnd()*121;
         c.fillStyle=['#866c66','#465565',dark][j];c.fillRect(x,y,q,h-y);
         c.beginPath();c.moveTo(x,y);c.lineTo(x+q*.5,y-13-rnd()*31);c.lineTo(x+q,y);c.fill();
         for(let u=x+9;u<x+q-16;u+=19)for(let v=y+9;v<h;v+=26){
           c.fillStyle=rnd()>.74?pale:'#161c2f79';c.fillRect(u,v,8,14);
         }
         x+=q;
       }
     }
     c.fillStyle='#ffedcd';c.font='bold 54px Arial, sans-serif';c.fillText(label,39,75,643);
     c.fillStyle=dark;c.fillRect(0,426,w,86);c.fillStyle=pale;c.font='bold 25px Arial, sans-serif';c.fillText(['АРХИТЕКТУРА   /   ПЛЕНЭР','ЗАМЕТКИ О ГОРОДЕ','ВЫСТАВКА   /   ВХОД СВОБОДНЫЙ','КИНО ВО ДВОРЕ     20:30'][id%4],38,478);
     c.lineWidth=3;c.strokeStyle='#ffebc35c';c.strokeRect(16,16,w-32,h-32);
   });
 }
 function exhibit(x,z,a,id,title,screen=false){
   const {rect:r,art,barrier,lit}=frame(x,z,a);
   const w=screen?5.7:2.28,h=w*2/3,y=screen?3.03:1.75;
   for(const s of [-1,1]){
     const u=s*(w/2-.16);
     r(u,y/2,0,.108,y,.108,steel);
     r(u,.139,0,.286,.275,.36,basalt);
   }
   r(0,y,0,w+.204,h+.207,.169,steel);r(0,y,.094,w+.084,h+.083,.048,ivory);
   art(0,y,.124,w,h,poster(id,title),true,title);
   const [u,v]=frame(x,z,a).xy(0,-.089);
   panel(u,y,v,w,h,a+pi,poster(id+1,'ПОКРОВКА'),false,title);
   r(0,y+h/2+.116,.13,w+.28,.068,.51,steel);lit(0,y+h/2+.057,.306,w*.83,.053,.04);
   barrier(0,0,w+.23,.352,title);
 }
 function portal(x,z,sign,kind=0){
   const {rect:r,art,lit}=frame(x,z,sign*Q);
   const c=[green,navy,wine,oak][kind%4];
   r(0,1.34,.068,1.739,2.638,.154,stone);r(0,1.29,.151,1.471,2.481,.071,c);
   r(0,2.129,.207,1.194,.509,.065,'#967c58');
   for(let j=-1;j<2;j++)r(j*.37,2.128,.247,.043,.508,.049,c);
   for(let s of [-1,1]){
     r(s*.33,.965,.195,.546,1.46,.049,steel);r(s*.33,.963,.223,.48,1.377,.036,c);
     r(s*.116,1.075,.289,.052,.361,.078,gold);r(s*.791,1.33,.16,.115,2.51,.13,ivory);
     r(s*.778,2.509,.487,.062,.609,.056,steel,-.93);
   }
   r(0,2.747,.434,2.092,.11,1.094,steel);r(0,2.701,.953,2.1,.139,.064,c);
   lit(0,2.65,.465,.692,.053,.157);
   r(0,.089,.257,1.887,.162,.52,basalt);
   art(0,1.584,.26,.761,.201,print('ПОДЪЕЗД  '+(1+kind%6),c),true);
 }
 function back(x,z,len,story,count,style,sign=x<0?-1:1){
   const {rect:r}=frame(x,z,sign*Q);
   for(let i=0;i<story.length;i++){
     const y=story[i];
     for(let j=0;j<count;j++){
       const u=(j-(count-1)/2)*(len/count);
       if(i===0&&j===Math.floor(count/2))continue;
       r(u,y,.078,1.318,1.898,.171,ivory);
       r(u,y,.177,1.078,1.616,.081,(i*7+j)%5===0?'#ab855a':'#42515c');
       r(u,y,.228,.058,1.662,.046,stone);r(u,y+.322,.229,1.102,.047,.049,stone);r(u,y-.939,.144,1.514,.103,.313,stone);
     }
   }
   for(const y of [.309,...story.slice(1).map(a=>a-1.42)])r(0,y,.116,len,.174,.259,stone);
   portal(x,z,sign,style);
 }
 back(-19.39,-115.03,18.33,[1.52,5.51],7,0);
 back(-18.73,-71.65,17.64,[1.67,5.11,9.21],7,2);
 back(-15.84,-86.80,9.02,[1.65],3,1);
 back(20,-105.01,21.22,[1.774,5.77,8.94],7,3);
 back(38,-49,6.8,[1.74,5.31],3,1);
 back(31,-49,6.8,[1.74,5.31],3,1,-1);

 // House numbers, piped water and balcony rails on occupied courtyard fronts.
 // Bay centres use the exact same pitch as street-facades.mjs.
 function service(x,lo,hi,h,k){
   const n=Math.max(2,Math.floor((hi-lo)/3.15)),dx=(hi-lo)/n,sgn=x<0?-1:1;
   let door=Math.max(0,Math.floor(n*.31));
   for(let j=0;j<n;j++){
     const z=lo+(j+.5)*dx;
     if(x===19&&z>-.5&&z<6.9)continue;
     if((x===-19&&z< -162&&z> -165)||(x===19&&z< -26&&z> -31))continue;
     if(j===door||(n>=9&&j===n-2))portal(x,z,sgn,k+j);
     else if((k+j)%3===1&&h>8.3){
       const {rect:r}=frame(x,z,sgn*Q);
       const y=3.821+(k%2)*.214;
       r(0,y,.445,2.074,.146,.93,stone);r(0,y+.99,.864,2.025,.072,.062,steel);
       for(const s of [-1,1])r(s*.983,y+.99,.441,.065,.067,.862,steel);
       for(let i=-6;i<=6;i++)r(i*.162,y+.51,.861,.031,.952,.039,steel);
       r(.239,y+.846,.929,1.133,.227,.214,rust);
       for(let i=0;i<7;i++)r(-.236+i*.16,y+.995,.927,.132,.093+rnd()*.16,.195,i%3===0?ivory:leaf);
     }
   }
   for(const z of [lo+.3,...(hi-lo>23?[hi-.32]:[])]){
     post(x+.107*sgn,h*.489,z,.065,h*.978,'#6c7372');
     for(let y=.622;y<h;y+=2.08)b(x+.115*sgn,y,z,.191,.058,.17,steel);
   }
 }
 for(const [k,q] of [
  [-19,-55.2,-45.49,10.8],[-19,-45.49,-26.37,13.8],[-19,-26.37,-6.4,11.78],[-19,-6.4,23,10.9],
  [19,-19.28,21,7.2],[19,-38.65,-19.28,10.2],[-18,-105.83,-91.33,9.4],[19,-90.77,-72.3,12.9],
  [-19,-156.77,-138.3,13.5],[-19,-183.2,-156.77,13.05],[19,-181.6,-164.7,11.6],
  [-30.2,-16.75,-3.25,8.24],[-30.4,-57.8,-44.2,8.26],[-29.2,-87.05,-72.95,8.33],
  [-31.45,-127.1,-114.9,8.28],[-33.35,-176.5,-163.5,8.09],[35.65,-27.5,-12.5,8.03],
  [35.8,-105,-91,8.12],[42.35,-131,-121,7.9],[44.2,-172.5,-159.5,8.16]
 ].entries())service(...q,k);

 // West side. Follow the service passage out of the book courtyard.
 canopy(-32.8,10.65,1.05,1);canopy(-22.15,13.48,.96,2);canopy(-23,6,.83);canopy(-29.5,-1.03,.86);
 pergola(-26.81,10.64,Q,5.69,3.54);bench(-28.13,10.62,Q);bench(-25.22,10.64,-Q);
 bed(-34.35,4.52,1.15,5.39);bed(-22.91,8.26,3.08,1.24,2);
 shop(-25.8,-1.64,0,'БУКИНИСТ','books',green);table(-27.79,4.63,0,true);table(-25.17,4.63,0);
 light(-21.86,1.32);light(-31.52,-2.14);light(-34.04,15.77);bin(-24.44,12.94);
 garland(-30.87,2.04,-21.65,2.04,12);
 canopy(-33.58,-8.39,.92);canopy(-33.17,-14.72,.89,2);bench(-31.33,-11.28,-Q);light(-34.41,-11.53);
 bed(-21.28,-8.1,.661,2.53,1,false);rack(-20.87,-14.4,Q,teal);
 // Lindens frame a cinema court. The north path passes behind the last row.
 canopy(-23.81,-21.7,1.12,1);canopy(-29.12,-22.87,1.16);canopy(-32.39,-33.5,1.11,2);canopy(-22,-39.16,1.07);
 exhibit(-26.48,-36.3,0,3,'СМЕНА',true);
 for(let z of [-32.88,-30.88])for(let x of [-27.91,-25.03])bench(x,z,pi,2.26);
 bed(-31,-34.29,1.18,4,0);bed(-22,-31.97,1.37,6.44,3);bin(-23.29,-28.62);
 bench(-23.86,-23.94,pi);light(-33.13,-25.72);light(-20.42,-26.4);light(-29.42,-40.42);
 garland(-31.45,-26.46,-21.61,-26.46);exhibit(-34.77,-38.41,Q,0,'ОКНА');
 rack(-32.28,-46.45,Q);canopy(-33.06,-53.49,.9);light(-31.76,-56.27);bed(-21.15,-47.94,.7,3.12,4);light(-19.5,-54.32);
 // Makers' market and quiet lane beside the old house.
 shop(-26.9,-59.61,pi,'ГОНЧАРНАЯ','pots',wine,5.4);shop(-32.8,-62.87,Q,'ХЛЕБ','bread',green,4.1);
 table(-28.7,-65.07,Q);bench(-23.04,-66.42);bed(-21.85,-59.64,3.68,1.24,0);
 bed(-32.95,-67.23,3.68,.89,1);canopy(-23.36,-68.58,.95,1);light(-21.11,-65.41);light(-29.64,-69.43);
 garland(-30.94,-64.041,-20.47,-64.041,16);
 canopy(-32.4,-76.54,.87);canopy(-32.92,-84.4,1.06,2);bench(-30.25,-80,-Q);light(-34.47,-79.67);
 bed(-20.37,-76.48,.645,2.52,1,false);exhibit(-17.7,-85.75,Q,1,'СЛОБОДА');light(-19.81,-87.88);
 // Library garden. Seats under cover, reading desks and a book exchange.
 canopy(-31.2,-91.11,1.26);canopy(-31.7,-97.1,.93);canopy(-21.4,-94.62,1.02,2);
 canopy(-31.77,-109.13,1.13,3);canopy(-23.65,-110.9,.968);
 pergola(-26.54,-96.84,0,5.63,3.28);table(-27.53,-96.7);table(-25.06,-96.7,0,true);
 shop(-21.006,-98.51,pi,'КНИГООБМЕН','books',navy,3.168);
 bench(-32.32,-103.16,0,2.17);bench(-29.21,-93.84,Q);bed(-34.12,-96,1.19,6,2);
 bed(-23.18,-104.13,5.37,1.261,4);light(-29.41,-100.19);light(-20.43,-91.64);light(-22.25,-108.4);light(-33.36,-112.74);
 ping(-26.51,-107.04,Q);exhibit(-33.4,-105.44,Q,2,'ПЕРЕУЛКИ');bin(-21.05,-105.33);
 rack(-33.1,-121.35,Q,green);bed(-34.58,-116.15,1.12,3,3);light(-33.33,-125.32);
 light(-20.46,-117.8);bed(-21.98,-118.21,.789,3.9,4);rack(-20.29,-111.76,Q);
 // Public space in front of the library, clear of the two actors and the entrance.
 light(-25.1,-129.69);light(-12.27,-130.21);bench(-13.1,-135.26);bed(-14,-134,4.6,1.216,3);
 canopy(-9.45,-134.1,.9);bench(-14.86,-124.91,pi);rack(-10.56,-125.26,0,navy);
 exhibit(-32.39,-131.46,Q,2,'ЧИТАЛЬНЯ');bin(-17.34,-129.88);
 // Pocket basketball half-court, gardens and the repair workshop.
 canopy(-22.53,-142.47,1.14,1);canopy(-34.08,-153.5,.9,1);canopy(-22,-158.23,.99);
 hoop(-27.77,-160.9);bench(-22.86,-153.51,-Q);bench(-25.5,-149.69,pi);bin(-23.32,-149.78);
 light(-31.74,-148.32,4.6);light(-23.58,-160.55,4.66);light(-21.24,-139.7);light(-34.67,-142.82);
 bed(-31.46,-145.9,4.79,1.12,4);rack(-24.83,-137.93,0,teal);
 canopy(-21.09,-168.16,.72);bed(-23.68,-172.92,.938,3.16,1);light(-20.37,-175.92);
 rack(-22.76,-164.5);exhibit(-34.87,-167,Q,1,'ЛИНИИ');light(-33.93,-174.73);
 shop(-25.75,-182.06,0,'ВЕЛОЦЕХ','pots',teal,4.32);rack(-22.21,-179.82,0,rust);rack(-29.2,-179.86,0,navy);
 canopy(-33.11,-180.8,.91,2);bench(-31.66,-178.9,0);light(-20.28,-181.95);


 // East side. Keep the sight line from the arch to the flower market open.
 shop(32.62,-6.29,0,'ЦВЕТЫ','flower',green,5.63);
 shop(40.49,-4.43,-Q,'ПЕКАРНЯ','bread',rust,4.36);
 bed(29.126,-3.47,1.278,3.98,2);bed(36.53,-3.24,1.135,3.84,0);
 bed(23.77,-4.09,1.43,4.45,3);bed(24.4,6.51,4.38,1.29);
 canopy(22.69,-8.14,1.15);canopy(32.31,-9.62,1.04);canopy(43.27,-8.39,1.15,3);
 shadeCafe(31.87,-.261,green);shadeCafe(36.31,-.17,rust);shadeCafe(39.19,6.11,green);
 garland(23.76,1.11,41.08,1.11,20);garland(24.04,5.64,41.54,5.64,20);
 light(22.6,-1.32);light(28.98,-8.38);light(38.56,-8.27);light(45.06,-.73);bin(42.32,-1.27);
 canopy(23.97,13.58,1.22,1);canopy(30.42,14.31,1.19);canopy(38.11,14.05,1.29,2);canopy(44.83,10.43,1.12);canopy(43.84,5.08,.96);
 fountain(34.56,10.64);bench(30.43,9.42,Q);bench(38.47,10.27,-Q);bench(34.5,15,pi);
 light(26.39,12.41);light(40.08,12.93);light(45.95,15.51);rack(21.57,9.52,Q);
 bed(34.25,7.364,5.39,1.245,4);bed(44.33,13.76,3.225,1.23,1);bin(29.21,6.98);
 // The passages around the swing remain connected to both the lane and the terraces.
 canopy(39.8,-16.22,1.204,1);canopy(43.89,-21.76,1.062,3);canopy(23.39,-22.91,1.17);
 bed(44.84,-16.23,1.3,4.78,1);bed(36.86,-22.25,1.036,4.72,3);bench(41.38,-19.94,pi);bench(38.01,-26.17,Q);
 light(44.56,-24.29);light(37.31,-13.21);bin(43.12,-14.05);
 bench(25.22,-16.1,-Q);rack(25.34,-24.87,Q,navy);light(21.99,-17.71);
 bed(21.94,-26.23,3.93,1.113,3);canopy(31.57,-34.06,1.23,1);
 ping(31.62,-29.65,Q);exhibit(34.35,-36.64,-Q,0,'НА ГОРКЕ');bench(28.636,-34.3,Q);
 light(33.34,-32.19);light(47.34,-37.382);bed(47.09,-31.58,.612,2.38,1,false);
 // Paths and a contemplative garden flanking the church and towers.
 canopy(22.77,-43.27,.99,1);canopy(22.22,-54.4,1.141);canopy(28.13,-48.9,.813,3);
 canopy(43.84,-52.95,1.187);canopy(40.38,-46.92,.887,2);
 bench(23.641,-46.58,pi);bench(23.552,-51.74);bed(26.85,-49.3,1.233,4.21,4);
 bed(9.68,-41.1,.88,2.38,0);bed(13.13,-55.97,5.252,1.04,1);bed(44.73,-48.61,1.318,3.81,4);
 light(20.27,-40.38);light(11.39,-53.123);light(24.34,-54.81);light(39.54,-50.122);
 bench(41.74,-49.88,-Q);light(45.38,-45.37);
 // Cross alley: sight lines to both mission entrances and the stair to the garden.
 canopy(12.94,-58.72,.87);canopy(26.92,-59.13,1.05);canopy(31.9,-64.7,1.08);canopy(39.19,-64.36,.9);
 bench(15.27,-60.26,pi);bench(23.43,-63.9);bench(37.48,-58.3,pi);bench(44.15,-61.04);
 bed(10.85,-67.77,3.39,1.19,4);bed(24.65,-67.41,3.43,1.36);bed(44.86,-58.24,2.79,1.195,2);
 rack(8.93,-59.6,Q);bin(19.77,-67.83);exhibit(46.09,-63.38,-Q,1,'ТРИ ХОЛМА');
 light(14.83,-64.4);light(28.936,-63.5);light(38.97,-59.59);light(43.93,-66.03);
 // By the garden wall.
 canopy(25.22,-80.54,.877);canopy(24.64,-86.03,1.094,1);bed(23.41,-83.12,1.07,5.1,0);
 bench(22.556,-80.65,-Q);light(20.25,-78.389);light(25.94,-89.87);
 // The study garden behind the palace and a nursery behind the campus.
 bed(23.66,-95.48,1.394,5.04,2);bench(25.271,-101.67,-Q);light(22.45,-102.74);
 canopy(23.32,-92.491,.88);canopy(31.44,-107.12,.964,2);
 table(24.318,-107.014,Q,true);table(27.5,-107.03,Q);light(29.305,-110.113);rack(34.549,-107.154);
 bench(24.25,-112.713,-Q);bench(30.376,-112.408,Q);exhibit(33.4,-112.509,-Q,0,'ПЛАН И ФАСАД');
 greenhouse(40.782,-100.5);
 bed(43.768,-100.239,1.093,6.34,2);bed(40.956,-94.535,5.37,1.18,4);
 bed(40.956,-106.961,5.37,1.18,0);bench(46.21,-99.89,-Q);light(38.236,-96.18);light(44.58,-105.38);
 canopy(41.53,-92.39,1.09);canopy(37.454,-113.67,1.242);canopy(45.013,-116.16,.93,2);
 light(39.819,-110.16);light(35.509,-118.93);light(46.24,-120.83);
 pergola(39.586,-115.408,0,4.24,2.59);bench(39.579,-116.16);rack(39.459,-119.913,0,gold);
 bed(44.155,-123.654,1.06,3.65,3);bench(43.35,-128.17,Q);bin(46.45,-127.716);light(45.42,-133.58);
 // South side of campus, an open workshop and a bike rest stop.
 canopy(38.016,-140.985,1.029);canopy(44.1,-140.088,1.231,2);canopy(31.406,-141.473,1.056);
 bed(41.234,-142.86,5.68,1.068,3);bench(39.45,-139.44,0);bench(29.513,-140.737,-Q);
 light(36.24,-138.761);light(46.498,-143);rack(32.113,-138.713);
 shop(41.52,-151.66,-Q,'ПРОЕКТОР','pots',navy,5.4);exhibit(38.457,-157.29,0,0,'ЧЕРТЁЖ');
 exhibit(37.31,-146.854,pi,2,'МОСКВА');table(37.33,-151.23,Q);table(37.289,-154.139,Q);
 garland(35.6,-156.415,35.6,-146.13,12);light(44.88,-147.005);light(37.634,-158.41);
 canopy(45.208,-150.814,.8);bed(44.524,-157.42,1.093,3.13,1);bench(43.671,-151.824,Q);
 // The approach and ramp to the existing amphitheatre are both open.
 canopy(10.778,-148.577,1.104);canopy(10.203,-156.597,1.094,3);
 bed(13.698,-153.47,1.346,5.26,3);bench(9.307,-152.398,Q);light(12.756,-149.694);
 bench(10.22,-141.768,Q);bed(13.39,-141.028,1.144,3.335,4);light(10.94,-162.64);
 bed(23.838,-163.74,7.199,1.613,2);bench(19.769,-162.382);bench(28.343,-162.548);
 canopy(22.794,-164.812,.859);canopy(30.85,-165.46,.96,2);
 light(20.67,-160.37);light(34.572,-168.701);light(46.132,-166.532);
 rack(45.34,-164.044,Q);bed(45.889,-170.867,.916,2.429,1,false);
 // Last residential green before the edge of the walk.
 pergola(25.953,-170.016,0,6.184,3.19);table(24.481,-170,0,true);table(27.13,-170);
 ping(31.044,-171.398);bench(20.756,-170.837,Q);canopy(22.04,-177.072,1.01,2);canopy(30.67,-180.516,1.18);
 canopy(38.112,-177.742,1.075,3);canopy(45.221,-179.029,.964);canopy(22.462,-181.941,.892);
 light(24.913,-176.248);light(32.138,-173.143);light(40.924,-180.55);bench(35.373,-180.289,Q);
 bench(27.18,-181.856);bed(31.92,-178.28,3.176,1.102,2);bed(42.228,-177.653,1.198,4.309,4);
 rack(36.53,-182.22);exhibit(39.221,-182.606,0,1,'ПОКРОВКА');


 // Plant low ground cover off the hard paths, leaving lawns traversable.
 for(let [x,z,w,d,k] of paving)if(k==='grass'){
   let n=Math.round((w+d)/3);
   for(let j=0;j<n;j++){
     let u=x+(rnd()-.5)*(w-.72),v=z+(rnd()-.5)*(d-.72);
     if(u< -16&&v< -130&&v> -137||u>16&&v< -111&&v> -119||v< -131&&v> -136)continue;
     if(paving.some(([a,t,l,h,key])=>key!=='grass'&&key!=='warm'&&Math.abs(u-a)<l*.5+.52&&Math.abs(v-t)<h*.5+.52))continue;
     if(obstacles.some(o=>!o.moving&&u>o.minX-.75&&u<o.maxX+.75&&v>o.minZ-.75&&v<o.maxZ+.75))continue;
     shrub(u,.026,v,.40+rnd()*.4,j%3);
   }
 }
 // A small exhibition inside the barrel vault on Maroseyka. Everything
 // sits above the skirting and within the side clearance of the player.
 for(const [j,x] of [10.26,13.50,16.74].entries()){
   b(x,3.239,3.16,.684,.158,.36,steel);
   glow(x,3.131,3.16,.555,.077,.245);
   scene.userData.lanterns.push({x,y:2.86,z:3.16});
   const side=j%2;
   const {art,rect:r}=frame(x,side?4.48:1.84,side?pi:0);
   r(0,1.678,.032,1.78,1.24,.088,steel);
   r(0,1.678,.086,1.72,1.18,.024,ivory);
   art(0,1.678,.104,1.606,1.071,poster(j,['АРКИ','ПЕРЕУЛКИ','ДВОРЫ'][j]),true);
 }
 for(const s of [-1,1]){
   const {rect:r,art}=frame(s<0?8.37:18.63,3.16,s*Q);
   r(0,2.703,0,1.78,.417,.093,green);
   for(const a of [-1,1])r(a*.663,3.051,0,.039,.384,.054,steel);
   art(0,2.703,.054,1.746,.383,print(s<0?'ЦВЕТОЧНЫЙ ДВОР':'МАРОСЕЙКА'),true);
   panel(s<0?8.426:18.574,2.703,3.16,1.746,.383,-s*Q,print(s>0?'ЦВЕТОЧНЫЙ ДВОР':'МАРОСЕЙКА'),true);
 }
 finish();
 for(let i=origin;i<obstacles.length;i++)obstacles[i].court??='Озеленение';
 courtGround(scene,obstacles,trees,low);
 // The lighting system in evening.mjs consumes these positions for local
 // light selection. Faint ground washes work in software rendering as well.
 const lightMap=image(96,96,c=>{
   const g=c.createRadialGradient(48,48,0,48,48,48);
   for(const [a,f] of [[0,.9],[.42,.51],[1,0]])g.addColorStop(a,'rgba(255,172,78,'+f+')');
   c.fillStyle=g;c.fillRect(0,0,96,96);
 });
 lightMap.userData.shade=lightMap.userData.glow=true;
 const pool=new T.MeshBasicMaterial({map:lightMap,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
 const ground=new T.PlaneGeometry(4.91,4.91).rotateX(-Q);
 for(const [x,z] of lamps){
   const disc=new T.Mesh(ground,pool);disc.position.set(x,.039,z);disc.name='Свет во дворе';scene.add(disc);
 }
 return {trees,lamps,paving,update:night=>{pool.opacity=.245*night}};
}

