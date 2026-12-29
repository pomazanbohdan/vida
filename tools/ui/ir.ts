// Макет і переходи → проміжний опис UI (build/ui/ir.json) з перевіркою. Запуск: bun run ui:ir
import { deepStrictEqual } from "node:assert";
import { join } from "node:path";
import { ROOT } from "../lib.ts";
import { bindList, lists } from "../../test-app/src/fixtures.ts";
import { scenarios, searchPages } from "../../test-app/src/scenarios.ts";
import type { Link, Node, Screen } from "../../test-app/src/types.ts";

export type Action =
  | { type: "navigate" | "sheet"; to: string }
  | { type: "back" | "message-gestures" | "row-menu" | "toggle" | "none" }
  | { type: "toast" | "theme" | "palette" | "create-menu"; value: string }
  | { type: "done" | "undo"; text: string; to?: string }
  | { type: "set"; flag: string; value: boolean }
  | { type: "confirm"; title: string; button: string; then: Action };

export interface IrNode {
  binding?: string;
  /** стабільний: шлях назв у межах екрана */
  id: string;
  kit: string;
  variant?: string;
  state?: string;
  text?: { key: string; args?: Record<string, string> } | { raw: string };
  icon?: string;
  action?: Action;
  /** звідки натиск і що саме ним передано: вид зони, підпис дії, значення, номер перемикача */
  source?: { kind: string; arg?: string; value?: string; toggle?: number };
  /** перемикач, прапорець чи радіо та його початковий стан */
  role?: string;
  checked?: boolean;
  /** [x, y, ширина, висота] там, де розкладка не задає місце сама */
  rect?: number[];
  label?: string;
  style?: Record<string, unknown>;
  children?: IrNode[];
}

export interface Registry {
  fig: Record<string, { kit: string; variant?: string; state?: string }>;
  /** кадри з довільним вмістом, які розпізнаються за назвою вузла */
  frames?: Registry["fig"];
}

export function action(to: string, sheets: Set<string>, known: Set<string>): Action {
  if (/^[A-Z]{3,4}-\d{2,3}$/.test(to)) {
    if (!known.has(to)) throw new Error(`немає екрана ${to}`);
    return { type: sheets.has(to) ? "sheet" : "navigate", to };
  }
  if (to === "back" || to === "toggle" || to === "more") return { type: to === "more" ? "row-menu" : to };
  if (to === "msg") return { type: "message-gestures" };
  if (to === "") return { type: "none" };
  const [, kind, value] = /^([a-z]+):(.*)$/s.exec(to) ?? [];
  if (value === undefined) throw new Error(`невідома дія «${to}»`);
  switch (kind) {
    case "toast":
    case "theme":
    case "palette":
      return { type: kind, value };
    case "sheet":
      return { type: "create-menu", value };
    case "set":
    case "mark":
    case "unmark":
      return { type: "set", flag: value, value: kind !== "unmark" };
    case "done":
    case "undo": {
      const [text, target] = value.split(">");
      if (target && !known.has(target)) throw new Error(`немає екрана ${target}`);
      return { type: kind, text: text ?? "", ...(target ? { to: target } : {}) };
    }
    case "confirm": {
      const [title, button, ...rest] = value.split("|");
      return { type: "confirm", title: title ?? "", button: button ?? "", then: action(rest.join("|"), sheets, known) };
    }
    default:
      throw new Error(`невідома дія «${to}»`);
  }
}

const STYLE = ["sh", "sv", "d", "g", "p", "jc", "ai", "abs", "o", "bg", "c", "bd", "rad", "round", "fs", "fw", "ta"] as const;

export const origin = (l: Link) => ({
  kind: l.k,
  ...(l.a === undefined ? {} : { arg: l.a }),
  ...(l.v === undefined ? {} : { value: l.v }),
  ...(l.t === undefined ? {} : { toggle: l.t }),
});

export type Message = { key: string; args?: Record<string, string> };

const MONTHS = ["січ", "лют", "бер", "квіт", "трав", "черв", "лип", "серп", "вер", "жовт", "лист", "груд"];
const DAY_MONTH = "(?:січня|лютого|березня|квітня|травня|червня|липня|серпня|вересня|жовтня|листопада|грудня|СІЧНЯ|ЛЮТОГО|БЕРЕЗНЯ|КВІТНЯ|ТРАВНЯ|ЧЕРВНЯ|ЛИПНЯ|СЕРПНЯ|ВЕРЕСНЯ|ЖОВТНЯ|ЛИСТОПАДА|ГРУДНЯ|черв\\.)";
const MONTH_YEAR = "(?:Січень|Лютий|Березень|Квітень|Травень|Червень|Липень|Серпень|Вересень|Жовтень|Листопад|Грудень|ЧЕРВЕНЬ)(?: \\d{4})?";
const NUMBER = "(\\d+(?: \\d{3})*)";
const COUNTS = ["n", "total", "used", "posts", "topics", "views", "joined", "mine", "conflicts", "notes", "guests", "done", "parts", "pending", "expired", "prev", "num", "count", "h", "m", "yh", "ym", "day", "gb", "mb", "relays", "more"];
const ARG: Record<string, string> = {
  ...Object.fromEntries(COUNTS.map((name) => [name, NUMBER])),
  text: "(.+?)",
  size: "(\\d+(?:,\\d+)?)",
  version: "(\\d+(?:\\.\\d+)+)",
  time: "(\\d{1,2}:\\d\\d(?::\\d\\d)?)",
  until: "(\\d{1,2}:\\d\\d)",
  file: "([^\\s«»]+\\.[a-z0-9]{2,4})",
  date: `((?:(?:СБ|сб), )?\\d{1,2}(?:–\\d{1,2})? ${DAY_MONTH}(?: \\d{4})?)`,
  month: `(${MONTH_YEAR})`,
};

/** Дата макета → ISO 8601, щоб застосунок форматував її мовою людини: «3–5 червня» → «--06-03/--06-05». */
export function isoDate(text: string): string {
  const t = text.toLowerCase().replace(/^сб, /, "");
  const month = String(MONTHS.findIndex((name) => t.includes(name)) + 1).padStart(2, "0");
  const year = /\d{4}/.exec(t)?.[0];
  const days = /^(\d{1,2})(?:–(\d{1,2}))? /.exec(t);
  if (!days) return `${year ?? "-"}-${month}`;
  const one = (day: string) => `${year ?? "-"}-${month}-${day.padStart(2, "0")}`;
  return [days[1], days[2]].flatMap((d) => (d ? [one(d)] : [])).join("/");
}

/** Напис → ключ: точний рядок, інакше шаблон із {$аргументом} мови макета. */
export function lookup(messages: [key: string, text: string, screens?: string[]][]): (text: string, section?: string) => Message | undefined {
  const exact = new Map(messages.map(([k, t]) => [t, k]));
  // шаблон із {$text} чіпляє будь-який вміст, тож діє лише в названих розділах
  const scope = new Map(messages.map(([k, , s]) => [k, s ?? []]));
  // {$n} та інші кількості — число, {$size} — число з комою, {$time}/{$until} — час, {$date}/{$month} — дата макета,
  // {$file} — назва файлу з розширенням, {$text} — вміст людини; інші аргументи лише в лапках «…», інакше шаблон ловив би будь-що
  const patterns = messages
    // у множині кожен варіант — окремий шаблон
    .flatMap(([key, t]): [string, string][] => (t.startsWith(".") ? [...t.matchAll(/^(?:zero|one|two|few|many|\*) \{\{([\s\S]*?)\}\}$/gm)].map((m) => [key, m[1] ?? ""]) : [[key, t]]))
    .filter(([, t]) => t.includes("{$") && [...t.matchAll(/(«?)\{\$([\w-]+)\}/g)].every(([, quoted, name]) => quoted || (name ?? "") in ARG))
    .map(([key, t]) => {
      const names: string[] = [];
      const parts = t.split(/\{\$([\w-]+)\}/);
      const source = parts.map((part, i) => (i % 2 ? (names.push(part), ARG[part] ?? "([^«»]+)") : RegExp.escape(part))).join("");
      return { key, names, texts: names.filter((n) => n === "text").length, only: names.includes("text") ? scope.get(key) : undefined, re: new RegExp(`^${source}$`), fixed: parts.filter((_, i) => !(i % 2)).join("").length };
    })
    // спершу довший незмінний текст: «… · доставлено» точніший за «Ви: {$text}»
    .sort((a, b) => b.fixed - a.fixed || a.texts - b.texts);
  const dateOnly = new RegExp(`^${ARG.date}$`);
  return (text, section = "") => {
    const key = exact.get(text);
    if (key) return { key };
    for (const p of patterns) {
      if (p.only && !p.only.includes(section)) continue;
      const m = p.re.exec(text);
      // дата цілком — не вміст людини: для неї є {$date}
      if (m && !p.names.some((n, i) => n === "text" && dateOnly.test(m[i + 1] ?? ""))) return { key: p.key, args: Object.fromEntries(p.names.map((n, i) => [n, n === "date" || n === "month" ? isoDate(m[i + 1] ?? "") : (m[i + 1] ?? "")])) };
    }
    return undefined;
  };
}

/** Написи без ключа в закритих розділах: переклад там пропущено. */
export function missing(screens: { screen: string; root: IrNode }[], done: string[], data: Set<string>): string[] {
  const out: string[] = [];
  for (const { screen, root } of screens) {
    if (!done.includes(screen) && !done.includes(screen.split("-")[0] ?? "")) continue;
    const visit = (n: IrNode) => {
      // знаки без літер перекладати нічого
      if (n.text && "raw" in n.text && /\p{L}/u.test(n.text.raw) && !data.has(n.text.raw)) out.push(`${screen}: «${n.text.raw}»`);
      n.children?.forEach(visit);
    };
    visit(root);
  }
  return out;
}

export function screenIr(
  screen: Screen,
  registry: Registry,
  sheets: Set<string>,
  known: Set<string>,
  key: (text: string, section?: string) => Message | undefined = () => undefined,
): IrNode {
  const fields = lists[screen.id] ? bindList(screen.id, screen, "layout").fields : undefined;
  const visit = (n: Node, id: string, parent?: Node): IrNode => {
    const entry = n.set ? registry.fig[n.set] : registry.frames?.[n.n];
    if (n.set && !entry) throw new Error(`${screen.id}: компонент «${n.set}» не описаний у spec/ui/components.yaml`);
    const style = Object.fromEntries(STYLE.filter((k) => n[k] !== undefined).map((k) => [k, n[k]]));
    const out: IrNode = {
      id,
      kit: entry?.kit ?? (n.i ? "icon" : n.t === undefined ? "box" : "text"),
      ...(entry?.variant ? { variant: entry.variant } : {}),
      ...(entry?.state ? { state: entry.state } : {}),
      ...(n.i ? { icon: n.i } : {}),
      ...(n.label ? { label: n.label } : {}),
      ...(n.role ? { role: n.role, checked: n.checked ?? false } : {}),
      ...(n.abs || (parent && !parent.d) ? { rect: n.r } : {}),
      ...(Object.keys(style).length ? { style } : {}),
    };
    if (n.t !== undefined) {
      const binding = fields?.get(n);
      if (binding) out.binding = binding;
      const found = key(n.t, screen.id.split("-")[0]);
      out.text = found ?? { raw: n.t };
    }
    if (n.l) {
      out.action = action(n.l.to, sheets, known);
      out.source = origin(n.l);
    }
    if (n.ch) {
      // однакові назви сусідів розрізняє номер
      const seen = new Map<string, number>();
      out.children = n.ch.map((c) => {
        const name = c.t === undefined ? c.n : "text";
        const at = seen.get(name) ?? 0;
        seen.set(name, at + 1);
        return visit(c, `${id}/${name}${at ? `[${at}]` : ""}`, n);
      });
    }
    return out;
  };
  return visit(screen, screen.id);
}

export interface Scale {
  size: number[];
  space: number[];
  radius: number[];
}

/** Значення макета, яких немає в шкалі: «властивість значення × скільки». */
export function offscale(roots: IrNode[], scale: Scale): string[] {
  const found = new Map<string, number>();
  const miss = (name: string, value: unknown, allowed: number[]) => {
    if (typeof value === "number" && !allowed.includes(value)) found.set(`${name} ${value}`, (found.get(`${name} ${value}`) ?? 0) + 1);
  };
  const visit = (n: IrNode) => {
    miss("fs", n.style?.fs, scale.size);
    miss("g", n.style?.g, scale.space);
    miss("rad", (n.style?.rad as number[] | undefined)?.[0], scale.radius);
    n.children?.forEach(visit);
  };
  roots.forEach(visit);
  return [...found].map(([k, c]) => `${k} × ${c}`);
}

export async function screens(): Promise<Screen[]> {
  const { load } = await import("../../test-app/src/generated/index.ts");
  const all: Screen[] = [];
  for (const l of Object.values(load))
    all.push(...Object.values(((await l()) as { default: Record<string, Screen> }).default));
  return all.sort((a, b) => a.id.localeCompare(b.id));
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log("bun run ui:ir [-q]\nПеревірити екрани, переклади та сценарії. Оновити IR, стани й звіт Blood у build/ui.\n-q, --quiet  Лише помилки.");
    process.exit(0);
  }
  const quiet = args.includes("--quiet") || args.includes("-q");
  if (args.length && (!quiet || args.length !== 1)) {
    console.error("bun run ui:ir --help");
    process.exit(2);
  }
  const yaml = async <T>(f: string) => Bun.YAML.parse(await Bun.file(join(ROOT, f)).text()) as T;
  const cwd = join(ROOT, "blood");
  // Start both Blood slots together. The scanner waits for the validated IR on stdin.
  const scanner = Bun.spawn(["blood", "run", "--slot", "ui-states", "--frozen", "vida.states.main", "--", "scan"], {
    cwd, stdin: "pipe", stdout: "pipe", stderr: "pipe",
  });
  const result = Promise.all([scanner.exited, new Response(scanner.stdout).text(), new Response(scanner.stderr).text()]);
  const [catalog, registry, nav, all, ids] = await Promise.all([
    Bun.$`blood run --slot ui-l10n --frozen vida.l10n.main -- --ui`.cwd(cwd).quiet().nothrow(),
    yaml<Registry>("spec/ui/components.yaml"),
    yaml<{ sheets: string[] }>("spec/nav.yaml"),
    screens(),
    yaml<{ issued: Record<string, number>; retired: string[] }>("spec/screens.yaml"),
  ]);
  const known = new Set(all.map((s) => s.id));
  // Перехідний контракт для Blood. Чинний масив ir.json лишається еталоном.
  const active = Object.entries(ids.issued).flatMap(([prefix, n]) =>
    Array.from({ length: n }, (_, i) => prefix + "-" + String(i + 1).padStart(2, "0"))
  ).filter(id => !ids.retired.includes(id));
  if (known.size !== all.length || active.length !== known.size || active.some(id => !known.has(id)))
    throw new Error("Екрани IR не збігаються з активними ID spec/screens.yaml");
  for (const id of Object.keys(lists)) if (!known.has(id)) throw new Error(`demo.yaml: немає екрана ${id}`);
  for (const scenario of scenarios) for (const id of scenario.anchors) {
    if (!known.has(id)) throw new Error(`Сценарій ${scenario.value}: немає екрана ${id}`);
    if ("target" in scenario && !all.find(s => s.id === id)?.states.some(([key]) => key === scenario.target))
      throw new Error(`${id}: немає варіанта ${scenario.target}`);
    if ("create" in scenario && !known.has(scenario.create[0])) throw new Error(`${id}: немає цілі створення ${scenario.create[0]}`);
    if (scenario.value === "no-results" && !("target" in scenario) && !lists[id] && !searchPages.includes(id)) throw new Error(`Немає джерела пошуку ${id}`);
  }
  const sheets = new Set(nav.sheets);
  // текст інтерфейсу отримує ключ за точним рядком мови макета
  if (catalog.exitCode) {
    console.error((catalog.stderr.toString() || catalog.text()).trimEnd());
    process.exit(catalog.exitCode);
  }
  const { entries, done, literals, screens: samples } = catalog.json() as {
    entries: { key: string; text: string; screens: string[] }[];
    done: string[]; literals: string[]; screens: string[];
  };
  const find = lookup(entries.map(m => [m.key, m.text, m.screens]));
  let keyed = 0;
  let raw = 0;
  const key = (text: string, section?: string) => {
    const k = find(text, section);
    if (k) keyed++;
    else raw++;
    return k;
  };
  const ir = all.map((s) => ({
    screen: s.id,
    title: s.name.slice(s.id.length + 1),
    overlay: sheets.has(s.id) ? "sheet" : undefined,
    root: screenIr(s, registry, sheets, known, key),
    hotspots: s.hot.map((h) => ({ rect: h.r, action: action(h.to, sheets, known), source: origin(h) })),
    // різновиди того самого екрана та висота тла аркуша, дотик по якому його закриває
    states: s.states.map(([id]) => id),
    backdrop: s.backdrop,
  }));
  const lost = missing(ir.filter((s) => !samples.includes(s.screen)), done, new Set(literals));
  if (lost.length) {
    console.log(`написи без ключа в закритих розділах:\n${lost.join("\n")}`);
    process.exit(1);
  }
  const input = JSON.stringify(ir);
  try {
    await scanner.stdin.write(input);
    await scanner.stdin.end();
  } catch (err) {
    if (scanner.exitCode === null) scanner.kill();
    const [code, , message] = await result;
    if (code && message.trim()) {
      console.error(message.trimEnd());
      process.exit(code > 0 ? code : 1);
    }
    throw err;
  }
  const [exit, progress, diagnostic] = await result;
  if (exit) {
    console.error((diagnostic || progress).trimEnd());
    process.exit(exit);
  }
  type Row = { id: string; missing: string[] };
  const { summary, rows, unclassified, separate, byState } = await Bun.file(join(ROOT, "build/ui/progress.json")).json() as {
    summary: { registered: number; remaining: number; covered: number; required: number };
    rows: Row[]; unclassified: { id: string }[]; separate: { id: string }[];
    byState: Record<string, { missing: string[] }>;
  };
  deepStrictEqual([...rows, ...unclassified, ...separate].map(r => r.id).sort(), [...known].sort());
  deepStrictEqual(summary.registered, scenarios.reduce((n, s) => n + s.anchors.length, 0));
  const pairs = rows.flatMap(r => r.missing.map(state => [r.id, state]));
  deepStrictEqual(pairs.sort(), Object.entries(byState).flatMap(([state, r]) => r.missing.map(id => [id, state])).sort());
  deepStrictEqual(summary.remaining, pairs.length);
  deepStrictEqual(summary.required, summary.remaining + summary.covered);
  if (!quiet) console.log(progress.trimEnd());
  const kits = ["box", "text", "icon", ...Object.values(registry.fig).map(c => c.kit),
    ...Object.values(registry.frames ?? {}).map(c => c.kit)];
  const messages = Object.fromEntries(entries.map(m => [m.key, m.text]));
  await Bun.write(join(ROOT, "build/ui/vida-v1.json"), JSON.stringify({
    version: 1, active, kits: [...new Set(kits)].sort(), messages, screens: ir,
  }));
  const tokens = await yaml<Scale>("spec/ui/tokens.yaml");
  const off = offscale(ir.map((s) => s.root), tokens);
  if (!quiet && off.length) console.log(`поза шкалою токенів: ${off.join(", ")}`);
  if (!quiet) console.log(`IR: екранів ${ir.length} → build/ui/ir.json; текстів із ключем ${keyed}, без ключа ${raw}`);
}
