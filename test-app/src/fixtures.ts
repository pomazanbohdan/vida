import demo from "../../spec/ui/fixtures/demo.yaml";
import type { Node } from "./types.ts";

type Lists = Record<string, Record<string, string>>;
export const lists = (demo as { lists: Lists }).lists;

export function fixture(path: string, source: unknown = demo): string {
  let value = source;
  for (const part of path.split(".")) {
    if (!value || typeof value !== "object" || !Object.hasOwn(value, part))
      throw new Error(`Немає даних ${path}`);
    value = (value as Record<string, unknown>)[part];
  }
  if (typeof value !== "string" || !value.trim())
    throw new Error(`Немає назви ${path}`);
  return value;
}

// Зберігаємо геометрію, дії й стабільні назви вузлів з макета.
export function bindList(
  screen: string,
  root: Node,
  scope: "layout" | "visible",
) {
  const bindings = lists[screen];
  if (!bindings || !Object.keys(bindings).length)
    throw new Error(`${screen}: відсутній список demo.yaml`);
  const seen = new Set<string>();
  const titles = new Map<Node, string>();
  function visit(n: Node, path?: string): Node {
    const own = Object.hasOwn(bindings, n.n) ? bindings[n.n] : undefined;
    if (own) {
      if (seen.has(n.n)) throw new Error(`${screen}: повтор вузла ${n.n}`);
      seen.add(n.n);
    }
    if (path && n.n === "Title" && n.t !== undefined) {
      const title = { ...n, t: fixture(path) };
      titles.set(n, path);
      return title;
    }
    return n.ch ? { ...n, ch: n.ch.map((c) => visit(c, own ?? path)) } : n;
  }
  const node = visit(root);
  const paths = Object.values(bindings);
  if (
    (scope === "layout" && seen.size !== paths.length) ||
    titles.size !== seen.size ||
    new Set(titles.values()).size !== seen.size
  )
    throw new Error(`${screen}: перевірте прив’язки рядків у demo.yaml`);
  return { node, titles };
}

export function searchRows(
  root: Node,
  bindings: Record<string, string>,
  query: string,
) {
  const rows: Node[] = [];
  const term = query.trim().toLocaleLowerCase("uk");
  function visit(n: Node) {
    const path = bindings[n.n];
    if (path) {
      if (fixture(path).toLocaleLowerCase("uk").includes(term)) rows.push(n);
    } else n.ch?.forEach(visit);
  }
  visit(root);
  return rows;
}
