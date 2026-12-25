export function plot(i,d,z,r,q){
 const y='#ffc55f',g='#6adbc3',b='#72aef8',c='#ff856f',p='#ecf4ff',f='#2b4157';
 const box=(x,h,w,l,color=f)=>`<rect x="${x}" y="${h}" width="${w}" height="${l}" fill="${color}" rx="3"/>`;
 const dot=(x,h,rad,color)=>`<circle cx="${x}" cy="${h}" r="${rad}" fill="${color}"/>`;
 const line=(path,color,w=2)=>`<path stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" d="${path}"/>`;
 const label=(x,h,s,color=p)=>`<text x="${x}" y="${h}" text-anchor="middle" fill="${color}" font-size="13" font-weight="700">${s}</text>`;
 const rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const bars=(names,values,max,limit=0)=>names.map((n,j)=>label(60,33+37*j,n)+box(125,20+37*j,222,16)+box(125,20+37*j,Math.max(1,222*values[j]/max),16,limit&&values[j]>limit?c:g)+label(375,33+j*37,String(+values[j].toFixed(2)).replace('.',','))).join('')+(limit?line(`M${125+222*limit/max} 10v${names.length*37}`,y):'');
 let a='';switch(i){
 case 1:{
 let m=d.sign?Math.floor(d.move/2):d.move;
 a=line('M31 62H98L179 27H370',b,7)+line('M98 62L179 97H370',g,7)+dot(42,62,18,y)+label(42,67,'М','#162334')+label(276,18,'А   '+(140-m+(q?5:0))+' / 125')+label(276,88,'Б   '+(20+m)+' / '+(z?45:85))+rep(2,j=>rep(Math.min(25,r.val[j][1]),k=>dot(342-k*6,39+j*69,2.1,c)));break}
 case 2:{
 let lines=[[80,100,130+7*d.sample],[98,100,118],[80,100,129],[80,100,124]];
 a=rep(3+Number(q),j=>{let color=[y,g,b,c][j],coords=lines[j].slice(0,z?3:2).map((v,n)=>[51+145*n,105-(v-80)*1.55]);return line('M'+coords.join('L'),color,j===d.street+1?4:2)+coords.map(([x,h])=>dot(x,h,4,color)).join('')+label([67,166,268,345][j],125,['Улица','Б','В','Г'][j],color)});break}
 case 3:{
  // Fixed points, moving square. Two points leave A at 12.5 and 37.5 m,
  // one enters B at 25 m. Use the same thresholds as the synthetic counts.
  const side=d.radius?300:100,scale=96/side,shift=d.grid*scale;
  a=rep(2,j=>{
   const x=18+193*j,col=j?y:g,total=r.val[j][1];
   const base=total+(j?-Math.round(d.grid/50):Math.round(d.grid/25));
   const fixed=base-(j?0:2),cols=d.radius?8:4,rows=Math.ceil(fixed/cols);
   const coords=Array.from({length:fixed},(_,k)=>[50+(k%cols+.5)*(side-50)/cols,10+Math.floor(k/cols)*76/Math.max(1,rows-1)]);
   coords.push(...(j?[[side+25,48]]:[[12.5,31],[37.5,63]]));
   const offset=x+(165-96-50*scale)/2;
   return box(x,2,165,104,'#172a3d')+box(offset+shift,6,96,96,'#3b536d')+
    line(`M${offset+shift} 6h96v96h-96Z`,col,1.2)+
    coords.map(([u,v])=>dot(offset+u*scale,6+v,3,u>=d.grid&&u<d.grid+side?col:'#8393a8')).join('')+
    label(x+82,124,'АБ'[j]+' · '+total+' / '+r.val[2][1]+' га',col)
  });break
 }
 case 4:a=rep(8,j=>line(`M${j*56} 6l-42 122`,f))+[g,y].map((col,j)=>`<g transform="translate(${j*(d.bias*6+(d.fit?4:18))},${j*(d.fit?4:13)}) rotate(${j*(d.fit?1:6)} 200 60)">`+line('M75 26H256V44H316V79H256V97H75Z',col,j&&!d.material?3:6)+dot(75,26,6,col)+dot(316,44,6,col)+'</g>').join('');break;
 case 5:a=rep(12,j=>{let x=20+(j%6)*61,h=13+Math.floor(j/6)*40;return box(x,h,53,32,j<d.work?g:j<d.work+d.hall?b:y)+label(x+26,h+21,j<d.work?'М':j<d.work+d.hall?'З':'Т','#112436')})+label(80,113,'Мастерские',g)+label(196,113,'Залы',b)+label(317,113,'Торговля',y);break;
 case 6:a=bars(['Пешеход','Пассажир'],[35-d.shift,10+d.shift],40,30)+label(206,113,'Задержка в секундах   /   порог 30 с',y);break;
 case 7:{
 const audio=r.clip!=null,ids=audio?[[0,2],[0,1],[1,2]][d.pair]:[[0,1],[0,2],[1,2]][d.pair];
 a=rep(6,j=>line(`M${15+7*j} 19v${65-7*j}h${110-14*j}V19`,'#425b75',4))+box(160,11,80,85)+box(277,9,108,25)+box(277,72,108,24)+rep(3,j=>dot(70+j*130,53,16,ids.includes(j)?y:f)+label(70+j*130,58,'АБВ'[j],p===y?p:'#0a1725')+label(70+j*130,119,['Ступени','Проход',audio?'Окна':'Переулок'][j]));break}
 case 8:{
 const ht=d.plan||d.group===1?101:27;
 a=box(103,14,177,106,'#255052')+rep(6,j=>dot(123+26*j,65,11,'#32706a'))+line('M32 63H78L111 27H276L321 63H363',f,6)+line('M32 63H78L111 101H276L321 63H363',f,6)+line(`M32 63H78L111 ${ht}H276${z&&d.plan?'L318 107L348 63':'L321 63'}H363`,y,5)+dot(32,63,10,g)+dot(363,63,10,c)+label(196,52,'Лестница')+label(196,89,'Дорожка')+label(349,29,r.val[0][1]+' мин',y)+(z&&d.plan?line('M295 74l18 16m-18 0l18 -16',c,4):'');break}
 case 9:a=line('M16 23H125L281 92H390',g,7)+line('M19 18L61 5L102 18',y,5)+rep(19,j=>line(`M${119+j*14} ${5+j%3*9}l-4 9`,b))+box(d.basin?280:111,d.basin?85:27,51,29,b)+label(211,106,'18 м³',p)+label(315,57,'Сток '+r.val[0][1]+' м³');break;
 case 10:a=box(26,12,68,101)+box(94,103,281,10)+box(92,27,263-r.val[0][1].toString().replace(',','.')*55,9,y)+box(d.entry?349-r.val[0][1].toString().replace(',','.')*55:92,36,6,69,y)+label(279,75,r.val[0][1]+' м',g)+label(60,66,'Фасад');break;
 case 11:a=bars(['Днём','Вечером'],r.val.slice(0,2).map(x=>x[1]),160,r.val[2][1])+label(201,114,'Лимит '+r.val[2][1]+' кВт',y);break;
 case 12:a=r.pts?rep(10,j=>line(`M${51+j*32} 7v115`,f,1))+r.pts.map(([x,h],j)=>{const count=r.pts.filter(q=>q[0]===x&&q[1]===h).length;
 const shift=count>1?(r.pts.findIndex(q=>q[0]===x&&q[1]===h)===j?-9:9):0;
 return dot(51+x*32+shift,117-11*h,8,[g,y,c,b][r.groups[j]])+label(51+x*32+shift,121-11*h,j+1,'#081829')}).join('')+r.centers.map(([x,h])=>line(`M${44+x*32} ${110-h*11}l14 14m-14 0l14 -14`,p,2.4)).join(''):bars(['А','Б','В'],r.val.map(x=>+String(x[1]).replace(',','.')),q?7:4.5);break;
 case 13:a=bars(['По людям','По группам'],r.val.slice(0,2).map(x=>+String(x[1]).replace(',','.')),100,d.threshold)+label(196,112,'Порог включения   '+d.threshold+' %',y);break;
 case 14:a=bars(['Запуск','Ежегодно'],[r.val[0][1]*10,r.val[1][1]*25],160,100)+label(195,114,'Доля от каждого лимита, %',y);break
 }
 return `<svg class="plot" viewBox="0 0 400 132" aria-hidden="true">${a}</svg>`;
}
export const icons={
 home:'M3 11 12 3 21 11V21H14V14H10V21H3Z',people:'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 3.5a4 4 0 0 1 0 7.3M22 21v-2a5 5 0 0 0-4-4.9',
 compass:'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0M16.5 7.5 14 14 7.5 16.5 10 10Z',
 map:'M3 5 9 2 15 5 21 2V19L15 22 9 19 3 22ZM9 2V19M15 5V22',
 pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 sound:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19',mute:'M3 9H7L12 5V19L7 15H3ZM16 9 22 15M22 9 16 15',
 play:'M6 4 20 12 6 20Z',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12 12 14M12 17v.2',
 full:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 book:'M5 3H20V21H5ZM8 3V21M3 8H6M3 16H6M11 8H17M11 12H15',
 x:'M5 5 19 19M19 5 5 19',check:'M4 13 9 18 20 6',
 options:'M3 6H14M18 6H21M3 12H6M10 12H21M3 18H14M18 18H21M14 4H18V8H14ZM6 10H10V14H6ZM14 16H18V20H14Z',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16 22 22',
 save:'M12 3V15M7 11 12 16 17 11M3 15V21H21V15',
 star:'M12 2 15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z',
 city:'M2 21H22M4 21V10L10 6V21M10 21V7L16 2V21M16 8L21 11V21M7 13V14M13 10V11M13 15V16'
};
export const ic=(name,size=21)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
export const btn=(act,txt,cls='',icon='',attr='')=>`<button class="${cls}" data-a="${act}" ${attr}>${icon?ic(icon):''}${txt}</button>`;
export const icon=(act,im,title,cls='')=>btn(act,'','icon '+cls,im,`title="${title}" aria-label="${title}"`);
export const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const num=n=>String(n).padStart(2,'0');
export const thing=(arr)=>arr.map(([k,v,u])=>`<div><small>${k}</small><strong>${v} <i>${u}</i></strong></div>`).join('');
export const routeLine=(ids,t=-1)=>`<div class="trail">${ids.map((n,j)=>`<span class="${j===t?'focus':j<t?'done':''}">${num(n)}</span>`).join('')}</div>`;
export const pic=i=>window.pics?.[i-1]||'views/loc'+i+'.jpg';
export function table(e,z,d,bonus){
 let t=e.table.map(row=>[...row]);
 if(!z){
 switch(e.i){
 case 1:case 4:case 9:t.pop();break;
 case 2:case 5:t=t.map(r=>r.slice(0,-1));break;
 case 12:if(!d.k&&d.k!==0)t=t.map(r=>r.slice(0,-1));break;
 case 3:t=t.slice(0,-1);break;
 case 7:t=e.title.includes('диктофона')?[t[0],t[1]]:t.map(r=>r.slice(0,-1));break;
 case 13:t[1]=['Студенты','4','5'];break
 }}
 if(e.i===4&&!z)t=t.map(r=>r.slice(0,2));
 if(e.i===1){const move=d.sign?Math.floor(d.move/2):d.move;t=[['За минуту','Идут','Предел'],['А',140+(bonus?5:0)-move,125],['Б',20+move,z?45:85]]}
 if(e.i===2&&z){t[1][3]=130+7*d.sample;if(bonus)t.push(['Контроль Г',80,100,124])}
 if(e.i===3){
   t[0][0]='Без сдвига';
   t.splice(3,0,['300 м, записи',50,59]);
   if(bonus)t.push(['Бытовые · 100 м',8,5],['Бытовые · 300 м',26,23]);
   const current=e.run(d,z,bonus);
   t.push(['Текущее окно, '+d.grid+' м сдвига',current.val[0][1],current.val[1][1]])
 }
 if(e.i===4&&bonus)t[2][2]='0,7';
 if(e.i===5&&bonus)t.push(['Магазин после опроса','—',d.work<5?2:4]);
 if(e.i===6){const n=bonus?100:60,b=z?20:80;t=[['Сдвиг фазы','0 с','15 с'],[n+' пешеходов','35 с','20 с'],[b+' пассажиров','10 с','25 с'],['Итого, чел.·с',35*n+10*b,20*n+25*b]]}
 if(e.i===8){for(let j=1;j<=3;j++)for(let k=1;k<=2;k++)t[j][k]=+t[j][k]+(z&&k===2?3:0)+(bonus&&j===3?4:0)}
 if(e.i===9&&z&&bonus)t[3][2]='0,85';
 if(e.i===11&&bonus){t[1][2]='103 кВт';t[3][2]='148 кВт'}
 if(e.kind==='clusters'){
   const r=e.run(d,z,bonus);
   t=[['Квартал','X','Y','Группа'],...r.pts.map(([x,y],j)=>[j+1,x,y,r.groups[j]+1])];
 }
 if(e.kind===12&&z&&bonus)t[1][3]='2,5';
 if(e.i===13){const {v}=e.run(d,z,bonus);if(e.kind==='voices')t[0][0]='Слышали шум';v.forEach(([a,b],j)=>{t[j+1][1]=a;t[j+1][2]=b})}
 if(e.i===14&&z)t[1][2]=3;
 if(e.i===7&&!e.title.includes('диктофона')&&!bonus)t=t.filter((r,i)=>i!==[3,2,1][d.pair]);
 if(e.i===7&&e.title.includes('диктофона'))t=t.filter((r,i)=>!((d.pair===1&&i===2)||(d.pair===2&&i===1)));
 if(e.kind==='sound'){
   if(z&&d.pair!==2)t.splice(2,0,['21:21','Ступени','Пауза']);
   if(d.pair!==0)t.splice(d.pair===1?2:1,0,['21:14','Проход','Шаги']);
   if(bonus)t.push(['21:21','Доставка','Разгрузка'])
 }
 return '<table>'+t.map((r,j)=>'<tr>'+r.map(a=>j?'<td>'+a+'</td>':'<th>'+a+'</th>').join('')+'</tr>').join('')+'</table>';
}
