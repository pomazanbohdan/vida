// Перехід у чужий простір і редагування без прав. Правила — spec/access.yaml.
import { join } from "node:path";
import { ROOT, prototype, type ProtoScreen } from "./lib.ts";

export interface Access {
  /** простір видно з тексту шапки: назва → регулярний вираз */
  spaces: Record<string, string>;
  /** дозволені переходи між просторами: "звідки>куди" (glob) → чому */
  switches: Record<string, string>;
  readonly: Record<string, { screens: string[]; may: string[] }>;
  /** відомі дефекти: "звідки>куди" (glob) → що не так. Запис без жодного збігу — помилка. */
  debt: Record<string, string>;
}

interface Node {
  t?: string;
  r: number[];
  ch?: Node[];
}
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
  for (const [from, screen] of Object.entries(screens)) {
    const targets = [...screen.links.map((l) => l.to), ...screen.states]
      .filter((t) => t !== "back" && t !== "toggle" && t !== "msg");
    for (const to of targets) {
      // done:Текст>ID, undo:…, confirm:…|Текст>ID ведуть на ID
      const target = /[>|]([A-Z]{3,4}-\d\d)$/.exec(to)?.[1] ?? to;
      const edge = `${from}>${target}`;
      const [a, b] = [space[from], space[target]];
      if (a && b && a !== b && !switches(edge))
        report(edge, `чужий простір: ${a} → ${b}`);
      for (const [name, zone] of zones) {
        const allowed = matcher(zone.may);
        if (zone.screens.includes(from) && !zone.screens.includes(target) && !allowed(to) && !allowed(target))
          report(edge, `лише читання (${name}), а веде далі`);
      }
    }
  }
  for (const known of Object.keys(access.debt))
    if (!paid.has(known)) out.add(`${known}: дефекту вже немає, прибрати з debt`);
  return [...out];
}

export async function access(): Promise<string[]> {
  const spec = Bun.YAML.parse(
    await Bun.file(join(ROOT, "spec/access.yaml")).text(),
  ) as Access;
  const space: Record<string, string> = {};
  const dir = join(ROOT, "test-app/src/generated/screens");
  for await (const file of new Bun.Glob("*.json").scan(dir)) {
    const data = (await Bun.file(join(dir, file)).json()) as object;
    for (const s of Object.values(data) as (Node & { id: string })[])
      space[s.id] = spaceOf(s, spec.spaces);
  }
  return check(spec, await prototype(), space);
}

if (import.meta.main) console.log((await access()).join("\n"));
