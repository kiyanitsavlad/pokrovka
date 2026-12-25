import {plot,esc,num} from './ui.mjs';
import {spots} from './catalog.mjs';
const plans=[
 'Сверить очереди у обоих выходов в пятницу с 20:00 до 20:15. Отдельно записать начало и конец разгрузки.',
 'Взять помесячную панель помещений ещё одной улицы со сходным трендом, включая закрывшиеся точки.',
 'Вручную проверить по десять адресов в каждом ядре и повторить сдвиг окна на очищенных входах.',
 'Привязать независимый угол квартала по второй съёмке и нанести полосу неопределённости.',
 'Запросить ставки у арендаторов после месяца без фестиваля. Разобрать доход и стоимость открытых часов.',
 'Замерить наполнение трёх следующих автобусов и максимальное ожидание на каждом цикле.',
 'Синхронно наблюдать проход, ступени и переулок с 21:00 до 21:30 в пятницу без события.',
 'Пройти путь от каждого входа после закрытия калитки с участником, которому мешают лестницы.',
 'Измерить фактический перелив после дождя и проверить, где вода пересекает корневую зону.',
 'Сверить отметку о вступлении документа в силу и обмерить ширину прохода в узком месте.',
 'Запросить почасовой профиль двух потребителей в день полной загрузки и сверить гарантию оператора.',
 'Повторить измерение в каникулы до окончательного выбора аналога. Зафиксировать шкалу заранее.',
 'Добрать выборку вне студенческого чата и наложить новые карты при том же пороге.',
 'Запросить письменные обязательства по содержанию и зафиксировать график доступа на второй год.'
];
export const plan=r=>r.clip!=null?'Сравнить запись у окна в 21:21 с пятницей без разгрузки. Синхронизировать часы.':r.pts?'Сравнить попарную принадлежность кварталов при пяти стартах алгоритма и двух вариантах границы.':plans[r.id-1];
export const legend=r=>[
 'Слева путь А, справа Б. Одна фигура на пять ожидающих, показано до восьми на путь.',
 'До проверки показана исходная динамика, после — рост улицы, контроля и разница.',
 'Число точек в окне. Слева зона А, справа Б.',
 'Два контура плана. Расхождение показано условно.',
 'Зелёные модули — мастерские, синие — залы, золотые — торговля.',
 'Слева пешеходы, справа пассажиры. Отметка показывает порог ожидания в 30 секунд.',
 'Бирюзовые фигуры на двух выбранных позициях. Пустая позиция не наблюдалась напрямую.',
 'При закрытии калитки меняется длина обхода.',
 'Слева водосбор, справа остаток стока ниже сада.',
 'Шлагбаум обозначает конфликт проекта с условиями.',
 'Пики нагрузки днём и вечером рядом с пределом линии.',
 r.pts?'По цвету видно, какие кварталы оказались вместе.':'Чем ниже столбик, тем ближе аналог. Слева направо — А, Б и В.',
 'Линия показывает статус переулка при выбранном правиле.',
 'Шлагбаум закрыт, если нет покрытия расходов или введено ограничение доступа.'
][r.id-1];
export function charts(r){
 const fig=(name,d,z,res)=>`<figure><figcaption>${name}</figcaption>${plot(r.id,d,z,res,z&&r.bonus)}<small>${res.val.map(row=>row.join(' ')).join(' · ')}</small></figure>`;
 return `<div class="compare">${r.old?fig('Первая версия',r.start,false,r.old):''}${fig('После проверки',r.d,true,r)}</div>`
}
export function summary(a,records,res,focus){
 return `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Полевой блокнот · Покровка</title>
 <style>*{box-sizing:border-box}body{margin:0 auto;max-width:980px;padding:4%;font:17px/1.53 Arial,sans-serif;color:#14263a}b,h3{color:#0a6660}h1,h2{line-height:1.15}section{border-top:2px solid #14263a;margin-top:30px;padding:18px 0}article{padding:10px 24px;background:#eef5f3;border-left:4px solid #2d877c}figure{margin:0;flex:1;min-width:0}figcaption{font-weight:bold}svg{display:block;width:100%;margin:8px 0;border-radius:12px;background:#0b1c2a}small{display:block}blockquote{white-space:pre-wrap;overflow-wrap:anywhere;margin:1.2em 0;color:#3e5471}.compare{display:flex;gap:18px}footer{margin-top:24px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:7px;border-bottom:1px solid #9aafbc}a{color:#106261}h4{margin-bottom:5px}.lab-record{overflow-wrap:anywhere}@media(max-width:640px){.compare{display:grid}}@media print{section{break-before:page}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style>
 <body><b>ПОКРОВКА ПОСЛЕ 20:00 &nbsp; / &nbsp; ПОЛЕВОЙ БЛОКНОТ</b><h1>${a?esc(a.name):'Свободная прогулка'}</h1>
 ${a?`<h2>${a.topic}</h2><p>${a.task}</p><small>${esc(a.note)}</small>`:''}
 ${a&&records.length===3?`<article><h2>${res.head}</h2><p>${res.text}</p><p><b>${focus}</b> · ${res.question}</p>${res.field?`<p>${esc(res.field)}</p>`:''}</article>`:''}
 ${records.map(r=>`<section><b>${num(r.id)} / ${spots[r.id-1].label}</b><h2>${r.title}</h2><p>${r.method}</p><h3>${r.choice}</h3>
 ${r.lesson?'':`<p>Прогноз · ${r.forecast}</p>`}${charts(r)}
 <p>Первая версия · ${r.first}${r.baseline?`<br>Новые условия при исходном решении · ${r.baseline}`:''}<br>После проверки · ${r.after}</p>
 <p>${r.info}</p>${r.comment?`<blockquote>${esc(r.comment)}</blockquote>`:''}
 <p>${r.bonus?'Проведён дополнительный замер.':'Без дополнительного замера.'}</p>${r.lesson?learningHTML(r,false,true):`<p>${r.conclusion}</p>`}<article><h3>Следующий замер</h3><p>${plan(r)}</p></article></section>`).join('')}
 <footer>Это учебная симуляция. Числа и события вымышлены. Условия заданий не заменяют проверку данных на месте.</footer></body></html>`
}

const proofResult=p=>p.hit?(p.firstHit?'верно':'исправлено'):'ошибка';
export function learningHTML(r,compact=false,print=false){
 const l=r.lesson;if(!l)return '';
 const comparison=l.contrast;
 const rows=comparison.rows.map(x=>`<tr><td>${esc(x.label)}${x.current?' ✓':''}</td><td>${esc(x.result)}</td></tr>`).join('');
 const details=`<h4>${esc(comparison.title)}</h4><table><thead><tr><th>Вариант</th><th>${esc(comparison.metric)}</th></tr></thead><tbody>${rows}</tbody></table>
 <h4>Как повторить исследование</h4><p>${esc(l.steps)}</p><p>${esc(l.field)}</p><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.source)} ↗</a>`;
 return `<div class="lab-record">
 ${compact?'':`<p>${esc(l.intro)}</p>`}
 ${l.proof?`<h4>Проверка вывода · ${proofResult(l.proof)}</h4><p>${esc(l.proof.ask)}</p>
 <p>Твой ответ — <b>${esc(l.proof.chosen)}</b>${l.proof.hit?'':'<br>Верный ответ — <b>'+esc(l.proof.valid)+'</b>'}</p>
 <p>${esc(l.proof.reason)}</p>`:l.prompt?`<h4>Вопрос маршрута</h4><p>${esc(l.prompt)}</p>`:''}
 <div class="reasoning"><b>Разбор решения</b><p>${esc(l.response)}</p></div>
 <h4>${esc(l.frozen)}</h4>${l.ask?`<p>${esc(l.ask)}</p>`:''}
 <small>Твой ответ · ${esc(l.prediction)}${l.observed?' · По модели — '+esc(l.observed):''}</small><p>${esc(l.reason)}</p>
 <h4>Итоговый расчёт</h4><p>${esc(l.calculation)}</p>
 <h4>Граница вывода</h4><p>${esc(l.limit)}</p>
 ${print?details:`<details><summary>Сравнение и методика</summary>${details}</details>`}</div>`
}
export function learningText(r){
 const l=r.lesson;if(!l)return '';
 const p=l.proof;
 return [...(p?['Проверка вывода · '+proofResult(p),p.ask,'Твой ответ — '+p.chosen,p.hit?'':'Верный ответ — '+p.valid,p.reason]:[l.prompt]),l.ask,l.frozen,l.reason,l.calculation,l.response,l.contrast.title,l.contrast.metric,...l.contrast.rows.map(x=>x.label+' — '+x.result+(x.current?' ✓':'')),l.limit,l.steps,l.field,l.source,l.url].filter(Boolean).join('\n')
}
