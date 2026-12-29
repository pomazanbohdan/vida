import type { Node, Screen } from "../../test-app/src/types.ts";

type Rules = {
  kinds: Record<string, unknown>;
  rules: Record<string, string[]>;
  scope: { types: string[]; screens: string[] }[];
  standalone?: { reason: string; screens: string[] }[];
  exceptions: Record<string, unknown>;
};
type Binding = {
  anchors: readonly string[];
  value: string;
  resource: string;
  attachment?: boolean;
  create?: readonly [string, string];
};

// Ознаки допомагають знайти наступні екрани для розбору, але не є вимогами.
function hints(root: Node) {
  const kinds = new Set<string>();
  let rows = 0;
  function visit(n: Node) {
    if (n.l?.k === "field" || n.l?.k === "area") kinds.add("поле");
    if (n.l?.k === "row" || n.l?.k === "card") rows++;
    n.ch?.forEach(visit);
  }
  visit(root);
  if (rows >= 2) kinds.add("кілька рядків");
  return [...kinds];
}

export function measure(
  all: Screen[],
  spec: Rules,
  bindings: readonly Binding[],
) {
  const known = new Set(all.map((s) => s.id));
  if (known.size !== all.length) throw Error("Повтор екрана у макетах");
  if (Object.keys(spec.exceptions).length)
    throw Error("Визначте вплив винятків states.yaml на покриття");
  const types = new Map<string, Set<string>>();
  for (const group of spec.scope) {
    if (!group.types.length || !group.screens.length)
      throw Error("Порожня група states.yaml");
    for (const type of group.types) {
      if (!Object.hasOwn(spec.rules, type) || !spec.rules[type]?.length)
        throw Error("Невідоме правило " + type);
      for (const value of spec.rules[type])
        if (!Object.hasOwn(spec.kinds, value))
          throw Error("Невідомий стан " + value);
      for (const id of group.screens) {
        if (!known.has(id)) throw Error("Невідомий екран " + id);
        const current = types.get(id) ?? new Set<string>();
        if (current.has(type)) throw Error("Повтор типу " + id + " " + type);
        current.add(type);
        types.set(id, current);
      }
    }
  }
  const actual = new Map<string, Map<string, Binding>>();
  let registered = 0;
  for (const s of bindings)
    for (const id of s.anchors) {
      if (!known.has(id)) throw Error("Невідомий екран сценарію " + id);
      const row = actual.get(id) ?? new Map<string, Binding>();
      if (row.has(s.value))
        throw Error("Повтор сценарію " + id + " " + s.value);
      row.set(s.value, s);
      actual.set(id, row);
      registered++;
    }
  const standalone = new Map<string, string>();
  for (const group of spec.standalone ?? []) {
    if (!group.reason.trim() || !group.screens.length)
      throw Error("Порожня група standalone");
    for (const id of group.screens) {
      if (!known.has(id) || types.has(id) || standalone.has(id))
        throw Error("Невідомий або повторний екран standalone " + id);
      standalone.set(id, group.reason);
    }
  }
  const separate = [];
  const unclassified = [];
  const rows = [];
  const byState: Record<
    string,
    { required: number; covered: number; missing: string[] }
  > = {};
  for (const screen of all) {
    const id = screen.id;
    const rules = types.get(id);
    const modes = actual.get(id);
    const available = [...(modes?.keys() ?? [])];
    const reason = standalone.get(id);
    if (reason) {
      separate.push({ id, title: screen.name, reason, available });
      continue;
    }
    if (!rules) {
      unclassified.push({
        id,
        title: screen.name,
        hints: hints(screen),
        available,
      });
      continue;
    }
    const required = new Set([...rules].flatMap((t) => spec.rules[t] ?? []));
    const missing: string[] = [];
    const incomplete: Record<string, string> = {};
    const covered: Record<string, string> = {};
    for (const value of required) {
      const count = (byState[value] ??= {
        required: 0,
        covered: 0,
        missing: [],
      });
      count.required++;
      // Помилка збереження є помилкою форми. Заблоковане вкладення не закриває весь ресурс.
      const match =
        (rules.has("detail") && value === "no-access"
          ? modes?.get("resource-denied")
          : undefined) ??
        modes?.get(value) ??
        (rules.has("form") && value === "error"
          ? modes?.get("save-error")
          : undefined);
      if (match?.attachment) incomplete[value] = "Заблоковано лише вкладення";
      if (
        match &&
        value === "empty" &&
        (!match.create?.[1].trim() || !known.has(match.create[0]))
      )
        incomplete[value] = "Немає дії створення";
      if (match && !incomplete[value]) {
        covered[value] = match.value;
        count.covered++;
      } else {
        missing.push(value);
        count.missing.push(id);
      }
    }
    rows.push({
      id,
      title: screen.name,
      types: [...rules],
      available,
      covered,
      incomplete,
      missing,
    });
  }
  const required = Object.values(byState).reduce(
    (sum, s) => sum + s.required,
    0,
  );
  const covered = Object.values(byState).reduce((sum, s) => sum + s.covered, 0);
  const summary = {
    screens: all.length,
    classified: rows.length + separate.length,
    applicable: rows.length,
    standalone: separate.length,
    unclassified: unclassified.length,
    complete: rows.filter((r) => !r.missing.length).length,
    required,
    covered,
    remaining: required - covered,
    incomplete: rows.reduce(
      (sum, r) => sum + Object.keys(r.incomplete).length,
      0,
    ),
    percent: required ? Math.round((covered * 1000) / required) / 10 : null,
    registered,
    withScenarios: actual.size,
  };
  return { summary, byState, rows, unclassified, separate };
}
