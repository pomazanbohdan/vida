import demo from "../../spec/ui/fixtures/demo.yaml";
import { DATA } from "./tasks.ts";
import type { Node } from "./types.ts";

type Lists = Record<string, Record<string, string>>;
export const lists = (demo as { lists: Lists }).lists;

const sourceData = {
  ...(demo as object),
  tasks: Object.fromEntries(DATA.tasks.map((t) => [t.id, t])),
};
export function fixture(path: string, source: unknown = sourceData): string {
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

function detailPath(
  screen: string,
  path: string,
  field: string,
  parent?: string,
) {
  if (
    parent === "Meta" &&
    path.startsWith("chats.") &&
    path !== "chats.sofiia.title"
  )
    return path.replace(/title$/, "time");
  if (
    field === "Body" &&
    path.startsWith("notes.") &&
    path !== "notes.archive.title" &&
    path !== "notes.recipes.title"
  )
    return path.replace(/title$/, "body");
  if (
    field === "Time" &&
    path.startsWith("events.") &&
    path !== "events.birthday.title"
  )
    return path.replace(/title$/, "time");
  if (
    field === "Коли · список" &&
    path.startsWith("tasks.") &&
    !(screen === "TASK-24" && path === "tasks.print-call.title")
  )
    return path.replace(/title$/, "meta");
  if (field === "Subtitle" && screen === "CON-01") {
    if (path === "contacts.petro.name") return "contacts.petro.company";
    if (path === "contacts.council.name") return "contacts.council.department";
  }
  return undefined;
}

// Шукаємо лише в тексті видимих результатів. Назви шарів можуть містити застарілі дані.
export function searchContent(
  id: string,
  content: Node,
  query: string,
  offline: boolean,
) {
  const term = query.trim().toLocaleLowerCase("uk");
  const matches = (n: Node): boolean =>
    !!n.t?.toLocaleLowerCase("uk").includes(term) || !!n.ch?.some(matches);
  const children: Node[] = [];
  let count = 0;
  let heading: Node | undefined;
  for (const child of content.ch ?? []) {
    if (
      child.n === "Field" ||
      (id === "NAV-08" && child.n === "Row запрошення")
    )
      continue;
    if (child.t) {
      heading = child;
      continue;
    }
    if (child.n === "Group" || child.l?.k === "row") {
      const local =
        id !== "CON-06" || !offline || heading?.n === "ЧЕРЕЗ МОЇ КОНТАКТИ";
      const group = child.n === "Group";
      const rows = local
        ? (group ? (child.ch ?? []) : [child]).filter(
            (row) => row.l?.k === "row" && (!term || matches(row)),
          )
        : [];
      if (rows.length) {
        if (heading) children.push(heading);
        count += rows.length;
        children.push(group ? { ...child, ch: rows } : child);
      }
      heading = undefined;
    } else children.push(child);
  }
  return { node: { ...content, ch: children }, count };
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
  const fields = new Map<Node, string>();
  function visit(n: Node, path?: string, parent?: string): Node {
    if (n.task?.startsWith("new-")) return n;
    const own = Object.hasOwn(bindings, n.n) ? bindings[n.n] : undefined;
    if (own) {
      if (seen.has(n.n)) throw new Error(`${screen}: повтор вузла ${n.n}`);
      seen.add(n.n);
    }
    if (path && n.t !== undefined) {
      const title = n.n === "Title" || n.n === "Назва";
      const key = title ? path : detailPath(screen, path, n.n, parent);
      if (key) {
        if (title) titles.set(n, path);
        fields.set(n, key);
        return { ...n, t: fixture(key) };
      }
    }
    return n.ch ? { ...n, ch: n.ch.map((c) => visit(c, own ?? path, n.n)) } : n;
  }
  const node = visit(root);
  const paths = Object.values(bindings);
  if (
    (scope === "layout" && seen.size !== paths.length) ||
    titles.size !== seen.size ||
    new Set(titles.values()).size !== seen.size
  )
    throw new Error(`${screen}: перевірте прив’язки рядків у demo.yaml`);
  return { node, titles, fields };
}

export function searchRows(
  root: Node,
  bindings: Record<string, string>,
  query: string,
) {
  const rows: Node[] = [];
  const term = query.trim().toLocaleLowerCase("uk");
  function visit(n: Node) {
    if (n.task?.startsWith("new-")) {
      const title = n.ch
        ?.find((c) => c.n === "Text")
        ?.ch?.find((c) => c.n === "Назва")?.t;
      if (title?.toLocaleLowerCase("uk").includes(term)) rows.push(n);
      return;
    }
    const path = bindings[n.n];
    if (path) {
      if (fixture(path).toLocaleLowerCase("uk").includes(term)) rows.push(n);
    } else n.ch?.forEach(visit);
  }
  visit(root);
  return rows;
}
