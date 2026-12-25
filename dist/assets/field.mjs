import * as T from './vendor/three.mjs?v=20261201-realism';
import {groundHeight} from './walk-state.mjs';
// Local exhibit layer. Dynamic geometry is shared by the GPU and CPU renderers.
export function exhibit(scene){
 const group=new T.Group();group.userData.streetActor=true;scene.add(group);
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,8,6);
 const colors=[0xffbc47,0x53dbbf,0x559dff,0xff7962,0x213650,0xfef1d4,0xa36b51];
 const mats=colors.map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.42,roughness:.65}));
 const pool=mats.map(m=>[cube,ball].map((geometry,j)=>Array.from({length:j?16:36},()=>{let mesh=new T.Mesh(geometry,m);mesh.visible=false;group.add(mesh);return mesh})));
 group.visible=false;
 return function show(s,r,d,after){
 group.visible=!!r;
 if(!r)return;
 for(let o of group.children)o.visible=false;
 let count=mats.map(()=>[0,0]);
 function block(x,y,z,w,h,b,col,sphere=0){
  let mesh=pool[col][sphere][count[col][sphere]++];if(!mesh)return;
  mesh.position.set(x,y,z);mesh.scale.set(w,h,b);mesh.visible=true
 }
 const box=(x,y,w,h,col,z=0,b=.16)=>block(x,y,z,w,h,b,col);
 let theta=Math.atan2(s.dx,s.dz),l=Math.hypot(s.dx,s.dz);
 group.rotation.y=theta;
 group.position.set(s.x+s.dx*.65/l,groundHeight(s.x,s.z)+.1,s.z+s.dz*.65/l);
 const v=r.val.map(a=>+String(a[1]).replace(',','.')),status=r.ok?1:3;
 const walker=(x,z,c)=>{box(x,.45,.17,.36,c,z,.14);block(x,.74,z,.188,.19,.19,5,1);for(let t of [-1,1])box(x+.044*t,.17,.055,.25,4,z,.08)};
 const gate=(closed)=>{for(let k of [-1,1])box(.86*k,.56,.11,1.08,4);for(let i=-4;i<=4;i++)box(.19*i,closed?.78:1.55,.19,.108,i%2?5:closed?3:1)};
 const base=()=>{box(0,.04,2.38,.08,4,0,.7);box(0,.08,2.39,.025,status,.358,.02)};
 base();
 switch(s.id){
 case 1:
 for(let t=0;t<2;t++){let n=Math.min(8,Math.ceil(v[t]/5));
 for(let j=0;j<n;j++)walker((t?1:-1)*(.21+(j%4)*.24),j<4?.19:-.16,t?0:2);
 box(t?.58:-.58,.11,1.09,.04,n?3:1,0,.64)}
 break;
 case 3:case 12:
 if(r.pts)r.pts.forEach(([x,y],j)=>block((x-5)*.24,.15+y*.12,0,.108,.108,.108,[1,0,3,2][r.groups[j]],1));
 else v.slice(0,s.id===3?2:3).forEach((a,i)=>{let h=Math.max(.08,1.35*a/(s.id===3?60:5));box((i-(s.id===3?.5:1))*.68,.1+h/2,.53,h,[1,0,2][i],0,.44)});break;
 case 4:for(let i=0;i<2;i++){let x=i*(.075*d.bias+(d.fit?.1:.34));for(let k of [-1,1]){box(x+k*.69,.51,.05,.79,i,0,.05);box(x,.51+k*.39,1.43,.05,i,0,.05)}}break;
 case 5:for(let j=0;j<12;j++){let x=(j%6-2.5)*.36,h=.36+Math.floor(j/6)*.52;box(x,h,.34,.49,4);box(x,h,.29,.4,j<d.work?1:j<d.work+d.hall?2:0,.14);box(x,h+.16,.32,.07,5,.24)}break;
 case 6:for(let k=0;k<2;k++){let x=k?.55:-.55;box(x,.6,.12,1.15,4);box(x,1.05,.48,.76,4);for(let j=0;j<2;j++)block(x,1.23-j*.36,.12,.26,.26,.13,j?1:3,1);box(x,.4,.72,.07,v[k]>30?3:1)}break;
 case 7:for(let j=0;j<3;j++){box((j-1)*.68,.19,.58,.21,4);if(j!==(r.clip!=null?[1,2,0]:[2,1,0])[d.pair])walker((j-1)*.68,.05,1);else if(r.clip==null&&after)walker((j-1)*.68,.03,3)}break;
 case 8:case 10:case 14:gate(s.id===8?after&&d.plan:s.id===14?r.tag.includes('закрыт')||!r.ok:!r.ok);walker(-.36,0,2);walker(.3,.15,0);break;
 case 9:box(-.49,.47,1.14,.76,2,0,.49);for(let k of [-1,1])box(-.49+k*.6,.58,.07,1,5,0,.55);box(.67,.1+v[2]/24,.7,.035+v[2]/12,2,0,.46);break;
 case 13:for(let j=-5;j<=5;j++)box(j*.207,.13,.14,.08,r.yes?1:3);walker(r.yes?.44:-.44,.05,5);break;
 default:for(let j=0;j<3;j++){let height=Math.min(1.38,Math.abs(v[j])/(s.id===11?120:30))+.02;box((j-1)*.69,.13+height/2,.5,height,[1,0,2][j],0,.49)}
 }
 group.updateMatrixWorld(true)
 }
}
