import {phoneView,phonePins} from './touch.mjs';
import {defaultStepVolume} from './footsteps.mjs';
import {makeGuide,atStop,routeOrigin} from './footpath.mjs';
import {canWalk} from './walk-state.mjs';
import {yardAt,views,viewPose} from './court-plan.mjs';
import {project,navDisplay,atlasDisplay,labelPositions} from './navigation.mjs';
import {cases,people,spots,advisorById,methodCount} from './catalog.mjs';
import {experiment,initial} from './research.mjs';
import {evaluate,preferences,config} from './matching.mjs';
import {priority,leadPair,finder,preview,tabs,sliders,splitBar,submit,recognition,topicRule,pressed,overview,resultCard,basket,comparison,fitDetail,compareBtn,noHits,aboutMatching} from './finder.mjs';
import {btn,ic,icon,num,esc,pic,routeLine,thing,table,plot} from './ui.mjs';
import {guide,prediction,explanation,advice,compare} from './methods.mjs';
import {checkFor,evaluateCheck} from './evidence.mjs';
import {promptFor} from './routes.mjs';
import {charts,summary,plan,legend,learningHTML,learningText} from './debrief.mjs';
const $=q=>document.querySelector(q),root=$('#root'),world=$('#world'),pop=$('#pop');
const KEY='pokrovka.evening.v1';
document.documentElement.classList.toggle('no-full',!document.fullscreenEnabled&&!document.webkitFullscreenEnabled);
function deviceLayout(){
 document.body.classList.toggle('handheld',phoneView());
}
deviceLayout();
addEventListener('resize',deviceLayout);
let state={prefs:{t:[],m:[],w:55},options:{quality:'balanced',time:'evening',sky:'clear',sound:false,bob:true,fov:67,look:100},runs:{},favorites:[],current:0,opened:false};
try{Object.assign(state,JSON.parse(localStorage.getItem(KEY))||{})}catch{}
// Keep completed work under its original ID, even when a route leaves the directory.
state.prefs=preferences(state.prefs);
state.shortlist=[...new Set(Array.isArray(state.shortlist)?state.shortlist:[])].filter(id=>advisorById(id)).slice(0,3);
state.favorites=state.favorites.filter(id=>advisorById(id));
if(state.current!==0&&!advisorById(state.current)){
 state.current=0;
 state.opened=false;
}
state.options.stepVolume??=defaultStepVolume;
let page='home',game=null,selected=1,screen=0,search='',short=false,stars=false,from='home',backPage='home',draft=null,tm,ctx,ambient,pgToken=0;
const A=()=>advisorById(state.current),run=()=>state.runs[state.current]??={records:[],saved:{},pick:0},recs=()=>run().records;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch{notify('Автосохранение недоступно. Скачай блокнот перед выходом.')}};
function notify(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(tm);tm=setTimeout(()=>$('#toast').classList.remove('show'),3100)}
const pName=p=>p.name.split(' ').slice(0,2).reverse().join(' ');
const opt=()=>state.options;
const logo=()=>btn('home','<span>ГОРОД В ДЕТАЛЯХ</span>','logo','city');
const snd=()=>icon('sound',opt().sound?'sound':'mute',opt().sound?'Выключить звук':'Включить звук');
function tone(f=330,d=.09,v=.025,delay=0,type='sine'){
 if(!opt().sound)return;
 try{ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume();let t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.016);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d+.03)}catch{}
}
function tune(){clearInterval(ambient);if(!opt().sound||page!=='home')return;
 let n=0,go=()=>{if(document.hidden)return;let a=[[146.83,220,329.63],[123.47,185,293.66],[98,196,293.66],[110,164.81,246.94]][n++%4];a.forEach((f,j)=>tone(f,4.7,.033,j*.43));tone(a[2]*2,2,.014,1.67)};go();ambient=setInterval(go,3900)}
function head(title='',target='home'){return `<header>${logo()}<div class="rule"></div><span class="over">${title}</span>${snd()}${icon('prefs','options','Настройки')}${icon(target,'x','Закрыть раздел')}</header>`}
let watchMap;
function open(html,cls=''){watchMap?.disconnect();pop.className=cls;pop.innerHTML=icon('close','x','Закрыть','close')+html;if(!pop.open)pop.showModal();pop.scrollTop=0;game?.pause()}
function close(){watchMap?.disconnect();pop.close();if(page==='walk'&&game&&!game.active)game.start(selected,$('#stick'),false)}
pop.oncancel=e=>{e.preventDefault();close()};
pop.onclick=e=>{if(e.target===pop){let r=pop.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}};
let walkingRun=null;
function remember(){
 if(page==='walk'&&game&&walkingRun!=null&&state.runs[walkingRun]){
   const {x,z,yaw,pitch,id}=game.position;
   state.runs[walkingRun].pose={x,z,yaw,pitch,id};save()
 }
}
addEventListener('pagehide',remember);
addEventListener('pageshow',e=>{
 if(e.persisted&&page==='walk'&&game&&!pop.open&&!game.active)game.start(selected,$('#stick'),false)
});
setInterval(()=>{if(page==='walk'&&game?.active&&!document.hidden)remember()},8000);
function begin(next){watchMap?.disconnect();remember();page=next;pgToken++;game?.pause();if(pop.open)pop.close();document.body.dataset.page=page;root.scrollTop=0;tune()}
function home(){
 begin('home');let cont=state.opened && state.runs[state.current];
 root.innerHTML=`<div class="cover"><header>${logo()}<div class="space"></div>${snd()}${icon('full','full','Во весь экран')}${icon('prefs','options','Настройки')}</header>
 <section class="intro"><div class="geo over">${ic('pin',17)} Москва <em></em> Китай-город</div>
 <h1>Покровка<span>после 20:00</span></h1>
 <p>Подбери научного руководителя и попробуй его методы на улицах вечерней Москвы.</p>
 <div class="start">${cont?btn('resume',A()&&recs().length===3?'Открыть итоги':'Продолжить игру','primary','play'):''}
 ${btn('quiz','Подобрать научника',cont?'menub':'primary','compass')}
 ${btn('list','Все преподаватели','menub','people')}
 ${btn('free','Свободная прогулка','menub','map')}</div></section>
 <footer>${btn('help','Об игре','ghost','help')}<span class="legend">14 локаций <em></em> ${people.length} маршрута <em></em> v1.12.0</span></footer></div>`
}
let part=0,limit=5,comparisonOpen=false,compareIds=[],onlyDiff=false;
const shortlist=()=>state.shortlist;
const currentFit=()=>evaluate(state.prefs);
function visibleMatches(c){
 return (short?c.results:[...c.all].sort((a,b)=>a.id-b.id)).filter(r=>(!stars||state.favorites.includes(r.id))&&
  normalize([r.name,r.topic,r.field,r.topics,r.task,r.note,...r.methods].join(' ')).includes(normalize(search.trim())));
}
function quiz(keep=false,focus=''){
 const y=keep?root.scrollTop:0;
 const advanced=keep&&root.querySelector('.other-skills')?.open;
 if(!keep)begin('quiz');
 root.innerHTML=head('Подбор руководителя')+finder(currentFit(),part);
 if(advanced&&root.querySelector('.other-skills'))root.querySelector('.other-skills').open=true;
 root.scrollTop=y;
 if(focus)root.querySelector('[data-a="'+focus+'"]')?.focus({preventScroll:true});
}
function refreshQuiz(sliding=false){
 const c=currentFit();
 $('#live-hits').innerHTML=preview(c);
 $('#split').innerHTML=splitBar(c);
 $('#show-matches').innerHTML=$('#phone-matches').innerHTML=submit(c);
 $('#priorities').innerHTML=priority(c,part);
 if(sliding){
   if($('#style-number'))$('#style-number').textContent=c.x.s+' из 100';
   $('#balance')?.setAttribute('aria-valuetext','Тема '+c.weights[0]+', методы '+c.weights[1]);
   return
 }
 $('#match-tabs').innerHTML=tabs(c.x,part);
 $('#adjust').innerHTML=sliders(c);
 if(part===0){
  $('#recognized').innerHTML=recognition(c);
  $('#topic-strict').innerHTML=topicRule(c);
 }
}
function directory(top=false,keep=false){
 const y=keep?root.scrollTop:0;
 begin('list');short=top;if(!keep){search='';stars=false;limit=5}
 const c=currentFit();
 root.innerHTML=head(top?'Результаты подбора':'Каталог',top?'quiz':'home')+`<div class="wrap match-list"><div class="between listtitle">
 <h2>${top?'Твои совпадения':'Все преподаватели'}</h2>${btn('quiz',top?'Изменить ответы':'Подобрать научника','soft','options')}</div>
 ${top?overview(c):'<p class="lead">Ищи по фамилии, теме курсовой или методу. Можно сравнить до трёх профилей.</p>'}
 <div class="tools">${top?btn('list','Все преподаватели','soft','people'):`<label class="find">${ic('search')}<input type="search" id="search" value="${esc(search)}" placeholder="Например, ГИС или Пузанов" aria-label="Поиск"></label>${c.results.length?btn('results','Мои совпадения','soft','compass'):''}`}
 ${btn('stars','Избранное','soft '+(stars?'active':''),'star',pressed(stars))}${!top?btn('matching','Как считается подбор','ghost','help'):''}</div>
 <div id="cards"></div><div id="basket"></div></div>`;
 cards(c);root.scrollTop=y
}
const normalize=s=>s.toLowerCase().replaceAll('ё','е');
const star=p=>icon('star:'+p.id,'star',state.favorites.includes(p.id)?'Убрать из избранного':'В избранное',state.favorites.includes(p.id)?'fav':'');
function cards(c=currentFit()){
 const arr=visibleMatches(c);
 const rows=(short?arr.slice(0,limit):arr).map(p=>short?resultCard(p,c,shortlist(),star):`<article class="person"><button data-a="profile:${p.id}" class="personbody">
 <span class="pname"><b>${p.name}</b><small>${p.topic}</small></span>${routeLine(p.seq)}<span class="actionword">Изучить</span></button><div class="catalog-end">${compareBtn(p,shortlist())}${star(p)}</div></article>`).join('');
 $('#cards').innerHTML=(short?leadPair(arr,c):'')+rows+(short&&arr.length>limit?`<div class="more-hits">${btn('more','Показать ещё · '+Math.min(10,arr.length-limit),'soft')}</div>`:'')||
 (short&&!stars?noHits(c):'<p class="panel">Подходящих записей нет. Измени запрос или фильтр избранного.</p>');
 $('#basket').innerHTML=basket(shortlist());
}
function showCompare(ids=shortlist(),reset=true){
 if(ids.length<2)return;
 compareIds=[...ids];
 if(reset)onlyDiff=false;
 comparisonOpen=true;open(comparison(compareIds,currentFit(),onlyDiff),'match-compare');
}
function profile(id,back=false){
 const c=currentFit(),p=c.all.find(v=>v.id===id), n=state.runs[id]?.records.length||0;
 if(!p)return;
 comparisonOpen=back;
 open(`<div class="over accent">Профиль руководителя</div><h3 class="big">${p.name}</h3><b class="teal">${p.topic}</b>
 <div class="profile-actions">${btn('start:'+id,n===3?'Открыть итоги':n?'Продолжить':'Выйти на Покровку','primary','play')}${back?btn('backCompare','К сравнению','soft'):compareBtn(p,shortlist())}${star(p)}</div>
 ${!back&&page==='quiz'&&shortlist().length>1?btn('compareNow','Сравнить · '+shortlist().length,'soft'):''}
 ${fitDetail(p,c)}<h4>Восемь пятниц на Покровке</h4><p>Часть улицы вечером отдали пешеходам. Торговцы довольны, у метро толпа, из переулка идут жалобы. На три точки есть два дополнительных замера. Что сохранить после эксперимента?</p><h4>Задача маршрута</h4><p>${p.task}</p>
 <div class="stops">${p.seq.map((i,j)=>`<div><span>${num(i)}</span><section>${spots[i-1].label}<small>${promptFor(p,i)}</small></section>${n>j?ic('check'):''}</div>`).join('')}</div>
 <details><summary>Основание маршрута · ${p.basis.toLowerCase()}</summary><p>${esc(p.note)} Задания и связь с локациями предложены для игры.</p>${p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Открыть источник</a>`:''}</details>
 <div class="actions">${btn('start:'+id,n===3?'К итогам маршрута':n?'Продолжить маршрут':'Начать маршрут','primary','play')}${back?btn('backCompare','Назад к сравнению','soft'):btn('close','Назад','ghost')}</div>`,'profile-fit')
}
function resume(){
 let a=A();state.opened=true;save();if(a&&recs().length>=3)return journal(true);
 const id=a?a.seq[recs().length]:run().last||1;
 walk(id,true,run().pose)
}
function help(){
 open(`<div class="over accent">Город в деталях</div><h3 class="big">Восемь пятниц</h3>
 <p>Вечером часть Покровки отдают пешеходам. Торговцы довольны, у перехода очередь, из переулка пришли жалобы. Что сохранить после эксперимента?</p>
 <p>Выбери руководителя и пройди три остановки. Сначала зафиксируй прогноз, затем проверь его в новых условиях. На маршрут есть два дополнительных замера. В конце выбери вывод по данным. Игра проверит ответ и сохранит разбор в блокноте.</p>
 <p>В каждом задании открой «Как применить в курсовой», чтобы увидеть порядок работы и план полевого сбора. После прогноза нажимай строки сравнения в модели. Игра меняет один параметр, а в блокноте сохраняет расчёт и ограничения вывода.</p>
 <p>На маршруте научника между точками нужно идти пешком. Жёлтая линия на карте ведёт к цели, а стрелка рядом с расстоянием показывает, куда повернуть. У метки нажми E или коснись кнопки «Исследовать».</p>
 <p>В свободной прогулке доступны все 14 точек и быстрые переходы с карты.</p>
 <div class="keys desktop-guide">WASD · ходьба &nbsp; Shift · бег &nbsp; E · задание &nbsp; M · карта &nbsp; H · скрыть интерфейс &nbsp; Esc · назад</div>
 <div class="keys phone-guide"><b>Левый палец</b> управляет джойстиком. Для бега выведи палец за кольцо.<br><br><b>Правым пальцем</b> веди по улице, чтобы осмотреться. Коснись мини-карты для выбора точки или двора.</div>
 <p class="desktop-guide">Для осмотра тяни мышью по улице.</p><p>Игра хранит прогресс в этом браузере.</p>
 <details><summary>Об авторах и данных</summary><p>Проект «Цифровая урбанистика». В основе игры — 3D-модель «Город в деталях», Three.js и материалы команды о научных руководителях. Город сжат, часть объектов показана условно. Расчёты, нормативы, бюджеты и события вымышлены.</p><p>В ${methodCount} профилях описаны методы исследований. Остальные маршруты составлены по темам работ. Каталог не подтверждает доступность руководителя.</p>${window.pics?'':'<a href="https://pokrovka-afterhours-plus.dappledbeach16.chatgpt.site/classic#references" target="_blank">Архивная версия и источники фотографий</a>'}</details>
 <div class="actions">${btn('close','Понятно','primary')}</div>`)
}
function settings(){
 const o=opt();open(`<div class="over accent">Город в деталях</div><h3 class="big">Настройки</h3>${[['time','Освещение',['evening','day','cycle'],['Вечер','День','Цикл']],['sky','Небо',['clear','overcast'],['Ясно','Пасмурно']],['quality','Качество',['low','balanced','high'],['Низкое','Среднее','Высокое']],['bob','Покачивание камеры',[false,true],['Нет','Да']]].map(([k,l,arr,t])=>`<h4>${l}</h4><div class="picks">${arr.map((v,j)=>btn('opt:'+k+':'+v,t[j],v===o[k]?'active':'')).join('')}</div>`).join('')}<label><span class="between"><span>Громкость шагов</span><span id="stepsValue" class="accent" aria-hidden="true">${o.stepVolume} %</span></span><input data-setting="stepVolume" aria-valuetext="${o.stepVolume} %" type="range" min="0" max="100" step="5" value="${o.stepVolume}"></label><label>Чувствительность<input data-setting="look" type="range" min="45" max="170" value="${o.look}"></label><label>Поле зрения<input data-setting="fov" type="range" min="54" max="85" value="${o.fov}"></label><div class="actions">${btn('close','Готово','primary')}${btn('help','Управление','soft','help')}</div>`)
}
let nearest=0,lastMap=-Infinity,lastPose=null,guideFor=null,route=null,routeGuide=null;
function mini(p,near,soft,view,obstacles){
 const mgr=$('#mini');if(!mgr)return;
 const now=performance.now(),a=A(),goal=spots[selected-1],here=atStop(p,selected);
 const closest=a?(here?selected:0):near?.id||0;
 const changed=nearest!==closest,el=$('#near');
 if(changed){
   nearest=closest;
   if(finished()){
     if(here)displayExhibit();
     else{game?.show(null,null);el.innerHTML=''}
   }else if(a){
     el.innerHTML=here?btn('enter:'+selected,`<kbd>E</kbd> Исследовать · ${goal.label}`,'primary'):'';
   }else{
     el.innerHTML=closest?btn('enter:'+closest,`<kbd>E</kbd> Исследовать · ${near.label}`,'primary'):btn('jump:'+selected,'Перейти к цели','soft','pin');
   }
 }
 if(!lastPose||lastPose.id!==selected||changed||now-lastMap>=64&&
   (Math.abs(view.x-lastPose.x)+Math.abs(view.z-lastPose.z)>.035||Math.abs(view.heading-lastPose.heading)>.005||view.halfFov!==lastPose.halfFov)){
   if(a&&!here){
     if(guideFor!==obstacles){guideFor=obstacles;routeGuide=makeGuide(obstacles)}
     route=routeGuide(view,selected);
   }else route=null;
   navDisplay(mgr,view,selected,obstacles,route?.path);
   lastPose={...view,id:selected};lastMap=now;
   const turn=$('#turn');
   if(turn){
     turn.hidden=!route;
     if(route)turn.style.transform='rotate('+route.angle+'rad)';
   }
   const len=route?.length??Math.hypot(p.x-goal.x,p.z-goal.z);
   const label=a?(here?'На месте':Math.round(len)+' м пешком'):`${Math.round(len)} м · ${yardAt(p.x,p.z)||(soft?'Экономный режим':'3D')}`;
   const meter=$('#distance');if(meter.textContent!==label)meter.textContent=label
 }
 return route?.path;
}
const finished=()=>!!A()&&recs().length===3;
let after=true;
function displayExhibit(){
 const rec=recs().find(r=>r.id===selected);
 if(!finished()||!rec){game?.show(null,null);return}
 const post=after||!rec.old,r=post?rec:rec.old;
 game?.show(spots[selected-1],r,post?rec.d:rec.start,post);
 const index=recs().indexOf(rec);
 $('#near').innerHTML=`<div class="exhibit"><b>${post?rec.choice:'Первая версия'} · ${r.tag}</b><div>${stats(r)}</div><small>${legend(rec)}</small>
 <div class="actions">${rec.old?btn('swap',post?'До проверки':'После проверки','soft'):''}${btn('track:'+recs()[(index+1)%3].id,'Отметить · '+num(recs()[(index+1)%3].id),'primary')}${btn('finish','Итоги','soft')}</div></div>`
}
async function walk(i,teleport=true,pose=null){
 const a=A();
 if(a)i=finished()?(a.seq.includes(i)?i:a.seq[2]):a.seq[recs().length];
 after=true;route=null;
 begin('walk');let token=pgToken;selected=i;nearest=-1;lastPose=null;run().last=i;save();
 let s=spots[i-1];
 root.innerHTML=`<div class="hud"><div class="bar">${icon('home','home','Главное меню')}<div class="spacer"></div>${snd()}${icon('prefs','options','Настройки')}${icon('help','help','Управление')}${icon('full','full','Во весь экран')}</div>
 <div class="brief"><button data-a="brief" class="briefdesc"><span class="over accent">${a?pName(a)+(finished()?' · Итоги':' · '+(recs().length+1)+' / 3'):'Свободная прогулка · '+recs().length+' / 14'}</span><b>${num(i)} · ${s.label}</b><span class="walk-range">${a?'<span id="turn" hidden aria-hidden="true"><svg width="18" height="18" viewBox="0 0 20 20"><path d="M10 1 18 18 10 14 2 18Z" fill="currentColor"/></svg></span>':''}<span id="distance">Собираем сцену…</span></span></button></div>
 <button class="mapbox" data-a="map" aria-label="Открыть карту"><canvas width="480" height="360" id="mini"></canvas><span>${ic('map',17)} Карта <kbd>M</kbd></span></button>
 <div class="cross"></div><div id="near"></div><button id="stick" aria-label="Джойстик. Для бега выведи палец за кольцо"><i></i><span aria-hidden="true">Бег</span></button>
 <div class="lefthelp">WASD · идти &nbsp; Shift · бежать &nbsp; Мышь · осмотр</div>
 <div class="bottom">${btn('map','Карта','soft mob','map')}${btn('notes','<span>Блокнот</span>','soft','book','aria-label="Блокнот"')}</div>
 </div><div id="waiting" class="loading">${ic('city',42)}<strong>${s.label}</strong><span>Открываем улицу…</span></div>`;
 if(!game)world.style.backgroundImage='url("'+pic(i)+'")';
 function launch(){
   const jump=teleport||walkingRun!==state.current||(!a&&game.position.id!==i);
   // A change of objective never determines the player's spawn on an advisor route.
   const origin=a?{...routeOrigin(a.seq,recs(),run().pose,game.obstacles),id:i}:pose;
   walkingRun=state.current;game.show(null,null);
   game.start(i,$('#stick'),jump,origin);remember();$('#waiting')?.remove();
   if(pop.open||document.hidden)game.pause()
 }
 try{
   if(!game){
     const mod=await import('./district.mjs');if(token!==pgToken)return;
     await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));if(token!==pgToken)return;
     game=mod.street(world,mini,interact,opt())
   }
   if(token!==pgToken)return;
   launch();
 }catch(err){
   console.error(err);if(token!==pgToken)return;
   game?.pause();game=null;walkingRun=null;
   const mod=await import('./plan-walk.mjs');if(token!==pgToken)return;
   game=mod.planWalk(world,mini,interact);nearest=-1;lastPose=null;launch();
   notify('Вид сверху. Иди к метке с помощью клавиш или джойстика.')
 }
}
function canStudy(id){
 return !A()||(page==='walk'&&walkingRun===state.current&&selected===id&&id===A().seq[recs().length]&&atStop(game?.position,id))
}
function brief(){
 if(finished()){journal();return}
 let id=selected,c=cases[id-1],a=A();
 open(`<div class="over accent">Точка ${num(id)}</div><h3 class="big">${c.name}</h3><span class="teal">${c.adr}</span><p>${c.why}</p>${a?`<h4>${pName(a)}</h4><p>${a.task}</p>`:''}<p class="tiny">Положение и облик объекта в 3D условны.</p><div class="actions">${canStudy(id)?btn('enter:'+id,'Открыть точку','primary'):btn('close','Продолжить пешком','primary')}${btn('map','Карта','soft','map')}</div>`)
}
function mapTabs(active){
 return `<div class="map-tabs">${btn('map','Задания','', '', 'aria-pressed="'+!active+'"')}${btn('yards','Дворы','', '', 'aria-pressed="'+active+'"')}</div>`
}
function drawPlan(viewer,courts){
 const atlas=pop.querySelector('.atlas'),canvas=$('#cityplan'),svg=atlas.querySelector('svg');
 const anchors=(courts?views:spots).map(project),buttons=atlas.querySelectorAll('.pin');
 const redraw=()=>{
   if(!pop.open||!atlas.isConnected||!atlas.clientWidth)return;
   const width=atlas.clientWidth;
   const {pins,diameter}=width<780
     ?phonePins(anchors,viewer&&project(viewer),width)
     :{pins:courts?anchors:labelPositions(viewer),diameter:34};
   atlas.style.setProperty('--pin',diameter+'px');
   const lines=[];
   pins.forEach(([x,y],i)=>{
     const [a,b]=anchors[i];
     buttons[i].style.left=x/8.2+'%';buttons[i].style.top=y/3.6+'%';
     if(Math.hypot(x-a,y-b)*width/820>diameter*.48){
       lines.push(`<path d="M${x} ${y}L${a} ${b}" stroke="#ffce78" stroke-width="3"/><circle cx="${a}" cy="${b}" r="5" fill="#ffce78"/>`);
     }
   });
   svg.querySelector('g')?.remove();
   svg.insertAdjacentHTML('beforeend',`<g>${lines.join('')}</g>`);
   const c=canvas.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
   atlasDisplay(canvas,viewer,game?.obstacles,spots.map(project),A()?route?.path:null);
 };
 redraw();
 if(typeof ResizeObserver==='function'){watchMap=new ResizeObserver(redraw);watchMap.observe(atlas)}
}
function focusPlace(){
 const card=$('#mapdetail');
 if(!card)return;
 const box=card.getBoundingClientRect(),outer=pop.getBoundingClientRect();
 if(box.top<outer.top||box.bottom>outer.bottom)card.scrollIntoView({block:'center',behavior:'instant'})
}
function courtMap(){
 const viewer=page==='walk'&&game?game.position:null;
 const index=viewer?views.reduce((best,q,i)=>Math.hypot(viewer.x-q.x,viewer.z-q.z)<Math.hypot(viewer.x-views[best].x,viewer.z-views[best].z)?i:best,0):0;
 open(`<div class="over accent">Москва · Китай-город</div><h3 class="big">Карта прогулки</h3>${mapTabs(true)}
 <p>${A()?'Буквами отмечены дворы. В них можно заглянуть пешком по пути к цели.':'Выбери двор для прогулки. Прогресс по заданиям сохранится.'}</p>
 <div class="atlas"><canvas id="cityplan" width="1640" height="720"></canvas><svg viewBox="0 0 820 360"></svg>
 ${views.map((q,i)=>{const [u,v]=project(q);return btn('view:'+i,q.letter,'pin courtyard-pin','',`aria-label="${q.name}" title="${q.name}" style="left:${u/8.2}%;top:${v/3.6}%"`)}).join('')}</div>
 <div id="mapdetail"></div><div class="places">${views.map((q,i)=>btn('view:'+i,`<small>${q.letter}</small> ${q.name}`)).join('')}</div>
 <small>Дворы и заведения в игре придуманы. Буквы обозначают точки обзора.</small>`,'wide');
 drawPlan(viewer,true);courtDetail(index)
}
function courtDetail(i){
 const q=views[i],picture=window.courtpics?.[i]||'views/yard'+i+'.jpg';
 $('#mapdetail').innerHTML=`<img src="${picture}" alt=""><div><b>${q.letter} · ${q.name}</b><small>${q.note}</small></div><div class="actions">${A()?btn('close','К прогулке','primary'):btn('visit:'+i,'Зайти во двор','primary','pin')}</div>`;
 pop.querySelectorAll('[data-a^="view:"]').forEach(b=>b.classList.toggle('sel',b.dataset.a==='view:'+i))
}

function atlas(){
 const viewer=page==='walk'&&game?game.position:null;
 const pins=labelPositions(viewer);
 let a=A(),goal=a?.seq[recs().length];open(`<div class="over accent">Москва · Китай-город</div><h3 class="big">Карта прогулки</h3>${mapTabs(false)}<p>${finished()?'Отметь одну из трёх точек и дойди до неё, чтобы увидеть результат на улице.':a?'Иди по жёлтой линии к выделенной точке. Задание откроется у метки.':'Перенесись к фасаду или открой исследование сразу.'}</p>
 <div class="atlas"><canvas id="cityplan" width="1640" height="720"></canvas><svg viewBox="0 0 820 360">
 </svg>
 ${spots.map(s=>{let [x,y]=pins[s.id-1];return btn('marker:'+s.id,num(s.id),'pin '+(goal===s.id||!goal&&selected===s.id?'target ':a?.seq.includes(s.id)?'inroute ':'')+(recs().some(r=>r.id===s.id)?'visited':''),'',`aria-label="${s.label}" title="${s.label}" style="left:${x/8.2}%;top:${y/3.6}%"`)}).join('')}</div>
 <div id="mapdetail"></div><div class="places">${spots.map(s=>btn('marker:'+s.id,`<small>${num(s.id)}</small> ${s.label}`,a?.seq.includes(s.id)?'accent':'')).join('')}</div><small>${page==='walk'&&game?'Бирюзовая стрелка показывает, куда ты смотришь. ':''}Расстояния в игре сокращены.</small>`,'wide');
 drawPlan(viewer,false);
 mapdetail(goal||selected)
}
function mapdetail(id){
 const s=spots[id-1],a=A(),step=a?.seq.indexOf(id);
 let actions,description=cases[id-1].title;
 if(!a)actions=btn('jump:'+id,'В 3D','soft','pin')+btn('enter:'+id,'Задание','primary');
 else{
   const current=selected===id;
   const status=current?(atStop(game?.position,id)?'На месте':Math.round(route?.length??0)+' м пешком'):
      step<0?'Вне маршрута':step<recs().length?'Пройдено':'Шаг '+(step+1)+' из 3';
   description=status+' · '+description;
   actions=canStudy(id)?btn('enter:'+id,'Исследовать','primary'):
     finished()&&step>=0&&!current?btn('track:'+id,'Отметить на карте','primary','pin'):btn('close','К прогулке','soft');
 }
 $('#mapdetail').innerHTML=`<img src="${pic(id)}" alt=""><div><b>${num(id)} · ${s.label}</b><small>${description}</small></div><div class="actions">${actions}</div>`;
 pop.querySelectorAll('[data-a^="marker:"]').forEach(b=>b.classList.toggle('sel',b.dataset.a==='marker:'+id))
}
function interact(id){
 if(!canStudy(id))return;
 if(pop.open)pop.close();
 selected=id;let e=experiment(id,state.current,recs());draft=run().saved[id]??={id,d:initial(e),phase:0,forecast:-1,bonus:false,comment:'',decision:-1};
 if(!draft.lesson&&!draft.phase){draft.lesson=1;draft.forecast=-1}
 save();mission()
}
const decisions=[['Открыть обход','Перенести разгрузку'],['Продлить пилот','Проверить ещё одну улицу'],['Ориентироваться на услуги','Ориентироваться на поток'],['Нанести разметку','Запросить новую съёмку'],['Заключить договоры','Пересмотреть ставки'],['Изменить фазы','Оставить исходный цикл'],['Разгрузить проход','Повторить наблюдение'],['Принять схему','Сохранить второй вход'],['Устроить водосбор','Перенести чашу'],['Передать на согласование','Переработать вход'],['Запустить арендатора','Пересмотреть договор'],['Принять сравнение','Расширить выборку'],['Принять контур','Показать спорный пояс'],['Поддержать пакет','Вернуть на доработку']];
const choices=e=>e.kind==='sound'?['Проверить разгрузку','Ограничить музыку']:e.kind==='clusters'?['Принять типологию','Проверить устойчивость']:decisions[e.i-1];
const tasks=[
 'Сопоставь длину очередей и цену обхода. Что предложишь к следующему выходу пассажиров?',
 'Проверь, как меняется оценка при смене контрольной улицы. Достаточно ли оснований оплачивать второй сезон?',
 'Нужна точка для вечернего обслуживания. Что важнее для её размещения — концентрация услуг или людской поток?',
 'Сопоставь проверочную ошибку с допуском и бюджетом. Можно ли наносить выбранную разметку?',
 'Проверь месячный баланс и наличие бесплатного зала. Готов ли двор подписать договоры на этих условиях?',
 'Сравни общие потери времени с пределом на ожидание пешехода. Какую программу оставишь на вечер?',
 'Реши, хватает ли двух позиций для вмешательства. Где могла остаться невидимая часть конфликта?',
 'Сравни число доступных маршрутов с худшим временем. Достаточно ли одного входа для всех трёх профилей?',
 'Сопоставь остаток стока и затраты на обход корней. Можно ли оставить чашу в выбранном месте?',
 'Какое условие стало решающим для конструкции? Отдели проектный эскиз от действующей схемы.',
 'Выдержит ли линия оба пика при выбранной схеме? Учти цену решения и плательщика.',
 'Достаточно ли трёх улиц для обоснования переноса проекта или стоит расширить выборку?',
 'Сопоставь два способа взвешивания. Стоит ли проводить одну границу при таком составе участников?',
 'Проверь оба лимита и условия доступа во двор. Готов ли ты поддержать этот пакет?'
];
const taskFor=e=>e.kind==='clusters'?'Можно ли принять полученную типологию кварталов или нужно ещё проверить её устойчивость?':
 ['sound','voices'].includes(e.kind)?e.what:tasks[e.i-1];
function tokens(){return A()?2-recs().filter(r=>r.bonus).length:1}
function methodPanel(e,a,z){
 const g=guide(e),question=promptFor(a,selected);
 return `<section class="research-intro" aria-label="Метод исследования">
 <div class="guide-head"><span class="over teal">${ic('book',17)} Метод</span><strong>${e.method}</strong></div>
 ${z?'':`<p>${g.intro}</p>`}
 <details class="protocol" data-keep="guide"><summary>Как применить в курсовой</summary>
 ${z?`<p>${g.intro}</p>`:''}
 <div class="method-steps">${[['Ход анализа',g.steps],['Сбор данных',g.field],['Граница вывода',g.limit]].map(([label,txt],j)=>`<div><b>${num(j+1)} · ${label}</b><p>${txt}</p></div>`).join('')}</div>
 <a href="${esc(g.url)}" target="_blank" rel="noopener noreferrer">${esc(g.source)} ↗</a></details>
 ${a?`<div class="route-cue"><span class="accent">${pName(a)} · шаг ${a.seq.indexOf(selected)+1} / 3</span><p>${question}</p>
 <details data-keep="route"><summary>Задача всего маршрута</summary><p>${a.task}</p>${recs().length?`<p>Предыдущее решение · ${recs().at(-1).choice}. ${esc(recs().at(-1).comment)}</p>`:''}</details></div>`:''}
 </section>`
}
function feedback(e){
 if(!draft.lesson)return {prediction:e.fore[draft.forecast],frozen:'Сохранённый прогноз',reason:stats(e.run(draft.first,true,false))};
 const {options,ask,index,reason}=prediction(e,draft.first);
 return {prediction:options[draft.forecast],ask,observed:options[index],reason,hit:index===draft.forecast,
   frozen:index===draft.forecast?'Прогноз подтвердился':'Прогноз разошёлся с расчётом'};
}
function verdict(e){
 const p=feedback(e);
 return `<section class="verdict ${p.hit?'hit':''}"><b>${p.frozen}</b>
 <p>${p.reason}</p>
 <small>Твой прогноз · ${p.prediction}${p.observed&&!p.hit?' · Получилось — '+p.observed:''}</small>
 <details data-keep="old"><summary>Сверить первую версию</summary>${p.ask?`<p>${p.ask}</p>`:''}<p>${describe(e,draft.first)}</p>
 <small>До проверки</small>${stats(draft.old)}<small>Новые условия без смены решения и замеров</small>${stats(e.run(draft.first,true,false))}</details></section>`;
}
function scenarioRows(e){
 const test=compare(e,draft.d,draft.bonus);
 return `<b>${test.title}</b><div class="test-labels"><span>Вариант</span><span>${test.metric}</span></div>
 ${test.rows.map(({patch,current,label,result},j)=>{
   const contents=`<span>${label}</span><b>${result}</b>`;
   return patch?btn('vary:'+j,contents,'scenario-row','','aria-pressed="'+current+'"'):`<div class="scenario-row">${contents}</div>`;
 }).join('')}
 <small>${e.kind==='clusters'?'Сравнение с выбранным стартом. ':''}Нажми на строку, чтобы проверить вариант. Остальные настройки сохранятся.${e.i===2&&draft.bonus?' Г — справочная оценка.':''}</small>`
}
function mission(keep=false){
 const y=keep?root.scrollTop:0;
 const opened=keep?[...root.querySelectorAll('details[open][data-keep]')].map(t=>t.dataset.keep):[];
 if(!keep)begin('mission');
 const e=experiment(selected,state.current,recs()),a=A(),d=draft.d,z=!!draft.phase;
 const forecast=z?null:prediction(e,d);
 const options=z?choices(e):forecast.options;
 const campus=e.i===12;
 const proof=z?'<div id="evidence"></div>':'';
 const vote=`<h3>${z?'Твоё решение':campus?'Твой прогноз':'Что покажет проверка?'}</h3>
 <p>${z?taskFor(e):forecast.ask}</p>
 ${z?'':'<small>Сначала выбери параметры. Прогноз проверим именно для них, до дополнительных замеров.</small>'}
 <div class="picks">${options.map((t,i)=>btn('vote:'+i,t,(z?draft.decision:draft.forecast)===i?'active':'','','aria-pressed="'+((z?draft.decision:draft.forecast)===i)+'"')).join('')}</div>
 ${z?'<div id="response"></div>':''}`;
 root.innerHTML=head('Полевая работа','return')+`<div class="wrap mission"><div class="between"><span class="over accent">${num(selected)} · ${spots[selected-1].label}</span>${a?routeLine(a.seq,recs().length):btn('atlas','Все точки','ghost','map')}</div>
 <h2>${e.title}</h2><p class="address">${ic('pin',16)} ${e.adr}</p>
 ${methodPanel(e,a,z)}
 <nav class="lab-links" aria-label="Разделы задания">${btn('section:instructions','Условия')}${btn('section:live','Модель')}${btn('section:confirm','Ответ')}</nav>
 <div class="desk"><section class="panel instructions"><span class="over ${z?'accent':'teal'}">${z?'2 / 2 · Новые условия':'1 / 2 · Первая версия'}</span>
 <p>${z?e.shock:e.why}</p>
 ${z?verdict(e):`<p class="aim">${e.aim}</p>`}
 ${e.knobs.map(k=>`<div class="knob"><div class="between"><strong>${k.label}</strong>${k.values?'':`<output id="out-${k.key}">${d[k.key]}${k.suffix}</output>`}</div>${k.values?`<div class="picks">${k.values.map((t,i)=>btn('knob:'+k.key+':'+i,t,d[k.key]===i?'active':'','',`aria-pressed="${d[k.key]===i}"`)).join('')}</div>`:`<input aria-label="${k.label}" type="range" min="${k.min}" max="${k.max}" step="${k.step}" value="${d[k.key]}" data-slider="${k.key}">`}</div>`).join('')}
 ${z?(draft.bonus?`<p class="past">${e.detail}</p>`:btn('extra',e.extra+' · 1 замер','extra','search',tokens()<1?'disabled':''))+`<small>Осталось замеров · ${tokens()-Number(draft.bonus)}. ${a?'На весь маршрут выделено два.':'Один на исследование.'}</small>`:''}</section>
 <section class="panel live"><div class="between"><span class="over">Модель · учебные данные</span>${btn('resetd',z?'К первой версии':'Сбросить','ghost mini')}</div><div id="output"></div>
 ${z&&e.kind==='sound'?btn('sample','Прослушать · реконструкция','soft','sound'):''}
 <details class="calculation" data-keep="math"><summary>Как получились числа</summary><p id="calculation"></p></details>
 <details data-keep="data" ${!z&&!keep?'open':''}><summary>Данные для расчёта</summary><div id="matrix"></div></details>
 ${z?'<div class="sensitivity"><div class="over teal">Сравнение вариантов</div><div id="variants"></div></div>':''}</section></div>
 <section class="panel confirm${campus?' campus-answers':''}${e.kind===12?' street-answers':''}">
 ${z&&campus?`${proof}<section id="campus-decision" hidden>${vote}</section>`:vote+proof}
 <div class="actions">${btn(z?'commit':'reveal',z?'Сохранить решение':'Проверить прогноз','primary',z?'book':'play',(z?draft.decision:draft.forecast)<0?'disabled':'')}${btn('return','Вернуться на улицу','ghost')}</div></section></div>`;
 if(keep)for(const item of root.querySelectorAll('details[data-keep]'))item.open=opened.includes(item.dataset.keep);
 updateModel();root.scrollTop=y
}
const stats=r=>r.val.map(([k,v,u])=>[k,v,u].join(' ').trim()).join(' · ');
const describe=(e,d)=>e.knobs.filter(k=>!(e.i===11&&d.upgrade&&k.key==='shift')).map(k=>k.label+' — '+(k.values?k.values[d[k.key]]:d[k.key]+k.suffix)).join(' · ');
function lockedPosition(e){
 return e.kind===7&&draft.phase&&!draft.bonus;
}
function evidenceState(e,r){
 const test=checkFor(e,draft.d,draft.bonus,r,state.current);
 // Invalidate only if the question or its solution has actually changed.
 const key=JSON.stringify(test);
 const last=draft.evidence?.key===key?draft.evidence:null;
 return {test,key,last,answer:last?evaluateCheck(test,last.pick,last.first):null};
}
function evidencePanel(e,r){
 const panel=$('#evidence'),submit=$('.confirm .primary');
 const campus=e.i===12;
 if(!campus&&draft.decision<0){panel.innerHTML='';submit.disabled=true;return}
 const {test,last,answer}=evidenceState(e,r);
 submit.disabled=!answer||draft.decision<0;
 if(campus){
   $('#campus-decision').hidden=!answer;
   submit.hidden=!answer;
 }
 // Only reorder the view. Saved attempts and reasons refer to the original indices.
 const items=test.choices.map((label,index)=>({label,index}));
 if(e.kind===12)items.sort((a,b)=>a.label.localeCompare(b.label,'ru'));
 panel.innerHTML=`<section class="proof" aria-label="Проверка вывода">
 <span class="over teal">Проверка вывода</span>
 <h4>${esc(test.ask)}</h4><small>${campus?'Выбери один ответ. После разбора ты сможешь принять решение.':'Выбери один ответ. Игра сразу покажет разбор.'}</small>
 <div class="proof-picks">${items.map(({label:t,index:i})=>{
   const picked=i===last?.pick;
   const mark=picked?(answer.hit?'✓':'×'):campus?'':'АБВ'[i];
   return btn('evidence:'+i,`<span aria-hidden="true">${mark}</span><b>${esc(t)}</b>`,
     'proof-answer'+(picked?(answer.hit?' hit':' miss'):''),'','aria-pressed="'+picked+'"')
 }).join('')}</div>
 <div role="status">${answer?`<div class="verdict ${answer.hit?'hit':''}"><b>${answer.hit?'Верно':'В этом выводе есть ошибка'}</b>
 <p>${esc(answer.reason)}</p>${answer.hit?'':campus?'<small>Можно исправить ответ или перейти к решению ниже.</small>':'<small>Можно выбрать другой вариант или сохранить результат с разбором.</small>'}</div>`:''}</div>
 </section>`;
}
function chooseEvidence(pick){
 if(!draft?.phase||(selected!==12&&draft.decision<0))return;
 const e=experiment(selected,state.current,recs()),r=e.run(draft.d,true,draft.bonus);
 const {test,key,last}=evidenceState(e,r);
 if(!test.choices[pick])return;
 draft.evidence={key,pick,first:last?.first??pick};
 save();evidencePanel(e,r);
 $('#evidence [aria-pressed="true"]')?.focus({preventScroll:true});
}
function updateModel(){
 const e=experiment(selected,state.current,recs()),z=!!draft.phase,r=e.run(draft.d,z,draft.bonus);
 $('#output').innerHTML=plot(e.i,draft.d,z,r,draft.bonus)+`<div class="stats">${thing(r.val)}</div><h4 class="${r.ok?'teal':'accent'}">${r.tag}</h4><p>${r.info}</p>`;
 if(e.i===11){
   const shift=$('[data-slider="shift"]');
   shift.disabled=!!draft.d.upgrade;
   $('#out-shift').textContent=draft.d.upgrade?'—':draft.d.shift+' кВт';
 }
 if(lockedPosition(e))root.querySelectorAll('[data-a^="knob:pair:"]').forEach(b=>b.disabled=true);
 $('#matrix').innerHTML=table(e,z,draft.d,draft.bonus);
 $('#calculation').textContent=explanation(e,draft.d,z,draft.bonus,r);
 if(z){
   $('#variants').innerHTML=scenarioRows(e);
   $('#response').innerHTML=draft.decision<0?'':`<div class="reasoning"><b>Последствия решения</b><p>${esc(advice(e,draft.d,draft.bonus,r,draft.decision))}</p></div>`;
   evidencePanel(e,r);
 }
}
function applyVariant(index){
 if(!draft?.phase)return;
 const e=experiment(selected,state.current,recs());
 const {patch}=compare(e,draft.d,draft.bonus).rows[index];
 if(!patch)return;
 Object.assign(draft.d,patch);
 for(const key of Object.keys(patch)){
  const slider=root.querySelector('[data-slider="'+key+'"]');
  if(slider){
   slider.value=patch[key];
   $('#out-'+key).textContent=patch[key]+e.knobs.find(k=>k.key===key).suffix;
  }else root.querySelectorAll('[data-a^="knob:'+key+':"]').forEach(b=>{
   const active=b.dataset.a==='knob:'+key+':'+patch[key];
   b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
  });
 }
 save();updateModel();
 $('#variants [aria-pressed="true"]')?.focus({preventScroll:true});
}

function commit(){
 if(!draft?.phase||draft.decision<0)return;
 const e=experiment(selected,state.current,recs()),r=e.run(draft.d,true,draft.bonus);
 const proof=evidenceState(e,r).answer;
 if(!proof)return;
 const judgement=feedback(e);
 const lesson={proof,...guide(e),...judgement,prompt:promptFor(A(),selected),calculation:explanation(e,draft.d,true,draft.bonus,r),
   response:advice(e,draft.d,draft.bonus,r,draft.decision),contrast:compare(e,draft.d,draft.bonus)};
 const rec={...r,lesson,baseline:stats(e.run(draft.first,true,false)),start:draft.first,old:draft.old,id:selected,d:draft.d,choice:choices(e)[draft.decision],decision:draft.decision,forecast:judgement.prediction,comment:draft.comment,bonus:draft.bonus,first:describe(e,draft.first),before:stats(draft.old),after:describe(e,draft.d),method:e.method,conclusion:e.conclusion,title:e.title};
 const n=recs().findIndex(r=>r.id===selected);if(n>=0)recs()[n]=rec;else recs().push(rec);
 delete run().saved[selected];save();tone(440,.3);tone(659,.7,.04,.16);draft=null;
 begin('review');let a=A(),finish=a&&recs().length===3,next=a?.seq[recs().length];
 root.innerHTML=head('Результат',finish?'finish':'next')+`<div class="wrap narrow"><span class="over teal">${ic('check',16)} Запись сохранена</span><h2>${rec.choice}</h2>
 <div class="panel review"><div class="stats">${thing(rec.val)}</div>
 ${learningHTML(rec,true)}
 ${rec.comment?`<blockquote>${esc(rec.comment)}</blockquote>`:''}
 <h4>Следующий замер</h4><p>${plan(rec)}</p></div>
 ${next?`<p class="lead">Иди к точке ${num(next)} · ${spots[next-1].label}. ${promptFor(a,next)||cases[next-1].title}</p>`:''}
 <div class="actions">${btn(finish?'finish':'next',finish?'Завершить маршрут':a?'Продолжить пешком':'Выбрать точку','primary',finish?'book':'map')}${btn('notes','Блокнот','soft','book')}</div></div>`
}
const further=['Перепроверить границы','Вернуться в поле','Пересобрать смету'];
function nextSteps(){
 return A()&&recs().length===3?recs().map(r=>spots[r.id-1].label):further;
}
function result(){
 const rs=recs(),a=A(),cost=rs.filter(r=>r.bonus).length;
 if(a&&rs.length===3&&rs.every(r=>r.lesson)){
  const focus=rs[run().pick]||rs[0];
  const checked=rs.filter(r=>typeof r.lesson.hit==='boolean');
  const hits=checked.filter(r=>r.lesson.hit).length;
  const grades=rs.map(r=>r.lesson.proof).filter(Boolean);
  const uncertain=rs.find(r=>r.lesson.proof&&!r.lesson.proof.hit)||rs.find(r=>!r.ok)||rs.find(r=>r.lesson.hit===false);
  const text=(grades.length?'Верных выводов с первой попытки — '+grades.filter(t=>t.firstHit).length+' из '+grades.length+'. ':'')+(checked.length?'Подтвердилось прогнозов — '+hits+' из '+checked.length+'. ':'')+
   (uncertain?'В первую очередь стоит вернуться к точке «'+spots[uncertain.id-1].label+'». '+uncertain.lesson.limit:'Повторный замер в другой день покажет, насколько устойчив результат.');
  return {head:'План исследования',text,cost,question:'',field:plan(focus)}
 }
 let issues=rs.filter(r=>!r.ok).map(r=>spots[r.id-1].label);
 let head=issues.length?'Пилот с доработкой':rs.filter(r=>r.decision).length>=2?'Ещё одна проверка':'Пилот можно продолжить';
 let text=issues.length?'Остались спорные условия на точках «'+issues.join('», «')+'». Сверь ограничения перед внедрением.':(rs.filter(r=>r.decision).length>=2?'Ты выбрал дополнительные проверки. В новый раунд можно перенести спорные допущения.':'Модель выдержала заданные проверки. Сохрани условия, при которых этот результат получен.');
 return {head,text,cost,question:'',field:a?plan(rs[run().pick]||rs[0]):''}
}
function recordsHTML(){return recs().map(r=>`<details class="panel record"><summary>${num(r.id)} · ${spots[r.id-1].label} <small>${r.choice}</small></summary><h4>${r.title}</h4><p>${r.method}</p>${r.lesson?'':`<p>Прогноз · ${r.forecast}</p>`}<small>${r.first}<br>${r.before}</small>${r.baseline?`<p>Новые условия при исходном решении · ${r.baseline}</p>`:''}<h4>После проверки</h4><small>${r.after}</small><div class="stats">${thing(r.val)}</div><p>${r.info}</p>${charts(r)}<p><b>Следующий замер</b> · ${plan(r)}</p>${r.comment?`<blockquote>${esc(r.comment)}</blockquote>`:''}${r.lesson?learningHTML(r):`<p>${r.conclusion}</p>`}</details>`).join('')}
function journal(finish=false){
 if(!['notes','finish'].includes(page))backPage=page;
 const a=A(),f=!!(a&&recs().length===3);begin(f?'finish':'notes');let res=result();
 root.innerHTML=head(f?'Маршрут завершён':'Записи',f?'home':'goBack')+`<div class="wrap narrow"><div class="over accent">${a?pName(a):'Свободная прогулка'} · ${recs().length} / ${a?3:14}</div><h2>${f?res.head:'Полевой блокнот'}</h2>
 ${f?`<p class="lead">${res.text}</p>${btn('track:'+(run().last||recs().at(-1).id),'Сравнить на улице','primary','city')}<div class="triptych">${recs().map(r=>`<figure><img alt="" src="${pic(r.id)}"><figcaption>${r.choice}</figcaption></figure>`).join('')}</div>`:''}
 ${a?`<section class="panel"><div class="between"><h3>${a.name}</h3>${star(a)}</div><b class="teal">${a.topic}</b><p>${a.task}</p><small>Дополнительные замеры · ${res.cost} из 2</small></section>`:''}
 ${f?`<section class="panel"><h3>На что потратишь ещё час?</h3><div class="picks">${nextSteps().map((s,i)=>btn('follow:'+i,s,i===run().pick?'active':'')).join('')}</div>${res.field?`<h4 class="accent">Полевой план</h4><p>${res.field}</p>`:''}<small>Выбор сохранится в отчёте. Рейтинг анкеты останется прежним.</small></section>`:''}
 ${recordsHTML()||'<p class="lead">После исследования здесь появятся прогнозы, расчёты и решения.</p>'}
 <div class="actions">${recs().length?btn('report','Отчёт со схемами','primary','save')+btn('download','Скачать TXT','soft'):''}${!f?btn('goBack','Продолжить','soft','play'):btn('list','Другой преподаватель','soft','people')}${f?btn('again','Пройти заново','ghost'):''}</div></div>`
}
function report(){
 const a=A(),data=summary(a,recs(),result(),nextSteps()[run().pick]);
 let el=document.createElement('a');el.download='Покровка_'+(a?a.name.split(' ')[0]:'блокнот')+'.html';el.href=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}));el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)
}
function download(){
 const res=result(),a=A(),rows=recs().map(r=>[num(r.id)+' · '+cases[r.id-1].name,r.title,r.method,'Первая версия — '+r.first,r.before,r.baseline?'Новые условия при исходном решении — '+r.baseline:'','Прогноз — '+r.forecast,'После проверки — '+r.after,stats(r),r.info,r.bonus?'Проведён дополнительный замер.':'Без дополнительного замера.','Решение — '+r.choice,r.comment?'Мой комментарий — '+r.comment:'',r.lesson?learningText(r):'Ограничение и проверка — '+r.conclusion,'План следующего замера — '+plan(r)].filter(Boolean).join('\n'));
 const content=['ПОКРОВКА ПОСЛЕ 20:00   /   ПОЛЕВОЙ БЛОКНОТ',a?[a.name,a.topic,a.task,'Основание — '+a.basis,a.note,a.url||''].join('\n'):'Свободная прогулка',...rows,a&&rows.length===3?[res.head,res.text,nextSteps()[run().pick],res.field||'',res.question].join('\n'):'','Данные и сценарии учебные. Все решения получены в модели.'].filter(Boolean).join('\n\n');
 let el=document.createElement('a');el.download='Покровка_'+(a?a.name.split(' ')[0]:'блокнот')+'.txt';el.href=URL.createObjectURL(new Blob(['\uFEFF',content],{type:'text/plain;charset=utf-8'}));el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)
}
function dispatch(name,b){
 const [a,v,l]=name.split(':'),n=+v;
 if(a!=='sound')tone(520);
 switch(a){
 case 'section':$('.mission .'+v)?.scrollIntoView({block:'start'});break;
 case 'home':home();break;
 case 'help':help();break;
 case 'close':close();break;
 case 'prefs':settings();break;
 case 'opt':{
 const offset=pop.scrollTop;
 opt()[v]=l==='true'?true:l==='false'?false:l;save();settings();pop.scrollTop=offset;break
 }
 case 'full':{
 const el=document.documentElement;
 const action=document.fullscreenElement||document.webkitFullscreenElement?
    (document.exitFullscreen||document.webkitExitFullscreen)?.call(document):
    (el.requestFullscreen||el.webkitRequestFullscreen)?.call(el);
 action?.catch(()=>notify('Полный экран недоступен в этом окне'));break
 }
 case 'sound':opt().sound=!opt().sound;save();game?.sound();tune();tone(493,.3);b.outerHTML=snd();break;
 case 'quiz':part=0;quiz();break;
 case 'part':part=n;quiz();root.querySelector('[data-a="part:'+n+'"]')?.focus({preventScroll:true});break;
 case 'suggest':{
   if(!state.prefs.m.includes(n))state.prefs.m.push(n);
   state.prefs=config(state.prefs).x;save();quiz(true,'pref:m:'+n);
   root.querySelector('[data-a="pref:m:'+n+'"]')?.scrollIntoView({block:'nearest'});break}
 case 'focus':{
   const c=currentFit(),k=c.criteria[n][+l]?.key||'';
   state.prefs.focus[n]=c.x.focus[n]===k?'':k;
   save();quiz(true,name);break}
 case 'pref':{
 const ar=state.prefs[v],i=ar.indexOf(+l);if(i>=0)ar.splice(i,1);else ar.push(+l);
 state.prefs=config(state.prefs).x;save();quiz(true,name);break}
 case 'meeting':state.prefs.meet=v;state.prefs=config(state.prefs).x;save();quiz(true,name);break;
 case 'need':state.prefs[v]=!state.prefs[v];save();quiz(true,name);break;
 case 'example':state.prefs.q=v;state.prefs=config(state.prefs).x;save();quiz(true);$('#project-topic').focus({preventScroll:true});break;
 case 'clear':state.prefs=preferences();part=0;save();quiz();break;
 case 'relax':Object.assign(state.prefs,{needTopic:false,needMethods:false,needMeet:false});save();if(page==='list')directory(true);else quiz(true);break;
 case 'results':if(currentFit().results.length)directory(true);break;
 case 'more':{const y=root.scrollTop,first=limit;limit+=10;cards();root.scrollTop=y;
 root.querySelectorAll('.result-name')[first]?.focus({preventScroll:true});break}
 case 'list':directory();break;
 case 'matching':open(aboutMatching);break;
 case 'profile':profile(n);break;
 case 'compareProfile':profile(n,true);break;
 case 'leaders':showCompare(visibleMatches(currentFit()).slice(0,3).map(p=>p.id));break;
 case 'compareNow':showCompare();break;
 case 'backCompare':showCompare(compareIds,false);break;
 case 'different':{const y=pop.scrollTop;onlyDiff=!onlyDiff;showCompare(compareIds,false);pop.scrollTop=y;pop.querySelector('[data-a="different"]')?.focus({preventScroll:true});break}
 case 'drop':state.shortlist=[];save();cards();break;
 case 'compare':{
 const ids=shortlist(),inList=ids.includes(n);
 if(inList)ids.splice(ids.indexOf(n),1);
 else if(ids.length<3)ids.push(n);
 else{if(pop.open)open(`<h3 class="big">Уже выбрано три профиля</h3><p>Убери один из списка, чтобы добавить новый.</p><div class="actions">${btn('compareNow','Сравнить','primary')+btn('close','К списку','soft')}</div>`);else notify('Можно сравнить до трёх профилей. Сначала убери один из списка.');break}
 save();
 if(page==='list')cards();
 if(pop.open){const y=pop.scrollTop;profile(n);pop.scrollTop=y}
 else root.querySelector('[data-a="compare:'+n+'"]')?.focus({preventScroll:true});
 break}
 case 'star':if(state.favorites.includes(n))state.favorites=state.favorites.filter(x=>x!==n);else state.favorites.push(n);save();if(page==='list')cards();if(pop.open){const y=pop.scrollTop;profile(n,comparisonOpen);pop.scrollTop=y}else if(page!=='list')b.outerHTML=star(advisorById(n));break;
 case 'stars':stars=!stars;b.classList.toggle('active',stars);b.setAttribute('aria-pressed',String(stars));cards();break;
 case 'start':state.current=n;resume();break;
 case 'resume':resume();break;
 case 'free':state.current=0;resume();break;
 case 'map':case 'atlas':atlas();break;
 case 'marker':mapdetail(n);focusPlace();break;
 case 'yards':courtMap();break;
 case 'view':courtDetail(n);focusPlace();break;
 case 'visit':{
   if(A())break;
   const pose=viewPose(views[n],selected,(x,z)=>!game||canWalk(x,z,game.obstacles));
   if(pose)walk(selected,true,pose);else notify('Проход занят. Выбери соседний двор.');
   break
 }
 case 'jump':if(!A())walk(n);break;
 case 'track':if(finished()&&A().seq.includes(n))walk(n);break;
 case 'brief':brief();break;
 case 'enter':interact(n);break;
 case 'return':walk(selected,false);break;
 case 'next':if(A())walk(A().seq[recs().length],false);else walk(selected,false).then(()=>{if(page==='walk'&&!pop.open)atlas()});break;
 case 'finish':case 'notes':journal();break;
 case 'goBack':if(backPage==='review'&&!A())resume();else walk(selected,false);break;
 case 'vary':applyVariant(n);break;
 case 'knob':if(v==='pair'&&lockedPosition(experiment(selected,state.current,recs())))return;draft.d[v]=+l;save();b.parentNode.querySelectorAll('button').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});updateModel();break;
 case 'resetd':draft.d=draft.phase?{...draft.first}:initial(experiment(selected,state.current,recs()));save();mission(true);break;
 case 'evidence':chooseEvidence(n);break;
 case 'vote':draft[draft.phase?'decision':'forecast']=n;b.parentNode.querySelectorAll('button').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});$('.confirm .primary').disabled=false;save();if(draft.phase)updateModel();break;
 case 'reveal':if(draft.forecast<0)return;draft.phase=1;draft.first={...draft.d};draft.old=experiment(selected,state.current,recs()).run(draft.d,false,false);save();mission();tone(720,.45,.04,.12);break;
 case 'sample':if(!opt().sound){opt().sound=true;save();let sndB=$('header [data-a=sound]');if(sndB)sndB.outerHTML=snd()}for(let j=0;j<8;j++){if(j===4||draft.d.pair===2)continue;tone([220,277,330,415][j%4],.38,.05,j*.36,'triangle')}if(draft.d.pair!==1){tone(1260,.27,.038,1.52,'triangle');tone(192,.14,.08,1.53,'square')}notify('Учебная реконструкция · 3 секунды');break;
 case 'extra':if(tokens()>0&&!draft.bonus){draft.bonus=true;save();mission(true)}break;
 case 'commit':commit();break;
 case 'follow':{const y=root.scrollTop;run().pick=n;save();journal();root.scrollTop=y;break}
 case 'swap':after=!after;displayExhibit();break;
 case 'report':report();break;
 case 'download':download();break;
 case 'again':open('<h3 class="big">Повторить маршрут?</h3><p>Записи этого маршрута будут заменены. Можно сначала сохранить отчёт.</p><div class="actions">'+btn('download','Скачать отчёт','soft')+btn('restart','Начать заново','primary')+'</div>');break;
 case 'restart':delete state.runs[state.current];resume();break
 }
}
document.addEventListener('click',e=>{let b=e.target.closest('button[data-a]');if(b&&!b.disabled)dispatch(b.dataset.a,b)});
document.addEventListener('input',e=>{
 let t=e.target;
 if(t.id==='search'){search=t.value;cards()}
 if(t.id==='project-topic'){state.prefs.q=t.value;state.prefs=config(state.prefs).x;save();refreshQuiz()}
 if(t.id==='balance'||t.id==='style-weight'){
   if(t.id==='balance')state.prefs.w=100-(+t.value);else state.prefs.s=+t.value;
   save();refreshQuiz(true)
 }
 if(t.dataset.setting){
  opt()[t.dataset.setting]=+t.value;
  if(t.dataset.setting==='stepVolume'){
   const label=t.value+' %';
   $('#stepsValue').textContent=label;t.setAttribute('aria-valuetext',label);
  }
  save()
 }
 if(t.dataset.slider){let s=t.dataset.slider;draft.d[s]=+t.value;let k=experiment(selected,state.current,recs()).knobs.find(k=>k.key===s);$('#out-'+s).textContent=t.value+k.suffix;updateModel();save()}
});
document.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&e.code!=='Escape')return;
 if(pop.open){if(e.code==='KeyM'&&pop.querySelector('#cityplan')){e.preventDefault();close()}return}
 if(e.code==='Escape'){
 e.preventDefault();
 if(document.body.classList.contains('cinema')){document.body.classList.remove('cinema');return}
 if(['notes','mission','finish'].includes(page))dispatch(page==='mission'?'return':page==='finish'?'home':'goBack');else if(page==='walk')settings();else home()
 }else if(page==='walk'&&e.code==='KeyM')atlas()
});
// Keep the input and the action below it reachable above the software keyboard.
function keyboardSpace(){
 const typing=document.activeElement?.matches('textarea,input[type=search]');
 const gap=typing&&window.visualViewport?Math.max(0,innerHeight-visualViewport.height-visualViewport.offsetTop):0;
 root.style.setProperty('--keys',gap+'px');
 if(gap>60&&typing){
   const rect=document.activeElement.getBoundingClientRect();
   if(rect.bottom>innerHeight-gap-15)root.scrollTop+=rect.bottom-(innerHeight-gap-15);
 }
}
window.visualViewport?.addEventListener('resize',keyboardSpace);
document.addEventListener('focusin',keyboardSpace);
document.addEventListener('focusout',()=>requestAnimationFrame(keyboardSpace));
document.addEventListener('visibilitychange',()=>{if(page==='walk'&&!pop.open){if(document.hidden){remember();game?.pause()}else if(game&&!game.active)game.start(selected,$('#stick'),false)}});
home()
