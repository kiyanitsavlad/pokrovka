import {btn,ic,esc,routeLine} from './ui.mjs';
import {themes,skills,support,formats,asks,sections} from './matching.mjs';
import {people,spots} from './catalog.mjs';
import {extras} from './advisor-data.mjs';


const palettes=['#ffbf56','#80deca','#adbdff'];
const compact=p=>p.name.split(' ').slice(0,2).reverse().join(' ');
const join=xs=>xs.map(esc).join(' · ');
const surveys=Object.values(extras).filter(v=>v.survey).length;
const examples=['Транспортная доступность','Бюджеты ЗАТО','Рынок жилья'];
const related=['Цифровые практики','Образ города','Онлайн-пространства'];
const hints=[
 ['Детство','Неравенство','Вернакулярные районы'],['Транспортная доступность','Общественный транспорт','Пассажиропотоки'],
 ['Местные бюджеты','Рынок жилья','Креативные индустрии'],['Зелёная инфраструктура','Загрязнение','Климат'],
 ['Охрана наследия','Исторические поселения','Идентичность'],['ПЗЗ','Генеральный план','Публичные слушания'],
 ['Концессии','Теплоснабжение','Тарифы'],['ЗАТО','Арктика','Агломерации'],
 ['Рынок жилья','Редевелопмент','Жилищная политика'],['Местные финансы','Муниципальная реформа','МСУ'],
 ['Подцентры','Морфология','Зонирование'],['Топонимика','Ментальные карты','Образ города']
];
export const pressed=f=>`aria-pressed="${!!f}"`;
export const total=n=>n+' '+(n%100>=11&&n%100<=14?'профилей':n%10===1?'профиль':n%10>=2&&n%10<5?'профиля':'профилей');
export function tabs(x,page){
 const picked=[x.t.length+Number(!!x.q.trim()),x.m.length,x.h.length+Number(!!x.meet)];
 return sections.map((title,i)=>btn('part:'+i,`<span>${title}</span>${picked[i]?`<b>${picked[i]}</b>`:''}`,'match-tab '+(page===i?'on':''),'',page===i?'aria-current="step"':'')).join('');
}
function options(x,k,items,start=0){
 return `<div class="match-grid">${items.map((title,i)=>{
 i+=start;const active=x[k].includes(i);
 return btn('pref:'+k+':'+i,`<span class="tick">${ic('check',15)}</span><span>${esc(title)}</span>`,'match-option','',pressed(active))
 }).join('')}</div>`;
}
const rule=(x,k,label)=>btn('need:'+k,`<span class="switch"></span><span>${label}</span>`,'match-rule','',pressed(x[k]));
// Suggest a next question only where its documented evidence separates tied leaders.
function tieBreakers(c){
 const leaders=c.results.filter(p=>p.place===1);
 if(leaders.length<2||c.hasT&&!c.weights[1]&&c.x.w===100)return [];
 return skills.map((skill,i)=>({i,skill,n:leaders.filter(p=>p.verified.includes(skill)).length,total:leaders.length}))
 .filter(v=>v.n&&v.n<v.total&&!c.x.m.includes(v.i)&&!c.terms.some(t=>t.kind==='m'&&t.id===v.i))
 .sort((a,b)=>Math.abs(a.total-2*a.n)-Math.abs(b.total-2*b.n)||a.i-b.i).slice(0,3);
}
function tieQuestion(c){
 const hints=tieBreakers(c);
 if(!hints.length)return '';
 return `<aside class="tie-advice"><b>Как различить лидеров?</b>
 <small>Первое место делят ${total(hints[0].total)}. Вот у скольких из них подтверждён каждый метод. Выбери подходящий, чтобы добавить его в подбор.</small>
 <div class="priority-options">${hints.map(({i,skill,n,total})=>btn('suggest:'+i,skill+' · '+n+' из '+total,'priority-one')).join('')}</div></aside>`;
}
export function section(c,page){
 const {x}=c;
 if(page===0)return `<h3><label for="project-topic">Что хочешь исследовать?</label></h3>
 <p>Введи тему или выбери направления. Можно сочетать оба способа.</p>
 <textarea id="project-topic" rows="2" maxlength="160" placeholder="Например, местные финансы" aria-describedby="recognized">${esc(x.q)}</textarea>
 <div id="recognized">${recognition(c)}</div>
 <h4>Направления</h4>${options(x,'t',themes)}
 <div id="topic-strict">${topicRule(c)}</div>`;
 if(page===1)return `<h3>Как хочешь вести исследование?</h3>
 <p>Отметь методы, которые хочешь попробовать или уже используешь. Можно пропустить этот раздел.</p>
 ${tieQuestion(c)}${options(x,'m',skills.slice(0,12))}
 <details class="other-skills" ${x.m.some(j=>j>=12)?'open':''}><summary>Ещё 6 методов · опросы, пространственный анализ и другие</summary>${options(x,'m',skills.slice(12),12)}</details>
 ${x.m.length?rule(x,'needMethods','Только прямые совпадения по всем методам'):''}
 <details class="match-help"><summary>Как различаются методы</summary>
 <p><b>ГИС</b> помогает сопоставить объекты на карте, а ментальные карты показывают, как люди представляют территорию.</p>
 <p><b>НРМ Высоковского</b> помогает найти центры активности по размещению услуг. Кластеризация объединяет объекты со сходными признаками.</p>
 <p><b>Эконометрика</b> оценивает связи между переменными. Индекс сводит несколько показателей в один, а типология выделяет группы.</p></details>`;
 return `<h3>Как удобнее работать с научником?</h3><p>Выбери формат встреч и то, в чём тебе нужна поддержка.</p>
 <h4>Встречи</h4><div class="meet-switch">${['','web','room'].map(k=>btn('meeting:'+k,formats[k]||'Неважно','match-option','',pressed(x.meet===k))).join('')}</div>
 ${x.meet?rule(x,'needMeet','Только выбранный формат или оба наравне'):''}
 <h4>Что важно в работе</h4>${options(x,'h',support)}
 <small class="match-hint">У ${surveys} из ${people.length} преподавателей есть данные о работе минимум из четырёх анкет СОН за 2025–2026 годы. При нехватке данных покажем, сколько баллов осталось под вопросом. Строгий фильтр оставит тех, кто предпочитает выбранный формат или одинаково открыт обоим.</small>`;
}
export function topicRule({x,terms}){
 const words=terms.length;return words||x.t.length?rule(x,'needTopic',words?'Нужно хотя бы одно совпадение по тексту темы':'Обязательно совпадение по направлению'):'';
}
export function recognition({x,terms,duplicates}){
 const chips=arr=>arr.map(q=>btn('example:'+q,esc(q),'sample-topic')).join('');
 if(!x.q.trim())return `<div class="sample-list">${chips(hints[x.t[0]]||examples)}</div>`;
 const yes=terms.filter(t=>t.known).map(t=>t.word),no=terms.filter(t=>!t.known).map(t=>t.word);
 return `<div class="topic-info">${yes.length?`<span class="teal">Нашли в каталоге · ${join(yes)}</span>`:''}
 ${no.length?`<span>Нет совпадений · ${join(no)}</span>`:''}
 ${duplicates.length?`<span class="teal">Уже учтено в выборе · ${join(duplicates.map(t=>t.word))}. Повтор не добавляет баллов.</span>`:''}
 ${yes.length||duplicates.length?'':'<span>Попробуй более точные термины или выбери направление.</span>'}
 ${/игр|rpg/i.test(x.q)&&!yes.length?`<div class="sample-list">Смежные темы ${chips(related)}</div>`:''}</div>`;
}

// Every number shown to a student comes from the same ledger in tenths of a point.
const fmt=u=>String(u/10).replace('.',',');
const display=p=>p.unknown===1000?'—':fmt(p.units);
const titleOf=(r)=>esc(r.label)+(r.focus?' ×2':'');
const tip=p=>p.unknown?`<span class="unmeasured">Нет данных на ${fmt(p.unknown)} б.</span>`:'';
const equal=p=>p.tied?' · поровну':'';
const ordered=p=>p.place?`<span class="place">${p.place} место${equal(p)}</span>`:'';
export function priority(c,j){
 const rows=c.criteria[j];
 if(!c.weights[j]||rows.length<2)return '';
 return `<section class="priority"><h4>Что здесь важнее?</h4><small>Можно удвоить вес одного критерия внутри раздела.</small>
 <div class="priority-options">${btn('focus:'+j+':-1','Всё поровну','priority-one','',pressed(!c.x.focus[j]))}
 ${rows.map((r,i)=>btn('focus:'+j+':'+i,titleOf(r),'priority-one','',pressed(r.focus)+' aria-label="Удвоить вес · '+esc(r.label)+'"')).join('')}</div></section>`;
}
export function splitBar(c){
 if(!c.active)return '';
 return `<div class="alloc"><b>Как делятся 100 баллов</b>
 <div class="weight-strip" aria-hidden="true">${c.weights.map((w,i)=>w?`<i style="width:${w}%;background:${palettes[i]}"></i>`:'').join('')}</div>
 <div class="weight-legend">${c.weights.map((w,i)=>c.criteria[i].length?`<span style="color:${palettes[i]}">${sections[i]} · ${w}</span>`:'').join('')}</div></div>`;
}
export function sliders({x,hasT,hasM,hasH,weights}){
 return `<div class="match-sliders">${hasT&&hasM?`<label class="balance"><span>Важнее тема</span><span>Важнее методы</span>
 <input id="balance" aria-label="Приоритет методов относительно темы" aria-valuetext="Тема ${weights[0]}, методы ${weights[1]}" type="range" min="0" max="100" step="5" value="${100-x.w}"></label>`:''}
 ${hasH&&(hasT||hasM)?`<label class="balance"><span>Работа вместе</span><output id="style-number">${x.s} из 100</output>
 <input id="style-weight" aria-label="Вес формата работы" type="range" min="5" max="45" step="5" value="${x.s}"></label>`:''}</div>`;
}
export function preview(c){
 const items=c.results.slice(0,3);
 if(!c.active&&!c.x.q.trim())return `<div class="match-blank">${ic('compass',43)}<h3>${total(people.length)} в каталоге</h3><p>Начни с любого раздела. Здесь появятся первые совпадения и настройки приоритетов.</p></div>`;
 if(!items.length)return `<div class="no-hits"><h3>Совпадений пока нет</h3><p>${remedy(c)}</p>${relax(c)}</div>`;
 const leaders=c.results.filter(p=>p.place===1);
 return `<div class="between"><b>Совпадение из 100</b><span class="teal">${items.length} из ${c.results.length}</span></div>
 ${items.map(p=>btn('profile:'+p.id,`<span><b>${compact(p)}</b><small>${esc(p.topic)}</small>${tip(p)}</span><strong>${display(p)}</strong>`,'quick-profile')).join('')}
 ${leaders.length>1?`<small class="ties">Первое место делят ${total(leaders.length)}. ${c.criteria.some((rs,i)=>rs.length>1&&c.weights[i])?'Измени приоритет или уточни тему.':c.hasM?'Добавь тему, чтобы различить профили.':c.hasT?'Добавь метод или уточни тему.':'Укажи тему или метод.'}</small>`:''}`;
}
const strict=c=>c.x.needTopic||c.x.needMethods||c.x.needMeet;
const remedy=c=>strict(c)?'Можно снять обязательные ограничения. Все пожелания сохранятся.':'Уточни формулировку или выбери направление из списка.';
const relax=c=>strict(c)?btn('relax','Снять ограничения','soft'):'';
export const submit=c=>btn('results',c.results.length?'Показать подбор · '+c.results.length:'Показать подбор','primary','compass',c.results.length?'':'disabled');
export function finder(c,page){
 return `<div class="wrap finder"><div class="between finder-title"><h2>Подбор научника</h2>${btn('clear','Сбросить','ghost')}</div>
 <div class="match-layout"><section class="panel match-main">
 <nav id="match-tabs" aria-label="Разделы подбора">${tabs(c.x,page)}</nav>
 <div class="match-phase">${section(c,page)}</div>
 <div id="priorities">${priority(c,page)}</div>
 <div class="match-next">${page?btn('part:'+(page-1),'Назад','ghost'):''}${page<2?btn('part:'+(page+1),page?'К формату работы':'К методам','soft'):''}</div></section>
 <aside class="panel match-summary"><div id="live-hits" aria-live="polite">${preview(c)}</div>
 <div id="split">${splitBar(c)}</div><div id="adjust">${sliders(c)}</div>
 <div id="show-matches">${submit(c)}</div>${btn('matching','Как считается подбор','ghost','help')}</aside></div>
 <div id="phone-matches">${submit(c)}</div></div>`;
}
function meetingText(p){
 return p.survey?formats[p.survey.format]:'Нет данных о встречах';
}
function supportLine(p,x){
 if(!p.survey)return '';
 return x.h.map(i=>`<div class="stat-pair"><span>${support[i]}</span><b>${p.survey.marks[i]}%</b></div>`).join('');
}

function status(r){
 if(r.rate===null)return 'Нет данных';
 if(r.group==='h'||r.group==='meet')return esc(r.hit.source);
 if(!r.rate)return r.known===false?'Нет в каталоге':'Нет совпадения';
 if(r.rate===35)return 'Только в игре';
 if(r.rate===70)return r.hit.source==='В описании исследования'?'Упоминание в работе':'Смежное';
 return 'Прямое';
}
function limits(p,c){
 if(!c.active)return '';
 return p.failures.length?`<small class="match-missing">Вне фильтра · ${join(p.failures)}</small>`:
  !p.eligible?'<small class="match-missing">Профиль не входит в эту подборку.</small>':'';
}
function scoreboard(p,c){
 return `<div class="score-box"><div class="score-title"><div><strong>${display(p)}</strong><span> / 100</span></div>${ordered(p)}</div>
 <div class="point-strip" aria-hidden="true">${p.groups.map((g,j)=>!g.budget?'':`<div class="point-segment ${g.unknown?'hatched':''}" style="width:${g.budget/10}%"><i style="background:${palettes[j]};width:${100*g.units/g.budget}%"></i></div>`).join('')}</div>
 ${p.groups.map((g,j)=>g.budget?`<div class="score-line"><span><i style="background:${palettes[j]}"></i>${sections[j]}</span><b>${g.unknown?'нет данных':fmt(g.units)} <span>${g.unknown?'· до':'из'} ${fmt(g.budget)}</span></b></div>`:'').join('')}
 ${p.unknown?`<small class="unknown-info">${p.unknown===1000?'Оценить совпадение пока нельзя.':'До '+fmt(p.unknown)+' б. остаются под вопросом.'}</small>`:''}${limits(p,c)}</div>`;
}
const ruleName=r=>r.group==='h'||r.group==='meet'?status(r):r.hit?esc(r.hit.source):status(r);
function ledger(p,c,expanded=false){
 return `<details class="score-ledger"${expanded?' open':''}><summary>Из чего сложился балл</summary>
 ${p.groups.map((g,j)=>!g.parts.length?'':`<section class="ledger-section">
 <h4>${sections[j]} · ${!g.budget?'без веса':g.unknown?'нет данных':fmt(g.units)+' из '+fmt(g.budget)}</h4>
 ${g.parts.map(r=>`<div class="ledger-item"><div class="ledger-value"><b>${titleOf(r)}</b><strong>${r.rate===null||!g.budget?'—':'+'+fmt(r.units)}</strong></div>
 <small>${ruleName(r)}${r.rate!==null&&r.group!=='h'?' · '+r.rate+'%':''}</small>
 ${r.hit&&j<2&&r.hit.text!==r.label?`<p>${esc(r.hit.text)}</p>`:''}</div>`).join('')}</section>`).join('')}
 ${p.groups.some(g=>g.parts.some(r=>Math.abs(r.units-r.raw)>1e-6))?'<small>Доли округлены до десятых с сохранением суммы раздела. Из-за округления равные доли могут различаться на 0,1 балла.</small>':''}
 ${c.hasH&&p.survey?`<small>СОН 2025–2026 · анкет по профилю — ${p.survey.n}. Доля отметивших вариант относится к ответам на этот вопрос.</small>`:''}
 </details>`;
}
function highlights(p){
 const academic=p.groups.slice(0,2).filter(g=>g.budget).flatMap(g=>g.parts);
 const buckets=[[100,'Прямое совпадение','teal'],[70,'Частичное',''],[35,'Только в игре',''],[0,'Не найдено','match-missing']];
 const lines=buckets.map(([rate,title,cls])=>{
  const selected=academic.filter(r=>r.rate===rate);
  return selected.length?`<div><b class="${cls}">${title}</b> · ${selected.map(titleOf).join(', ')}</div>`:'';
 }).join('');
 const g=p.groups[2];
 const support=g.budget&&!g.unknown?`<div>${g.parts.map(r=>r.group==='meet'?esc(r.hit.text):titleOf(r)+' '+r.rate+'%').join(' · ')} <small>СОН 2025–2026 · анкет по профилю — ${p.survey.n}</small></div>`:'';
 return `<div class="match-reasons">${lines}${support}</div>`;
}
export function compareBtn(p,ids){
 const on=ids.includes(p.id);
 return btn('compare:'+p.id,on?'В сравнении':'Сравнить','compare-pick',on?'check':'',pressed(on)+' aria-label="'+(on?'Убрать из сравнения':'Сравнить')+' · '+esc(p.name)+'"');
}
export function resultCard(p,c,ids,star){
 const primary=p.groups[0].budget&&p.groups[0].parts.find(r=>r.group==='q'&&r.rate===100&&r.hit.source==='Темы курсовых и ВКР');
 return `<article class="match-result"><div class="match-row"><div class="match-desc">
 <h3>${btn('profile:'+p.id,esc(p.name),'result-name')}</h3>
 <p>${esc(p.topic)}</p>${primary?`<small class="echo">Из списка тем · ${esc(primary.hit.text)}</small>`:''}
 ${highlights(p)}</div>${scoreboard(p,c)}</div>
 ${ledger(p,c)}
 <div class="match-footer">${routeLine(p.seq)}<div class="spacer"></div>${star(p)}${compareBtn(p,ids)}${btn('profile:'+p.id,'Профиль и маршрут','soft')}</div></article>`;
}
function diffParts(a,b){
 return a.groups.flatMap((g,j)=>g.parts.map((r,i)=>{
  const t=b.groups[j].parts[i];
  return {r,t,j,delta:r.units-t.units,unknown:r.rate===null||t.rate===null};
 }).filter(pair=>g.budget&&(pair.r.rate!==pair.t.rate)));
}
export function contrast(a,b){
 const changes=diffParts(a,b),gap=a.units-b.units;
 const left=esc(compact(a)),right=esc(compact(b));
 const lead=gap?`${left} и ${right} · разница ${fmt(gap)} б.`:`${left} и ${right} · поровну, по ${display(a)} б.`;
 const note=a.unknown||b.unknown?`<small>По условиям работы есть пробелы. ${b.units+b.unknown>a.units?'После уточнения порядок может измениться.':'Сравниваем только набранные баллы.'}</small>`:'';
 const details=a.groups.map((g,j)=>{
   const other=b.groups[j],d=g.units-other.units;
   if(!g.budget)return '';
   const terms=changes.filter(t=>t.j===j&&!t.unknown).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
   if(g.unknown||other.unknown){
    if(g.unknown&&other.unknown)return '';
    return `<span><b>Работа вместе</b> · у одного профиля нет данных. ${g.unknown?right:left} получает за раздел ${fmt(Math.abs(d))} б.</span>`;
   }
   if(!d&&!terms.length)return '';
   const sign=d>0?'+':'−';
   const scores=d?`${fmt(g.units)} против ${fmt(other.units)} <strong class="${d>0?'plus':'minus'}">(${sign}${fmt(Math.abs(d))})</strong>`:`поровну, по ${fmt(g.units)}`;
   const reasons=[1,-1].map(side=>{
     const v=terms.find(t=>t.delta*side>0);
     if(!v)return '';
     return `${side===1?left:right} — «${esc(v.r.label)}»`;
   }).filter(Boolean);
   return `<span><b>${sections[j]}</b> · ${scores}${reasons.length?`<small>${reasons.join(' · ')}</small>`:''}</span>`;
 }).join('');
 return `<div class="contrast"><b>${lead}</b>
 ${details||'<small>По выбранным критериям совпадение одинаковое. Сравни направления или выбери ещё один метод.</small>'}
 ${note}</div>`;
}
function compareIntro(group){
 const [first,second]=group;
 if(group.some(p=>p.unknown===1000))return '<p>По части профилей недостаточно данных для сравнения.</p>';
 if(group.length===2)return contrast(first,second);
 const ids=group.filter(p=>p.units===first.units);
 const header=ids.length===3?'Одинаковый итог у всех троих':ids.length===2?'Два профиля с одинаковым лучшим баллом':'Разница с первым профилем';
 return `<div class="contrast"><b>${header}</b><span>${group.map(p=>`${esc(compact(p))} <b>${fmt(p.units)}</b>${first.units===p.units?'':` (−${fmt(first.units-p.units)})`}`).join(' · ')}</span>
 ${group.some(p=>p.unknown)?'<small>Сравниваем набранные баллы. Прочерк означает, что сведений о работе вместе не хватает.</small>':''}</div>`;
}
export function overview(c){
 const {x}=c;
 const chosen=c.criteria.flatMap((rs,i)=>rs.map(r=>titleOf(r)+(c.weights[i]?'':' (без веса)')));
 return `<section class="match-overview"><div>
 <b>${total(c.results.length)} из ${people.length}</b><p>${chosen.join(' · ')}</p>
 ${strict(c)?`<small>Обязательно · ${join([x.needTopic&&(c.terms.length?'слово темы':'направление'),x.needMethods&&'все методы напрямую',x.needMeet&&'формат встреч'].filter(Boolean))}</small>${relax(c)}`:''}</div>
 <div>${splitBar(c)}${btn('matching','Как считается подбор','ghost','help')}</div></section>`;
}
export function leadPair(arr,c){
 if(arr.length<2)return '';
 const count=arr.filter(p=>p.units===arr[0].units).length;
 return `<section class="top-two">${count>2?`<div class="contrast"><b>Одинаковый балл у ${count} преподавателей · ${display(arr[0])} из 100</b><small>Внутри группы — по алфавиту. Уточни тему или добавь метод, чтобы сузить подбор.</small></div>`:contrast(arr[0],arr[1])}
 ${btn('leaders','Сравнить первых '+Math.min(arr.length,3),'soft')}</section>
 ${count>1&&c&&arr.length===c.results.length&&tieBreakers(c).length?`<div class="break-tie">${btn('part:1','Какие методы помогут различить лидеров?','ghost','options')}</div>`:''}`;
}

export function basket(ids){
 if(!ids.length)return '';
 return `<div class="match-tray"><div class="tray-names">${ids.map(id=>{
 const p=people.find(v=>v.id===id);
 return btn('compare:'+id,'<span class="tray-label">'+esc(compact(p))+'</span> '+ic('x',15),'tray-item','','aria-label="Убрать из сравнения · '+esc(p.name)+'"');
 }).join('')}</div>${btn('drop','Очистить','ghost')+btn('compareNow','Сравнить · '+ids.length+' из 3','primary','',ids.length<2?'disabled':'')}</div>`;
}
export const noHits=c=>`<div class="panel"><h3>Совпадений нет</h3><p>${remedy(c)}</p>${relax(c)} ${btn('quiz','Изменить ответы','soft')}</div>`;


function ask(p,c){
 if(c.x.meet&&(!p.survey||p.fmt<90))return c.x.meet==='web'?'Можно ли проводить регулярные встречи онлайн?':'Можно ли встречаться очно в течение семестра?';
 const absent=c.x.m.find(i=>!p.verified.includes(skills[i]));
 if(absent!==undefined)return 'Хочу использовать метод «'+skills[absent]+'». Сможете ли вы консультировать меня по нему?';
 if(c.x.h.length){
  const first=[...c.x.h].sort((a,b)=>p.survey?p.survey.marks[a]-p.survey.marks[b]:0)[0];
  return asks[first];
 }
 if(c.x.q.trim())return 'Моя предварительная тема — «'+c.x.q.trim()+'». Как бы вы предложили сузить её для курсовой?';
 return 'Хочу поработать с направлением «'+p.topic+'». Какие данные стоит проверить до согласования темы?';
}
export function fitDetail(p,c){
 return `${c.active?`<section class="fit-detail">${scoreboard(p,c)}${ledger(p,c)}</section>`:''}
 ${p.field?`<h4>Научные интересы</h4><p>${esc(p.field)}</p>`:''}
 ${p.verified.length?`<h4>Методы в работах и профиле</h4><p>${join(p.verified)}</p>`:''}
 ${p.related.length?`<small>Смежные методы · ${join(p.related)}</small>`:''}
 ${p.gameOnly.length?`<small>Только в игровом маршруте · ${join(p.gameOnly)}</small>`:''}
 ${p.topics?`<details><summary>Темы курсовых и ВКР</summary><ul class="topic-list">${p.topics.split(';').map(t=>t.trim()).filter(Boolean).map(t=>`<li>${esc(t)}</li>`).join('')}</ul></details>`:''}
 ${p.survey?`<details><summary>Опыт работы · анкет СОН — ${p.survey.n}</summary><p>Встречи · ${meetingText(p)}</p>${supportLine(p,{h:support.map((_,i)=>i)})}<small class="match-hint">Доля отметивших вариант в анкетах 2025–2026 годов. Можно было выбрать несколько ответов. Число анкет указано по профилю, на отдельные вопросы отвечали не все. 0% означает, что вариант не отметили.</small></details>`:''}
 <div class="talk"><b>Что спросить на первой встрече</b><p>${esc(ask(p,c))}</p></div>`;
}

function matrix(group,c,onlyDiff){
 const col=(body,cl='')=>`<div class="matrix-row ${cl}">${body}</div>`;
 const summary=col(`<b>Набрано</b>${group.map(p=>`<div><strong>${display(p)}</strong> / 100${tip(p)}${limits(p,c)}</div>`).join('')}`,'matrix-total');
 let differences=0;
 const parts=c.criteria.map((rows,j)=>{
  if(!c.weights[j])return '';
  const lines=rows.map((r,i)=>{
   const cells=group.map(p=>p.groups[j].parts[i]);
   const same=cells.every(t=>t.rate===cells[0].rate);
   if(!same)differences++;
   if(same&&onlyDiff)return '';
   const high=Math.max(...cells.map(t=>t.rate??-1));
   return col(`<b>${titleOf(r)}</b>${cells.map(t=>`<div class="${!same&&high>0&&t.rate===high?'ahead':''}">
   <strong>${t.rate===null?'—':fmt(t.units)}</strong><small>${status(t)}</small></div>`).join('')}`);
  }).join('');
  if(!lines&&onlyDiff)return '';
  return col(`<b>${sections[j]} · до ${c.weights[j]}</b>${group.map(p=>`<b>${p.groups[j].unknown?'—':fmt(p.groups[j].units)}</b>`).join('')}`,'matrix-head')+lines;
 }).join('');
 return `<section class="matrix">
 ${col(`<div>Баллы</div>${group.map(p=>btn('compareProfile:'+p.id,esc(compact(p)),'matrix-name')).join('')}`,'matrix-names')}
 ${summary}${parts}
 ${!differences?'<p>По баллам и выбранным критериям различий нет.</p>':''}</section>`;
}
export function comparison(ids,c,onlyDiff=false){
 const group=c.all.filter(p=>ids.includes(p.id));
 const row=(title,body)=>`<div class="compare-group"><h4>${title}</h4><div class="compare-cols">${group.map(p=>`<div class="compare-cell"><b class="phone-name">${esc(compact(p))}</b>${body(p)}</div>`).join('')}</div></div>`;
 return `<div class="over accent">Подбор научника</div><h3 class="big">Сравнение</h3><section style="--cols:${group.length}">
 ${c.active?`${compareIntro(group)}
 <div class="matrix-switch">${btn('different',`<span class="switch"></span>Только различия по критериям`,'match-rule','',pressed(onlyDiff))}</div>
 ${matrix(group,c,onlyDiff)}
 ${onlyDiff&&c.criteria.some((rs,j)=>c.weights[j]&&rs.some((_,i)=>group.every(p=>p.groups[j].parts[i].rate===group[0].groups[j].parts[i].rate)))?'<small>Итоги разделов включают и скрытые одинаковые критерии.</small>':''}
 <small class="matrix-note">${group.some(p=>p.groups.some(g=>g.parts.some(r=>Math.abs(r.units-r.raw)>1e-6)))?'Округляем до десятых с сохранением суммы раздела. При одном и том же совпадении возможна разница в 0,1 балла. ':''}${c.hasH?'Проценты СОН показывают долю ответов по конкретному вопросу. ':''}Нажми на имя, чтобы открыть профиль с расчётом.</small>`:
 `<div class="compare-cols compare-head">${group.map(p=>btn('compareProfile:'+p.id,esc(compact(p)),'compare-open')).join('')}</div>`}
 ${row('Направление',p=>`<b>${esc(p.topic)}</b>${p.field?`<small>${esc(p.field)}</small>`:''}`)}
 ${row('Методы',p=>`${p.verified.length?join(p.verified):'Нет прямого подтверждения в материалах'}${p.related.length?`<small>Смежные · ${join(p.related)}</small>`:''}${p.gameOnly.length?`<small>Только в игре · ${join(p.gameOnly)}</small>`:''}`)}
 ${row('Работа вместе',p=>p.survey?`<b>${meetingText(p)}</b>${supportLine(p,c.x.h.length?c.x:{h:[0,1,6]})}<small>СОН 2025–2026 · анкет — ${p.survey.n}</small>`:'Недостаточно данных')}
 ${row('Задача на Покровке',p=>`${esc(p.task)}<small>${p.seq.map(i=>spots[i-1].label).join(' · ')}</small>`)}
 ${row('Вопрос для первой встречи',p=>esc(ask(p,c)))}
 ${row('Открыть профиль',p=>btn('compareProfile:'+p.id,esc(compact(p)),'soft'))}</section>
 <div class="actions">${btn('close','К списку','primary')}</div>`;
}
export const aboutMatching=`<div class="over accent">Методика</div><h3 class="big">Как считается балл</h3>
 <p>100 баллов делятся между разделами по твоим настройкам. Числа в карточке складываются в итог. Например, 36 за тему, 28 за методы и 10 за работу вместе дают 74 из 100.</p>
 <h4>Тема и методы</h4>
 <p>Учитываем выбранные направления, методы и ключевые слова. Объединяем формы слов, некоторые сокращения и выражения. Общие слова пропускаем. Если метод уже выбран кнопкой, его повтор в теме не добавляет баллов. Неизвестный термин остаётся в расчёте без совпадений.</p>
 <ul class="topic-list"><li>100% веса критерия даёт прямое совпадение с темой, профилем или применённым методом.</li>
 <li>70% даёт смежное направление, близкий метод или упоминание темы в описании исследования.</li>
 <li>35% даёт совпадение только с игровым заданием или маршрутом.</li>
 <li>0% означает, что в материалах совпадения нет.</li></ul>
 <p>Например, при весе метода 20 баллов прямое совпадение даёт 20, смежное — 14, игровое — 7. Строгий фильтр методов оставляет только прямые совпадения.</p>
 <h4>Работа вместе</h4>
 <p>СОН 2025–2026 даёт сведения минимум по четырём анкетам у ${surveys} преподавателей. Доля студентов, отметивших конкретный вариант, определяет долю его баллов. Например, при 40% ответов из 10 возможных баллов засчитываются 4. Это опыт опрошенных, без гарантии будущих условий.</p>
 <p>Встречи в нужном формате или оба наравне дают 100%, предпочтение нужного формата — 90%, предпочтение другого при гибком выборе — 60%, строго другой формат — 0%. При обязательном формате остаются только первые два случая.</p>
 <p>Когда сведений нет, баллы остаются неизвестными. Их не передаём другим разделам. Список упорядочен по уже набранным баллам.</p>
 <h4>Приоритеты и равенство</h4>
 <p>Внутри раздела вес делится поровну. Отметка ×2 даёт критерию две доли вместо одной. При нулевом весе учитываются только обязательные фильтры. Если теме или методам выделены баллы, нужно хотя бы одно совпадение в этих разделах. Если выбран только формат работы, показываем профили с положительным баллом за него.</p>
 <p>Округляем каждый раздел до десятых балла. Остатки распределяем по наибольшим дробным частям, чтобы сумма строк совпадала с итогом. Равный балл даёт одно место. Внутри группы имена идут по алфавиту.</p>
 <small>Это шкала совпадения с запросом. Анкета и сравнение сохраняются в этом браузере.</small><div class="actions">${btn('close','Понятно','primary')}</div>`;
