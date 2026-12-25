import * as T from './vendor/three.mjs?v=20261201-realism';
import {beds} from './roads.mjs';

// The accessible path is the continuous central strip at z=-126.5 m.
// Dimensions are in metres, including the 15 cm pavement above the street.
export function promenade({scene,mat:m,box:b,instance:inst,solid,floor,tree,lamp,cylinder,rock,shade,shrub,software}){
 const pi=Math.PI,h=.15;
 let seed=3739;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const paint=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.79,...options});
 const green=paint('#1c4841'),gilt=paint('#c69256',{metalness:.36}),cream=paint('#f3e5c4'),navy=paint('#163e73');
 const timber=['#b16c40','#a46039','#864c31','#9b572f'].map(s=>paint(s));
 const glow=paint('#fff2cd',{emissive:'#ffbc63',emissiveIntensity:1.04});
 glow.userData.streetLamp=true;
 const base=paint('#555351'),metal=paint('#243033'),pearl=paint('#ded3be');
 const flowers=['#e59b7c','#b691ca','#fff6cd','#c95340'].map(s=>paint(s));
 function texture(w,d,fn){
   const scale=scene.userData.handheld&&w>=512?.5:1;
   const el=document.createElement('canvas');el.width=w*scale;el.height=d*scale;
   const ctx=el.getContext('2d');ctx.scale(scale,scale);fn(ctx,w,d);
   const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
 }
 // Mount uncropped artwork on its supporting face. Emissive panes are local
 // to the inside of frames, leaving all projecting woodwork properly shaded.
 function face(name,map,x,y,z,w,d,yaw=0,lit=false){
   const material=lit?new T.MeshBasicMaterial({map,toneMapped:false}):paint('#ffffff',{map});
   if(lit)material.userData.backlit=true;
   const o=new T.Mesh(new T.PlaneGeometry(w,d),material);o.name=name;
   o.position.set(x,y,z);o.rotation.y=yaw;scene.add(o);return o;
 }
 function textSign(str,bg,ink='#ffe6b4',serif=false){
    return texture(1024,160,(c,w,t)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,t);c.fillStyle=ink;c.textBaseline='middle';c.textAlign='center';
      c.font='bold '+(str.length<13?100:75)+'px '+(serif?'Georgia, serif':'Arial, sans-serif');
      c.fillText(str,w/2,t*.54,w-68);
    })
 }
 function rampShade(x,z,w,d,level=.162){
   floor(x,z,w,d,level,shade);
 }
 function post(x,z,y,length,radius,mat){inst(cylinder,mat,x,y,z,radius*2,length,radius*2)}
 const sockets=[];
 const paving=texture(2048,1180,(c,w,d)=>{
    c.scale(w/29.49,d/17);c.translate(-4.16,136);
    c.fillStyle='#72685c';c.fillRect(4.16,-136,29.49,17);
    for(let i=0;i<34;i++){
      const z=-136+i*.5;
      for(let j=0;j<35;j++){
        const x=3.6+j*.90+(i%2)*.45;
        const t=Math.floor(rand()*16)+(z>=-128.5&&z<-124.5?167:145);
        c.fillStyle='rgb('+t+','+(t-7)+','+(t-15)+')';c.fillRect(x+.007,z+.007,.886,.486);
        c.fillStyle='rgba(255,235,185,.21)';c.fillRect(x+.01,z+.007,.876,.015);
      }
    }
    for(const z of [-128.72,-124.5]){
      c.fillStyle='#525251';c.fillRect(4.16,z,29.49,.22);
      for(let j=0;j<63;j++){
        c.fillStyle=j%3===0?'#756d67':'#837e75';c.fillRect(4.16+j*.48,z+.01,.464,.196);
      }
      c.fillStyle='#baa585';c.fillRect(4.16,z+.082,29.49,.05);
    }
    for(const x of [4.23,8.5,17.1,26.18,31.8,33.48]){
      c.fillStyle='#787775';c.fillRect(x,-136,.14,17);
      c.fillStyle='#3c3830';c.fillRect(x+.055,-136,.03,17);
      for(let i=0;i<34;i++){c.fillStyle='#b9ac96';c.fillRect(x,-136+i/2,.14,.015)}
    }
    function occlude(x,z,w,d,t){
       c.save();c.translate(x,z);c.scale(w,d);
       const g=c.createRadialGradient(0,0,.12,0,0,1);
       g.addColorStop(0,'rgba(39,31,33,'+t+')');g.addColorStop(1,'rgba(44,34,42,0)');
       c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    for(const [x,z,w,d] of beds)occlude(x,z,w*.97,d*1.65,.72);
    for(const [x,z,w,d] of [[13,-119,8,2.4],[33.5,-126,4.2,9],[22,-134,6,3],[28,-119,9,2]])occlude(x,z,w,d,.58);
    for(let j=0;j<33000;j++){
      c.fillStyle=j%2?'#362a2021':'#fff9ce20';c.fillRect(4.16+rand()*29.49,rand()*17-136,.018,.018);
    }
 });
 b(18.905,.072,-127.5,29.49,.144,17,m.edge);
 const stone=face('Бульвар · светлый гранит',paving,18.905,.15,-127.5,29.49,17);
 stone.rotation.x=-pi/2;stone.userData.groundLayer=h;
 b(4.21,.078,-127.5,.18,.148,17,m.edge);
 for(let i=0;i<17;i++)b(4.21,.153,-135.97+i,.181,.006,.014,base);
 // Long, planted seat-walls, not individual decorative pots.
 function bed(x,z,w,d,i){
   const s=z<-126?1:-1;
   b(x,.314,z,w,.314,d,base);
   b(x,.379,z,w+.035,.312,d+.035,pearl);
   b(x,.537,z,w-.19,.041,d-.19,m.dirt);
   for(const side of [-1,1]){
     b(x,.536,z+side*(d/2-.05),w+.08,.081,.156,cream);
     b(x+side*(w/2-.05),.536,z,.158,.08,d-.06,cream);
   }
   const len=w-1.08,sz=z+s*(d/2+.198);
   if(i!==4){
     for(const a of [-1,0,1])b(x+a*(len*.5-.25),.356,sz,.093,.419,.415,metal);
     for(let j=0;j<5;j++)b(x,.59,sz+s*(j-2)*.103,len,.079,.095,timber[j%4]);
     b(x,.525,sz,len,.067,.41,metal);
     solid(x,sz,len,.513);rampShade(x,sz,len*1.39,1.93);
   }
   solid(x,z,w+.04,d+.04);
   const scale=[1.12,.88,1.05,1.12,.95][i];
   const tx=x+(i%2?1:-1)*w*.16;
   tree(tx,z,scale,.55,i);
   for(let j=0;j<Math.floor(w*1.6);j++){
     const px=x-w*.5+.44+j*.56;
     if(Math.abs(px-tx)<.27)continue;
     shrub(px,.542,z+(rand()-.5)*.51,.44+rand()*.36,(i+j)%3);
   }
   for(let j=0;j<w*2.7;j++){
     const px=x+(w-.66)*(rand()-.5),pz=z+s*(d*.5-.28-rand()*.19);
     const py=.72+rand()*.235;
     post(px,pz,(py+.55)/2,py-.55,.011,m.leaves[(i+2)%6]);
     inst(rock,flowers[(i+(j%4===0?2:0))%4],px,py,pz,.032,.031+rand()*.036,.032);
   }
 }
 beds.forEach((v,i)=>bed(...v,i));
 for(const [x,z] of [[14.9,-133.9],[29.98,-122.6],[31.1,-129.09]])lamp(x,z,3.54);
 // Backlit lobby, shelving, interior doors and reflected skyline.
 const lobby=texture(1024,512,(c,w,t)=>{
   const bg=c.createLinearGradient(0,0,0,t);
   for(const [a,ink] of [[0,'#383935'],[.18,'#c38d53'],[.47,'#ffe2a1'],[.78,'#ac6541'],[1,'#463c39']])bg.addColorStop(a,ink);
   c.fillStyle=bg;c.fillRect(0,0,w,t);
   for(let i=0;i<9;i++){
     c.fillStyle='#624331';c.fillRect(20+125*i,125,98,253);
     for(let j=0;j<4;j++){
       c.fillStyle='#b07745';c.fillRect(20+125*i,174+j*60,98,7);
       for(let k=0;k<11;k++){
         c.fillStyle=['#deb37b','#a55b3a','#9b8b68','#654b34','#635348','#e6c696'][Math.floor(rand()*6)];
         let h=24+rand()*21;c.fillRect(23+125*i+k*8,174+j*60-h,7,h);
       }
     }
   }
   // The central two panes look down the lobby, clear of the stacks.
   c.fillStyle='#956b4a';c.fillRect(385,14,254,492);c.fillStyle='#253444';c.fillRect(412,76,200,248);
   c.fillStyle='#405669';c.fillRect(431,100,162,210);
   c.fillStyle='#ddb276';c.beginPath();c.moveTo(385,510);c.lineTo(430,312);c.lineTo(593,312);c.lineTo(639,510);c.fill();
   c.fillStyle='#fff5c3';c.fillRect(415,27,194,16);c.fillRect(440,60,144,9);
   c.fillStyle='#bd8862';c.fillRect(507,88,9,224);
   for(let i=0;i<5;i++){
      let x=65+i*229;c.fillStyle='#2d302c';c.fillRect(x,0,4,125);
      const g=c.createRadialGradient(x,135,0,x,135,107);
      g.addColorStop(0,'#ffecb6');g.addColorStop(1,'#ffbd5200');c.fillStyle=g;c.fillRect(x-110,16,220,224);
      c.fillStyle='#fff4bf';c.beginPath();c.arc(x,133,19,0,pi*2);c.fill();
   }
   c.fillStyle='#553926';c.fillRect(0,341,385,95);c.fillRect(639,341,385,95);c.fillStyle='#cea06f';c.fillRect(0,337,385,8);c.fillRect(639,337,385,8);
   for(let i=0;i<8;i++){if(i===3||i===4)continue;c.fillStyle='#48352f';c.fillRect(i*152-20,296,73,43)}
   const film=c.createLinearGradient(0,0,w,50);film.addColorStop(0,'#1a3b5f87');film.addColorStop(.51,'#29394d18');film.addColorStop(1,'#22364d9b');
   c.fillStyle=film;c.fillRect(0,0,w,t);
   for(let i=0;i<8;i++){c.beginPath();c.moveTo(i*165,0);c.lineTo(i*165-169,t);c.lineTo(i*165-94,t);c.lineTo(i*165+75,0);c.fillStyle='#f0f3ff12';c.fill()}
 });
 function campus(){
   const z=-126;
   // Deep brass-lined entrance, a continuous glazed ground floor and two enamel pylons.
   b(33.19,2.185,z,.96,4.07,9.95,metal);
   solid(33.18,z,1.05,9.97);
   face('Читальный зал',lobby,32.699,1.642,z,9.28,2.935,-pi/2,true);
   for(let j=-4;j<=4;j++){
     const v=z+j*1.155;
     b(32.657,1.67,v,.099,3.04,.082,metal);
     b(32.60,1.67,v,.021,3.04,.018,gilt);
   }
   for(const y of [.27,2.55,3.08])b(32.634,y,z,.135,y===.27?.19:.076,9.31,metal);
   for(const i of [-1,1]){
     for(let j=0;j<2;j++)b(32.602,.75+j*.49,z+i*.216,.127,.026,.026,gilt);
     b(32.534,1,z+i*.216,.036,.67,.036,gilt);
     for(const x of [32.80,31.31]){
       b(x,1.79,z+4.13*i,.33,3.28,.45,pearl);b(x,.32,z+4.13*i,.38,.34,.49,base);
       if(x<32)solid(x,z+4.13*i,.38,.49);
     }
     b(32.69,1.65,z+i*4.82,.4,3.06,.39,pearl);
     b(32.60,1.376,z+i*2.85,.161,.064,3.26,gilt);
     for(let j=0;j<5;j++)b(32.65,.58+j*.72,z+4.81*i,.36,.025,.42,base);
   }
   b(32.17,3.26,z,2.91,.158,9.81,timber[2]);
   b(32.17,3.578,z,2.92,.516,9.89,navy);
   b(32.17,3.896,z,3.04,.134,10,metal);
   b(30.70,3.308,z,.029,.035,9.87,gilt);
   face('Высшая школа экономики',textSign('ВЫСШАЯ  ШКОЛА  ЭКОНОМИКИ','#153457','#fff3d4'),30.699,3.58,z,6.85,.505,-pi/2,true);
   for(let j=-3;j<=3;j++)b(31.69,3.159,z+j*1.22,.71,.041,.045,glow);
   const banner=texture(256,640,(c,w,t)=>{
     c.fillStyle='#153969';c.fillRect(0,0,w,t);c.fillStyle='#fff4d8';
     c.font='bold 80px Georgia, serif';c.textAlign='center';c.fillText('ВШЭ',128,125,225);
     c.fillRect(22,164,212,3);c.font='bold 25px Arial';c.fillText('КАМПУС',128,211);
     c.strokeStyle='#c9d6f3';c.lineWidth=4;
     for(let i=0;i<9;i++){c.beginPath();c.arc(128,540,40+i*18,pi,2*pi);c.lineTo(168+i*18,t);c.stroke()}
   });
   for(const sign of [-1,1]){
      const zz=z+sign*3.97;
      b(32.87,6.857,zz,1.65,.09,.08,metal);
      b(32.14,5.405,zz,.066,2.84,1.1,navy);
      face('Знамя кампуса',banner,32.099,5.405,zz,1.10,2.82,-pi/2,true);
      b(32.136,3.992,zz,.088,.055,1.18,gilt);
   }
   for(const s of [-1,1])rampShade(32.45,z+s*4.13,3.6,1.1);
   scene.userData.lanterns.push({x:31.79,y:3.14,z});
 }
 campus();

 // Warm coffee kiosk with a deep counter, a striped canvas hood and pendant lamps.
  // Separate back wall and jambs for the kiosk. Coffee tins, cups, mugs
 // and a serving recess are illustrated directly in its window texture.
 const bar=texture(1024,384,(c,w,t)=>{
   const bg=c.createLinearGradient(0,0,0,t);
   for(const [a,ink] of [[0,'#2d201e'],[.43,'#976041'],[.75,'#daa573'],[1,'#482b24']])bg.addColorStop(a,ink);
   c.fillStyle=bg;c.fillRect(0,0,w,t);
   for(let j=0;j<2;j++){
     let y=95+105*j;
     for(let k=0;k<23;k++){
       if(k>7&&k<15)continue;
       const x=45*k,h=43+rand()*18;
       c.fillStyle=['#a45a39','#e2ad65','#683b2d','#df965a'][k%4];
       c.fillRect(x,y-h,37,h);c.fillStyle='#ffdaa1';c.fillRect(x+4,y-h+11,29,16);
       c.fillStyle='#352420';c.fillRect(x-1,y-h-4,39,7);c.fillRect(x+11,y-h+15,14,4);
     }
     c.fillStyle='#4b2f24';c.fillRect(0,y,w,16);c.fillStyle='#ffd290';c.fillRect(0,y+16,w,4);
   }
   c.fillStyle='#22332e';c.fillRect(353,6,320,186);c.fillStyle='#ffdfb4';c.font='bold 33px Georgia';c.textAlign='center';c.fillText('С 8 ДО 22',512,82);
   c.font='19px Arial';c.fillText('БУЛЬВАРНАЯ',512,133);
   for(const x of [180,507,846]){
     const g=c.createRadialGradient(x,114,10,x,114,202);g.addColorStop(0,'#ffe49185');g.addColorStop(1,'#ffb64700');c.fillStyle=g;c.fillRect(x-202,0,404,t);
   }
   for(let j=0;j<10;j++){
     const x=50+j*94;
     c.fillStyle='#291e1a';c.fillRect(x+6,213,3,18);
     c.strokeStyle='#efd49b';c.lineWidth=5;c.beginPath();c.arc(x+37,243,9,0,Math.PI*2);c.stroke();
     c.fillStyle=j%3?'#ffe4b2':'#bc6542';c.fillRect(x,223,33,38);
   }
   c.fillStyle='#502e20';c.fillRect(0,347,w,37);
   for(let j=0;j<6;j++){
     const x=28+j*83;c.fillStyle='#fff4bf';c.fillRect(x,292,40,52);c.fillStyle='#933e22';c.fillRect(x,309,40,13)
   }
 });
 // Painted-steel cycles parked along the fence, with the rims located at
 // tyre radius above the same pavement as the rack feet.
 const rim=new T.TorusGeometry(.322,.025,6,32);
 const thin=new T.TorusGeometry(.291,.009,5,28);
 function bike(x,z,color){
   const tube=(ax,ay,bx,by,d,finish=metal,off=0)=>b(x+(ax+bx)/2,h+(ay+by)/2,z+off,Math.hypot(ax-bx,ay-by)+.018,d,d,finish,0,0,Math.atan2(by-ay,bx-ax));
   for(const s of [-1,1]){
     const X=x+s*.545;
     inst(rim,metal,X,h+.347,z,1,1,1);
     inst(thin,pearl,X,h+.347,z,1,1,1);
     for(let k=0;k<8;k++)b(X,h+.347,z,.594,.005,.005,m.edge,0,0,pi*k/8);
     b(X,h+.347,z,.065,.065,.124,metal);
   }
   for(const [u,v,a,t] of [[-.545,.347,-.12,.34],[-.12,.34,-.23,.805],[-.23,.805,-.545,.347],[-.12,.34,.428,.723],[.428,.723,-.23,.805],[.545,.347,.39,.87]])tube(u,v,a,t,.038,color,.036);
   tube(-.23,.805,-.265,.946,.027);tube(.39,.84,.364,1.027,.023);
   b(x-.261,h+.946,z,.227,.061,.162,metal);b(x+.369,h+1.025,z,.054,.041,.488,metal);
   b(x-.117,h+.34,z,.132,.138,.136,base);
   for(const s of [-1,1])post(x+s*.29,z-.139,h+.343,.686,.025,base);
   b(x,h+.68,z-.139,.616,.054,.049,base);
   rampShade(x,z,2.38,.8);solid(x,z,1.784,.48);
 }
 bike(28.52,-119.82,m.canopy[0]);bike(30.87,-119.83,navy);
 function bladeGarden(x,z,w,d,i){
   // Clusters are batched into one mesh; varied lean and colour avoid rows
   // of identical round flowers, especially in the low detail renderer.
   const pos=[],rgb=[];
   function tri(a,b,c,hex){
     pos.push(...a,...b,...c);
     const t=new T.Color(hex);for(let i=0;i<3;i++)rgb.push(t.r,t.g,t.b);
   }
   for(let j=0;j<Math.ceil(w*d*17);j++){
     const X=x+(rand()-.5)*(w-.49),Z=z+(rand()-.5)*(d-.46);
     const l=.12+.21*rand();
     for(let k=0;k<7;k++){
       const t=k*2.39+rand(),u=Math.cos(t),v=Math.sin(t),a=.032;
       const color=['#6c8c42','#9baf55','#42634a','#b5b563','#689048'][Math.floor(5*rand())];
       tri([X-v*a,.55,Z+u*a],[X+v*a,.55,Z-u*a],[X+l*u,.58+l*rand(),Z+l*v],color);
     }
     if(j%4===0){
       const Y=.64+l*.8,ink=['#ffe2ac','#bc8474','#ce8375','#f2d578','#aea6d4'][i];
       tri([X-.015,.55,Z],[X+.014,.55,Z],[X,Y,Z],'#5d883e');
       for(let j=0;j<5;j++){
         const t=1.2566*j,a=Math.cos(t)*.052,b=Math.sin(t)*.052;
         tri([X,Y,Z],[X+a-.51*b,Y+.037,Z+b+.51*a],[X+a+.51*b,Y+.029,Z+b-.51*a],ink)
       }
     }
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();g.computeBoundingSphere();
   const flower=new T.Mesh(g,grassMat);flower.name='Луговые травы';flower.userData.facadeDetail=27;scene.add(flower);
 }
 const grassMat=paint('#ffffff',{side:T.DoubleSide,vertexColors:true});
 beds.forEach((v,i)=>bladeGarden(...v,i));

 const xk=22.44,zk=-133.87;
 function cafe(){
   const x=xk,z=zk,w=5.56;
   b(x,1.689,z,w,3.08,2.79,green);
   solid(x,z,w,2.79);
   b(x,.30,z,w+.14,.29,2.91,metal);
   for(let j=-20;j<=20;j++){
     b(x+j*.133,.805,z+1.411,.106,.709,.063,timber[(j+20)%4]);
     b(x+j*.133,1.693,z-1.42,.106,2.52,.053,timber[(j+20)%4]);
   }
   for(const i of [-1,1]){
      b(x+i*2.795,1.656,z,.068,2.548,2.2,green);
      face('Торцевое окно',bar,x+i*2.835,1.92,z,1.95,1.57,i*pi/2,true);
      for(const j of [-1,0,1])b(x+i*2.856,1.92,z+j*.981,.081,1.69,.062,green);
      for(const y of [1.124,2.713])b(x+i*2.852,y,z,.108,.088,2.02,cream);
      for(const j of [-1,1])b(x+i*2.731,1.741,z+j*1.367,.135,2.97,.145,cream);
   }
   b(x,3.17,z,5.83,.455,3.11,green);b(x,3.4,z,5.92,.066,3.24,gilt);
   b(x,3.474,z,6.04,.095,3.26,metal);
   b(x,3.69,z,5.61,.376,2.85,green);b(x,3.922,z,5.67,.115,2.92,metal);
   b(x,3.78,z,5.80,.036,2.93,gilt);
   face('Кофейня',textSign('К О Ф Е   ·   С   С О Б О Й','#153d36','#ffecca',true),x,3.20,z+1.562,4,.357,0,true);
   face('Кофейня со стороны площади',textSign('К О Ф Е   ·   С   С О Б О Й','#153d36','#ffecca',true),x,3.20,z-1.566,4,.357,pi,true);
   b(x-.62,1.81,z-1.46,3.36,1.72,.083,green);
   face('Окно во двор',bar,x-.62,1.81,z-1.511,3.176,1.54,pi,true);
   for(const i of [-1,0,1])b(x-.62+i*.79,1.81,z-1.541,.064,1.58,.074,green);
   b(x-.62,.932,z-1.58,3.5,.088,.321,cream);
   face('Окно кофейни',bar,x,1.994,z+1.448,5.31,1.738,0,true);
   for(let i=-3;i<=3;i++)b(x+i*.885,2.014,z+1.486,.062,1.848,.11,green);
   b(x,1.163,z+1.648,5.62,.105,.688,timber[0]);
   b(x,1.115,z+1.987,5.59,.036,.021,gilt);
   solid(x,z+1.71,5.62,.56);
   for(let i=-10;i<=10;i++){
     const fabric=i%2?cream:m.canopy[0];
     b(x+i*.27,2.911,z+1.963,.27,.078,1.23,fabric,.265);
     b(x+i*.27,2.662,z+2.55,.27,.203,.053,fabric);
   }
   for(let i of [-1,0,1]){
     const xx=x+i*1.78;
     post(xx,z+1.845,2.651,.436,.017,metal);
     inst(rock,glow,xx,2.374,z+1.845,.112,.129,.112);
     post(xx,z+1.845,2.458,.113,.126,metal);
     sockets.push([xx,2.35,z+1.98]);
   }
   b(x-1.18,1.409,z+1.653,.648,.387,.391,metal);
   b(x-1.18,1.45,z+1.855,.64,.175,.064,pearl);
   for(let j=0;j<4;j++){
     const xx=x+.26+j*.24;
     post(xx,z+1.781,1.292,.15,.058,j<2?cream:m.canopy[0]);
     post(xx,z+1.781,1.372,.021,.068,cream);
   }
   scene.userData.lanterns.push({x,y:2.55,z:z+2.074});
   const menu=texture(320,480,(c,w,h)=>{
     c.fillStyle='#1f3830';c.fillRect(0,0,w,h);c.fillStyle='#f6deaf';c.font='italic bold 52px Georgia,serif';c.textAlign='center';c.fillText('Кофе',160,70);
     c.fillRect(24,93,272,2);c.font='bold 26px Arial';
     for(const [j,label] of ['ЭСПРЕССО','ФИЛЬТР','КАПУЧИНО','ЛАТТЕ','КАКАО'].entries()){
       c.textAlign='left';c.fillText(label,25,156+54*j);c.textAlign='right';c.fillText([110,160,210,230,200][j],295,156+54*j)}
     c.fillRect(24,410,272,2);c.textAlign='center';c.fillText('8:00   —   22:00',160,453);
   });
   b(x+1.91,1.775,z-1.46,1.052,1.51,.091,green);
   face('Меню у окна',menu,x+1.91,1.775,z-1.519,.96,1.42,pi,true);
   face('Меню',menu,x+2.201,1.955,z+1.546,.787,1.211,0,true);
   b(x+3.46,.795,z+2.47,.815,1.153,.103,timber[2]);
   face('Штендер',menu,x+3.46,.795,z+2.527,.726,1.037,0,true);
   for(const i of [-1,1])b(x+3.46+i*.34,.71,z+2.242,.077,1.19,.079,timber[3],.38);
   solid(x+3.46,z+2.25,.84,.59);
   rampShade(x+3.46,z+2.25,1.42,1.45);
 }
 cafe();
 // Exhibition cases mounted on the blind return of the historic gate.
 function gallery(){
    const z=-119.26;
    // The gate was modelled with two open ends and a horizontal slot.
    for(const s of [-1,1]){
      const zz=-105.01+s*12.51;
      b(13.25,1.8,zz,7.471,1.55,3.456,m.wall[3]);
      b(13.25,4.658,zz,7.83,.148,3.68,cream);
      b(13.25,4.832,zz,7.94,.205,3.78,m.roof[0]);
    }
    for(const [y,t,d] of [[.391,.55,.219],[.709,.112,.271],[3.795,.137,.175],[4.30,.096,.134],[4.492,.139,.223]]){
      b(13.25,y,z,7.59,t,d,y<.5?base:pearl);
    }
    for(const x of [9.685,11.98,14.52,16.817]){
      b(x,2.284,z,.343,3.05,.275,pearl);
      for(const [i,y] of [1.01,3.554,3.681].entries())b(x,y,z,.431+i*.039,.109,.34,cream);
    }
    for(let i=0;i<3;i++){
      const tx=texture(384,576,(c,w,t)=>{
        const palette=['#b44028','#1e4e6d','#245349'],paper='#f7eac5';
        c.fillStyle=palette[i];c.fillRect(0,0,w,t);c.fillStyle=paper;
        c.font='bold 20px Arial';c.fillText('ГОРОДСКОЙ ЛЕКТОРИЙ',24,39);
        c.fillRect(24,56,334,2);
        for(let j=0;j<7;j++){
           c.beginPath();
           if(i===0){c.rect(36+j*45,109+j*12,32,231-j*12);c.rect(36+j*45,105+j*12,32,8)}
           if(i===1){c.moveTo(21+j*40,356);c.lineTo(119+j*23,101);c.lineTo(132+j*23,101);c.lineTo(51+j*40,356)}
           if(i===2){c.arc(192,298,158-j*19,pi,2*pi);c.lineTo(350-j*19,358);c.lineTo(34+j*19,358)}
           c.fillStyle=i===2&&j%2?palette[i]:paper;c.fill();
        }
        c.fillStyle=paper;c.font='bold 59px Arial';c.fillText(['Фасады','Переулки','Дворы'][i],24,443,335);
        c.font='bold 29px Arial';c.fillText(['ДЕТАЛИ УЛИЦЫ','ПЕШКОМ ПО ГОРОДУ','АРХИТЕКТУРА БЫТА'][i],24,488,333);
        c.fillRect(24,512,334,2);c.font='bold 21px Arial';c.fillText('ВШЭ   /   ОТКРЫТЫЙ ЦИКЛ',24,550);
      });
      const x=13.25+(i-1)*2.399;
      b(x,2.236,z-.082,1.61,2.556,.138,cream);
      b(x,2.236,z-.162,1.403,2.269,.067,green);
      face('Афиша лектория',tx,x,2.236,z-.207,1.29,2.106,pi,true);
      b(x,3.45,z-.274,1.278,.08,.381,metal);
      b(x,3.39,z-.425,1.109,.061,.062,glow);
    }
    solid(13.25,z-.11,7.59,.23);
    // Border the courtyard with an open, permeable ironwork fence.
    for(const [x0,x1] of [[17.1,24.5],[27.2,33.6]]){
      const w=x1-x0,cx=(x0+x1)/2;
      for(let j=0;j<=2;j++){
        const px=x0+j*w/2;
        b(px,1.134,-118.85,.364,2.26,.396,pearl);
        b(px,2.299,-118.85,.432,.126,.461,cream);
        b(px,2.405,-118.85,.46,.115,.475,m.roof[3]);
      }
      b(cx,.28,-118.85,w,.524,.27,base);
      for(const y of [.688,1.779,1.934])b(cx,y,-118.85,w,.044,.054,metal);
      for(let j=0;j<w/.188;j++)b(x0+j*.188,1.25,-118.85,.035,1.571,.036,green);
      solid(cx,-118.85,w+.36,.397);
    }
    for(let j=0;j<5;j++){
      tree(18.86+j*3.48,-115.3+Math.sin(j)*.82,1.21+rand()*.32,0,j);
    }
    floor(25.71,-115,18,8,.014,m.lawn,3);
    floor(25.88,-115,2.16,8,.019,m.pavers,3);
 }
 gallery();

 // Catenary stays between real poles. Use the same height at the two
 // terminals so there are no disconnected strings at either endpoint.
 for(const x of [9.11,17.57,26.67]){
   for(const z of [-129.34,-123.34]){
     post(x,z,2.55,4.8,.044,metal);post(x,z,.544,.78,.087,metal);
     post(x,z,4.914,.097,.083,gilt);
     solid(x,z,.194,.194);
   }
   function line(j){const u=j/12;return [-129.34+u*6,4.865-2.27*u*(1-u)]}
   for(let j=0;j<12;j++){
     const [a,y]=line(j),[q,t]=line(j+1);
     b(x,(y+t)/2,(q+a)/2,.018,.018,Math.hypot(y-t,q-a)+.012,metal,Math.atan2(y-t,q-a));
     if(j%2){
       post(x,a,y-.088,.172,.022,metal);inst(rock,glow,x,y-.208,a,.062,.083,.062);
       sockets.push([x,y-.208,a]);
     }
   }
 }
 scene.userData.festoons=sockets;
}

