// Збірка клікабельного прототипу з .fig і spec/nav.yaml: index.html та coverage/screens.md.
// Усе за один запуск openpencil (одне читання .fig).
import { join } from "node:path";
import { ROOT, evaluate } from "./lib.ts";

export interface Nav {
  global_nav: Record<string, string>;
  desktop_nav: Record<string, string>;
  global: Record<string, string>;
  sheets: string[];
  states: Record<string, string[]>;
  routes: Record<string, Record<string, string>>;
}
interface Hotspot {
  k: string;
  l: string;
  r: number[];
}
interface Toggle {
  l: string;
  r: [number, number, number, number];
  alt: string;
}
interface Dumped {
  id: string;
  name: string;
  page: string;
  w: number;
  h: number;
  hs: Hotspot[];
  tg: Toggle[];
  top?: number;
}
interface BuiltLink {
  r: number[];
  to: string;
  k: string;
  v?: string;
  a?: string;
  t?: number;
}

const DESIGN = join(ROOT, "design");
const PROTO = join(DESIGN, "prototypes");
export const navPath = join(ROOT, "spec/nav.yaml");

const tail = (c: string) =>
  /(?:[>|])([A-Z]{3,4}-\d{2,3})$/.exec(c)?.[1] ?? c;
const ACTIONS = ["toast:", "done:", "undo:", "confirm:"];
const TARGETS = ["theme:", "palette:", "set:", "mark:", "unmark:", "sheet:", ...ACTIONS];
const starts = (s: string, prefixes: string[]) =>
  prefixes.some((p) => s.startsWith(p));
const list = (xs: string[]) => `[${xs.map((x) => `'${x}'`).join(", ")}]`;

export async function build(audit = false): Promise<void> {
  const nav = Bun.YAML.parse(await Bun.file(navPath).text()) as Nav;
  // порядок важливий: мітки кольорів перед експортом
  const steps = ["dump-screens", "sentinel-colors", "export-svg"];
  let code = "";
  for (const [i, name] of steps.entries())
    code += `const r${i}=await (async()=>{\n${await Bun.file(join(PROTO, "tools", `${name}.js`)).text()}\n})()\n`;
  const result = await evaluate<{
    screens: Dumped[];
    tokens: [string, string][];
    svg: Record<string, string>;
  }>(`${code}return {screens:r0,tokens:r1,svg:r2}`);
  const palettes: unknown = await Bun.file(
    join(DESIGN, "system/palettes.json"),
  ).json();
  const tokens = result.tokens.map(
    ([name, hex]) => [name, new RegExp(`"${hex}"`, "gi")] as const,
  );
  const clean = (svg: string | undefined, who: string) => {
    if (svg === undefined) throw new Error(`немає SVG для ${who}`);
    let out = svg.slice(svg.indexOf("<svg"));
    for (const [name, re] of tokens)
      out = out.replace(re, () => `"var(--${name})"`);
    if (/"#01[0-9A-F]{2}03"/i.test(out))
      throw new Error(`unmapped color in ${who}`);
    return out;
  };

  const ids = new Set(result.screens.map((s) => s.id));
  const data: Record<
    string,
    {
      name: string;
      page: string;
      w: number;
      h: number;
      links: BuiltLink[];
      states: string[];
      svg: string;
      tg: (Omit<Toggle, "alt"> & { svg: string })[];
    }
  > = {};
  const used = new Set<string>();
  const idle = new Set<string>();
  for (const s of result.screens) {
    const sid = s.id;
    const svg = clean(result.svg[sid], sid);
    const links: BuiltLink[] = [];
    // повідомлення під посиланнями всередині нього
    const hotspots = s.hs.toSorted(
      (a, b) => Number(a.k !== "msg") - Number(b.k !== "msg"),
    );
    const desktop = sid.startsWith("WIN") || sid.startsWith("WEB-02");
    for (const { l, k, r } of hotspots) {
      if (["input", "field", "area", "md"].includes(k)) {
        links.push({ r, to: "", k, v: l });
        continue;
      }
      let t = nav.routes[sid]?.[l];
      if (t) used.add(`${sid}\t${l}`);
      if (k === "fab") t = `sheet:${l.slice(4)}`;
      if (k === "msg") t = "msg";
      if (k === "more") t = "more";
      if (!t && k === "nav") t = (desktop ? nav.desktop_nav : nav.global_nav)[l];
      if (!t && !(desktop && k === "icon")) t = nav.global[l];
      const found = k === "row" ? s.tg.findIndex((g) => g.l === l) : -1;
      if (found >= 0 && !t) t = "toggle";
      if (!t && !["msg", "icon", "seg", "nav"].includes(k))
        idle.add(`${sid}\t${k}\t${l}`);
      if (t && t !== sid)
        links.push({
          r,
          to: t,
          k,
          ...(starts(t, ACTIONS) ? { a: l } : {}),
          ...(found >= 0 ? { t: found } : {}),
        });
    }
    if (nav.sheets.includes(sid))
      links.unshift({
        r: [0, 0, 390, Math.round(s.top || 280)],
        to: "back",
      } as BuiltLink);
    data[sid] = {
      name: s.name,
      page: s.page,
      w: s.w,
      h: s.h,
      links,
      states: nav.states[sid] ?? [],
      svg,
      // префікс id: вбудовані SVG не мають ділити clipPath з основним екраном
      tg: s.tg.map(({ alt, ...g }, n) => ({
        ...g,
        svg: clean(result.svg[`alt ${alt}`], sid).replace(
          /(id="|url\(#|href="#)/g,
          (m) => `${m}t${n}-`,
        ),
      })),
    };
  }

  const bad: string[] = [];
  for (const [a, map] of Object.entries(nav.routes))
    for (const [b, c] of Object.entries(map)) {
      if (starts(c, ["done:", "undo:", "confirm:"]) && tail(c) !== c && !ids.has(tail(c)))
        bad.push(`${a} «${b}»: target ${c}`);
      if (
        (!ids.has(c) && c !== "back" && !starts(c, TARGETS)) ||
        !used.has(`${a}\t${b}`)
      )
        bad.push(`${a} «${b}»: ${c}`);
    }
  for (const [a, targets] of Object.entries(nav.states))
    for (const c of [a, ...targets])
      if (!ids.has(c)) bad.push(`${a} STATES: ${c}`);
  // накладка другого стану мусить збігатися з рядком за розміром
  for (const [sid, d] of Object.entries(data))
    for (const g of d.tg) {
      const size = /<svg[^>]*?width="([\d.]+)"[^>]*?height="([\d.]+)"/.exec(g.svg);
      const [w, h] = [Number(size?.[1]), Number(size?.[2])];
      if (!(Math.abs(w - g.r[2]) < 2 && Math.abs(h - g.r[3]) < 2))
        bad.push(`toggle overlay size differs on ${sid} ${g.l}: ${w}x${h} vs ${g.r.join()}`);
    }
  if (bad.length)
    throw new Error(
      `routes without a hotspot or with unknown target:\n${bad.join("\n")}`,
    );

  const seen = new Set<string>();
  const todo = ["ONB-01"];
  // цілі швидкого створення (меню «+») задані в template.html
  for (let i = todo.pop(); i !== undefined; i = todo.pop()) {
    if (seen.has(i)) continue;
    seen.add(i);
    const d = data[i];
    if (!d) throw new Error(`немає екрана ${i}`);
    todo.push(
      ...d.links.map((l) => tail(l.to)).filter((t) => ids.has(t)),
      ...d.states,
    );
  }

  const payload = `const PALETTES=${JSON.stringify(palettes)};\nconst SCREENS=${JSON.stringify(data)};`;
  let html = (await Bun.file(join(PROTO, "tools/template.html")).text()).replace(/\r\n/g, "\n");
  for await (const font of new Bun.Glob("*.woff2").scan(join(PROTO, "fonts"))) {
    const bytes = await Bun.file(join(PROTO, "fonts", font)).bytes();
    html = html.replaceAll(
      `url(fonts/${font})`,
      `url(data:font/woff2;base64,${bytes.toBase64()})`,
    );
  }
  const safe = payload.replaceAll("</", "<\\/");
  await Bun.write(
    join(PROTO, "index.html"),
    html.replaceAll("/*DATA*/", () => safe),
  );

  // coverage/screens.md: покажчик екранів; специфікації беруться з таблиць coverage.md
  const coverage = new Map<string, string[]>();
  let spec: string | undefined;
  const table = await Bun.file(join(DESIGN, "coverage/coverage.md")).text();
  for (const line of table.split(/\r?\n/)) {
    const m = /^## .*?`spec-vida-([a-z-]+)`/.exec(line);
    if (m) spec = m[1];
    else if (line.startsWith("## "))
      spec = line.includes("Підключення пристрою") ? "persona-recovery" : undefined;
    else if (spec && line.startsWith("|"))
      for (const [id] of line.matchAll(/[A-Z]{3,4}-\d{2,3}(?!\d)/g)) {
        const specs = coverage.get(id) ?? [];
        if (ids.has(id) && !specs.includes(spec))
          coverage.set(id, [...specs, spec]);
      }
  }
  const rows = [
    "# Покажчик екранів",
    "",
    "Генерує `bun run design check`; руками не правити. Екран у прототипі: `prototypes/index.html#<ID>`. Специфікації — `materials/specs/spec-vida-<назва>`.",
    "",
    "| ID | Назва | Сторінка `vida.fig` | Специфікації |",
    "|---|---|---|---|",
    ...Object.entries(data).map(
      ([i, d]) =>
        `| ${i} | ${d.name.includes(" ") ? d.name.slice(d.name.indexOf(" ") + 1) : d.name} | ${d.page} | ${coverage.get(i)?.join(", ") ?? "—"} |`,
    ),
  ];
  await Bun.write(join(DESIGN, "coverage/screens.md"), `${rows.join("\n")}\n`);

  const values = Object.values(data);
  console.log(
    "screens", values.length,
    "links", values.reduce((n, v) => n + v.links.length, 0),
    "reachable", seen.size,
  );
  console.log("unreachable", list([...ids].filter((i) => !seen.has(i)).sort()));
  console.log(
    "dead ends",
    list(
      Object.entries(data)
        .filter(([, v]) => !v.links.some((l) => l.to !== "toggle"))
        .map(([k]) => k)
        .sort(),
    ),
  );
  // --audit: елементи, схожі на натискні, але без переходу (інформаційні рядки теж сюди потрапляють)
  if (audit) console.log([...idle].sort().join("\n"));
}

if (import.meta.main) await build(process.argv.includes("--audit"));
