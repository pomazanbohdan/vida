// Відкриває кожен екран зібраного демо в headless-браузері: рендер, переходи, знімки.
// Запуск: bun run app:test [ID для знімків…]
import { join, sep } from "node:path";
import { ROOT, prototype } from "./lib.ts";
import { buildApp, DIST } from "./app.ts";

await buildApp();
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch(req) {
    const full = join(DIST, decodeURIComponent(new URL(req.url).pathname.slice(1) || "index.html"));
    return full.startsWith(DIST + sep) ? new Response(Bun.file(full)) : new Response(null, { status: 404 });
  },
  error: () => new Response(null, { status: 404 }),
});
const base = `http://127.0.0.1:${server.port}/`;
const view = new Bun.WebView({ width: 390, height: 872 });
await view.navigate(base);
const proto = await prototype();
const problems: string[] = [];
const shots = process.argv.slice(2);

const settle = (id: string) =>
  view.evaluate(`new Promise(done=>{location.hash=${JSON.stringify(id)};const t0=Date.now();(function wait(){
    const s=document.querySelector('main[data-screen]');
    if(s&&s.dataset.screen.startsWith(${JSON.stringify(id + " ")}))return requestAnimationFrame(()=>done({
      links:[...document.querySelectorAll('main a[href^="#"]:not([href="#"])')].map(a=>a.getAttribute('href').slice(1)),
      text:document.querySelector('main').innerText.length,
      wide:document.documentElement.scrollWidth>innerWidth}));
    if(Date.now()-t0>3000)return done(null);setTimeout(wait,10)})()})`) as Promise<{
    links: string[];
    text: number;
    wide: boolean;
  } | null>;

let links = 0;
for (const id of Object.keys(proto)) {
  const r = await settle(id);
  if (!r) {
    problems.push(`${id}: не відрендерився`);
    continue;
  }
  if (r.text < 1 && !r.links.length) problems.push(`${id}: порожній`);
  if (r.wide) problems.push(`${id}: горизонтальна прокрутка`);
  for (const to of r.links)
    if (!proto[to]) problems.push(`${id}: перехід на невідомий ${to}`);
  // кожен простий перехід прототипу мусить мати посилання на сторінці
  for (const l of proto[id]!.links)
    if (proto[l.to] && l.k !== "input" && !(l.r[0] === 0 && l.r[1] === 0)) {
      links++;
      if (!r.links.includes(l.to)) problems.push(`${id}: немає переходу на ${l.to}`);
    }
}
// поведінка: фокус на «Скасувати», «Назад» за прямим посиланням, повернення після done: без цілі
const probe = async (from: string, script: string) => {
  await settle(from);
  await Bun.sleep(150);
  return String(await view.evaluate(`new Promise(done=>{const q=s=>document.querySelector(s);${script}})`));
};
for (const [from, to] of [["CHL-01", "MSG-01"]] as const) {
  const hash = await probe(from, `q('a[href="#${to}"]').click();setTimeout(()=>{dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));setTimeout(()=>done(location.hash),150)},150)`);
  if (hash !== "#" + from) problems.push(`Esc із ${to}: ${hash}`);
}
const nav = Bun.YAML.parse(await Bun.file(join(ROOT, "spec/nav.yaml")).text()) as { routes: Record<string, Record<string, string>> };
const confirmAt = Object.entries(nav.routes).flatMap(([id, m]) => Object.entries(m).filter(([, v]) => v.startsWith("confirm:")).map(([label]) => [id, label] as const))[0]!;
const focused = await probe(confirmAt[0], `const a=[...document.querySelectorAll('main a')].find(a=>(a.getAttribute('aria-label')||a.innerText).includes(${JSON.stringify(confirmAt[1])}));a.click();setTimeout(()=>done(document.activeElement.textContent),250)`);
if (focused !== "Скасувати") problems.push(`підтвердження на ${confirmAt[0]}: у фокусі «${focused}»`);

for (const id of shots) {
  await settle(id);
  await Bun.sleep(300);
  await Bun.write(join(ROOT, "build/app", `${id}.png`), await view.screenshot());
}
view.close();
await server.stop(true);
console.log(`екранів ${Object.keys(proto).length}, простих переходів ${links}, проблем ${problems.length}`);
console.log(problems.slice(0, 40).join("\n"));
process.exit(problems.length ? 1 : 0);
