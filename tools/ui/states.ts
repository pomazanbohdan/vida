import type { IrNode } from "./ir.ts";

import { scenarios } from "../../test-app/src/scenarios.ts";
import { patterns, type Fact, type Pattern } from "./state-rules.ts";

type Screen = { screen: string; root: IrNode; states: string[] };

const help = new Set([
  "MSG-53",
  "NOTE-53",
  "FILE-13",
  "APR-07",
  "INF-36",
  "SPC-78",
  "TASK-91",
]);
const offline: Pattern = ["connection", "network", "offline", "status.offline"];

function inspect({ screen, root }: Screen, rules: Pattern[]) {
  const keys = new Map<string, string[]>();
  function visit(node: IrNode) {
    if (node.text) {
      const key = "key" in node.text ? node.text.key : "raw:" + node.text.raw;
      const ids = keys.get(key) ?? [];
      ids.push(node.id);
      keys.set(key, ids);
    }
    node.children?.forEach(visit);
  }
  visit(root);
  const facts: Fact[] = [];
  for (const [layer, resource, value, ...evidence] of rules) {
    if (!evidence.every((k) => keys.has(k))) continue;
    if (
      facts.some(
        (f) =>
          f.layer === layer && f.resource === resource && f.value === value,
      )
    )
      continue;
    facts.push({
      layer,
      resource,
      value,
      evidence,
      nodes: evidence.flatMap((k) => keys.get(k) ?? []),
    });
  }
  return { screen, facts };
}

type Group = {
  signature: string;
  source: Screen[];
  rows: ReturnType<typeof inspect>[];
};
export type StateCache = Map<string, Group>;

// Один кеш належить одному незмінному знімку IR. Зв'язки між розділами зводимо щоразу.
export function screenStates(
  ir: Screen[],
  cache: StateCache = new Map(),
  changed: string[] = [],
) {
  const parents = new Map<string, string[]>();
  for (const s of ir)
    for (const id of s.states) {
      const ids = parents.get(id) ?? [];
      ids.push(s.screen);
      parents.set(id, ids);
    }
  const rows = [];
  for (const [section, group] of Object.entries(
    Object.groupBy(ir, (s) => s.screen.split("-")[0]),
  )) {
    if (!group) continue;
    const rules = patterns[section] ?? [];
    const signature = JSON.stringify(rules);
    let stored = cache.get(section);
    if (
      stored?.signature !== signature ||
      stored.source.length !== group.length ||
      group.some((s, i) => stored?.source[i] !== s)
    ) {
      changed.push(section);
      stored = {
        signature,
        source: group,
        rows: group.map((s) => {
          if (help.has(s.screen)) return { screen: s.screen, facts: [] };
          return inspect(s, [offline, ...rules]);
        }),
      };
      cache.set(section, stored);
    }
    rows.push(...stored.rows);
  }
  const matches = rows
    .filter((r) => r.facts.length)
    .map((r) => ({ ...r, variantOf: parents.get(r.screen) ?? [] }));
  const reference = ir.filter((s) => help.has(s.screen)).map((s) => s.screen);
  const scanned = new Set(ir.map((s) => s.screen));
  const review = scenarios.flatMap(({ layer, resource, value, anchors }) => {
    const missing = anchors.filter(
      (id) =>
        scanned.has(id) &&
        !matches.some(
          (m) =>
            (m.screen === id || m.variantOf.includes(id)) &&
            m.facts.some(
              (f) =>
                f.layer === layer &&
                f.resource === resource &&
                f.value === value,
            ),
        ),
    );
    return missing.length ? [{ layer, resource, value, anchors: missing }] : [];
  });
  return {
    scanned: scanned.size,
    matches,
    reference,
    review,
    dynamic: scenarios.flatMap((s) =>
      s.anchors
        .filter((id) => scanned.has(id))
        .map((screen) => ({ screen, value: s.value })),
    ),
    unclassifiedVariants: rows
      .filter(
        (r) => !r.facts.length && !help.has(r.screen) && parents.has(r.screen),
      )
      .map((r) => r.screen),
    unclassified: rows
      .filter(
        (r) => !r.facts.length && !help.has(r.screen) && !parents.has(r.screen),
      )
      .map((r) => r.screen),
  };
}
