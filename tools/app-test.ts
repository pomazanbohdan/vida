// Відкриває кожен екран зібраного демо в headless-браузері: рендер, переходи, знімки.
// Вибірково: bun run app:test --states PRF-16 TASK-16
// Запуск: bun run app:test [ID для знімків…]
import { join, sep } from "node:path";
import { ROOT, prototype } from "./lib.ts";
import { screens } from "./ui/ir.ts";
import type { Node } from "../test-app/src/types.ts";
import { buildApp, DIST } from "./app.ts";
import { fixture, lists } from "../test-app/src/fixtures.ts";
import { textForms, editingForms, extraFields, fieldError, requestStates, scenarios, searchPages } from "../test-app/src/scenarios.ts";

const statesOnly = process.argv[2] === "--states";
const selected = new Set(process.argv.slice(3));
const cases = scenarios.flatMap(s => s.anchors.map(id => ({ id, scenario: s })))
  .filter(c => !statesOnly || selected.has(c.id));
if (statesOnly) {
  if (!selected.size) throw Error("Вкажіть ID екранів після --states");
  for (const id of selected)
    if (!cases.some(c => c.id === id)) throw Error("Немає сценаріїв для " + id);
}

await buildApp();
const serve = () => Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch(req) {
    const full = join(DIST, decodeURIComponent(new URL(req.url).pathname.slice(1) || "index.html"));
    return full.startsWith(DIST + sep) ? new Response(Bun.file(full)) : new Response(null, { status: 404 });
  },
  error: () => new Response(null, { status: 404 }),
});
const server = serve();
const base = `http://127.0.0.1:${server.port}/`;
const view = new Bun.WebView({ width: 390, height: 872 });
await view.navigate(base);
const proto = await prototype();
const formTargets = new Map<string, string>();
const formParents = new Map<string, string[]>();
function formAction(n: Node, label: string): string | undefined {
  if (n.l?.k === "button" && n.n === "Button " + label) return n.l.to;
  for (const child of n.ch ?? []) {
    const action = formAction(child, label);
    if (action) return action;
  }
}
for (const screen of await screens()) {
  const form = textForms[screen.id];
  if (!form) continue;
  const action = formAction(screen, form.submit);
  if (!action) throw Error("Немає кнопки " + screen.id);
  formTargets.set(screen.id, action);
  if (action === "back" || /^(done|undo):[^>]+$/.test(action)) {
    const parents = Object.keys(proto).filter(key => proto[key].links.some(l => l.to === screen.id));
    if (!parents.length) throw Error("Немає входу до " + screen.id);
    formParents.set(screen.id, parents);
  }
}
const problems: string[] = [];
const shots = process.argv.slice(2);

// вікно з власним портом має власний localStorage, тож прогони не заважають один одному
const open = async (suffix = "") => {
  const own = serve();
  const at = `http://127.0.0.1:${own.port}/`;
  const tab = new Bun.WebView({ width: 390, height: 872 });
  await tab.navigate(at + suffix);
  return { tab, at, close: async () => (tab.close(), await own.stop(true)) };
};

const settle = (id: string, tab = view) =>
  tab.evaluate<{
    links: string[];
    text: number;
    wide: boolean;
    frame: { w: number; inside: boolean; fill: number; spill: boolean };
  } | null>(`new Promise(done=>{location.hash=${JSON.stringify(id)};const t0=Date.now();(function wait(){
    const s=document.querySelector('main[data-screen]');
    if(s&&s.dataset.screen.startsWith(${JSON.stringify(id + " ")}))return requestAnimationFrame(()=>done({
      links:[...document.querySelectorAll('main a[href^="#"]:not([href="#"])')].map(a=>a.getAttribute('href').slice(1)),
      text:document.querySelector('main').innerText.length,
      wide:document.documentElement.scrollWidth>innerWidth,
      // ширина екрана в пікселях макета й місце, яке він займає у вікні
      frame:(f=>{const r=f.getBoundingClientRect();return{w:f.offsetWidth,inside:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,
        fill:Math.max(r.width/innerWidth,r.height/innerHeight),spill:f.scrollWidth>f.clientWidth+1}})(document.querySelector('main [data-frame]')??document.querySelector('main'))}));
    if(Date.now()-t0>3000)return done(null);setTimeout(wait,10)})()})`);

let links = 0;
const check = async (tab: Bun.WebView, at: string, id: string) => {
  const r = await settle(id, tab);
  // замок за годинником лишається в памʼяті демо: далі — з чистого запуску
  // так само екран архіву: після нього проєкт у демо вважається архівованим
  if (id === "SPC-77" || id === "TASK-64") await tab.navigate(`${at}?fresh-${id}`);
  if (!r) {
    problems.push(`${id}: не відрендерився`);
    return;
  }
  if (r.text < 1 && !r.links.length) problems.push(`${id}: порожній`);
  if (r.wide) problems.push(`${id}: горизонтальна прокрутка`);
  // десктопний екран тримає ширину макета й цілком вписаний у вікно
  const { w } = proto[id]!;
  if (w > 430) {
    const f = r.frame;
    if (f.w !== w || !f.inside || f.fill < 0.99 || f.spill)
      problems.push(`${id}: ширина ${f.w} замість ${w}${f.inside ? "" : ", не вміщається у вікно"}${f.spill ? ", вміст ширший за екран" : ""}`);
  }
  for (const to of r.links)
    if (!proto[to]) problems.push(`${id}: перехід на невідомий ${to}`);
  // кожен простий перехід прототипу мусить мати посилання на сторінці
  for (const l of proto[id]!.links)
    if (proto[l.to] && l.k !== "input" && !(l.r[0] === 0 && l.r[1] === 0)) {
      links++;
      if (!r.links.includes(l.to)) problems.push(`${id}: немає переходу на ${l.to}`);
    }
};
const ids = Object.keys(proto);
const cores = navigator.hardwareConcurrency;
const screensRun = Promise.all(Array.from({ length: statesOnly ? 0 : Math.min(6, cores) }, async () => {
  const w = await open();
  for (let id = ids.shift(); id; id = ids.shift()) await check(w.tab, w.at, id);
  await w.close();
}));
// поведінка: фокус на «Скасувати», «Назад» за прямим посиланням, повернення після done: без цілі
// замість пауз: екран зʼявився й сторінка стихла (100 мс без змін, не довше 2 с)
const settled = `new Promise(done=>{let t;const end=()=>{if((!document.querySelector('main[data-screen]')||'busy' in document.documentElement.dataset||'moving' in document.documentElement.dataset)&&Date.now()-t0<5000){t=setTimeout(end,50);return}o.disconnect();removeEventListener('hashchange',poke);done()};const poke=()=>{clearTimeout(t);t=setTimeout(end,Date.now()-t0<2000?150:0)};const t0=Date.now(),o=new MutationObserver(poke);o.observe(document.documentElement,{subtree:true,childList:true,attributes:true,characterData:true});addEventListener('hashchange',poke);poke()})`;

const searchSamples:Record<string,string> = {
  "CAL-07":"14 червня", "CHN-22":"Розклад на суботу", "CON-06":"Софія Мельник",
  "INF-06":"Оновив макет", "INF-43":"Ось адреса залу", "NAV-08":"Макет запрошення", "SET-38":"Не турбувати",
};
// Завантаження й помилка не змінюють даних. Перевіряємо обидва в одному вікні.
const checks = cases.filter(c => c.scenario.value !== "error");
let stateCount = 0;
// Чекаємо два кадри без змін DOM після завантаження екрана й переходу історії.
const stateReady = `new Promise((resolve,reject)=>{
  let quiet=0, frame;
  const root=document.documentElement;
  const observer=new MutationObserver(()=>{quiet=0});
  observer.observe(root,{subtree:true,childList:true,attributes:true,characterData:true});
  const stop=()=>{observer.disconnect();cancelAnimationFrame(frame);clearTimeout(timeout)};
  const timeout=setTimeout(()=>{stop();reject(new Error("Не завершився перехід "+location.hash))},5000);
  function check(){
    if(!document.querySelector('main[data-screen]') || 'busy' in root.dataset || 'moving' in root.dataset)quiet=0;
    else if(++quiet===2){stop();resolve();return}
    frame=requestAnimationFrame(check);
  }
  frame=requestAnimationFrame(check);
})`;
const stateChecks = Promise.all(Array.from({length:Math.min(5,cores,cases.length)}, async () => {
  const w = await open();
  let run = 0;
  try {
    for(let check=checks.shift();check;check=checks.shift()){
      const {id,scenario}=check;
      const {value,label}=scenario;
      const names=Object.values(lists[id]??{}).map(path=>fixture(path));
      const item=searchSamples[id]??names.find(name=>names.filter(other=>other.toLowerCase().includes(name.toLowerCase())).length===1);
      if ((lists[id] || searchPages.includes(id)) && !item) throw new Error(`${id}: немає однозначного запису для пошуку`);
      // Інший query гарантує новий документ навіть для однакових режимів.
      await w.tab.evaluate("(()=>{localStorage.clear();sessionStorage.clear()})()");
      const action = formTargets.get(id);
      const parents = formParents.get(id);
      const from = value === "offline" ? parents?.at(-1) : parents?.[0];
      await w.tab.navigate(`${w.at}?case=${++run}&states=${from ? "" : value}#${from ?? id}`);
      await w.tab.evaluate(stateReady);
      if(scenario.resource==="name-form"){
        const form=textForms[id];
        const target=from ?? (action ?? proto[id]?.links.find(l=>l.k==="button")?.to)?.split(">").at(-1);
        if(from) await w.tab.evaluate(`(async()=>{
          document.querySelector('main a[href="#${id}"]').click();
          await ${stateReady};
          if(location.hash!=='#${id}')throw Error('Не відкрито ${id} з ${from}');
          if('${value}'==='invalid'){
            const input=document.querySelector('main input');
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'');
            input.dispatchEvent(new Event('input',{bubbles:true}));
          }
          const select=document.querySelector('main select');
          select.value='${value}';
          select.dispatchEvent(new Event('change',{bubbles:true}));
          await ${stateReady};
        })()`);
        if(!target || !proto[target])throw Error(`${id}: немає цілі форми`);
        const result=await w.tab.evaluate<string>(`(async()=>{
          const q=s=>document.querySelector(s), field=q('main input'), panel=q('[data-state="${value}"]');
          const submit=[...document.querySelectorAll('main a')].find(a=>${form ? "a.innerText.trim()==="+JSON.stringify(form.submit) : "/^(Створити|Зберегти|Надіслати|Закріпити)/.test(a.innerText.trim())"});
          if(!field||!submit||!panel?.innerText.includes(${JSON.stringify(value==="invalid"?fieldError(id,0,""):label)}))return 'немає форми або повідомлення';
          const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
          const type=async (v,input=field)=>{
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,v);
            input.dispatchEvent(new Event('input',{bubbles:true}));
            await paint();
          };
          const saved=()=>{
            if(location.hash!=='#${target}'||new URL(location.href).searchParams.get('states'))return 'не виконано дію форми '+location.hash;
            const notice=${JSON.stringify(from && action!=="back" ? action?.split(":").slice(1).join(":") : "")};
            if(notice && ![...document.querySelectorAll('[role=status]')].some(el=>el.innerText.includes(notice)))return 'немає повідомлення '+notice;
            if(${action?.startsWith("undo:") ?? false} && !q('[role=status] button'))return 'немає скасування';
            return '';
          };
          if('${value}'==='save-error' && ${form?.editing ?? editingForms.includes(id)}){
            const original=${JSON.stringify(proto[id]?.links.filter(l=>l.k==="field").map(l=>"v" in l ? l.v : null))};
            const inputs=[...document.querySelectorAll('main input')];
            if(inputs.length!==original.length||inputs.some((el,i)=>el.value!==original[i]))return 'порожні поля редагування';
            if(${!!form && !form.error})await type('');
            if(inputs.length>1)await type('${id}'.startsWith('CON')?'+380 00 000 00 03':'Новий опис',inputs[1]);
            if(inputs.some((el,i)=>i!==1 && el.value!==(${!!form && !form.error}?"":original[i])))return 'втрачено незмінені поля';
            panel.querySelector('button').click();
            await ${stateReady};
            return saved();
          }
          if(${!!fieldError(id,0,'')}){
            await type('   ');
            submit.click();
            await paint();
            if(location.hash!=='#${id}'||document.activeElement!==field||field.getAttribute('aria-invalid')!=='true'||!q('#name-error'))return 'порожня назва';
          } else if(field.getAttribute('aria-required')==='true')return 'необовʼязкове поле';
          await type('Ранкова зустріч');
          if(q('#name-error')||field.getAttribute('aria-invalid')==='true')return 'помилка після виправлення';
          const others=[...document.querySelectorAll('main input')].slice(1);
          const labels=${JSON.stringify(extraFields[id]??[])};
          if(others.length!==labels.length)return 'кількість полів';
          for(const [i,input] of others.entries()){
            const key=labels[i];
            if(key==='Адреса'||key==='E-mail'){
              await type('без адреси',input);
              submit.click();
              await paint();
              if(document.activeElement!==input||input.getAttribute('aria-invalid')!=='true'||field.getAttribute('aria-invalid')==='true'||field.value!=='Ранкова зустріч')return 'помилка іншого поля';
            }
            await type(({'Адреса':'https://example.org/plan','E-mail':'test@example.org','Телефон':'+380 00 000 00 01','Дата':'15 липня'})[key]??'Примітка '+i,input);
          }
          const draft=others.map(input=>input.value);
          if(q('#name-error'))return 'помилка після виправлення адреси';
          if('${value}'==='invalid'){
            const select=q('main select');
            select.value='invalid';
            select.dispatchEvent(new Event('change',{bubbles:true}));
            await paint();
            if(select.value || q('#name-error') || field.getAttribute('aria-invalid')==='true' || field.value!=='Ранкова зустріч')return 'позначено заповнену назву';
          }
          if('${value}'==='offline'){
            submit.click();
            await paint();
            if(location.hash!=='#${id}' || q('main').innerText.includes('Онлайн'))return 'збереження без мережі';
            panel.querySelector('button').click();
            await paint();
            if(q('[data-state]')||q('main input')?.value!=='Ранкова зустріч')return 'втрачено чернетку';
          }
          if([...document.querySelectorAll('main input')].slice(1).some((input,i)=>input.value!==draft[i]))return 'втрачено додаткові поля';
          ('${value}'==='save-error'?panel.querySelector('button'):submit).click();
          await ${stateReady};
          return saved();
        })()`);
        if(result) problems.push(`${id} ${value}: ${result}`);
        else stateCount++;
        continue;
      }
      if(value === "loading"){
        const result = await w.tab.evaluate<string>(`(async()=>{
          const q=s=>document.querySelector(s), select=q('main select');
          const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
          if(!select)return 'немає перемикача';
          let restored;
          const states=${JSON.stringify(requestStates)};
          const item=${JSON.stringify(item)};
          for(const state of states){
            if(state.value==='error'){
              select.value=state.value;
              select.dispatchEvent(new Event('change',{bubbles:true}));
              await paint();
            }
            const panel=q('main [data-state]'), button=panel?.querySelector('button');
            if(panel?.dataset.state!==state.value || select.value!==state.value || new URL(location.href).searchParams.get('states')!==state.value)return 'не відкрито '+state.value;
            if(!panel.innerText.includes(state.label) || button?.textContent!==state.action || !panel.querySelector('svg'))return 'вміст '+state.value;
            if(!panel.querySelector(state.value==='error'?'[role=alert]':'progress') || q('main a, main input'))return 'некоректні дії '+state.value;
            button.click();
            await paint();
            const main=q('main');
            if(q('[data-state]') || !main?.dataset.screen.startsWith('${id} ') || select.value || new URL(location.href).searchParams.get('states')!=='')return 'не відновлено '+state.value;
            if(!q('main a') || (item && !main.innerText.includes(item)) || (restored && restored!==main.innerText))return 'змінені дані після '+state.value;
            restored=main.innerText;
          }
          if(item){
            const input=q('input[type=search]'), term=item.toUpperCase();
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,term);
            input.dispatchEvent(new Event('input',{bubbles:true}));
            await paint();
            for(const state of states){
              select.value=state.value;
              select.dispatchEvent(new Event('change',{bubbles:true}));
              await paint();
              const panel=q('main [data-state]');
              if(panel?.dataset.state!==state.value || q('main [data-results]'))return 'пошук видно під час '+state.value;
              panel.querySelector('button').click();
              await paint();
              if(q('input[type=search]')?.value!==term || !q('[data-results="1"]')?.innerText.includes(item))return 'втрачено пошук після '+state.value;
            }
          }
          return '';
        })()`);
        if(result) problems.push(`${id} loading/error: ${result}`);
        else stateCount += requestStates.length;
        continue;
      }
      const result = await w.tab.evaluate<string>(`(async()=>{
        const q=s=>document.querySelector(s), panel=q('[data-state="${value}"]');
        const layout=${JSON.stringify("target" in scenario ? scenario.target : "")};
        if(!layout && '${value}'==='conflict'){
          const note='${id}'==='NOTE-25', target=note?'NOTE-11':'FILE-01';
          const choices=note?[['Прийняти поточне','8 000 грн'],['Застосувати моє','2 500 грн']]:[['Прийняти поточне','Поточна версія · 48 КБ'],['Зберегти мою як ревізію','Нова ревізія · 51 КБ'],['Створити окрему копію','окрема копія 51 КБ']];
          if(!panel)return 'немає порівняння';
          for(const [action,expected] of choices){
            const button=[...document.querySelectorAll('main a')].find(a=>a.innerText.trim()===action);
            if(!button)return 'немає вибору '+action;
            button.click();
            await ${stateReady};
            if(location.hash!=='#'+target||!q('[data-decision]')?.innerText.includes(expected)||q('main').innerText.includes('Конфлікт · дві версії'))return 'наслідок '+action;
            q('[data-decision] button').click();
            await ${stateReady};
            if(location.hash!=='#${id}'||!q('main').innerText.includes(note?'8 000 грн':'48 КБ')||!q('main').innerText.includes(note?'2 500 грн':'51 КБ'))return 'втрачено версію';
          }
          for(const list of note?['NOTE-01','NOTE-02','NOTE-59','NOTE-60','NOTE-61']:['FILE-01','FILE-17']){
            location.hash=list;
            await ${stateReady};
            const row=[...document.querySelectorAll('main a')].find(a=>a.innerText.includes(note?'Бюджет':'print.xlsx'));
            if(!row?.innerText.includes('Вирішено')||row.innerText.includes('Конфлікт'))return 'позначка у '+list;
          }
          return '';
        }
        if(layout){
          const select=q('main select');
          if(!panel || !select || !q('main').dataset.screen.startsWith(layout+' '))return 'інший макет';
          if(layout==='CHL-08'){
            if(panel.innerText.includes('Онлайн') || panel.innerText.includes('Двір бібліотеки') || !panel.innerText.includes('Оголошення «Маяк»'))return 'пошук поза пристроєм';
            const retry=[...panel.querySelectorAll('a')].find(a=>a.innerText.includes('Спробувати ще раз'));
            if(!retry)return 'немає повтору';
            retry.click();
            await ${stateReady};
            return q('[data-state]') || !q('main').innerText.includes('Двір бібліотеки') ? 'не відновлено пошук' : '';
          }
          if(layout==='CHL-09' && (!panel.innerText.includes('Нічого не знайдено') || panel.innerText.includes('Двір бібліотеки')))return 'видача не порожня';
          if('${value}'==='conflict'){
            const task=layout==='TASK-18';
            for(const [action,outcome] of task ? [['Прийняти поточне','Статус: Готово'],['Застосувати моє','Статус: Заблоковано']] : [['Лишити у VIDA','Андрій · +380 00 000 00 01'],['Взяти з телефона','Андрій · +380 00 000 00 02']]){
              const button=[...document.querySelectorAll('main a')].find(a=>a.innerText.includes(action));
              if(!button)return 'немає вибору '+action;
              button.click();
              await ${stateReady};
              if(!q('main').dataset.screen.startsWith('${id} ')||q('[data-state]')||!q('main').innerText.includes(outcome))return 'невірний результат '+action;
              if(action==='Прийняти поточне'||action==='Лишити у VIDA'){
                const next=q('main select');
                next.value='conflict';
                next.dispatchEvent(new Event('change',{bubbles:true}));
                await ${stateReady};
              }
            }
            return '';
          }
          if('${value}'==='no-access' && (q('main').innerText.includes('invite-v3.png') || !panel.innerText.includes('доступу')))return 'помилка доступу';
          if(layout==='FILE-10' || layout==='FILE-07'){
            const action=layout==='FILE-10'?'До списку':'Продовжити';
            const button=[...panel.querySelectorAll('a')].find(a=>a.innerText.includes(action));
            if(!button)return 'немає дії '+action;
            button.click();
            await ${stateReady};
            if(layout==='FILE-07')return q('main').dataset.screen.startsWith('FILE-08 ') && !q('[data-state]') ? '' : 'передавання не відновилось';
            if(!q('main').dataset.screen.startsWith('FILE-01 ') || q('main').innerText.includes('invite-v3.png') || !q('main').innerText.includes('plan-yard.pdf'))return 'список після відмови';
            const input=q('input[type=search]');
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'invite');
            input.dispatchEvent(new Event('input',{bubbles:true}));
            await ${stateReady};
            return q('[data-results]') || q('main').innerText.includes('invite-v3.png') ? 'закритий файл знайдено' : '';
          }
          select.value='';
          select.dispatchEvent(new Event('change',{bubbles:true}));
          await ${stateReady};
          return q('[data-state]') || !q('main').dataset.screen.startsWith('${id} ') ? 'макет не відновився' : '';
        }
        if('${value}'==='sync-error'){
          const text=q('main').innerText;
          if(/Синхронізовано|Копія є на пристрої/.test(text) || !text.includes('На пристрої') || !text.includes('${id}'==='NOTE-27'?'Запрошуємо':'Макет A5'))return 'помилка локальних даних';
        }
        if(!panel?.innerText.includes(${JSON.stringify(label)}) || !q('main select'))return 'немає стану';
        if(['revoked','resource-denied'].includes('${value}') && (q('main a,main input,main textarea') || q('main').querySelectorAll('button').length!==1 || q('main').innerText.replace(q('main label').innerText,'').trim()!==panel.innerText.trim()))return 'видно вміст';
        const item=${JSON.stringify(item)};
        if(['empty','no-results'].includes('${value}') && q('main').innerText.includes(item))return 'видно записи';
        if('${value}'==='offline' && !item){
          const title=({'CAL-35':'Огляд залу','CON-09':'Ірина Гнатюк','FILE-05':'invite-v3.png','NOTE-11':'План фестивалю','NOTE-26':'Тексти запрошення','NOTE-27':'Тексти запрошення','TASK-09':'Макет запрошення','TASK-42':'Літній фестиваль'})['${id}'];
          if(!title || q('main').innerText.includes('Онлайн') || !q('main').innerText.includes(title))return 'деталі офлайн';
          panel.querySelector('button').click();
          await ${stateReady};
          return q('[data-state]') || !q('main').innerText.includes(title) || !q('main').dataset.screen.startsWith('${id} ') ? 'втрачено деталі' : '';
        }
        if('${value}'==='offline'){
          if(q('main').innerText.includes('Онлайн') || !q('main').innerText.includes(item))return 'помилка локальної копії';
          if('${id}'==='CON-06' && /Софія Литвин|РЕЛЕЇ|relay[.]vida/.test(q('main').innerText))return 'видно результат з релея';
          const input=q('input[type=search]');
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,item.toUpperCase());
          input.dispatchEvent(new Event('input',{bubbles:true}));
          await ${stateReady};
          if(!q('[data-results="1"]')?.innerText.includes(item)||!q('[data-state=offline]'))return 'пошук офлайн';
        }
        if('${value}'==='not-sent' && !q('main').innerText.includes('Спробувати ще раз'))return 'немає повтору';
        panel.querySelector('button').click();
        await ${stateReady};
        const target=${JSON.stringify("create" in scenario ? scenario.create[0] : value === "revoked" || value === "resource-denied" ? "NAV-01" : id)};
        if('${value}'==='empty' && target==='${id}' && !q('main').innerText.includes(item))return 'не відновився макет списку';
        if(['offline','no-results'].includes('${value}') && !q('main').innerText.includes(item))return 'список не відновився';
        if('${id}'==='CON-06' && '${value}'==='no-results' && !q('main').innerText.includes('Софія Литвин'))return 'не відновлено релеї';
        return q('[data-state]') || !q('main')?.dataset.screen.startsWith(target+' ') ? 'дія не спрацювала' : '';
      })()`);
      if (result) problems.push(`${id} ${value}: ${result}`);
      else stateCount++;
    }
  } finally {
    await w.close();
  }
}));
if (statesOnly) {
  await stateChecks;
  view.close();
  await server.stop(true);
  console.log("Вибіркові перевірки станів", stateCount, "з", cases.length, "проблем", problems.length);
  for (const problem of problems) console.error(problem);
  process.exit(problems.length || stateCount !== cases.length ? 1 : 0);
}
const probe = async (from: string, script: string) => {
  await settle(from);
  await Bun.sleep(150);
  return String(await view.evaluate(`new Promise(done=>{const q=s=>document.querySelector(s);${script}})`));
};
for (const [from, to] of [["CHL-01", "MSG-01"]] as const) {
  const hash = await probe(from, `q('a[href="#${to}"]').click();(async()=>{const settled=()=>${settled};await settled();dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));await settled();done(location.hash)})()`);
  if (hash !== "#" + from) problems.push(`Esc із ${to}: ${hash}`);
}
const nav = Bun.YAML.parse(await Bun.file(join(ROOT, "spec/nav.yaml")).text()) as { routes: Record<string, Record<string, string>> };
const confirmAt = Object.entries(nav.routes).flatMap(([id, m]) => Object.entries(m).filter(([, v]) => v.startsWith("confirm:")).map(([label]) => [id, label] as const))[0]!;
const focused = await probe(confirmAt[0], `const a=[...document.querySelectorAll('main a')].find(a=>(a.getAttribute('aria-label')||a.innerText).includes(${JSON.stringify(confirmAt[1])}));a.click();setTimeout(()=>done(document.activeElement.textContent),250)`);
if (focused !== "Скасувати") problems.push(`підтвердження на ${confirmAt[0]}: у фокусі «${focused}»`);

// жести, меню, поля й перемикачі (spec/behaviour.yaml)
const helpers = `const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],wait=ms=>new Promise(r=>setTimeout(r,ms)),settled=()=>${settled};
  const pe=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:1,clientX:x,clientY:y,button:0,buttons:type==='pointerup'?0:1}));
  const swipe=async(el,dx)=>{const r=el.getBoundingClientRect(),y=r.top+r.height/2,x=r.left+r.width/2;pe(el,'pointerdown',x,y);await wait(20);pe(el,'pointermove',x+dx/2,y);await wait(30);pe(el,'pointermove',x+dx,y);await wait(30);pe(el,'pointerup',x+dx,y);await wait(150)};
  const type=async(el,v)=>{Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));await wait(80)};
  const button=t=>all('button').find(b=>b.textContent.trim()===t);
  const dialog=()=>q('[role=dialog]')?.innerText??'';
  const status=()=>q('[role=status]')?.innerText??'';`;
const actIn = async (view: Bun.WebView, base: string, screen: string, name: string, script: string, want: RegExp) => {
  // новий запит: зміна самого лише #ID не є завантаженням, і navigate не завершується
  await view.navigate(`${base}?b=${behaviours}#${screen}`);
  console.error("поведінка", screen, name);
  await view.evaluate(settled);
  const got = String(await view.evaluate(`(async()=>{${helpers}${script}})().catch(e=>'помилка '+e.message)`));
  // впалий прохід не рахується успіхом, навіть коли очікування — «чогось немає»
  if (!want.test(got) || (got.startsWith("помилка") && want.test(""))) problems.push(`${screen} ${name}: «${got.slice(0, 120)}»`);
  behaviours++;
};
let behaviours = 0;
const act = (screen: string, name: string, script: string, want: RegExp) => actIn(view, base, screen, name, script, want);
const row = `q('main a[data-press=swipe]')`;
const firstActs = (async () => {
await act("PRF-16", "видалення поля потребує підтвердження", `all('main a').find(a=>a.innerText.trim()==='Видалити поле').click();await settled();return location.hash+'|'+q('[role=alertdialog]')?.innerText`, /^#PRF-16\|[\s\S]*Видалити поле «Відділ»/);
await act("CHL-01", "повний свайп праворуч", `await swipe(${row},320);return status()`, /Закріплено/);
await act("CHL-01", "частковий свайп відкриває кнопки", `await swipe(${row},-100);return all('button').map(b=>b.textContent).join()`, /Без звуку.*Архів/);
await act("FILE-07", "пряме посилання відновлює передачу", `all('main a').find(a=>a.innerText.includes('Продовжити')).click();await settled();return location.hash`, /^#FILE-08$/);
await act("CHL-01", "архів прибирає рядок і повертає", `const n=all('main a[data-press=swipe]').length;await swipe(${row},-320);const a=all('main a[data-press=swipe]').length;button('Скасувати').click();await wait(150);return [n-a,n-all('main a[data-press=swipe]').length].join()`, /^1,0$/);
await act("CHL-01", "права кнопка відкриває меню", `${row}.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));await wait(150);return dialog()`, /Закріпити[\s\S]*Відкрити/);
await act("CHL-01", "меню відкривається вдруге, архів прибирає рядок", `const open=async()=>{const el=${row};pe(el,'pointerdown',9,9);el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));await wait(150)};await open();button('Скасувати').click();await wait(200);const n=all('main a[data-press=swipe]').length;await open();button('Архів').click();await wait(200);return String(n-all('main a[data-press=swipe]').length)`, /^1$/);
await act("MSG-01", "Enter на повідомленні", `q('a[aria-label="Повідомлення: дії"]').click();await wait(200);return location.hash`, /^#ACT-0[12]$/);
await act("MSG-01", "свайп повідомлення — відповідь", `await swipe(q('a[aria-label="Повідомлення: дії"]'),-90);await wait(200);return location.hash`, /^#ACT-04$/);
await act("MSG-01", "утримання повідомлення", `const el=q('a[aria-label="Повідомлення: дії"]');pe(el,'pointerdown',100,300);await wait(600);return location.hash`, /^#ACT-0[12]$/);
await act("MSG-01", "надсилання", `const i=q('input[aria-label="Повідомлення"]');await type(i,'Перевірка');q('button[aria-label="Способи надсилання"]').click();await wait(150);button('Надіслати без звуку').click();await wait(150);return q('main').innerText+'|'+i.value`, /Перевірка[\s\S]*без звуку[\s\S]*\|$/);
await act("MSG-01", "надіслане збережено", `return q('main').innerText`, /Перевірка[\s\S]*без звуку/);
await view.evaluate(`localStorage.removeItem('vida:text')`);
await act("NOTE-01", "утримання картки нотатки", `const el=q('main a[data-press]');pe(el,'pointerdown',100,300);await wait(700);return location.hash`, /^#NOTE-03$/);
await act("ACT-09", "прапорець на місці", `const a=q('main a[role=checkbox]'),was=a.getAttribute('aria-checked');a.click();await wait(150);const b=q('main a[role=checkbox]');return [was!==b.getAttribute('aria-checked'),location.hash].join()`, /^true,#ACT-09$/);
})();
// задачі: дія переживає перезавантаження (spec/data/tasks.yaml)
const second = await open();
const act2 = (screen: string, name: string, script: string, want: RegExp) => actIn(second.tab, second.at, screen, name, script, want);
const main = `q('main').innerText`;
await second.tab.evaluate(`localStorage.removeItem('vida:tasks')`);
await act2("TASK-22", "кружок виконує задачу", `q('main a[aria-label="Виконати"]').click();await wait(200);return ${main}+'|'+status()`, /ВИКОНАНІ · 2[\s\S]*Оплатити друк[\s\S]*\|[\s\S]*Скасувати/);
await act2("TASK-22", "виконане збережено", `return ${main}`, /ВИКОНАНІ · 2/);
await act2("TASK-23", "свайп «Відкласти»", `await swipe(${row},-320);return String(${main}.includes('Ідея для афіші'))`, /^false$/);
await act2("TASK-23", "відкладене збережено", `return String(${main}.includes('Ідея для афіші'))`, /^false$/);
await act2("TASK-23", "швидке додавання", `q('main a[href="#TASK-29"]').click();await wait(500);const i=q('main input');i.focus();await type(i,'Купити воду');all('main a').find(a=>a.textContent.trim()==='Додати').click();await wait(600);return location.hash+'|'+${main}`, /^#TASK-23\|[\s\S]*Купити воду/);
await act2("TASK-23", "створене збережено", `return ${main}`, /Купити воду/);
await second.tab.evaluate(`localStorage.removeItem('vida:tasks')`);
await act2("NAV-12", "відновлення з простору — без кроків першого запуску", `q('main a[href="#RCV-01"]').click();await wait(400);const steps=/КРОК/.test(q('main').innerText);q('main a[href="#RCV-07"]').click();await wait(400);all('main a,main button').find(e=>(e.getAttribute('aria-label')||e.innerText).trim()==='Не зараз').click();await wait(600);return steps+','+location.hash`, /^false,#NAV-01$/);
await act2("CHL-01", "накладена рейка не ламає розкладку", `const m=q('main'),c=[...m.querySelectorAll('a')].find(a=>a.innerText.includes('Андрій Бондар')).getBoundingClientRect();const d=m.querySelector('[data-layer="Dock"]')??[...m.querySelectorAll('a[href="#NOTE-01"]')].at(-1).parentElement,r=m.querySelector('[data-layer="Community rail"]').getBoundingClientRect(),b=d.getBoundingClientRect();return [c.left>=48,c.top>90&&c.top<600,b.left-m.getBoundingClientRect().left<48,r.bottom<=b.top+1].join()`, /^true,true,true,true$/);
await act2("MSG-01", "кнопка емодзі стоїть біля повідомлення", `const h=q('main').firstElementChild.getBoundingClientRect();return String(all('main a[href="#ACT-03"]').every(e=>e.getBoundingClientRect().top>100))+','+all('main a[href="#ACT-03"]').length`, /^true,[1-9]/);
// межі просторів натисканнями: крок — "#ID" (посилання) або підпис елемента
// Сценарії незалежні: виконуються паралельно, кожен потік — на власному порту,
// тобто з власним localStorage, і кожен сценарій починає з порожнього.
const walks: [string, string[], string, RegExp][] = [];
const walk = (...w: [string, string[], string, RegExp]) => void walks.push(w);
const script = (steps: string[]) => `const find=s=>s[0]==='#'?q('main a[href="'+s+'"]'):[...all('[data-modal] button'),...all('main a,main button')].find(e=>(e.getAttribute('aria-label')||e.innerText).trim().startsWith(s))??[...all('[data-modal] button'),...all('main a,main button')].find(e=>e.innerText.includes(s));const tap=async s=>{if(s[0]==='@')location.hash=s.slice(1);else if(s==='<')history.back();else if(s==='^')dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));else{let e=find(s);for(let i=0;!e&&i<20;i++){await wait(50);e=find(s)}if(!e)throw new Error('немає '+s+' на '+location.hash);e.click()}await settled()};for(const s of ${JSON.stringify(steps)})await tap(s);return location.hash+'|'+q('main').innerText+'|'+status()`;
walk("CON-05", ["#CON-13", "Скасувати"], "скасування без заповнення контакту", /^#CON-05\|/);
walk("CHL-28", ["#MSG-02", "#MSG-11", "#MSG-12", "Надіслати опитування"], "опитування з особистої розмови лишається в ній", /^#MSG-02\|/);
walk("CHL-28", ["#CHL-18", "#MSG-11", "#MSG-32", "З пристрою"], "файл зі «Збереженого» лишається в ньому", /^#CHL-18\|/);
walk("CHL-28", ["#MSG-02", "#MSG-11", "#MSG-15", "Поточне місце"], "місце з особистої розмови лишається в ній", /^#MSG-02\|/);
walk("CHL-28", ["#MSG-02", "#MSG-11", "#MSG-15", "Надіслати", "#MSG-57", "Зупинити поширення"], "місце наживо в особистій розмові зупиняється", /^#MSG-02\|(?![\s\S]*Ви ділитеся місцем\n)/);
walk("CHL-28", ["#MSG-02", "#MSG-11", "#MSG-15", "Надіслати"], "своє місце наживо видно в особистій розмові", /^#MSG-02\|[\s\S]*Ви ділитеся місцем/);
walk("CHL-01", ["#MSG-01", "#MSG-11", "#MSG-12", "Надіслати опитування"], "опитування в команді", /^#MSG-13\|/);
walk("SPC-43", ["Приєднатися"], "вступ без згоди з правилами", /^#SPC-43\|[\s\S]*прийміть правила/);
walk("SPC-43", ["Приймаю правила спільноти", "Олена Коваль", "Приєднатися"], "вступ із вибраним профілем", /^#SPC-41\|Олена Коваль/);
walk("SPC-41", ["#SPC-48", "Вийти зі спільноти", "Вийти"], "вихід прибирає підписку", /^#CHL-28\|(?![\s\S]*Rust UA)/);
walk("NAV-10", ["Перевірити"], "доступ без мережі не відкривається", /^#NAV-10\|/);
// «^» — «Назад» (Esc)
const leave = ["#SPC-48", "Вийти зі спільноти", "Вийти"];
walk("SPC-41", [...leave, "^"], "«Назад» після виходу не повертає учасника", /^#SPC-41\|[\s\S]*Приєднатися до спільноти/);
walk("SPC-41", [...leave, "RU"], "рейки «RU» після виходу немає", /помилка немає RU/);
walk("TASK-42", ["#TASK-62", "Архівувати", "^"], "«Назад» після архіву не відкриває активний проєкт", /\|[\s\S]*Лише читання/);
walk("CHL-28", ["#MSG-02", "#INF-01", "Заблокувати", "^", "#MSG-02"], "блокування не знімається навігацією", /\|[\s\S]*Заблоковано/);
walk("CHL-28", ["#MSG-02", "#MSG-11", "#MSG-32", "#MSG-23", "Дати доступ і надіслати"], "доступ до файла з особистої розмови дається співрозмовнику", /^#MSG-02\|/);
walk("SPC-87", ["#SPC-09", "Надіслати запрошення"], "запрошення з нового простору лишає в ньому", /^#SPC-87\|/);
walk("SPC-77", ["#NAV-01", "ОК", "#CHL-01"], "замок за годинником тримає простір команди", /\|Олена Коваль|\|[\s\S]*Тимчасово закриті/);
walk("CHL-28", ["#CHL-18", "Повідомлення: дії", "Видалити", "Видалити"], "видалення зі «Збереженого» лишається в ньому", /^#CHL-18\|/);
walk("CHL-28", ["#CHL-18", "Повідомлення: дії", "Деталі"], "деталі особистого не показують чужих адресатів", /^(?![\s\S]*Марко Лис)/);
walk("CHL-28", ["#MSG-02", "#INF-01", "Заблокувати", "^", "#NAV-06", "#TASK-17", "#MSG-01", "Повідомлення: дії", "#ACT-07", "Андрій Бондар"], "заблокованому не пересилається", /Не надіслано/);
// «<» — системна «Назад»
walk("CHL-28", ["#MSG-02", "#MSG-11", "^", "<", "#MSG-32", "З пристрою"], "закритий аркуш не лишається позаду", /помилка немає #MSG-32 на #CHL-28/);
walk("CHL-28", ["#MSG-02", "#MSG-11", "#MSG-15", "Поточне місце", "<"], "надісланий аркуш не лишається позаду", /^#CHL-28\|/);
walk("CHL-28", ["#MSG-02", "#CALL-02", "^", "#INF-01", "Заблокувати", "<"], "після блокування системна «Назад» не повертає дзвінок", /^(?![\s\S]*Дзвонимо)/);
const block = ["#MSG-02", "#INF-01", "Заблокувати", "^"];
walk("CHL-28", [...block, "#NAV-06", "#TASK-17", "#MSG-01", "Повідомлення: дії", "Зберегти", "Скасувати", "^", "^", "^", "^", "#MSG-02"], "чуже «Скасувати» не знімає блокування", /\|[\s\S]*Заблоковано/);
for (const [screen, name] of [["CON-28", "картка"], ["CON-29 CON-30", "оновлюваний доступ"]] as const)
  walk("CHL-28", [...block, "#NAV-06", "#TASK-17", "#MSG-01", "^", "^", "^", "ОК", "#CHL-01", "#NAV-04", "#CON-01", "#CON-09", "#CON-14", ...screen.split(" ").map((id) => "#" + id), "Андрій Бондар"], name + " заблокованому не передається", /Не надіслано/);
walk("CHN-05", ["#MSG-11", "#MSG-15", "Поточне місце"], "місце з обговорення лишається в ньому", /^#CHN-05\|/);
walk("SET-12", ["Петро Сич", "Скасувати", "@MSG-02"], "«Скасувати» розблокування іншого не блокує Андрія", /\|(?![\s\S]*Заблоковано)/);
for (const room of ["MSG-02", "CHL-18"] as const)
  walk("CHL-28", ["#" + room, "#MSG-11", "#MSG-32", "#MSG-24", ...(room === "MSG-02" ? ["Надіслати без доступу"] : [])], "чужий файл з " + room, new RegExp(`^#${room}\\|`));
walk("TASK-42", ["#TASK-62", "Архівувати", "@TASK-24", "Виконати", "Виконати"], "задача архіву не виконується з особистого списку", /Проєкт в архіві/);
walk("SPC-44", ["Підписатися лише на це", "@SPC-41", ...leave], "вихід прибирає підписку, оформлену раніше", /^#CHL-28\|(?![\s\S]*Rust UA)/);
walk("CHL-28", ["#MSG-02", "#INF-01", "Заблокувати", "@MSG-01", "#INF-02", "Вийти з групи", "Вийти з групи", "@MSG-01"], "після виходу з групи її чат не відкривається", /\|(?![\s\S]*Дизайн\n3 учасники)/);
walk("TASK-76", ["#TASK-64", "@NOTE-16"], "архів зі списку архіву теж лише читання", /\|[\s\S]*лише читання/);
const team = ["#MSG-01", "#MSG-11", "#MSG-32", "#MSG-23"];
walk("CHL-01", [...team, "Надіслати без доступу", "Надіслати файл"], "вибір «без доступу» не видає прав", /^(?![\s\S]*Доступ дано)[\s\S]*без доступу/);
walk("TASK-48", ["#TASK-87", "#TASK-88", "Додати без доступу", "Додати файл"], "файл задачі без доступу не видає прав", /^(?![\s\S]*Доступ дано)[\s\S]*без доступу/);
walk("CHN-03", ["#MSG-11", "#MSG-32", "#MSG-23", "Відкрити всім і надіслати"], "доступ з обговорення каналу — для його аудиторії", /^#CHN-03\|/);
walk("CHL-28", ["#MSG-02", "#INF-01", "Заблокувати", "^", "#NAV-06", "#TASK-17", "#MSG-01"], "центр подій не повертає в заблоковану розмову", /^#MSG-01\|/);
walk("TASK-50", ["#NOTE-35", "Зберегти"], "роль гостя проєкту повертає в проєкт", /^#TASK-50\|/);
walk("TASK-50", ["#NOTE-35", "Відкликати доступ", "Відкликати доступ", "@NOTE-31"], "відкликання в проєкті не чіпає нотатку", /\|[\s\S]*Ірина Гнатюк/);
walk("NAV-08", ["#NAV-19", "Андрій Бондар"], "фільтр пошуку по всіх просторах не перемикає простір", /У всіх просторах/);
walk("SPC-54", ["За запитом", "Зберегти вступ"], "спосіб вступу зберігається", /^#SPC-53\|[\s\S]*За запитом/);
walk("CAL-01", ["#CAL-17"], "запрошену подію гість не видаляє", /^#CAL-17\|(?![\s\S]*Видалити подію)/);
walk("CAL-01", ["#CAL-35"], "власну подію організатор редагує й видаляє", /^#CAL-35\|[\s\S]*Видалити подію(?![\s\S]*Прийду\n)/);
walk("BKP-25", ["#BKP-28"], "пошкоджена копія нічого не відновлює", /^#BKP-28\|[\s\S]*Жодні дані/);
walk("BKP-25", ["#RCV-17"], "неповне відновлення названо", /^#RCV-17\|[\s\S]*пошкоджено/);
walk("SPC-53", ["#SPC-88", "Видалити спільноту"], "спільнота типово видаляється за 30 днів", /^#SPC-89\|[\s\S]*Відновити спільноту/);
walk("SPC-53", ["#SPC-88", "Закрити зараз", "Видалити спільноту", "@SPC-41"], "закрита спільнота недоступна", /Збережене(?![\s\S]*Дошка задач)/);
walk("SPC-53", ["#SPC-88", "Видалити назавжди", "Видалити спільноту", "Видалити назавжди"], "назавжди — лише з окремим підтвердженням", /^#CHL-28\|/);
walk("SPC-08", ["Закрити зараз", "Видалити простір"], "простір закривається вибраним режимом", /^#SPC-25\|/);
walk("CALL-08", ["phone-off"], "вихід із групового дзвінка — не збій і не передзвін одній людині", /^#MSG-01\|[\s\S]*вийшли з дзвінка/);
walk("CHN-10", ["#CHN-21", "Запланувати"], "допис планується на час", /^#CHN-11\|[\s\S]*Допис заплановано/);
walk("CHN-07", ["#CHN-22"], "пошук у каналі шукає в каналі", /^#CHN-22\|[\s\S]*гості з 12:00/);
walk("FRM-05", ["Цитувати останній допис"], "цитується саме останній допис", /^#FRM-23\|/);
walk("NOTE-31", ["#NOTE-57"], "з нотатки ділиться нотатка, а не папка", /Лише нотатку «План фестивалю»/);
walk("FILE-06", ["#FILE-15"], "перегляд версії таблиці показує таблицю", /print\.xlsx/);
walk("NOTE-24", ["Обʼєднано офлайн-зміни"], "історія без конфлікту не відкриває конфлікт", /^#NOTE-58/);
walk("DATA-02", ["#DATA-04"], "неповний експорт не називається повним", /^#DATA-04\|[\s\S]*Пакет не створено/);
walk("FILE-05", ["Прибрати посилання", "Прибрати"], "посилання на файл прибирається", /^#FILE-01\|[\s\S]*Посилання прибрано/);
walk("TASK-35", ["Відкласти"], "відкласти задачу можна без свайпу", /відкладено/);
walk("TASK-56", ["#TASK-97"], "цикл залежностей відхиляється", /Залежність не додано|вже чекає/);
walk("CAL-18", ["#CAL-36"], "зміна серії відкриває редактор", /^#CAL-36\|[\s\S]*Змінити подію/);
walk("FRM-01", ["#MSG-64"], "кожна тема групи має свій тред", /^#MSG-64\|[\s\S]*Кошторис і строки друку/);
walk("CHN-01", ["#MSG-66"], "коментарі саме цього допису", /^#MSG-66\|[\s\S]*Запрошення готові/);
walk("CAL-35", ["#CAL-36"], "подію редагують із перегляду", /^#CAL-36\|[\s\S]*Змінити подію/);
walk("CON-42", ["#CON-43"], "картку Софії редагують її дані", /^#CON-43\|(?![\s\S]*iryna@)/);
walk("CON-42", ["#CON-44", "#CON-46"], "поширюється картка Софії", /^#CON-46\|/);
walk("INF-02", ["#INF-46", "#INF-47"], "роль і тег вибраного учасника", /^#INF-47\|(?![\s\S]*Марко)/);
walk("DATA-34", ["#DATA-35"], "стан саме цього релея", /^#DATA-35\|[\s\S]*relay\.example\.net/);
walk("CHL-28", ["#CHL-18", "Повідомлення: дії", "Вибрати"], "вибір у «Збереженому» лишає в ньому", /^#CHL-18\|/);
walk("MSG-19", ["Ось адреса залу", "Відповісти"], "відповідь цитує вибране повідомлення", /^#MSG-60\|[\s\S]*«Ось адреса залу/);
walk("FILE-21", ["Документи"], "рядок піднімається вище", /^#FILE-21\|[\s\S]*Документи[\s\S]*Усі/);
walk("FILE-02", ["#FILE-21", "Медіа", "Зберегти порядок"], "збережений порядок видно в списку", /^#FILE-02\|[\s\S]*Медіа[\s\S]*Документи/);
walk("CON-09", ["#CON-36"], "копія контакту показує поля", /^#CON-36\|[\s\S]*iryna@example/);
walk("SPC-09", ["Членство", "Гість", "Готово"], "гостя запрошують окремо й з обсягом", /^#SPC-91\|[\s\S]*Гість/);
walk("SPC-17", ["Надати права власності", "Додати"], "співвласника додають з попередженням", /співвласником/);
walk("APP-16", ["Видалити разом із даними", "Видалити з даними"], "видалення застосунку з даними — з підтвердженням", /^#APP-01\|[\s\S]*дані видалено/);
walk("APP-14", ["#APP-24"], "права бота видно й змінюються", /Писати в чатах/);
walk("CHN-19", ["Приватний", "Зберегти"], "перед закриттям каналу попереджають", /Підписники лишаться|^#CHN-19/);
walk("SPC-60", ["Обмежити учасника", "1 тиждень", "Обмежити"], "обмеження учасника — на вибраний строк", /^#SPC-59/);
walk("DATA-01", ["Імпорт пакета"], "повторний імпорт нічого не втрачає типово", /Лишити обидва/);
walk("SET-14", ["Через 30 хвилин"], "строк повторного блокування вибирається", /Через 30 хвилин/);
walk("CON-08", ["Скинути посилання", "Скинути"], "скидання QR — з підтвердженням", /Посилання оновлено/);
walk("MSG-58", ["Розшифрувати"], "голосове розшифровується на пристрої", /на цьому пристрої/);
walk("TASK-09", ["2 червня"], "строк задачі редагується з картки", /^#TASK-14/);
walk("NOTE-24", ["Змінено «Сцену» · Андрій"], "версію видно перед відновленням", /Відновити цю версію|^#NOTE-58/);
walk("BKP-25", ["Сьогодні, 03:10"], "копія відкривається паролем", /^#BKP-29/);
walk("DATA-04", ["Експортувати без нього"], "неповний експорт можливий свідомо", /^#DATA-03/);
walk("CON-35", ["Ірина Гнатюк"], "особистий контакт відкривається", /^#CON-38/);
walk("SPC-87", ["Відкрити простір"], "у створений простір є вхід", /^#NAV-01/);
walk("DATA-22", ["Строк зберігання", "90 днів"], "вибраний строк видно в рядку", /^#DATA-22\|[\s\S]*90 днів/);
walk("DATA-17", ["Зберігання", "Строк зберігання", "90 днів", "Зберегти"], "збережені ліміти видно у зведенні релея", /^#DATA-17\|[\s\S]*90 днів · 1 ГБ на людину/);
walk("NOTE-59", ["Ідеї для стендів"], "нотатка з папки відкриває саму себе", /^#NOTE-71\|/);
walk("NOTE-09", ["Чернетка афіші", "Видалити назавжди", "Видалити назавжди"], "видалена з кошика нотатка зникає", /^#NOTE-09\|(?![\s\S]*Чернетка афіші\nВидалено)/);
walk("NOTE-33", ["Софія Мельник", "Відкликати доступ", "Відкликати доступ"], "відкликаний доступ зникає зі списку", /^#NOTE-33\|(?![\s\S]*Софія Мельник)/);
walk("NOTE-34", ["Ірина Гнатюк", "Відкликати доступ", "Відкликати доступ", "Надати доступ", "Надати доступ"], "повторно наданий доступ видно", /^#NOTE-34\|[\s\S]*Ірина Гнатюк/);
walk("FILE-05", ["Макет запрошення", "У роботі", "Готово"], "вибір у задачі не змінює рядок файла", /^#TASK-09\|/);
walk("DATA-17", ["Зберігання", "Обсяг загалом", "Без ліміту", "Зберегти"], "необмежений обсяг видно у зведенні", /^#DATA-17\|[\s\S]*без ліміту/);
walk("PRF-01", ["Відкликати всі інші", "Відкликати всі"], "відкликані пристрої зникають зі списку", /^#PRF-01\|(?![\s\S]*Браузер Chrome\n)/);
await Promise.all(Array.from({ length: Math.min(10, cores) }, async () => {
  const own = serve();
  const at = `http://127.0.0.1:${own.port}/`;
  const tab = new Bun.WebView({ width: 390, height: 872 });
  await tab.navigate(at);
  for (let w = walks.shift(); w; w = walks.shift()) {
    const [start, steps, name, want] = w;
    await tab.evaluate("localStorage.clear()");
    await actIn(tab, at, start, name, script(steps), want);
  }
  tab.close();
  await own.stop(true);
}));
await Promise.all([screensRun, firstActs, stateChecks]);
if (stateCount !== cases.length) problems.push(`Успішних перевірок станів ${stateCount} з ${cases.length}`);
await second.close();
for (const id of shots) {
  // десктопні знімаються у вікні ноутбука
  const desk = proto[id]!.w > 430;
  await view.resize(desk ? 1280 : 390, desk ? 800 : 872);
  await settle(id);
  await Bun.sleep(300);
  await Bun.write(join(ROOT, "build/app", `${id}.png`), await view.screenshot());
}
// доступність: кожна ціль має назву без ID, поле — підпис, зміна екрана — фокус і заголовок вкладки
await view.navigate(`${base}?a11y#ONB-02`);
await Bun.sleep(400);
const field = String(await view.evaluate(`document.querySelector('main input').getAttribute('aria-label')`));
if (field !== "Імʼя") problems.push(`ONB-02: назва поля «${field}»`);
for (const id of ["CHL-01", "NAV-06", "SET-01"]) {
  await settle(id);
  await Bun.sleep(150);
  const bad = String(await view.evaluate(`[...document.querySelectorAll('main a,main button')].map(e=>(e.getAttribute('aria-label')||e.innerText).trim()).filter(n=>!n||n==='Дія'||/^[A-Z]{3,4}-\\d\\d /.test(n)).join('|')+(document.activeElement.tagName==='MAIN'?'':'|фокус не на екрані')+(document.title.endsWith(' · VIDA')?'':'|заголовок')`));
  if (bad) problems.push(`${id} доступність: ${bad}`);
}
// PWA: іконки маніфесту існують, а після першого візиту демо відкривається без сервера
const manifest = (await Bun.file(join(DIST, "manifest.webmanifest")).json()) as { icons: { src: string }[] };
for (const { src } of manifest.icons)
  if (!(await Bun.file(join(DIST, src)).exists())) problems.push(`маніфест: немає ${src}`);
await view.navigate(`${base}?sw#ONB-01`);
const cached = await view.evaluate(`Promise.race([navigator.serviceWorker.ready.then(()=>new Promise(r=>navigator.serviceWorker.controller?r(true):navigator.serviceWorker.addEventListener('controllerchange',()=>r(true)))),new Promise(r=>setTimeout(r,15000,false))])`);
if (!cached) problems.push("service worker не керує сторінкою");
await server.stop(true);
await view.navigate(`${base}?offline#SET-01`);
await Bun.sleep(800);
const offline = String(await view.evaluate(`document.querySelector('main[data-screen]')?.dataset.screen ?? ''`));
if (!offline.startsWith("SET-01 ")) problems.push(`офлайн: «${offline}»`);

view.close();
console.log(`екранів ${Object.keys(proto).length}, простих переходів ${links}, поведінок ${behaviours}, перевірок станів ${stateCount}, проблем ${problems.length}`);
console.log(problems.slice(0, 40).join("\n"));
process.exit(problems.length ? 1 : 0);
