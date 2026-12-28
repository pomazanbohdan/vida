// Наслідки виконаних дій: екран, якого після дії вже не може бути, підміняється —
// однаково для «Назад», прямої адреси й переходу.
import type { Node } from "./types.ts";

export type Done = Record<string, boolean>;

/** екран + дія з nav.yaml → прапорець і його значення. Екран обовʼязковий: та сама
 *  дія в іншому місці стосується іншої людини чи речі. */
const EFFECTS: [RegExp, string, string, boolean][] = [
  [/^SPC-48$/, "done:Ви вийшли зі спільноти", "left", true],
  [/^SPC-88$/, "done:Спільноту видалено", "left", true],
  [/^SPC-88$/, "done:Спільноту видалено", "deleted", true],
  [/^SPC-88$/, "done:Спільноту закрито", "left", true],
  [/^SPC-88$/, "done:Спільноту закрито", "deleted", true],
  [/^SPC-(89|90)$/, "done:Спільноту відновлено", "left", false],
  [/^SPC-(89|90)$/, "done:Спільноту відновлено", "deleted", false],
  [/^TASK-62$/, "done:Проєкт в архіві", "archived", true],
  [/^TASK-64$/, "done:Проєкт повернено", "archived", false],
  [/^INF-01$/, "undo:Заблоковано", "blocked", true],
  [/^INF-01$/, "undo:Заблоковано", "sharing", false],
  [/^MSG-57$/, "done:Поширення зупинено", "sharing", false],
  [/^INF-11$/, "done:Розблоковано", "blocked", false],
  [/^SET-12$/, "undo:Розблоковано", "blocked", false],
  [/^MSG-47$/, "done:Чат видалено", "chatGone", true],
  [/^INF-02$/, "done:Ви вийшли з групи", "leftGroup", true],
  [/^NAV-13$|^SPC-27$|^SET-/, "done:Акаунт прибрано", "noWork", true],
  [/^DEV-13$/, "done:Доступ відкликано", "noBrowser", true],
  [/^DEV-15$/, "done:Доступ відкликано", "noLaptop", true],
  [/^DEV-16$/, "done:Інші пристрої відкликано", "noBrowser", true],
  [/^DEV-16$/, "done:Інші пристрої відкликано", "noLaptop", true],
  [/^CALL-25$/, "done:Журнал очищено", "noLog", true],
  [/^NOTE-67$/, "done:Нотатку видалено", "noFair", true],
  [/^NOTE-67$/, "done:Повернуто з архіву", "noFair", true],
  [/^NOTE-68$/, "done:Нотатку видалено", "noEstimate", true],
  [/^NOTE-68$/, "done:Повернуто з архіву", "noEstimate", true],
  [/^NOTE-69$/, "done:Нотатку видалено", "noDraft", true],
  [/^NOTE-69$/, "done:Нотатку відновлено", "noDraft", true],
  [/^NOTE-70$/, "done:Доступ відкликано", "noSofia", true],
  [/^FILE-16$/, "done:Доступ до файла надано", "revoked NOTE-34", false],
];
/** label — підпис натиснутого рядка: у «Заблоковані» є й інші люди */
export function effect(done: Done, screen: string, to: string, label = true, origin = "") {
  // відкликання стосується лише того, звідки відкрили аркуш ролі: нотатки, файла чи проєкту
  if (screen === "NOTE-35" && to.startsWith("done:Доступ відкликано")) done[`revoked ${shared(origin)}`] = true;
  for (const [at, action, flag, value] of EFFECTS)
    if (at.test(screen) && to.startsWith(action) && (screen !== "SET-12" || label)) done[flag] = value;
  // вихід прибирає й підписки, оформлені раніше (REQ-COMM-010)
  if (/^done:(Ви вийшли зі спільноти|Спільноту видалено|Спільноту закрито)/.test(to))
    for (const k of ["persona", "inRoom", "subscribed"]) delete done[k];
}

/** різні стани доступу до однієї нотатки — один ресурс */
const shared = (id: string) => (/^NOTE-3[1-3]$/.test(id) ? "NOTE-31" : id);
/** екрани учасника спільноти */
const MEMBER = /^(SPC-(4[156789]|5[03-9]|6[0-24-7]|8[2356])|CHN-20|FRM-22|MSG-54|WEB-11)$/;
/** екрани проєкту, де його змінюють */
const PROJECT = /^TASK-(0[689]|10|17|4[2-46-9]|45|5[0-4789]|6[0-2]|6[67]|5[56]|70|74|79|18|21)$/;

export function redirect(done: Done, id: string): string {
  // екран архіву означає архів, хоч би звідки його відкрили (PRJ-R14)
  if (id === "TASK-64") done.archived = true;
  if (done.deleted && (MEMBER.test(id) || /^(SPC-(4[234]|84)|MSG-55)$/.test(id))) return "CHL-28";
  if (done.left && MEMBER.test(id) && !(done.subscribed && id === "CHN-20")) return "SPC-42";
  if (done.archived && PROJECT.test(id)) return "TASK-64";
  if (done.archived && /^NOTE-(11|16|25|26)$/.test(id)) return "NOTE-56";
  // видалена розмова не повертається, заблокована теж
  const call = /^CALL-(0[234]|1[028]|23)$/.test(id);
  if (done.chatGone && (call || /^(MSG-(02|19|52|56|57|60|61|62)|INF-(01|11|43|44))$/.test(id))) return "CHL-28";
  if (done.blocked && (call || /^MSG-(02|19|20|52|56|57|60|61|62)$/.test(id))) return "INF-11";
  if (done.noWork && id === "NAV-28") return "NAV-03";
  return id;
}

const has = (n: Node, text: string): boolean => n.t === text || !!n.ch?.some((c) => has(c, text));

/** Рядки й значки, яких після дії вже немає; вибраний профіль — у шапках спільноти. */
export function prune(done: Done, screen: Node & { id: string }): Node {
  const row = (n: Node, text: string) => n.l?.k === "row" && has(n, text);
  const gone = (n: Node) =>
    (done.left && ((!done.subscribed && row(n, "Оголошення Rust UA")) || n.n === "Button Rail Rust" || n.t === "RU")) ||
    (done.chatGone && /^CHL-(0[12]|17|26|28)$/.test(screen.id) && row(n, "Андрій Бондар")) ||
    (done.noWork && row(n, "Олена К.")) ||
    (done.archived && screen.id === "TASK-01" && row(n, "Літній фестиваль")) ||
    (done.blocked && screen.id === "INF-01" && row(n, "Заблокувати")) ||
    (done.leftGroup && /^CHL-/.test(screen.id) && (row(n, "Дизайн") || row(n, "Дизайн · чат"))) ||
    (done[`revoked ${shared(screen.id)}`] && row(n, "Ірина Гнатюк")) ||
    (done.noYard && screen.id === "NOTE-23" && row(n, "plan-yard.pdf")) ||
    (done.noFair && screen.id === "NOTE-08" && n.n === "Card Ярмарок 2025") ||
    (done.noEstimate && screen.id === "NOTE-08" && n.n === "Card Старий кошторис") ||
    (done.noDraft && screen.id === "NOTE-09" && row(n, "Чернетка афіші")) ||
    (done.noSofia && screen.id === "NOTE-33" && row(n, "Софія Мельник")) ||
    (done.noBrowser && screen.id === "PRF-01" && row(n, "Браузер Chrome")) ||
    (done.noLaptop && screen.id === "PRF-01" && row(n, "Ноутбук Windows")) ||
    (done.noBrowser && done.noLaptop && n.n === "Button Відкликати всі інші пристрої") ||
    (done.noLog && screen.id === "CALL-25" && (n.n === "Group" || n.n === "Button Очистити журнал" || /^(СЬОГОДНІ|ВЧОРА)$/.test(n.t ?? "")));
  const clean = (n: Node): Node => ({
    ...n,
    ...(screen.id === "SPC-53" && n.t === "Відкритий" && (done.byRequest || done.byInvite)
      ? { t: done.byRequest ? "За запитом" : "За запрошенням" }
      : {}),
    ...(done.persona && !done.left && n.t === "olenka_dev" ? { t: "Олена Коваль" } : {}),
    ...((done.noBrowser || done.noLaptop) && screen.id === "PRF-01" && n.t === "ПРИСТРОЇ · 2 ОНЛАЙН"
      ? { t: done.noLaptop ? "ПРИСТРОЇ · 1 ОНЛАЙН" : "ПРИСТРОЇ · 2 ОНЛАЙН" }
      : {}),
    ...(done.blocked && screen.id === "SET-12" && n.t === "Петро Сич" ? { t: "Андрій Бондар" } : {}),
    ...(done.blocked && screen.id === "SET-12" && n.t === "ПС" ? { t: "АБ" } : {}),
    ...(n.ch ? { ch: n.ch.filter((c) => !gone(c)).map(clean) } : {}),
  });
  return clean(screen);
}

/** Після виходу з групи її екрани недоступні. */
export function outside(done: Done, screen: Node): boolean {
  const group = (n: Node): boolean => (n.r[1] < 140 && n.t === "Дизайн") || !!n.ch?.some(group);
  return !!done.leftGroup && group(screen);
}

/** Дії, що надсилають щось саме співрозмовнику: заблокованому й видаленому не надсилаємо (REQ-OWN-003). */
export function refused(done: Done, screen: string, row: Node, to: string): string | null {
  if (!/^(ACT-07|CON-28|CON-30|CON-46|CON-47)$/.test(screen) || !/^(done|confirm):/.test(to) || !has(row, "Андрій Бондар")) return null;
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
