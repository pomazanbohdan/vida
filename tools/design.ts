/** Один вхід для роботи з макетами. */
import { copyFile, mkdir, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join, sep } from "node:path";
import { $ } from "bun";
import { FIG, ROOT, evaluate, transpile } from "./lib.ts";
import { build, navPath, type Nav } from "./build.ts";

const HELP = `usage: bun run design КОМАНДА …

  find ТЕКСТ            екрани, де є текст у назві чи на екрані
  show ID…              дерево шарів екрана та його маршрути
  icons [ЧАСТИНА]       назви значків
  run СКРИПТ.js|.ts …   виконати скрипти за порядком у спільному макеті, один бекап і запис
                        --dry  нічого не записувати   --force  копія редактора відрізняється
  route ID ['{json}']   показати або доповнити маршрути екрана (значення null прибирає)
  check [--audit]       зібрати прототип (екрани, досяжність) і git diff --check
  shot ID… [-o файл]    один PNG з кількох екранів
  export [сторінки…] [--out ТЕКА]   PNG усіх екранів
  serve                 сервер перегляду прототипу на http://localhost:8123

відносні шляхи — від кореня репозиторію`;

const MIRROR = process.env.VIDA_FIG_MIRROR || join(homedir(), "vida/vida.fig");
const TMP = join(tmpdir(), "vida-tools");
const lib = () => Bun.file(join(ROOT, "design/tools/lib.js")).text();
const inLib = async <T>(body: string) => evaluate<T>(`${await lib()}\n${body}`);
const PNG64 = `const b64=r=>{let s='';for(let i=0;i<r.length;i+=32768)s+=String.fromCharCode.apply(null,r.subarray(i,i+32768));return btoa(s)}`;

async function find(text: string) {
  const q = JSON.stringify(text.toLowerCase());
  const lines = await inLib<string[]>(`
return screens().flatMap(s=>{const hit=[s.name,...texts(s).filter(t=>t.visible).map(t=>t.characters)].filter(x=>x.toLowerCase().includes(${q}));
  return hit.length?[s.name+(hit[0]===s.name?'':'  ← '+[...new Set(hit)].slice(0,3).join(' | '))]:[]})`);
  console.log(lines.join("\n"));
}

async function show(...ids: string[]) {
  const lines = await inLib<string[]>(`
const line=(n,d)=>{if(!n.visible||n.type==='VECTOR')return [];
  const c=n.type==='INSTANCE'?n.mainComponent:null, set=c&&(c.parent.type==='COMPONENT_SET'?c.parent.name+' '+c.name.replace(/, Variant=\\d+/,''):c.name)
  const own='  '.repeat(d)+(n.type==='TEXT'?'"'+n.characters.slice(0,60)+'"':n.name+(c&&!set.startsWith('Icon/')?' <'+set+'>':''))
  if(c){const t=texts(n).filter(t=>t.visible).map(t=>t.characters.slice(0,40));return [own+(t.length?' : '+t.join(' · '):'')]}
  return [own,...(n.children||[]).flatMap(k=>line(k,d+1))]}
return ${JSON.stringify(ids)}.flatMap(id=>{const s=F(id);return [s.name+'  ['+s.parent.name+']',...s.children.flatMap(k=>k.name==='Header'||k.name==='Dock'?line(k,1).slice(0,1):line(k,1))]})`);
  console.log(lines.join("\n"));
  for (const id of ids) await route(id);
}

async function icons(part = "") {
  const names = await inLib<string[]>(
    "return [...new Set(LIB.findAll(x=>x.type==='COMPONENT'&&x.name.startsWith('Icon/')).map(x=>x.name.split(' ')[0].slice(5)))].sort()",
  );
  console.log(names.filter((n) => n.includes(part)).join(" "));
}

const same = async (a: string, b: string) =>
  Buffer.from(await Bun.file(a).bytes()).equals(await Bun.file(b).bytes());

async function run(...args: string[]) {
  const flags = new Set(args.filter((a) => a.startsWith("--")));
  const scripts = args.filter((a) => !flags.has(a));
  if (!scripts.length || [...flags].some((f) => f !== "--dry" && f !== "--force"))
    throw new Error("run СКРИПТ.js … [--dry] [--force]");
  const steps: string[] = [];
  for (const path of scripts) {
    const source = await Bun.file(path).text();
    const body = path.endsWith(".ts") ? transpile(source) : source;
    steps.push(
      `try { __results.push(await (async()=>{\n${body}\n})() ?? null) } catch (err) { throw new Error(${JSON.stringify(basename(path))} + ': ' + String(err)) }`,
    );
  }
  const code = [
    await lib(),
    "const __results=[]",
    ...steps,
    "return {result:__results.length===1?__results[0]:__results,over:finish()}",
  ].join("\n");
  const mirror = (await Bun.file(MIRROR).exists()) ? MIRROR : undefined;
  if (mirror && !flags.has("--force") && !(await same(mirror, FIG)))
    throw new Error(
      `${mirror} відрізняється від ${FIG}: перевірити, що там немає правок (--force, щоб перезаписати)`,
    );
  await mkdir(TMP, { recursive: true });
  const out = join(TMP, `out-${Bun.randomUUIDv7()}.fig`);
  try {
  const res = await evaluate<{ result: unknown; over: string[] }>(code, out);
  if (res.result !== null) console.log(JSON.stringify(res.result));
  if (res.over.length) console.log("не вміщується:", res.over.join(", "));
  if (flags.has("--dry")) return console.log("dry: не записано");
  const backup = join(TMP, `vida-${new Date().toISOString().replace(/\D/g, "")}.fig`);
  await copyFile(FIG, backup);
  await copyFile(out, FIG);
  if (mirror) await copyFile(out, mirror);
  console.log("записано; бекап", backup);
  } finally {
    await rm(out, { force: true });
  }
}

async function route(sid: string, patch?: string) {
  const text = await Bun.file(navPath).text();
  const nav = Bun.YAML.parse(text) as Nav;
  const current = nav.routes[sid];
  if (patch === undefined)
    return console.log(sid, current ? JSON.stringify(current) : "— маршрутів немає");
  const next: Record<string, string> = { ...current };
  for (const [k, v] of Object.entries(JSON.parse(patch) as Record<string, string | null>))
    if (v === null) delete next[k];
    else next[k] = v;
  const line = `  ${sid}: ${JSON.stringify(next)}`;
  const at = text.indexOf("\nroutes:");
  const head = text.slice(0, at);
  const tail = text.slice(at);
  const own = new RegExp(`^  ${sid}: .*$`, "m");
  const updated =
    head +
    (own.test(tail)
      ? tail.replace(own, () => line)
      : tail.replace(/\nroutes:\r?\n/, (m) => `${m}${line}\n`));
  const check = Bun.YAML.parse(updated) as Nav;
  const ids = updated.slice(at).match(new RegExp(`^\\s+["']?${sid}["']?:`, "gm"));
  if (!Bun.deepEquals(check.routes[sid], next) || ids?.length !== 1)
    throw new Error(`${sid}: запис у nav.yaml не в один рядок, виправити вручну`);
  await Bun.write(navPath, updated);
  console.log(line.trim());
}

async function check(...args: string[]) {
  if (args.some((a) => a !== "--audit")) throw new Error("check [--audit]");
  await build(args.includes("--audit"));
  const diff = await $`git diff --check`.cwd(ROOT).nothrow();
  process.exitCode = diff.exitCode;
}

async function shot(...args: string[]) {
  const at = args.indexOf("-o");
  const out = at < 0 ? join(TMP, "shot.png") : (args[at + 1] ?? "");
  const ids = at < 0 ? args : args.toSpliced(at, 2);
  // тимчасовий фрейм не зберігається: openpencil без -o нічого не пише
  const { png, width } = await inLib<{ png: string; width: number }>(`
${PNG64}
const all=${JSON.stringify(ids)}.map(id=>F(id)), cols=Math.min(all.length,6)
const h=Math.max(...all.map(s=>s.height))
let x=0, width=0
const places=all.map((s,i)=>{if(i%cols===0)x=0; const at={x,y:Math.floor(i/cols)*(h+12)}; x+=s.width+12; width=Math.max(width,x-12); return at})
const sheet=figma.createFrame(); all[0].parent.appendChild(sheet); sheet.x=-200000
sheet.resize(width, Math.ceil(all.length/cols)*(h+12)-12)
sheet.fills=[{type:'SOLID',color:{r:.53,g:.53,b:.53}}]
all.forEach((s,i)=>{const c=s.clone(); sheet.appendChild(c); c.x=places[i].x; c.y=places[i].y})
return {png:b64(await sheet.exportAsync({format:'PNG'})),width:sheet.width}`);
  await mkdir(dirname(out), { recursive: true });
  const image = new Bun.Image(Buffer.from(png, "base64"));
  if (ids.length > 3)
    image.resize(Math.min(Math.round((width * 3) / 5), 2400));
  await image.png().write(out);
  console.log(out);
}

async function exportPng(...args: string[]) {
  const at = args.indexOf("--out");
  const dir = at < 0 ? join(tmpdir(), "vida-png") : (args[at + 1] ?? "");
  const pages = at < 0 ? args : args.toSpliced(at, 2);
  if (pages.some((p) => p.startsWith("--")))
    throw new Error("export [сторінки…] [--out ТЕКА]");
  const images = await evaluate<[string, string][]>(`
${PNG64}
const want=${JSON.stringify(pages)}, out=[]
for(const p of figma.root.children){
  const num=p.name.split(' ')[0]
  if(!/^\\d\\d$/.test(num) || num==='00' || (want.length && !want.includes(num))) continue
  for(const f of p.findAll(n=>n.type==='FRAME'&&/^[A-Z]+-\\d+ /.test(n.name)))
    out.push([(p.name.includes('Темна')?'dark-':'')+f.name.split(' ')[0], b64(await f.exportAsync({format:'PNG'}))])
}
return out`);
  if (!images.length) throw new Error(`жодного екрана для сторінок ${pages.join()}`);
  await mkdir(dir, { recursive: true });
  for (const [name, data] of images)
    await Bun.write(join(dir, `${name}.png`), Buffer.from(data, "base64"));
  console.log(images.length, "PNG ->", dir);
}

// HTML-імпорт Bun переписав би сторінку, тому віддається файл як є
async function serve() {
  const dir = join(ROOT, "design/prototypes");
  Bun.serve({
    port: 8123,
    hostname: "127.0.0.1",
    fetch(req) {
      const path = new URL(req.url).pathname.slice(1) || "index.html";
      const full = join(dir, decodeURIComponent(path));
      if (!full.startsWith(dir + sep)) return new Response(null, { status: 404 });
      const file = Bun.file(full);
      // сторінка перечитується, коли міняється last-modified
      return new Response(file, {
        headers: { "last-modified": new Date(file.lastModified).toUTCString() },
      });
    },
    error: () => new Response(null, { status: 404 }),
  });
  console.log("http://localhost:8123/index.html");
}

const commands: Record<string, (...args: string[]) => Promise<void>> = {
  find, show, icons, run, route, check, shot, export: exportPng, serve,
};
const [name = "", ...rest] = process.argv.slice(2);
const command = commands[name];
if (command) await command(...rest);
else {
  console.log(HELP);
  process.exitCode = 1;
}
