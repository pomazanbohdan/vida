// Домен «Задачі»: збережений у браузері стан і його накладання на намальовані екрани.
// Дані — spec/data/tasks.yaml, вигляд — згенерований макет (не змінюється, лише копіюється).
import data from "../../spec/data/tasks.yaml";
import type { Node, Screen } from "./types.ts";

export interface Seed {
  id: string;
  title: string;
  meta: string;
  done?: boolean;
}
export const DATA = data as {
  screens: string[];
  add: Record<string, string>;
  tasks: Seed[];
};

export interface State {
  /** змінений стан виконання за ID задачі */
  done: Record<string, boolean>;
  postponed: string[];
  added: { id: string; title: string; meta: string; list: string }[];
}
export type Store = Pick<Storage, "getItem" | "setItem">;

const KEY = "vida:tasks";
export const empty = (): State => ({ done: {}, postponed: [], added: [] });

export function read(store: Store): State {
  try {
    const s = JSON.parse(store.getItem(KEY) ?? "null") as Partial<State> | null;
    return { ...empty(), ...s };
  } catch {
    return empty();
  }
}
function save(store: Store, s: State) {
  try {
    store.setItem(KEY, JSON.stringify(s));
  } catch {
    // сховище заповнене чи заборонене: демо працює далі без збереження
  }
}
export function setDone(store: Store, id: string, value: boolean) {
  const s = read(store);
  s.done[id] = value;
  save(store, s);
}
export function setPostponed(store: Store, id: string, value: boolean) {
  const s = read(store);
  s.postponed = [
    ...s.postponed.filter((x) => x !== id),
    ...(value ? [id] : []),
  ];
  save(store, s);
}
export function add(store: Store, title: string, list: string): boolean {
  const name = title.trim();
  if (!name) return false;
  const to = list in DATA.add ? list : "TASK-23";
  const s = read(store);
  s.added.push({
    id: `new-${s.added.length + 1}`,
    title: name,
    meta: DATA.add[to]!,
    list: to,
  });
  save(store, s);
  return true;
}

const isRow = (n: Node) => n.set === "Task row";
const find = (n: Node, test: (n: Node) => boolean): Node | undefined =>
  test(n) ? n : n.ch?.map((c) => find(c, test)).find(Boolean);
const titleOf = (row: Node) => find(row, (n) => n.n === "Назва")?.t ?? "";
const idOf = (row: Node, s: State) =>
  DATA.tasks.find((t) => t.title === titleOf(row))?.id ??
  s.added.find((t) => t.title === titleOf(row))?.id;

interface Item {
  id: string;
  done: boolean;
  row: Node;
}
interface Section {
  header?: Node;
  group: Node;
  items: Item[];
}

const DONE_HEADER = /^(ВИКОНАНІ|ГОТОВО)/;
const isDoneRow = (row: Node) =>
  Boolean(find(row, (n) => n.i === "circle-check"));

/** Той самий рядок в іншому стані: значок, колір назви й посилання кружка. */
function paint(n: Node, item: { id: string; done: boolean }): Node {
  if (n.l?.a === "done")
    return {
      ...n,
      i: item.done ? "circle-check" : "circle",
      c: item.done ? "var(--primary)" : "var(--mutedForeground)",
      l: { to: `task:${item.id}`, k: "control", a: "done" },
      label: item.done ? "Повернути в роботу" : "Виконати",
    };
  const ch = n.ch?.map((c) => paint(c, item));
  if (n.n === "Назва")
    return {
      ...n,
      c: item.done ? "var(--mutedForeground)" : "var(--foreground)",
    };
  return ch ? { ...n, ch } : n;
}
/** Унікальні координати: за ними застосунок розрізняє вузли. */
const move = (n: Node, dy: number): Node => ({
  ...n,
  r: [n.r[0], n.r[1] + dy, n.r[2], n.r[3]],
  ch: n.ch?.map((c) => move(c, dy)),
});

/** Накладає стан на екран зі списком задач; інші екрани повертає без змін. */
export function project(screen: Screen, s: State): Screen {
  if (!DATA.screens.includes(screen.id)) return screen;
  const content = screen.ch?.find((n) => n.n === "Content");
  const kids = content?.ch ?? [];
  const rows = (n: Node) =>
    isRow(n) ? [n] : n.n === "Group" ? (n.ch ?? []).filter(isRow) : [];
  const first = kids.findIndex((n) => rows(n).length);
  if (!content || first < 0) return screen;
  const sample = rows(kids[first]!)[0]!;
  const group = kids.find((n) => n.n === "Group" && rows(n).length)!;
  const headerSample =
    kids.find((n) => n.t?.includes(" · ")) ??
    kids.find((n) => n.t !== undefined);

  const head: Node[] = [];
  const tail: Node[] = [];
  const sections: Section[] = [];
  let header: Node | undefined;
  for (const n of kids) {
    if (rows(n).length) {
      sections.push({
        header,
        group: isRow(n) ? { ...group, r: n.r } : n,
        items: rows(n).map((row) => {
          const id = idOf(row, s) ?? titleOf(row);
          return { id, done: s.done[id] ?? isDoneRow(row), row };
        }),
      });
      header = undefined;
    } else if (n.t !== undefined) header = n;
    else (sections.length ? tail : head).push(n);
  }

  for (const t of s.added) {
    if (t.list !== screen.id) continue;
    const rename = (n: Node): Node => ({
      ...n,
      t: n.n === "Назва" ? t.title : n.n === "Коли · список" ? t.meta : n.t,
      ch: n.ch?.map(rename),
    });
    const target =
      sections.find((x) => /^(СЬОГОДНІ|ЗРОБИТИ)/.test(x.header?.t ?? "")) ??
      sections.find((x) => !DONE_HEADER.test(x.header?.t ?? ""))!;
    target.items.push({
      id: t.id,
      done: s.done[t.id] ?? false,
      row: rename(sample),
    });
  }

  // виконані збираються в кінці; повернуті — у «Сьогодні» чи «Зробити»
  let done = sections.find((x) => DONE_HEADER.test(x.header?.t ?? ""));
  if (!done && sections.some((x) => x.items.some((i) => i.done))) {
    // TASK-23 не має жодного заголовка: стиль — як у решти списків
    const h: Node = headerSample ?? {
      n: "",
      r: sample.r,
      fs: 13,
      fw: 600,
      c: "var(--mutedForeground)",
    };
    done = {
      header: { ...h, n: "ВИКОНАНІ", t: "ВИКОНАНІ · 0" },
      group,
      items: [],
    };
    sections.push(done);
  }
  const open =
    sections.find(
      (x) => x !== done && /^(СЬОГОДНІ|ЗРОБИТИ)/.test(x.header?.t ?? ""),
    ) ?? sections.find((x) => x !== done);
  const moved = sections.flatMap((x) =>
    x.items.filter((i) => i.done !== (x === done)),
  );
  for (const x of sections)
    x.items = x.items.filter((i) => i.done === (x === done));
  for (const i of moved) (i.done ? done! : (open ?? done!)).items.push(i);

  let at = 0;
  const body = sections.flatMap((x) => {
    const items = x.items.filter((i) => !s.postponed.includes(i.id));
    if (!items.length) return [];
    const ch = items.map((i, k) => {
      const [top, bottom] = [k === 0 ? 22 : 6, k === items.length - 1 ? 22 : 6];
      const row = paint(i.row, i);
      return {
        ...move(row, 1000 + at++ * 60 - row.r[1]),
        task: i.id,
        rad: [top, top, bottom, bottom],
      };
    });
    const h = x.header && {
      ...x.header,
      t: x.header.t!.replace(/· \d+$/, `· ${items.length}`),
    };
    return [...(h ? [h] : []), { ...x.group, ch }];
  });
  const next: Node = { ...content, ch: [...head, ...body, ...tail] };
  return { ...screen, ch: screen.ch!.map((n) => (n === content ? next : n)) };
}

/** ID задачі рядка з координатами з ключа `екран:r`. */
export function taskAt(
  screen: Screen,
  key: string,
  s: State,
): string | undefined {
  const row = find(screen, (n) => isRow(n) && `${screen.id}:${String(n.r)}` === key);
  return row && (row.task ?? idOf(row, s) ?? titleOf(row));
}
