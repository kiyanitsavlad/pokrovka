import {people} from './catalog.mjs';
import {sources} from './academic.mjs';
import {extras} from './advisor-data.mjs';

// The first eight topic IDs and the first seven method IDs are in old saves.
export const themes=['Люди и сообщества','Транспорт и улицы','Экономика города','Экология и климат','История и наследие','Планирование и право','Инфраструктура и ЖКХ','География и регионы','Жильё и девелопмент','Городское управление','Структура города','Культура и образ места'];
export const skills=['Интервью','ГИС и картография','Данные и модели','Экономические расчёты','Анализ документов','Наблюдения в поле','Проектирование','Кластеризация','Ментальные карты','НРМ Высоковского','Эконометрика','Индексы и типологии','Опросы','Пространственный анализ','Исторический анализ','Анализ текстов','Измерения и испытания','Анализ бюджетов'];
export const support=['Детальный разбор текста','Выбор темы','Исследовательский вопрос','Методология','Теоретическая рамка','Работа в течение года','Самостоятельность','Моральная поддержка'];
export const formats={web:'Онлайн',room:'Очно',roomLean:'Предпочтительно очно',webLean:'Предпочтительно онлайн',both:'Любой формат'};
export const asks=[
 'На каком этапе вы готовы прочитать черновик и как обычно даёте комментарии?',
 'Можно ли вместе сузить тему до одного исследовательского вопроса?',
 'Как мы поймём, что вопрос достаточно конкретен для курсовой?',
 'Можно ли обсудить выбор метода до начала сбора данных?',
 'Какую теоретическую рамку вы предложили бы проверить в первую очередь?',
 'Какие промежуточные результаты и в какие сроки вы ждёте?',
 'Какие решения я могу принимать самостоятельно между встречами?',
 'Как лучше предупредить вас, если я застряну на одном из этапов?'];
// Extra tags reflect the supplied areas, method descriptions and research topics.
const more=[
 {8:[5,7,14,25,32,38],9:[1,6,14,27,30,38,46,58,60],10:[3,4,5,9,13,15,22,24,26,27,33,52],11:[2,5,8,12,16,19,20,21,23,25,26,29,43,49,53,56,63]},
 {1:[16,19,29],2:[8,20,26,28,61],4:[1,5,9,11,21,22,25,30,33,36],5:[10,24,41],7:[2,14,15],8:[9,16,19,29],9:[4,13,24,26],10:[39],11:[14,15,24,27,37,46,64]}
];
export const clean=s=>String(s??'').toLowerCase().replaceAll('ё','е').trim();
const unique=arr=>[...new Set(arr)];
const bounded=(x,lo,hi,d)=>Number.isFinite(x)?Math.max(lo,Math.min(hi,Math.round(x))):d;
export function preferences(input={}){
 const x=input||{},ids=(k,list)=>unique(Array.isArray(x[k])?x[k]:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<list.length);
 const t=ids('t',themes).sort((a,b)=>a-b),m=ids('m',skills).sort((a,b)=>a-b),h=ids('h',support).sort((a,b)=>a-b);
 const meet=['web','room'].includes(x.meet)?x.meet:'';
 const q=typeof x.q==='string'?x.q.slice(0,160):'';
 const focus=[0,1,2].map(j=>typeof x.focus?.[j]==='string'?x.focus[j].slice(0,200):'');
 return {t,m,h,meet,q,focus,w:bounded(x.w,0,100,55),s:bounded(x.s,5,45,20),
  needTopic:!!x.needTopic&&!!(t.length||q.trim()),needMethods:!!x.needMethods&&!!m.length,needMeet:!!x.needMeet&&!!meet};
}
const stop=new Set('а для на под после через по или из при мне как ли что где между про хочу меня изучить исследовать сравнить анализ анализа влияние влияния оценка оценить роль основе примере тему тема интересует курсовая курсовой вкр данных данные метод методы город города городах городов городе городская городской городских городское городского городскую россии районе района район районов москве москва москвы районы территории территория территориях территорий проект проекта проектов проекту проекте работа работы какие развития развитие проблем проблемы изучения выбор моей модели модель автор работ работающий работать научник руководитель научного научным научный интересны буду изучать рассматриваю рассмотреть курсовую курсовом исследование исследования городам можно нужен нужна помощью заниматься который занимается проекты нужно найти работаю магистерская диплом дипломная диплома городском методами методом разных изучаю исследую игры игре игра игровых играх исследований изучение будет собой проверить проверь построить построение может поэтому подсчитать провести сравнение разница процесса процесс этом исследованиях разные только использовать использую методы например базу получить посмотреть котором'.split(' '));
const roots=[
 /^зато$/, /^(?:нрм|nrm|высоковск)/, /^(?:гис|gis|qgis|arcgis|геоинформ)/, /^(?:пзз|землепользован)/,
 /^(?:мсу|самоуправлен)/, /^(?:жкх|коммунальн)/, /^(?:рпг|rpg|видеоигр)/,
 /^(?:кластеризац|kmeans)/, /^(?:бюджет|бюджетирован)/, /^жил(?:ье|ья|ью|ая|ого|ищ|ой|ых|ом)/,
 /^подцентр/, /^агломерац/, /^перевоз/, /^сегрегац/, /^полицентр/, /^концесси/, /^(?:эконометр|регресси)/,
 /^миграц/, /^пассажир/, /^транспорт/, /^мобильн/, /^недвижим/, /^идентичн/, /^субурбаниз/, /^наследи/, /^благоустрой/,
 /^детс|^дети$|^детей$|^ребен/, /^тури[зс]/, /^сообществ/, /^о?зелен/, /^климат/, /^неравенств/, /^зониров/, /^редевелоп/, /^доступност/,
 /^эколог/, /^пешеход/, /^картограф/, /^маршрут/, /^демограф/, /^пространств/, /^джентрифик/, /^финанс/, /^аркти/, /^промышлен|^промтерритор|^промзон/, /^сенсорн/,
 /^вернакул|^варнакул/, /^интервью/, /^цифров/, /^ментальн/, /^норматив/, /^сред[аыует]$/, /^застрой/, /^застроен/, /^визуализац/, /^инновац/, /^двор(?:а|ов|ам|ах|ы|е)?$/, /^жил[а-я]*фонд/, /^мастерплан/, /^регион/, /^урбанизац/, /^рекреац/, /^школ/, /^шум/, /^опрос/, /^сегрег/, /^недвижим/, /^загрязнен/, /^муниципал/, /^топол/, /^управлен/, /^энергосбереж/, /^субкультур/, /^идентичн/, /^промзон/
];
function stem(word){
 const i=roots.findIndex(r=>r.test(word));if(i>=0)return '#'+i;
 const base=word.replace(/(иями|ами|ями|ыми|ими|ого|его|ому|ему|иях|ией|ские|ская|ский|ских|ой|ая|ия|ий|ие|ию|ые|ый|ое|ую|ых|их|ам|ем|ом|ов|ев|ях|ах|и|ы|а|е|у|я|ю|ь)$/,'');
 return base.length>=4?base:word;
}
const concepts=[
 ['транспортная доступность',/транспортн[а-я]* доступност[а-я]*/g],
 ['пешеходная сеть',/пешеходн[а-я]* (?:сет[ьяеи]|граф[а-я]*)/g],
 ['рынок жилья',/(?:рынок|рыно?к[аеу]|рынк[аеу]) (?:жил[а-я]* недвижимост[а-я]*|жиль[а-я]*)/g],
 ['доступность жилья',/(?:доступност[а-я]* жиль[а-я]*|доступн[а-я]* жиль[а-я]*)/g],
 ['местные финансы',/(?:местн|муниципальн)[а-я]* финанс[а-я]*/g],
 ['детская мобильность',/детск[а-я]* (?:независим[а-я]* )?мобильност[а-я]*/g],
 ['городское управление',/(?:городск[а-я]* управлени[а-я]*|urban governance)/g]
];
const tokenize=s=>(concepts.reduce((v,[,re],i)=>v.replace(re,'concept'+i),clean(s))
 .replace(/мастер[- ]план/g,'мастерплан')
 .replace(/кластерн[а-я]+ анализ[а-я]*/g,'кластеризация')
 .replace(/пространственн[а-я]+ анализ[а-я]*/g,'геоанализ')
 .replace(/ментальн[а-я]+ (?:карт[а-я]*|картографировани[а-я]+)/g,'ментальныекарты')
 .replace(/закрыт[а-я]* (?:город[а-я]*|административно[- ]территориальн[а-я]* образовани[а-я]*)/g,'зато')
 .replace(/неравномерно[- ]районированн[а-я]* модел[а-я]*/g,'нрм')
 .replace(/(?:[кk][- ](?:means|средних))/g,'kmeans')
 .replace(/общественн[а-я]* транспорт[а-я]*/g,'общественныйтранспорт')
 .match(/[а-яa-z0-9]+/g)||[]).filter(w=>w.length>=3&&!stop.has(w));

// Reviewed against the supplied course topics and the research summaries.
// A route can illustrate a method without that method being documented for its advisor.
const mainThemes=[
 [2,10,12,16,19,22,29,31,40,42,49,50,56,57,61,63],
 [9,18,35,37,47,55,59,65],
 [1,7,8,14,20,26,28,32,39,47],
 [3,17,48,54],[6,11,21,23,25,43],
 [4,5,11,14,17,25,27,30,33,36,52,54,59],
 [1,3,7,18,32,38,58],
 [1,2,13,15,20,24,26,27,39,41,43,44,46,53,62],
 [7,14,38],[1,14,27,38,60],[4,5,13,24,26,27,52],[2,8,12,21,23,29,43,49,63]
];
const adjacent=[
 [9,14,21,23,26,28,53],[10,12,13,15,23,25,62],[11,15,18,27,46,58],[16,29,30,32,40,42,62],
 [5,8,22,29,41,56],[1,3,9,10,12,15,18,19,22,24,26,31,38,44,46,48,55,57,60],
 [12,30,33,55,60],[3,4,6,9,14,18,28,35,37,55,61,64],[5,11,25,32,52],
 [4,6,18,24,25,30,35,46,52,58],[3,9,15,22,33,37,41,53,64],[5,6,16,19,20,25,26,53,56]
];
const directProfile={
 1:[65],2:[20,29,39,61,65],5:[24,26,41],6:[57],8:[29],10:[20,39],11:[37],13:[65]
};
const relatedMethods={
 1:[2,3,4,5,13,14,15,17,22,24,26,27,44,52,62],2:[7,9,18,37,46,55,64],3:[11,20,28,47,58],4:[9,10,12,23,33,38,60],
 5:[7,9,10,22,23,56],6:[3,5,17,25,31,33,36,40,48,52,59],11:[2,14,20,26,46,64],
 12:[61],13:[9,37,39,41,46,52,53,62],14:[11,21,43,56],15:[6,11,21,22,25,30,36],16:[17],17:[1,60]
};
const keywordMethod=new Map(['интервью','гис','','','','','','кластеризация','ментальныекарты','нрм','эконометрика','','опросы','геоанализ'].flatMap((w,i)=>w?[[stem(w),i]]:[]));
// Full labels and common aliases share the exact same evidence as the buttons.
const literal=label=>clean(label).replace(/[^а-яa-z0-9]+/g,' ').trim();
const byLabel=new Map([...skills.map((v,i)=>[literal(v),['m',i,v]]),...themes.map((v,i)=>[literal(v),['t',i,v]])]);
const phraseMethods=[
 [/гис и картографи[а-я]+/g,1],[/данные и модели/g,2],[/экономическ[а-я]+ расчет[а-я]*/g,3],
 [/анализ[а-я]* документ[а-я]*/g,4],[/(?:наблюдени[а-я]+ в поле|полев[а-я]+ наблюдени[а-я]+)/g,5],
 [/проектировани[еяю]/g,6],[/индексы и типологии/g,11],[/историческ[а-я]+ анализ[а-я]*/g,14],
 [/анализ[а-я]* текст[а-я]*/g,15],[/измерения и испытания/g,16],[/анализ[а-я]* бюджет[а-я]*/g,17]
];
const wordsForQuery=q=>tokenize(phraseMethods.reduce((v,[re,i])=>v.replace(re,' methodtag'+i+' '),clean(q)));
const names={...Object.fromEntries(concepts.map(([title],i)=>['concept'+i,title])),геоанализ:'пространственный анализ',общественныйтранспорт:'общественный транспорт',ментальныекарты:'ментальные карты',мастерплан:'мастер-план',kmeans:'k-средних'};
const academic=(source,text,rate=100)=>({rate,source,text});
const asRoute=p=>academic('Только в игре',p.topic,35);
const context=p=>academic('Смежное направление',p.topic,70);
const tagsFor=(p,group,j)=>p.tags[group].includes(j)||more[group][j]?.includes(p.id);
function buildIndex(p){
 const [field='',papers=[]]=sources[p.id]||[];
 const topics=extras[p.id]?.topics||'';
 const routeOnly=[45,51,54,62,63,64].includes(p.id);
 const disciplines=themes.map((_,j)=>{
   if(mainThemes[j].includes(p.id)&&!routeOnly)return academic('Профильное направление',p.topic);
   if(adjacent[j].includes(p.id)&&!routeOnly)return context(p);
   if(tagsFor(p,0,j))return asRoute(p);
 });
 const methods=skills.map((name,j)=>{
   const paper=papers.find(([keys])=>keys.includes(j));
   if(paper)return academic('Метод исследования',paper[1]);
   if(directProfile[j]?.includes(p.id))return academic('Указано в профиле',j===5&&topics.includes('полевые')?'Полевые городские исследования':field||p.note);
   if(relatedMethods[j]?.includes(p.id)){
    const near={1:13,3:2,4:15,5:0,11:7,13:1}[j];
    const basis=papers.find(([keys])=>keys.includes(near));
    return academic('Смежный метод',basis?.[1]||p.topic,70);
   }
   if(tagsFor(p,1,j))return asRoute(p);
 });
 const lookup=new Map();
 function add(hit){
   for(const word of unique([...tokenize(hit.text),...(clean(hit.text).match(/[а-яa-z0-9]+/g)||[]).filter(w=>w.length>=3&&!stop.has(w))])){
    const key=stem(word);
    if((lookup.get(key)?.rate||0)<hit.rate)lookup.set(key,hit);
   }
 }
 for(const s of topics.split(';').map(s=>s.trim()).filter(Boolean))add(academic('Темы курсовых и ВКР',s));
 if(field)add(academic('Научные интересы',field));
 for(const [,s] of papers)add(academic('В описании исследования',s,70));
 if(!routeOnly&&!field&&!papers.length)add(academic('Описание направления',p.note.split(/\. (?:Для |В игре|Методика|Моделирование)/)[0]));
 add(academic('Тема маршрута',p.topic,35));
 add(academic('Задание в игре',p.task,35));
 for(const [j,label] of themes.entries())if(disciplines[j])add(academic(disciplines[j].source,label,disciplines[j].rate));
 for(const [j,label] of skills.entries())if(methods[j]&&j!==8&&methods[j].rate===100)add(academic(methods[j].source,label));
 for(const [key,j] of keywordMethod){
   if(methods[j])lookup.set(key,methods[j]);else lookup.delete(key);
 }
 if([35,55].includes(p.id))lookup.set('общественныйтранспорт',academic('Пассажирские перевозки',p.topic));
 if([35,55,59,65].includes(p.id)&&(lookup.get('concept0')?.rate||0)<70)lookup.set('concept0',context(p));
 if([7,14].includes(p.id)&&!lookup.has('concept3'))lookup.set('concept3',academic('Смежное направление',p.id===7?'Рынок жилой недвижимости':'Анализ жилищной политики',70));
 if(p.id===60)lookup.set('concept4',context(p));
 return {field,disciplines,methods,lookup};
}
const index=new Map(people.map(p=>[p.id,buildIndex(p)]));
export function queryTerms(q){
 const terms=new Map();
 const mapped=(kind,i,word)=>({key:kind+i,word,kind,id:i,known:true});
 const full=byLabel.get(literal(q));
 if(full)return [mapped(...full)];
 for(const token of wordsForQuery(q)){
   const key=stem(token);
   const word=names[token]||(['зато','нрм','гис','пзз','мсу','жкх','крт','gis','qgis','nrm','arcgis'].includes(token)?token.toUpperCase():token);
   const method=/^methodtag(?:[0-9]|1[0-7])$/.test(token)?Number(token.slice(9)):keywordMethod.get(key);
   if(method!==undefined){
    const t=mapped('m',method,token.startsWith('methodtag')?skills[method]:word);
    if(!terms.has(t.key))terms.set(t.key,t);
    continue;
   }
   if(!terms.has(key))terms.set(key,{word,key,known:[...index.values()].some(i=>i.lookup.has(key))});
 }
 return [...terms.values()];
}
export const sections=['Тема','Методы','Работа вместе'];
export function config(input){
 const x=preferences(input),allTerms=queryTerms(x.q);
 const duplicates=allTerms.filter(t=>t.kind&&x[t.kind].includes(t.id));
 const terms=allTerms.filter(t=>!duplicates.includes(t)),known=terms.filter(t=>t.known);
 const hasT=!!(terms.length||x.t.length),hasM=!!x.m.length,hasH=!!(x.meet||x.h.length);
 const style=!hasH?0:hasT||hasM?x.s:100;
 const topic=hasT?(hasM?Math.round((100-style)*x.w/100):100-style):0;
 const weights=[topic,hasM?100-style-topic:0,style];
 const list=(group,ids,labels)=>ids.map(i=>({group,i,key:group+i,label:labels[i]}));
 const criteria=[
  [...terms.map(t=>({group:'q',i:t.key,kind:t.kind,id:t.id,key:'q'+t.key,label:t.word,known:t.known})),...list('t',x.t,themes)],
  list('m',x.m,skills),
  [...(x.meet?[{key:'meet',group:'meet',label:'Встречи · '+formats[x.meet]}]:[]),...list('h',x.h,support)]
 ];
 for(const [j,rows] of criteria.entries()){
  if(rows.length<2||!rows.some(r=>r.key===x.focus[j]))x.focus[j]='';
  const units=rows.length+Number(!!x.focus[j]);
  for(const r of rows){
   r.focus=x.focus[j]===r.key;
   r.share=(r.focus?2:1)/units;
  }
 }
 if(!hasT)x.needTopic=false;
 return {x,terms,duplicates,known,hasT,hasM,hasH,active:hasT||hasM||hasH,weights,criteria};
}
const meeting=(mode,want)=>mode==='both'||mode===want?100:mode.endsWith('Lean')?(mode.startsWith(want)?90:60):0;
function match(r,db,survey,x){
 switch(r.group){
 case 'q':return r.kind==='m'?db.methods[r.id]:r.kind==='t'?db.disciplines[r.id]:db.lookup.get(r.i);
 case 't':return db.disciplines[r.i];
 case 'm':return db.methods[r.i];
 case 'meet':return survey&&academic('СОН · '+formats[survey.format],formats[survey.format],meeting(survey.format,x.meet));
 case 'h':return survey&&academic('СОН · '+survey.marks[r.i]+'% отметили',support[r.i],survey.marks[r.i]);
 }
}
// Quantise once in tenths of a point. Largest remainders keep each visible sum exact.
function breakdown(rows,cap,db,survey,x){
 const budget=cap*10;
 const parts=rows.map(r=>{
   const hit=match(r,db,survey,x);
   const rate=hit?.rate??(['h','meet'].includes(r.group)?null:0);
   const raw=budget*r.share*(rate??0)/100;
   return {...r,hit,rate,raw,units:Math.floor(raw+1e-8)};
 });
 const unknown=!!budget&&parts.some(r=>r.rate===null);
 const units=Math.round(parts.reduce((v,r)=>v+r.raw,0)+1e-8);
 const rest=units-parts.reduce((v,r)=>v+r.units,0);
 const order=parts.slice().sort((a,b)=>(b.raw-b.units)-(a.raw-a.units)||a.key.localeCompare(b.key,'ru'));
 for(let i=0;i<rest;i++)order[i].units++;
 return {budget,units,unknown,parts};
}
function compareOne(p,c){
 const {x,weights,criteria,terms}=c,db=index.get(p.id),extra=extras[p.id]||{},survey=extra.survey;
 const groups=criteria.map((rows,i)=>breakdown(rows,weights[i],db,survey,x));
 const units=groups.reduce((s,g)=>s+g.units,0),unknown=groups[2].unknown?groups[2].budget:0;
 const failures=[];
 if(x.needTopic&&!groups[0].parts.some(r=>r.group===(terms.length?'q':'t')&&r.rate>0))failures.push('Тема');
 if(x.needMethods&&groups[1].parts.some(r=>r.rate!==100))failures.push('Прямое подтверждение всех методов');
 const fmt=groups[2].parts.find(r=>r.group==='meet')?.rate??null;
 if(x.needMeet&&!(fmt>=90))failures.push('Формат встреч');
 const academicMatch=groups[0].units+groups[1].units>0;
 const relevant=weights[0]+weights[1]>0?academicMatch:units>0;
 const labels=['t','m'].map((key,j)=>groups[j].parts.filter(r=>r.group===key&&r.rate>0).map(r=>r.label));
 const active=groups.flatMap(g=>g.budget?g.parts:[]);
 return {...p,...extra,field:db.field,score:units/10,units,unknown,groups,weights,labels,fmt,
  methods:skills.filter((_,i)=>db.methods[i]),verified:skills.filter((_,i)=>db.methods[i]?.rate===100),
  related:skills.filter((_,i)=>db.methods[i]?.rate===70),gameOnly:skills.filter((_,i)=>db.methods[i]?.rate===35),
  eligible:c.active&&!failures.length&&relevant,failures,
  matches:active.filter(r=>r.rate>0).map(r=>r.label),missing:active.filter(r=>r.rate===0).map(r=>r.label)};
}
export function evaluate(input){
 const c=config(input);
 const all=people.map(p=>compareOne(p,c)).sort((a,b)=>b.units-a.units||(c.active?a.name.localeCompare(b.name,'ru'):a.id-b.id));
 const results=all.filter(p=>p.eligible);
 let prev;
 for(const [i,p] of results.entries()){
   const tied=p.units===prev?.units;
   p.place=tied?prev.place:i+1;
   p.tied=tied||results[i+1]?.units===p.units;
   prev=p;
 }
 return {...c,all,results};
}
export const rank=input=>evaluate(input).all;
