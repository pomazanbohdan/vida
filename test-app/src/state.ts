// Наслідки виконаних дій: екран, якого після дії вже не може бути, підміняється —
// однаково для «Назад», прямої адреси й переходу.
import type { Node } from "./types.ts";

export type Done = Record<string, boolean>;

/** дія з nav.yaml → прапорець і його значення */
const EFFECTS: [string, string, boolean][] = [
  ["done:Ви вийшли зі спільноти", "left", true],
  ["done:Спільноту видалено", "left", true],
  ["done:Проєкт в архіві", "archived", true],
  ["done:Проєкт повернено", "archived", false],
  ["undo:Заблоковано", "blocked", true],
  ["done:Розблоковано", "blocked", false],
  ["undo:Розблоковано", "blocked", false],
  ["done:Чат видалено", "chatGone", true],
  ["done:Акаунт прибрано", "noWork", true],
];
export function effect(done: Done, to: string) {
  for (const [action, flag, value] of EFFECTS)
    if (to.startsWith(action)) done[flag] = value;
  // вихід прибирає й підписки, оформлені раніше (REQ-COMM-010)
  if (/^done:(Ви вийшли зі спільноти|Спільноту видалено)/.test(to))
    for (const k of ["persona", "inRoom", "subscribed"]) delete done[k];
}

/** екрани учасника спільноти */
const MEMBER = /^(SPC-(4[156789]|5[03-9]|6[0-24-7]|8[2356])|CHN-20|FRM-22|MSG-54|WEB-11)$/;
/** екрани проєкту, де його змінюють */
const PROJECT = /^TASK-(0[689]|10|17|4[2-46-9]|45|5[0-4789]|6[0-2]|6[67]|5[56]|70|74|79|18|21)$/;

export function redirect(done: Done, id: string): string {
  if (done.left && MEMBER.test(id) && !(done.subscribed && id === "CHN-20")) return "SPC-42";
  if (done.archived && PROJECT.test(id)) return "TASK-64";
  if (done.archived && id === "NOTE-26") return "NOTE-56";
  // видалена розмова не повертається, заблокована теж
  if (done.chatGone && /^(MSG-(02|19|52)|INF-(01|11))$/.test(id)) return "CHL-28";
  if (done.blocked && /^(MSG-(02|19|20|52)|CALL-(0[234]|23))$/.test(id)) return "INF-11";
  if (done.noWork && id === "NAV-28") return "NAV-03";
  return id;
}

const has = (n: Node, text: string): boolean => n.t === text || !!n.ch?.some((c) => has(c, text));

/** Рядки й значки, яких після дії вже немає; вибраний профіль — у шапках спільноти. */
export function prune(done: Done, screen: Node & { id: string }): Node {
  const row = (n: Node, text: string) => n.l?.k === "row" && has(n, text);
  const gone = (n: Node) =>
    (done.left && ((!done.subscribed && row(n, "Оголошення Rust UA")) || n.l?.t === "Rail Rust" || n.t === "RU")) ||
    (done.chatGone && /^CHL-(0[12]|17|26|28)$/.test(screen.id) && row(n, "Андрій Бондар")) ||
    (done.noWork && row(n, "Олена К.")) ||
    (done.archived && screen.id === "TASK-01" && row(n, "Літній фестиваль")) ||
    (done.blocked && screen.id === "INF-01" && row(n, "Заблокувати"));
  const clean = (n: Node): Node => ({
    ...n,
    ...(done.persona && !done.left && n.t === "olenka_dev" ? { t: "Олена Коваль" } : {}),
    ...(done.blocked && screen.id === "SET-12" && n.t === "Петро Сич" ? { t: "Андрій Бондар" } : {}),
    ...(done.blocked && screen.id === "SET-12" && n.t === "ПС" ? { t: "АБ" } : {}),
    ...(n.ch ? { ch: n.ch.filter((c) => !gone(c)).map(clean) } : {}),
  });
  return clean(screen);
}

/** Дії, що надсилають щось саме співрозмовнику: заблокованому й видаленому не надсилаємо (REQ-OWN-003). */
export function refused(done: Done, screen: string, row: Node, to: string): string | null {
  if (!/^(ACT-07|CON-28|CON-30)$/.test(screen) || !/^(done|confirm):/.test(to) || !has(row, "Андрій Бондар")) return null;
  if (done.blocked) return "Не надіслано: співрозмовника заблоковано";
  return done.chatGone ? "Нову розмову з Андрієм у демо не показано" : null;
}

/** Задача архівованого проєкту лише читається й з особистих списків (PRJ-R14). */
export function frozen(done: Done, screen: Node, control: string): boolean {
  if (!done.archived) return false;
  const texts = (n: Node): string => [n.t ?? "", ...(n.ch?.map(texts) ?? [])].join(" ");
  // найменший вузол із текстом, що містить керування задачею, — її рядок
  const row = (n: Node): Node | "found" | undefined => {
    if (n.l?.to === control) return "found";
    for (const c of n.ch ?? []) {
      const hit = row(c);
      if (hit) return hit === "found" && texts(n).trim() ? n : hit;
    }
  };
  const hit = row(screen);
  return typeof hit === "object" && /Фестиваль|Команда «Маяк»/.test(texts(hit));
}

/** Замок за годинником (REQ-OWN-007): спільні простори й спільна активність закриті. */
export const locked = (done: Done, screen: Node & { id: string }) => {
  const team = (n: Node): boolean =>
    (n.r[1] < 140 && /Команда «Маяк»$/.test(n.t ?? "")) || !!n.ch?.some(team);
  return !!done.locked && !/^SPC-(77|79)$/.test(screen.id) && (/^(NAV-(0[6-9]|17)|TASK-92)$/.test(screen.id) || team(screen));
};
