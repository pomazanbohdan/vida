// Перехід у чужий простір і редагування без прав. Правила — spec/access.yaml.
import { join } from "node:path";
import { ROOT, prototype, type ProtoScreen } from "./lib.ts";
import { home, messageMoves, scheduleTo } from "../test-app/src/moves.ts";

export interface Access {
  /** простір видно з тексту шапки: назва → регулярний вираз */
  spaces: Record<string, string>;
  /** екрани, простір яких із шапки не видно: назва → ID */
  owns: Record<string, string[]>;
  /** дозволені переходи між просторами: "звідки>куди" (glob) → чому */
  switches: Record<string, string>;
  /** спільні для всіх просторів екрани: ланцюжок на них обривається */
  shared: string[];
  /** screens — усе, що видно в зоні; may — явні виходи з неї */
  readonly: Record<string, { screens: string[]; may: string[] }>;
  /** відомі дефекти: "звідки>куди" (glob) → що не так. Запис без жодного збігу — помилка. */
  debt: Record<string, string>;
}

interface Node {
  t?: string;
  r: number[];
  ch?: Node[];
}
/** Скільки екранів без простору проходимо: аркуш чи меню та крок за ним. */
const DEPTH = 99;
/** Шапка: тексти вище цієї межі. */
const HEADER = 140;

export function spaceOf(screen: Node, spaces: Access["spaces"]): string {
  const found = new Set<string>();
  const walk = (n: Node) => {
    if (n.t && (n.r[1] ?? 0) < HEADER)
      for (const [name, re] of Object.entries(spaces))
        if (new RegExp(re, "u").test(n.t)) found.add(name);
    n.ch?.forEach(walk);
  };
  walk(screen);
  // дві назви в шапці — це вибір простору, а не сам простір
  return found.size === 1 ? [...found][0]! : "";
}

export function check(
  access: Access,
  screens: Record<string, Pick<ProtoScreen, "links" | "states">>,
  space: Record<string, string>,
): string[] {
  const matcher = (patterns: string[]) => {
    const globs = patterns.map((p) => [p, new Bun.Glob(p)] as const);
    return (edge: string) => globs.find(([, g]) => g.match(edge))?.[0];
  };
  const switches = matcher(Object.keys(access.switches));
  const debt = matcher(Object.keys(access.debt));
  const paid = new Set<string>();
  const out = new Set<string>();
  const report = (edge: string, text: string) => {
    const known = debt(edge);
    if (known) paid.add(known);
    else out.add(`${edge} ${text}`);
  };
  const zones = Object.entries(access.readonly);
  for (const [name, zone] of zones)
    for (const id of zone.screens)
      if (!screens[id]) out.add(`${name}: немає екрана ${id}`);
  const next = (id: string) =>
    [...(screens[id]?.links.map((l) => l.to) ?? []), ...(screens[id]?.states ?? [])]
      .filter((t) => t !== "back" && t !== "toggle" && t !== "msg")
      // done:Текст>ID, undo:…, confirm:…|Текст>ID ведуть на ID
      .map((to) => ({ to, target: /[>|]([A-Z]{3,4}-\d{2,3})$/.exec(to)?.[1] ?? to }));
  const entered = new Set<string>();
  for (const from of Object.keys(screens)) {
    for (const { to, target } of next(from))
      for (const [name, zone] of zones) {
        const allowed = matcher(zone.may);
        if (zone.screens.includes(from) && !zone.screens.includes(target) && !allowed(to) && !allowed(target))
          report(`${from}>${target}`, `лише читання (${name}), а веде далі`);
      }
    const a = space[from];
    if (!a) continue;
    // через екрани без простору в шапці йдемо далі, доки не впізнаємо простір
    const seen = new Set([from]);
    const todo = [[from]];
    for (let path = todo.shift(); path; path = todo.shift()) {
      const at = path.at(-1)!;
      for (const { target } of next(at)) {
        if (switches(`${at}>${target}`) || home(path, target) !== target || seen.has(target)) continue;
        seen.add(target);
        const b = space[target];
        if (b && b !== a) {
          // один вхід у чужий простір описуємо один раз
          const last = `${at}>${target}`;
          if (!entered.has(`${a} ${last}`)) report([...path, target].join(">"), `чужий простір: ${a} → ${b}`);
          entered.add(`${a} ${last}`);
        }
        else if (!b && screens[target] && !access.shared.includes(target) && path.length < DEPTH) todo.push([...path, target]);
      }
    }
  }
  for (const known of Object.keys(access.debt))
    if (!paid.has(known)) out.add(`${known}: дефекту вже немає, прибрати з debt`);
  return [...out];
}

/** Жести й поле повідомлення з коду демо як звичайні переходи. */
function gestures(screen: Node & { id: string }): string[] {
  const out: string[] = [];
  const walk = (n: Node & { l?: { k: string } }) => {
    if (n.l?.k === "msg") {
      const moves = messageMoves(screen.id, (n.r[0] ?? 0) > 60);
      if (moves) out.push(moves.reply, moves.hold);
    }
    if (n.l?.k === "input") out.push(scheduleTo(screen.id));
    n.ch?.forEach(walk);
  };
  walk(screen);
  return out;
}

export async function access(): Promise<string[]> {
  const spec = Bun.YAML.parse(
    await Bun.file(join(ROOT, "spec/access.yaml")).text(),
  ) as Access;
  const space: Record<string, string> = {};
  const screens = await prototype();
  const owner = Object.entries(spec.owns).flatMap(([name, ids]) => ids.map((id) => [id, name] as const));
  const dir = join(ROOT, "test-app/src/generated/screens");
  for await (const file of new Bun.Glob("*.json").scan(dir)) {
    const data = (await Bun.file(join(dir, file)).json()) as object;
    for (const s of Object.values(data) as (Node & { id: string })[])
      {
        space[s.id] = spaceOf(s, spec.spaces);
        const own = screens[s.id];
        if (own) own.links.push(...gestures(s).map((to) => ({ to, k: "code", r: [] })));
      }
  }
  for (const [id, name] of owner) space[id] = name;
  return check(spec, screens, space);
}

if (import.meta.main) console.log((await access()).join("\n"));
