import * as T from './vendor/three.mjs?v=20261201-realism';

// Local X is lateral, -Z is forward. Sizes in metres before uniform scaling.
// Textured skins are drawn once, shared between compatible figures, and use
// exactly the same UVs in WebGL and the software renderer.
const PI=Math.PI, turn=PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const limit=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const mapCache=new Map(), partCache=new Map();
const colorMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
colorMat.userData.figure=true;
const dye=(hex,k)=>'#'+hex.slice(1).match(/../g).map(s=>Math.round(limit(parseInt(s,16)*k,0,255)).toString(16).padStart(2,'0')).join('');
const wrap=(i,n)=>((i%n)+n)%n;

const skins=['#f2c098','#e5ac84','#b47652','#e8b28e','#c58a63','#915b40','#f6ccab','#cf9979'];
const hairTones=['#372825','#613e2c','#a55433','#d5a666','#342b33','#8b593b','#55433b','#b8a799','#27242a','#64373c'];
// Hairstyle, complexion, hair, width, chin, accessories, eye colour.
const faces=[
 ['bob',1,0,.98,.85,'stud',0],['crop',3,5,1.04,1.06,'round',1],
 ['wave',0,2,.97,.86,'freckle',1],['fade',4,8,1.06,1.17,'',0],
 ['bun',6,1,1,.95,'thin',2],['beanie',2,0,1.03,1.11,'',0],
 ['part',1,0,1.02,1.15,'',2],['tail',5,4,.93,.91,'gold',0],
 ['cap',3,1,1.03,1.04,'',1],['bob',0,3,.97,.96,'round',2],
 ['curl',5,8,1.08,1.06,'',0],['fringe',7,9,.96,.93,'stud',0],
 ['silver',6,7,1.06,1.18,'thin',2],['bun',4,0,.96,.85,'',0],
 ['fade',3,3,1.045,1.12,'freckle',1],['wave',6,5,.95,.95,'stud',2],
 ['beanie',0,2,.94,.96,'round',1],['part',7,6,1.03,1.19,'',0],
 ['curl',2,1,1.01,.92,'gold',0],['tail',3,3,1.03,1.04,'freckle',1],
 ['cap',4,8,.95,.92,'',0],['fringe',1,4,1.04,1.11,'thin',2],
 ['crop',5,8,1,1.04,'',0],['bob',7,1,1,.87,'',1]
];
// Outerwear, fabric, inner layer, trim, trousers, cut, bag.
const outfits=[
 ['denim','436786','f3e5c7','c17853','65463d',.94,''],
 ['coat','995b3b','233f45','e4ad55','2d3846',1.04,''],
 ['knit','e5c692','f7ede0','984037','48546c',.97,''],
 ['hood','516a58','343e32','ead7b3','343648',1.07,''],
 ['varsity','793d43','f1ddba','e0b36b','405971',1.04,''],
 ['mac','c69a68','eeeee2','764535','333f50',.93,'satchel'],
 ['hood','374c7b','e9dbbc','d6a559','987658',1.09,'pack'],
 ['tartan','af613e','f4e3bf','333130','384156',1.02,''],
 ['knit','486e61','f3e6cf','b6c488','665141',.94,'satchel'],
 ['shell','bc533f','f5ddaf','24454b','2b3a43',1.04,''],
 ['denim','4e738b','ecb347','eff0db','3e3942',1,'pack'],
 ['coat','505869','f6e5c7','a75a4c','303344',.96,''],
 ['mac','bfa77a','f7eee2','3f675d','49403b',1.02,''],
 ['tartan','3c6766','efe4cb','203543','433e50',.95,'pack'],
 ['shell','c48935','eddcbb','463c3d','3d514e',1.05,''],
 ['varsity','32545f','dbd2b7','c58845','384757',1,'pack'],
 ['knit','924f59','ecdac1','c39173','454355',.92,''],
 ['hood','72768b','343a43','f1e0c3','283d47',1.13,''],
 ['denim','977065','e0bc81','dbc89e','2b4240',1,'satchel'],
 ['coat','34605a','f3d9ae','935142','463a42',1,''],
 ['shell','29517e','f2ebdc','b34d36','5a4842',.96,'pack']
].map(([type,c,i,t,p,width,bag])=>({type,c:'#'+c,i:'#'+i,t:'#'+t,p:'#'+p,width,bag}));

// Preserve all other residents' identities. Give eight existing walkers
// coordinated hair, makeup and clothing, independent of graphics quality.
const plainHeads=faces.length,plainClothes=outfits.length;
const subculture=[
 // serial, hair shape, complexion, base hair, colour, outfit, accessory
 [10,'twin',6,'#281e39','#ba74fa',0,'hoops'],
 [13,'wave',4,'#281d27','#28c9ae',1,''],
 [16,'bob',0,'#1c1c2a','#e23d65',2,''],
 [19,'tail',1,'#da779c','#ffbadb',3,'phones'],
 [22,'bob',7,'#292233','#ded9eb',4,''],
 [25,'twin',2,'#43213d','#f6549b',5,'hoops'],
 [29,'wave',3,'#222333','#758cfe',3,''],
 [59,'tail',6,'#56417b','#bb96ff',1,'phones']
];
const wardrobe=new Map();
for(const [serial,shape,skin,hair,accent,cl,accessory] of subculture){
 const id=faces.length;
 hairTones.push(hair);
 faces.push([shape,skin,hairTones.length-1,.94+serial%4*.015,.82+serial%3*.037,accessory,serial%3,accent]);
 wardrobe.set(serial,{id,cl:plainClothes+cl});
}
outfits.push(
 {type:'pulse',c:'#252333',i:'#ded9ec',t:'#c595fc',p:'#38374d',width:.94,bag:''},
 {type:'tartan',c:'#8e243e',i:'#191b27',t:'#e5dce2',p:'#262634',width:.93,bag:''},
 {type:'moto',c:'#24202d',i:'#a82542',t:'#e4e6f4',p:'#382c40',width:.93,bag:''},
 {type:'hood',c:'#302941',i:'#e8dae7',t:'#f298c4',p:'#434359',width:1,bag:''},
 {type:'pulse',c:'#2a2634',i:'#ecdfcf',t:'#ef596b',p:'#282835',width:.925,bag:''},
 {type:'moto',c:'#392234',i:'#24202e',t:'#ff91bf',p:'#282937',width:.93,bag:'pack'}
);
function canvasMaterial(key,small,fn){
 if(small)key='phone/'+key;
 if(mapCache.has(key))return mapCache.get(key);
 const cv=document.createElement('canvas');
 cv.width=small?256:512;cv.height=small?128:256;
 const c=cv.getContext('2d');if(small)c.scale(.5,.5);
 c.lineJoin='round';c.lineCap='round';
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const dot=(color,x,y,w,h=w,angle=0)=>{
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,turn);c.fill();
 };
 const line=(color,width,...pts)=>{
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...pts[0]);
   for(const p of pts.slice(1))p.length===2?c.lineTo(...p):c.quadraticCurveTo(...p);
   c.stroke();
 };
 const patch=(color,...pts)=>{
   c.fillStyle=color;c.beginPath();c.moveTo(...pts[0]);
   for(const p of pts.slice(1))p.length===2?c.lineTo(...p):c.quadraticCurveTo(...p);
   c.closePath();c.fill();
 };
 fn(c,rect,dot,line,patch);
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map,roughness:.88});mat.userData.figure=true;
 mapCache.set(key,mat);return mat;
}
const hatTone=id=>id===20?'#21496d':['#a94632','#d09339','#295854','#2d4265'][id%4];
function complexion(id,small){
 const [style,s,h,,,accessory,iris,accent]=faces[id];
 const skin=skins[s],hair=hairTones[h];
 return canvasMaterial('face'+id,small,(c,rect,dot,line,patch)=>{
   // 512 texels around the head, chin at 256. No coincident eye,
   // eyebrow, moustache-like mouth bar or skin under a second hair cap.
   const g=c.createLinearGradient(0,0,0,256);
   g.addColorStop(0,dye(skin,.82));g.addColorStop(.38,skin);g.addColorStop(.78,dye(skin,1.024));g.addColorStop(1,dye(skin,.87));
   rect(g,0,0,512,256);
   const shift=id%3-1,eyeY=131+shift*2;
   const dark=dye(hair,.63),brow=h===3?'#8c5c37':h===7?'#736058':dark;
   const gap=31+id%6,joy=(id%5-1)*2;
   for(const side of [-1,1]){
     c.save();c.translate(256,0);c.scale(side,1);
     const blush=c.createRadialGradient(49,159,3,49,159,34);
     blush.addColorStop(0,'rgba(189,62,47,.22)');blush.addColorStop(1,'rgba(217,107,55,0)');
     dot(blush,48,158,35,18);
     const e=gap,ey=eyeY,wide=12.8+id%3;
     dot('#64302220',e,ey+1,19,10);
     patch('#fff2d6',[e-wide,ey+1],[e-2,ey-11.4,e+wide,ey-1],[e+2,ey+9.4,e-wide,ey+1]);
     dot(['#693f29','#52614b','#41525b'][iris],e-.7,ey,5.8,5.95);
     dot('#241e25',e-.7,ey,3.85,4.88);dot('#fffaf1',e-2.1,ey-2.43,1.79);
     line('#482f29',1.85,[e-wide,ey],[e-1,ey-8,e+wide,ey-2]);
     const up=eyeY-16+shift*2,arch=4+id%7;
     const slope=id%4-2;
     patch(brow,[e-16,up+2],[e-17,up-1],[e+2,up-arch,e+19,up+1+slope],[e+5,up+5-arch,e-13,up+3+id%3]);
     if(accent){
       // Cosmetics live on the skin UVs, not extra face geometry.
       line('#5c30495e',6,[e-wide,ey-2],[e,ey-11,e+wide,ey-4]);
       patch('#282033',[e-wide,ey],[e+2,ey-12,e+wide-1,ey-4],[e+wide+11,ey-10],[e+wide,ey+1],[e+4,ey-8,e-wide,ey+1]);
       if(style==='twin'&&side===1)dot('#462439',e+4,ey+15,2.1,2.1);
       if(style==='bob'&&side===-1)for(let k=0;k<2;k++)dot('#fff4df',e+9+k*5,up+1,2.1);
     }
     if(accessory==='freckle')for(let q=0;q<11;q++)dot('#713b2866',15+((q*17)%42),151+((q*13)%11),1+q%2*.29);
     if(style==='silver')line('#8c514833',1.7,[e-7,ey+10],[e,ey+13,e+12,ey+7]);
     if(accessory==='thin'||accessory==='round'){
       c.strokeStyle=accessory==='thin'?'#514746':'#553b31';c.lineWidth=accessory==='thin'?2.04:3.37;
       c.beginPath();c.ellipse(e,ey+2,23,accessory==='thin'?14:18,0,0,turn);c.stroke();
       line(c.strokeStyle,2.5,[e+23,ey-2],[103,ey-6]);line(c.strokeStyle,2.4,[0,ey-1],[e-23,ey+2]);
       line('#fff9dc70',2.2,[e-14,ey-4],[e-8,ey-8]);
     }
     c.restore();
   }
   const y=192+shift*3;
   dot('#bb5f4526',256,160,11,6);
   dot('#fff8d728',255,154,5,3);
   for(const side of [-1,1])dot('#6330244d',256+side*7.4,162,2.1,1.1);
   // Deliberately light, curved lower lip. Several expressions, none with
   // a solid dark stroke along the upper lip.
   const rose=accent?'#b45366':s===5?'#884d42':s===2||s===4?'#b56855':'#d48272';
   const left=239-id%5,right=273+id%5;
   patch(rose,[left,y-joy],[255,y+3,right,y-joy],[257,y+10+id%4,left,y-joy]);
   line(dye(rose,.84),1.6,[left,y-joy],[256,y+5,right,y-joy]);
   line('#ffe5c869',1.35,[252,y+4],[259,y+4]);
   // Each hairline is part of the continuous skin texture. The sideburns,
   // ears and nape wrap to the rear seam.
   const hat=style==='cap'||style==='beanie',shag=['bob','wave','tail','bun','fringe','twin'].includes(style);
   let points=[];
   for(let x=0;x<=512;x+=2){
     const u=(x-256)/82,d=Math.abs(u),a=u*(id%2?1:-1);
     let y=71+5*Math.sin(5*u)+9*d;
     if(style==='fringe')y=92+12*Math.cos(4*a)+5*Math.cos(a*17);
     if(style==='curl')y=84+8*Math.sin(a*20)+7*Math.cos(a*9);
     if(['part','bob','wave','silver'].includes(style))y=68+28*Math.exp(-((a-.34)**2)/.25)+13*d;
     if(style==='wave')y+=7*Math.sin(a*12);
     if(style==='fade')y=69+10*d;
     if(style==='bun'||style==='tail')y=57+26*d*d;
     if(style==='twin')y=88+6*Math.cos(9*a)+13*d;
     if(accent&&style==='bob')y=94+10*Math.sin(3*u)+5*Math.cos(13*u);
     if(accent&&style==='tail')y+=35*Math.exp(-((u-.35)**2)/.26);
     if(hat)y=92+9*d;
     y=mix(y,shag?187:144,limit((d-.84)*3.2));
     if(d>1.3)y=mix(y,shag?258:207,limit((d-1.3)*1.6));
     points.push([x,y]);
   }
   patch(hair,[0,0],...points,[512,0]);
   if(accent){
     c.save();c.clip();
     if(style==='bob')rect(accent,256,0,256,256);
     else{
       for(const side of [-1,1]){
         const x=256+side*(style==='twin'?47:67);
         const grad=c.createLinearGradient(0,0,0,148);
         grad.addColorStop(0,hair);grad.addColorStop(1,accent);
         line(grad,29,[x-26*side,2],[x+10*side,93,x+6*side,174]);
         line(accent,4,[x-17*side,48],[x+22*side,86,x+22*side,188]);
       }
     }
     c.restore();
   }
   for(let x=3;x<511;x+=6){
     const y=points[x>>1][1]-3;
     line((x%4===1?'#ffffff10':'#12060820'),2,[x,y],[x+(id%2?-20:20),y*.48,x+5,3]);
   }
   if(hat){
     const hue=hatTone(id);
     rect(hue,0,0,512,99);rect(dye(hue,.91),0,79,512,21);rect(dye(hue,1.1),0,79,512,2);
     if(style==='beanie')for(let k=0;k<512;k+=5)rect('#14080723',k,0,1.5,99);
     rect('#efe6ce',249,style==='cap'?59:81,14,15);rect(hue,252,style==='cap'?64:86,8,4);
   }
 });
}

// Lathed, stitched bands with a rear seam. The head and coat each keep a
// single front surface. A duplicate UV at the seam does not add a face.
function surface(angles,levels,point){
 const pos=[],uv=[],idx=[],n=angles.length;
 for(let k=0;k<levels.length;k++){
   const h=levels[k];
   for(let j=0;j<n;j++){
     const a=angles[j],p=point(h,a,k);
     pos.push(p[0],p[1],p[2]);uv.push(.5+a/turn,p[3]);
     if(k&&j){
       const i=k*n+j;
       idx.push(i-n-1,i-1,i, i-n-1,i,i-n);
     }
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(idx);geo.computeVertexNormals();
 const v=geo.attributes.normal;
 for(let k=0;k<levels.length;k++){
    const j=k*n,m=j+n-1;
    const a=new T.Vector3().fromBufferAttribute(v,j).add(new T.Vector3().fromBufferAttribute(v,m)).normalize();
    v.setXYZ(j,a.x,a.y,a.z);v.setXYZ(m,a.x,a.y,a.z);
 }
 geo.computeBoundingSphere();return geo;
}
function parts(key,fn){
 if(!partCache.has(key))partCache.set(key,fn());
 return partCache.get(key);
}
function angles(n){return Array.from({length:n+1},(_,i)=>turn*(i/n-.5))}
function faceGeometry(id,detail){
 const [style,,,,jaw]=faces[id];
 const hat=style==='cap'||style==='beanie',bob=style==='bob'||style==='wave';
 const full=style==='curl'||bob;
 const cap=(hat||full) ? .009 : 0;

 const w=faces[id][3];
 const rows=[
  [.002,.045,.052,-.026],[.016,.063,.071,-.025],[.042,.084,.085,-.018],
  [.068,.098,.096,-.011],[.099,.109,.106,-.005],[.111,.112,.109,-.004],
  [.127,.114,.111,-.002],[.151,.115,.111,0],[.177,.114,.112,.002],
  [.190,.114,.112,.004],[.196,.114+(hat?cap:cap*.34),.112+(hat?cap:cap*.34),.005],
  [.214,.112+cap,.112+cap,.008],[.23,.106+cap,.109+cap,.013],
  [.253,.094+cap,.097+cap,.016],[.275,.065+cap,.071+cap,.015],
  [.293,.035+cap*.36,.038+cap*.36,.015],[.298,.002,.002,.014]
 ];
 const as=angles(detail?24:16);as.push(-.145,.145);if(detail)as.push(-.085,.085);
 as.sort((a,b)=>a-b);
 const geo=surface(as,rows,([y,rx,rz,offset],a,k)=>{
   const lower=limit((.19-y)/.15);
   const crown=limit((y-.17)*11)*limit((.30-y)*14);
   const curl=style==='curl' ? .012*Math.cos(a*11)*crown:0;
   const depth=[0,0,0,.001,.012,.021,.014,.006,.003][k]||0;
   const tip=depth*(.84+.083*(id%5))*Math.exp(-a*a/.014);
   const part=(style==='part'||style==='silver'||style==='wave')?-.017*crown:0;
   const px=rx*(1+(jaw-1)*lower*1.12),pz=rz;
   const ext=style==='beanie'?crown*.019:full ? .027*crown:.003*crown;
   const t=y+ext+curl+.012*(jaw-1)*Math.sin(PI*y/.298);
   return [Math.sin(a)*(px+curl)*w+part,t,offset-Math.cos(a)*(pz+curl)-tip,y/.298];
 });
 const idc=Array.from(geo.index.array),last=(rows.length-1)*as.length;
 for(let j=1;j<as.length-2;j++){
    idc.push(last,last+j+1,last+j);idc.push(0,j,j+1);
 }
 geo.setIndex(idc);
 return geo;
}

// A crescent shell for longer hair. Do not triangulate the hem to the
// chin. This would create a skin-coloured fan under the jaw in profile.
function locks(g,style,hair,w,detail,accent){
 const wave=style==='wave',n=detail?22:14;
 const section=(i)=>{
   const u=i/n, a=1.053+u*(turn-2.106), side=Math.abs(u-.5)*2;
   const fall=(wave?-.077:-.019)+.011*side+.008*Math.cos(a*7);
   const p=(height,r,shift=0)=>{
     const dr=wave ? .007*Math.sin(height*46+a*6):0;
     const b=a+shift*(1-2*u);
     return [Math.sin(b)*(r+dr)*w,height,.012-Math.cos(b)*(r+dr)];
   };
   return [p(.222,.098,.084),p(.109,.087,.075),p(fall+.021,.107,.081),
       p(fall,.129,.054),p(fall+.012,.141,.02),p(.092,.135),p(.189,.13),p(.246,.102,.017)];
 };
 for(let i=0;i<n;i++){
   const a=section(i),b=section(i+1);
   const tone=accent&&(style==='bob'?i<n/2:i<2||i>=n-2)?accent:hair;
   const color=dye(tone,1.016+.069*Math.sin(i*9.1));
   for(let j=0;j<a.length;j++){
     const k=(j+1)%a.length;
     const ends=accent&&wave&&(j===3||j===4)&&i%4!==2;
     g.quad(a[j],a[k],b[k],b[j],j<3?dye(tone,.84):ends?dye(accent,.84):color);
   }
   for(const r of i===0?[a]:i===n-1?[b]:[]){
     const normal=[(i===0?1:-1)*-.4,0,-1];
     for(const [j,k] of [[0,7],[1,6],[2,5]])g.quad(r[j],r[j+1],r[k-1],r[k],color,normal);
   }
 }
}

function fabric(id,small){
 const {type,c:coat,i:inner,t:trim,bag}=outfits[id];
 return canvasMaterial('coat'+id,small,(c,rect,dot,line,poly)=>{
   rect(coat,0,0,512,256);
   const shade=c.createLinearGradient(0,0,0,256);
   for(const [a,t] of [[0,'#1b111535'],[.16,'#ffffff0d'],[.37,'#ffffff00'],[.73,'#14142213'],[.98,'#1910203b']])shade.addColorStop(a,t);
   rect(shade,0,0,512,256);
   const edge=dye(coat,.65),high=dye(coat,1.19),stitch='#ffebca86',zip='#ddcba7';
   if(type==='tartan'){
     for(let q=0;q<512;q+=36){
       rect('#18142555',q,0,13,256);rect('#18142555',0,q,512,13);
       rect('#f6dba96f',q+20,0,2,256);rect('#f6dba96f',0,q+20,512,2);
     }
   }else if(type==='shell'){
     poly(trim,[0,30],[160,69],[256,99],[354,69],[512,30],[512,85],[256,132],[0,85]);
     line(inner,6,[0,34],[160,74],[256,104],[354,74],[512,34]);
   }else if(type==='knit'){
     for(let y=36;y<=220;y+=40){
       rect(trim,0,y,512,10);rect(inner,0,y+14,512,3);
     }
     for(let x=0;x<512;x+=5)rect('#ede5ce1f',x,0,1.7,256);
   }
   rect(edge,0,236,512,20);
   if(type==='varsity'){rect(inner,0,241,512,5);rect(trim,0,250,512,2)}
   for(let i=0;i<512;i+=4)rect('#23151e21',i,236,1.6,20);
   if(['mac','coat','denim','tartan'].includes(type)){
      const formal=type==='mac'||type==='coat';
      const gap=formal?6:23;
      poly(inner,[210,0],[302,0],[256+gap,241],[256-gap,241]);
      if(formal)poly(trim,[224,0],[288,0],[266,70],[238,70]);
      for(const s of [-1,1]){
        c.save();c.translate(256,0);c.scale(s,1);
        poly(high,[42,0],[76,41],[54,41],[67,53],[formal?0:26,formal?143:91]);
        line(edge,1.8,[75,42],[55,42],[67,54],[formal?0:26,formal?143:91]);
        line(edge,2,[43,0],[gap,241]);
        for(let j=0;j<3;j++)dot(zip,formal?16:37-j*2,131+j*39,2.7);
        if(formal)line(edge,4,[53,183],[100,164]);
        else{
          poly('#17132324',[45,82],[93,82],[90,127],[69,136],[46,127]);
          line(stitch,1.35,[45,82],[93,82],[90,127],[69,136],[46,127],[45,82]);
          line(stitch,2,[45,84],[69,97],[93,84]);dot(zip,69,92,2.4);
        }
        c.restore();
      }
   }else if(type==='hood'){
     line(high,3,[203,1],[224,67,256,42],[288,67,309,1]);
     poly('#110f191f',[209,168],[303,168],[336,220],[176,220]);
     for(const s of [-1,1]){
        line(stitch,1.8,[256+s*48,170],[256+s*76,218]);
        line(inner,3.8,[256+s*27,28],[256+s*19,67],[256+s*21,106+s*6]);
        dot(zip,256+s*21,106+s*6,2.9,5);
     }
   }else if(type!=='knit'&&type!=='pulse'&&type!=='moto'){
      rect(edge,251,0,10,241);
      if(type==='shell')rect('#d4cbb7',254,0,3,242);
      else for(let j=0;j<6;j++)dot(inner,256,34+j*35,3.9);
      for(const s of [-1,1])line(inner,5,[256+s*60,205],[256+s*85,153]);
   }
   if(type==='varsity'||type==='shell'||type==='hood'){
      dot(trim,198,84,12,14);dot(coat,198,84,9,11);
      line(inner,2.7,[193,88],[197,78],[201,88],[205,78]);
   }
   for(const d of [40,110,184]){
      line('#080b171a',1.8,[126,d],[154,d+9],[184,d+11]);line('#080b171a',2,[391,d+32],[365,d+30],[348,d+18]);
   }
   if(id>=plainClothes){
     const silver='#dfdfed',ink='#171622';
     function glint(x,y,r,col){
       poly(col,[x,y-r],[x+r*.23,y-r*.19],[x+r*.78,y],[x+r*.2,y+r*.18],
         [x,y+r],[x-r*.2,y+r*.18],[x-r*.78,y],[x-r*.2,y-r*.19]);
     }
     if(type==='pulse'||type==='hood'){
       rect(coat,179,50,154,103);
       // Original screenprint: crescent and orbital sparks.
       dot(trim,253,108,36,37);
       dot(coat,269,96,34,32);
       glint(274,94,23,inner);glint(224,60,10,inner);glint(292,128,10,trim);
       line(inner,3,[191,151],[224,111,308,105]);
       for(let j=0;j<3;j++)line(trim,2.2,[222+j*9,156+j*5],[290-j*8,156+j*5]);
       if(type==='pulse'){
         for(let j=0;j<2;j++)line(j?trim:silver,2.7,[190,28+j*10],[256,99+j*9,322,28+j*10]);
         for(let i=0;i<512;i+=13)rect('#b0adc1',i,238,5,6);
         glint(18,122,57,trim);glint(478,164,18,inner);
       }else{
         for(const s of [-1,1])line(inner,3,[256+s*51,22],[256+s*54,100]);
       }
     }
     if(type==='tartan'){
       glint(256,96,28,silver);glint(266,129,9,trim);
       line('#cac5c8',2.5,[232,39],[256,90],[281,38]);
       rect(ink,409,61,125,108);rect(ink,0,61,103,108);
       for(const x of [0,512]){
         line(silver,3,[x-85,145],[x-36,85],[x-8,127],[x+24,82],[x+81,145],[x-85,145]);
         glint(x,98,19,'#ec596c');
       }
     }
     if(type==='moto'){
       rect(coat,220,10,72,221);
       poly(inner,[206,0],[309,0],[233,125]);
       poly(high,[171,16],[223,33],[203,52],[237,135],[159,58],[184,46]);
       poly(high,[337,8],[281,42],[297,55],[237,131],[351,55],[317,40]);
       line(silver,3.8,[339,12],[232,128],[237,235]);
       for(const s of [-1,1]){
         dot(silver,256+s*60,60,4);line('#b9bac6',4,[256+s*45,168],[256+s*88,143]);
         rect(silver,253+s*45,166,6,16);glint(256+s*86,108,s===1?10:17,trim);
       }
       for(let k=0;k<4;k++)line(k%2?silver:trim,8,[352,22+k*11],[477,52+k*9]);
       rect(ink,0,226,512,23);
       for(let x=1;x<512;x+=15)dot(silver,x,237,2.7);
       rect(silver,233,225,47,24);rect(ink,238,230,37,14);
       line(trim,4,[193,47],[254,107,318,39]);glint(252,74,16,silver);
     }
   }
   // Seams, bag straps and plackets all belong to the fabric UV surface.
   if(bag==='pack')for(const s of [-1,1]){
      const pts=[[256+s*90,1],[256+s*58,94,256+s*86,154],[256+s*154,210]];
      line('#242432',18,...pts);line('#42414a',12,...pts);
      rect('#9a9998',246+s*78,119,20,11);rect('#292731',250+s*78,122,12,5);
   }
   if(bag==='satchel'){
      line('#31232b',17,[192,0],[248,105,347,178],[389,198]);
      line('#744838',11,[192,0],[248,105,347,178],[389,198]);
      rect('#cda878',255,87,18,14);rect('#453736',259,90,10,8);
   }
 });
}


// Non-textured garments, shoes and limbs use continuous cross-sections
// rather than stacks of capped cylinders. Only the two ends are closed.
function band(g,rows,slices=10){
 const points=rows.map(([y,x,z,rx,rz])=>Array.from({length:slices},(_,j)=>{
   const a=j*turn/slices;return [x+rx*Math.sin(a),y,z-rz*Math.cos(a)];
 }));
 for(let k=1;k<rows.length;k++){
   const p=points[k-1],q=points[k],tone=rows[k][5]||rows[k-1][5];
   for(let j=0;j<slices;j++){
      const n=(j+1)%slices;
      g.quad(p[j],q[j],q[n],p[n],tone);
   }
 }
 for(const i of [0,rows.length-1]){
   const [y,x,z,,,color]=rows[i],ring=points[i];
   for(let j=0;j<slices;j++)g.tri([x,y,z],ring[j],ring[(j+1)%slices],color,[0,i?1:-1,0]);
 }
}
// Pleats share their edges, including the contrast yarn. A flared cross
// section leaves clearance for both thighs at the extremes of the stride.
function pleated(g,base,thread,simple=false){
 const count=simple?12:48;
 const ring=(y,rx,rz,a)=>Array.from({length:count},(_,i)=>{
   const t=turn*i/count,k=simple?1:1-a*[0,.006,.045,.02][i%4];
   return [rx*k*Math.sin(t),y,-rz*k*Math.cos(t)];
 });
 const rings=[ring(.636,.254,.243,1),ring(.651,.251,.237,1),ring(.662,.249,.234,1),
  ring(.747,.226,.183,.82),ring(.76,.224,.18,.77),ring(.846,.196,.137,.17),ring(.892,.17,.1,0)];
 const fabric=[base,dye(base,.84),dye(base,.68),dye(base,1.08)];
 const bands=[dye(thread,.65),dye(thread,.48),dye(thread,.42),dye(thread,.61)];
 for(let k=1;k<rings.length;k++){
   const a=rings[k-1],b=rings[k];
   for(let j=0;j<count;j++){
     const n=(j+1)%count;
     const color=(k===2||k===4||!simple&&j%8===1)?bands:fabric;
     g.quad(a[j],b[j],b[n],a[n],color[j%4])
   }
 }
 // Return a short lip at the hem so the back of the fabric has thickness.
 const hem=ring(.644,.239,.23,1);
 for(let j=0;j<count;j++){
   const n=(j+1)%count;
   g.quad(rings[0][j],rings[0][n],hem[n],hem[j],fabric[2]);
 }
}
function coatGeometry(id,seated,detail){
 const {width:w,type}=outfits[id];
 const long=type==='mac'||type==='coat';
 const h=seated ? .921:long ? .765:type==='denim' ? .908:.852;
 const waist=id>=plainClothes?(type==='hood'?.204:.168):.182+(id%5-1)*.008;
 const puffy=type==='hood'||type==='shell',d=puffy?1.12:1;
 const top=type==='hood'?1.435:1.415;
 const r=[
  [h+.005,.128,.081],[h,.211,.141],[h+.032,.213,.143],[h+.051,.216,.147],
  [1.035,waist,.134],[1.135,(waist+.196)/2,.139],[1.232,.208,.146],
  [1.311,.225,.137],[1.352,.202,.115],[1.383,.139,.096],
  [1.393,.091,.077],[top,.074,.065],[top+.002,.047,.044]
 ];
 return surface(angles(detail?20:14),r,([y,rx,rz],a,k)=>{
    const front=Math.max(0,Math.cos(a));
    const hem=limit((1-y)/.13);
    const allowance=k===0?0:hem*(long ? .045:.009)*front;
    const edge=(type==='denim'||type==='tartan')&&Math.abs(a)<.33?-1:1;
    return [rx*w*Math.sin(a),y-.012*hem*edge-.023*limit((y-1.23)/.12)*limit((1.398-y)/.046)*Math.sin(a)**4,-Math.cos(a)*(rz*d+allowance)
     -(seated?(y-h)*.079:0), k===0?0:limit((y-h)/(top-h))];
 });
}

export function citizenBuilder({cached,mesh}){
 return function personModel(serial,seated,detail,seatHeight=.479,small=false){
   const look=!seated&&wardrobe.get(serial);
   const id=look?look.id:wrap(7*serial+2,plainHeads),cl=look?look.cl:wrap(5*serial+3,plainClothes);
   const [style,hue,hairIndex,,,ornament,,accent]=faces[id];
   const outfit=outfits[cl],{type,c:coat,i:inner,t:trim,p:pants,width,bag}=outfit;
   const skirt=look&&[10,16,25].includes(serial);
   const skirtTone=serial===16?'#8b213d':serial===25?'#55304e':'#433654';
   const dark=dye(pants,.75),skin=skins[hue],hair=hairTones[hairIndex];
   const scale=.915+.012*(look?2+serial%7:(serial*13+3)%16);
   // The software renderer substitutes lighter geometry at a distance.
   // Keep the actual joint matrices and UVs, so walking never freezes.
   const far=(o,key,fn)=>{if(!detail)o.farGeometry=cached('far/'+key,fn)};
   const root=new T.Group();
   root.name='Горожанин';root.userData.character={serial,id,cl,style,type,seated,alternative:!!look};root.userData.streetActor=true;
   root.scale.set(scale,scale,scale);
   const create=(parent,key,label,fn,x=0,y=0,z=0)=>{
     const o=mesh(cached('person14/'+key,fn),colorMat,label);
     o.position.set(x,y,z);parent.add(o);return o;
   };
   const head=mesh(parts('face/'+id+'/'+detail,()=>faceGeometry(id,detail)),complexion(id,small),'Лицо');
   if(!detail)head.farGeometry=parts('simpleFace/'+id,()=>{
     const sphere=surface(angles(8),
     [[.003,.057],[.068,.103],[.154,.12],[.222,.12],[.284,.067],[.299,.002]],
     ([y,r],a)=>[Math.sin(a)*r*faces[id][3],y,.067*(y-.151)-Math.cos(a)*r,y/.299]);
     const idx=Array.from(sphere.index.array);
     for(let j=1;j<=6;j++)idx.push(0,j,j+1,45,46+j,45+j);
     sphere.setIndex(idx);return sphere;
   });
   root.add(head);head.position.set(0,1.456,seated?-.066:-.01);
   head.rotation.x=seated?-.31:0;
   const jacket=mesh(parts('coat/'+cl+'/'+seated+detail,()=>coatGeometry(cl,seated,detail)),fabric(cl,small),'Одежда');
   if(!detail)jacket.farGeometry=parts('simpleCoat/'+cl+'/'+seated,()=>{
     const h=seated ? .921:type==='mac'||type==='coat' ? .755:type==='denim' ? .903:.845;
     return surface(angles(8),[[h,.219,.156],[1.10,.195,.143],[1.32,.224,.141],[1.415,.057,.055]],
       ([y,r,d],a)=>[width*r*Math.sin(a),y,-Math.cos(a)*d-(seated?(y-h)*.079:0),(y-h)/(1.415-h)]);
   });
   root.add(jacket);
   const neckZ=seated?-.05:0;
   const trunk=create(root,'body/'+serial+'/'+seated,'Пояс и воротник',g=>{
     const seat=seated?-.05:.003;
     if(skirt)pleated(g,skirtTone,trim);
     band(g,[
       [.739,0,seat,.146,.094,dark],[.788,0,seat,.191,.129,pants],
       [.846,0,seat,.199,.135,pants],[.908,0,0,.187,.128,pants],[.955,0,0,.176,.116,dark]
     ],12);
     // Fully enclosed shoulder and neck transition. A concealed yoke seals
     // the collar opening even when the head turns.
     band(g,[
       [1.369,0,neckZ,.079,.062,coat],[1.393,0,neckZ,.066,.059,coat],
       [1.416,0,neckZ,.059,.055,inner],[1.431,0,neckZ,.057,.055,inner],
       ...(look?[[1.444,0,-.002,.056,.055,skin],[1.458,0,-.004,.056,.056,'#211d2b']]:[]),
       [1.474,0,neckZ-.007,.053,.054,dye(skin,.9)],[1.52,0,neckZ-.011,.058,.055,skin]
     ],12);
     if(look)g.oval(0,1.451,-.061,.008,.007,.004,'#e1deee',6,3);
     if(type==='hood'){
       g.oval(0,1.327,.112+neckZ,.154,.118,.089,dye(coat,.85),10,5);
     }
     if(bag==='pack'&&!seated){
       const color=look?'#20202b':cl%2?'#714435':'#304356';
       band(g,[[.961,0,.17,.12,.068,color],[1.004,0,.176,.159,.088,color],
         [1.301,0,.166,.152,.093,color],[1.37,0,.152,.122,.073,dye(color,1.1)],[1.388,0,.15,.082,.062,color]]);
       g.box(0,1.087,.256,.218,.14,.062,dye(color,.86));
       g.box(0,1.136,.289,.199,.012,.008,'#cdad79');g.box(-.074,1.127,.295,.018,.02,.006,'#f3d590');
       g.box(0,1.235,.262,.064,.045,.009,trim);
       for(const s of [-1,1])g.rod([s*.12,1.294,.158],[s*.151,1.325,.041],.026,.027,'#292632',6);
     }
     if(bag==='satchel'&&!seated){
       const z=-.148;
       band(g,[[.881,.122,z,.06,.042,'#50342c'],[.897,.122,z,.095,.058,'#54342a'],
       [1.032,.122,z,.109,.056,'#8c5136'],[1.055,.122,z,.092,.047,'#633b2e']]);
       g.box(.129,1.015,z-.053,.148,.053,.019,'#744331');
       g.box(.127,.987,z-.066,.019,.032,.011,'#d7ad71');
     }
   });
   far(trunk,'body/'+serial+'/'+seated,g=>{
     if(skirt)pleated(g,skirtTone,trim,true);
     g.rod([0,.746,0],[0,.95,0],.154,.18,pants,6);
     g.rod([0,1.392,neckZ],[0,1.521,neckZ-.007],.058,.053,skin,6);
     if(bag==='pack'&&!seated)g.box(0,1.163,.169,.289,.394,.174,look?'#20202b':cl%2?'#714435':'#304356');
     if(bag==='satchel'&&!seated)g.box(.12,.958,-.145,.192,.153,.106,'#714435');
     if(type==='hood')g.oval(0,1.327,.112+neckZ,.154,.118,.089,dye(coat,.85),7,3);
   });
   create(head,'hair/'+id+'/'+detail,'Уши и причёска',g=>{
      for(const s of [-1,1]){
        if(style==='bob'||style==='wave')continue;
        const x=s*faces[id][3]*.111;
        g.oval(x,.123,.002,.023,.032,.019,dye(skin,.96),7,4);
        if(ornament==='stud'||ornament==='gold')g.oval(x+s*.014,.103,-.012,.009,.01,.009,'#f0c271',6,3);
      }
      if(style==='bob'||style==='wave')locks(g,style,hair,faces[id][3],detail,accent);
      if(style==='twin')for(const s of [-1,1]){
        const x=s*.089;
        g.oval(x,.268,.044,.063,.065,.060,dye(hair,1.18),detail?10:8,5);
        // Space buns, hair ties, enamel clips and closed hoop earrings.
        g.rod([s*.066,.248,.041],[s*.078,.261,.044],.055,.052,accent,9);
        g.oval(s*.085,.239,-.061,.026,.008,.009,accent,7,3);
        for(let i=0;i<8;i++){
          const ring=t=>[s*(.128+.018*Math.sin(t)),.083+.024*Math.cos(t),-.008];
          g.rod(ring(i*turn/8),ring((i+1)*turn/8),.0029,.0029,'#e1deee',4,false);
        }
      }
      if(ornament==='phones'){
        const arc=(t,r,z)=>[(.134+r)*Math.cos(t),.133+(.176+r)*Math.sin(t),.017+z];
        const sections=Array.from({length:17},(_,j)=>[[.011,-.016],[.011,.016],[-.011,.016],[-.011,-.016]].map(([r,z])=>arc(PI*j/16,r,z)));
        for(let k=0;k<16;k++)for(let j=0;j<4;j++){
          const a=sections[k],b=sections[k+1],n=(j+1)%4;
          g.quad(a[j],b[j],b[n],a[n],j===3?'#443b57':'#242331')
        }
        for(const s of [-1,1]){
          g.oval(s*.126,.132,.007,.033,.059,.054,'#232132',10,5);
          g.rod([s*.147,.134,.007],[s*.164,.134,.007],.044,.039,'#525465',12);
          g.rod([s*.163,.134,.007],[s*.166,.134,.007],.032,.03,accent,10);
        }
      }
      if(style==='bun'){
        g.oval(.006,.276,.098,.077,.075,.069,hair,11,6);
        g.rod([0,.238,.091],[0,.25,.095],.069,.064,dye(hair,1.25),10);
      }
      if(style==='tail'){
        g.rod([0,.205,.099],[0,.208,.153],.037,.039,accent||'#976443',9);
        band(g,[[.014,.042,.193,.026,.014,hair],[.082,.038,.187,.051,.035,hair],
          [.15,.024,.166,.054,.044,hair],[.208,0,.148,.04,.034,hair],[.219,0,.152,.028,.022,hair]]);
      }
      if(style==='cap'){
        const colour=hatTone(id);
        // Rounded visor, attached above the eyes.
        g.oval(0,.188,-.135,.109,.009,.098,colour,14,4);
      }
      if(style==='beanie'){
        g.oval(0,.299,.019,.035,.027,.035,dye(hatTone(id),.87),8,4);
      }
   });

   const limbs=[];
   const shoulder=.216*width,sideSteps=detail?10:8;
   for(const side of [-1,1]){
     const sx=side*.102,legW=skirt?.89:type==='mac'||type==='tartan' ? .977:1;
     const at=seated?[-.060,-.395]:[-.376,-.008];
     const leg=create(root,'thigh/'+cl+'/'+seated+detail,'Бедро',g=>{
       // In the seated pose use longitudinal sections from hip to knee.
       const z=seated?-.395:-.008;
       if(seated){
         g.rod([0,.008,.044],[0,-.061,z],.101,.083,pants,sideSteps);
       }else{
         band(g,[[-.38,0,z,.075,.079,pants],[-.30,0,-.009,.083,.086,pants],
           [-.14,0,.006,.094*legW,.096,pants],[-.022,0,0,skirt?.092:.099,skirt?.095:.108,pants],[.043,0,0,.084,.093,pants]],sideSteps);
       }
       g.oval(0,at[0],z,.079,.081,.082,pants,sideSteps,4);
     },sx,.82,.006);
     const shoe=look?'#282636':serial%4===0?'#39404c':serial%4===1?'#925138':serial%4===2?'#e1ddc8':'#44586b';
     const calfKey='calf/'+serial+'/'+seatHeight+'/'+seated;
     const bottom=seated ? .739-seatHeight/scale-.760:-.444;
     const calf=create(leg,calfKey+detail,'Обувь и голень',g=>{
        if(look){
          const boot='#232130',sole='#171521',piping=type==='pulse'?trim:'#a2a3b4';
          // One continuous platform, welt, upper and leg. The tread meets the
          // pavement at the original ankle height in every stride.
          band(g,[
            [bottom,0,-.041,.077,.139,sole],[bottom+.039,0,-.041,.081,.143,sole],
            [bottom+.046,0,-.041,.080,.141,piping],[bottom+.055,0,-.042,.079,.139,boot],
            [bottom+.079,0,-.045,.076,.131,shoe],[bottom+.101,0,-.013,.071,.103,shoe],
            [bottom+.13,0,.005,.066,.081,boot],[bottom+.205,0,.003,.074,.078,'#322e40'],
            [bottom+.231,0,.003,.076,.079,boot],[bottom+.239,0,.003,.077,.08,piping],
            [bottom+.253,0,.005,.078,.079,boot],[bottom+.264,0,.005,.071,.073,pants],
            [-.127,0,.006,.083,.086,pants],[-.074,0,.006,.084,.085,pants],[0,0,0,.073,.075,pants]
          ],sideSteps);
          for(let k=0;k<5;k++){
            const t=bottom+.121+k*.019;
            g.rod([-.032,t,-.071],[.032,t+.008,-.071],.003,.003,piping,4);
          }
          return;
        }
        band(g,[
          [bottom+.066,0,.006,.055,.049,dark],[bottom+.11,0,.011,.059,.053,inner],
          [bottom+.126,0,.011,.064,.067,dark],[bottom+.151,0,.011,.065,.066,dye(pants,1.1)],
          [-.166,0,.014,.078,.075,pants],[-.089,0,.014,.08,.08,pants],[0,0,0,.071,.074,pants]
        ],sideSteps);
        const sole=serial%4===1?'#4b3430':'#d7cdb5';
        band(g,[
         [bottom,0,-.043,.069,.129,dark],[bottom+.025,0,-.043,.077,.136,sole],
         [bottom+.044,0,-.046,.077,.133,shoe],[bottom+.063,0,-.042,.072,.126,shoe],
         [bottom+.089,0,-.008,.07,.092,shoe],[bottom+.109,0,.011,.062,.071,dye(shoe,.83)]
        ],10);
        for(let i=0;i<3;i++)g.rod([-.041,bottom+.076+.009*i,-.107+.017*i],[.041,bottom+.076+.009*i,-.107+.017*i],.004,.004,sole,4);
     },0,at[0],at[1]);
     const sleeve=type==='varsity'?inner:coat;
     const joint=[side*.037,-.22,.013],armKey=serial+'/'+side+seated+detail;
     const arm=create(root,'arm/'+armKey,'Плечо',g=>{
       band(g,[
         [-.278,side*.037,.013,.024,.024,sleeve],[-.256,side*.037,.013,.052,.054,sleeve],
         [-.22,side*.037,.013,.063,.063,sleeve],[-.134,side*.025,.006,.071,.072,sleeve],
         [-.047,side*.009,0,.078,.079,sleeve],[.002,0,0,.081,.082,sleeve],
         [.042,-side*.009,0,.069,.069,sleeve],[.065,-side*.021,0,.045,.045,sleeve],
         [.075,-side*.03,0,.013,.016,sleeve]
       ],sideSteps);
     },side*shoulder,1.293,seated?-.035:0);
     // Round the sleeve without moving the wrist or the hand props.
     const forearm=create(arm,'forearm/'+armKey,'Предплечье и кисть',g=>{
       const elbow=[0,0,0],wrist=seated?[-side*.126,-.105,-.263]:[side*.002,-.218,-.072];
       const cuff=wrist.map((e,i)=>mix(elbow[i],e,.83));
       const mid=wrist.map((e,i)=>mix(elbow[i],e,.937));
       const tip=seated?[-side*.154,-.129,-.336]:[side*.002,-.295,-.098];
       if(look&&(type==='pulse'||type==='tartan')){
         const point=u=>cuff.map(v=>v*u);
         for(let j=0;j<6;j++)g.rod(point(j/6),point((j+1)/6),.06-.009*j/6,.06-.009*(j+1)/6,
          j%2?sleeve:type==='tartan'?'#492333':inner,sideSteps,false);
       }else g.rod(elbow,cuff,.06,.051,sleeve,sideSteps,false);
       g.rod(cuff,mid,.051,.049,look?trim:type==='varsity'?trim:dye(sleeve,.77),sideSteps,false);
       g.rod(mid,wrist,.049,.043,type==='varsity'?coat:dye(sleeve,.86),sideSteps,true);
       g.rod(wrist,tip,.035,.033,skin,8,false);
       g.oval(...tip,.034,.029,.035,skin,7,4);
       if(seated)g.oval(tip[0]+side*.028,tip[1]+.014,tip[2]+.025,.016,.018,.033,skin,6,3);
       else g.oval(tip[0]-side*.022,tip[1]+.03,tip[2]-.022,.022,.035,.022,skin,6,3);
     },...joint);
     far(leg,'leg/'+cl+'/'+seated,g=>{
       g.rod([0,.032,.01],[0,at[0],at[1]],.101,.082,pants,6);
       g.oval(0,at[0],at[1],.081,.081,.082,pants,6,3);
     });
     far(calf,calfKey,g=>{
       g.rod([0,0,0],[0,bottom+.056,0],.079,.066,pants,6);
       g.box(0,bottom+.049,-.042,.14,.098,.25,shoe);
     });
     far(arm,'arm/'+armKey,g=>{
       g.rod([0,.044,0],joint,.08,.063,sleeve,6);
       g.oval(...joint,.063,.065,.063,sleeve,5,3);
     });
     far(forearm,'wrist/'+armKey,g=>{
       const end=seated?[-side*.126,-.105,-.263]:[side*.002,-.218,-.072];
       g.rod([0,0,0],end,.061,.049,sleeve,6);
       g.rod(end,seated?[-side*.154,-.129,-.348]:[side*.002,-.31,-.098],.035,.035,skin,5);
     });
     if(look){
       arm.scale.x=arm.scale.z=type==='hood'?.96:.92;
       arm.position.x*=.98;
     }
     limbs.push({leg,calf,arm,forearm,side});
   }
   return {root,head,limbs};
 };
}

