// Переходи, які демо додає кодом, а не з nav.yaml. Їх же читає tools/access.ts.
/** особисті розмови 1:1 і «Збережене»: власне меню повідомлення, нічого командного */
const DIRECT = ["MSG-02", "MSG-56", "MSG-19", "INF-11", "MSG-52", "CHL-18", "MSG-60", "MSG-61", "MSG-62"];
/** чат спільноти: меню повідомлень команди тут не діє */
const COMMUNITY = ["MSG-54", "CHN-03", "CHN-05", "NOTE-12", "INF-10", "MSG-63", "MSG-64", "MSG-65", "MSG-66"];
/** перегляд без вступу: жодних дій із повідомленнями */
const PREVIEW = ["MSG-55"];
const HERE = "toast:Відкриється в цій розмові";
/** розмови поза командою: з їхніх аркушів повертаємось у них самих */
// обговорення каналу, нотатки й файлу — теж власні розмови зі своїм «Вкласти»
const OWN = [...DIRECT, ...COMMUNITY, "CHN-20", "FRM-22"];
/** розмови команди: сюди ведуть кінцеві дії спільних аркушів */
const TEAM = ["MSG-01", "MSG-13", "MSG-26", "MSG-35", "MSG-49", "MSG-50"];
/** розмова поза командою, з якої відкрито аркуш; «Вкласти» чи його наслідки */
export function ownRoom(path: string[]): string | undefined {
  const room = lastRoom(path);
  return room && OWN.includes(room) ? room : undefined;
}
/** Розмова, з якої досі відкрито аркуші: перехід у розділ чи центр подій її лишає. */
const lastRoom = (path: string[]) =>
  path.slice(path.findLastIndex((id) => /^(NAV|TASK)-/.test(id)) + 1).findLast((id) => OWN.includes(id) || TEAM.includes(id));
/** path — пройдені екрани, останній поточний. Аркуш, відкритий з особистої чи
 *  спільнотної розмови, повертає в неї, а не в розмову команди. */
export function home(path: string[], target: string): string {
  if (!TEAM.includes(target)) return target;
  const room = lastRoom(path);
  return room && OWN.includes(room) ? room : target;
}

export interface Moves {
  reply: string;
  hold: string;
}
/** Свайп і утримання повідомлення; null — дій немає. */
export function messageMoves(screen: string, mine: boolean): Moves | null {
  if (PREVIEW.includes(screen) || screen === "INF-11") return null;
  if (COMMUNITY.includes(screen)) return { reply: HERE, hold: HERE };
  if (DIRECT.includes(screen)) return { reply: HERE, hold: mine ? "MSG-45" : "MSG-48" };
  return { reply: "ACT-04", hold: mine ? "ACT-01" : "ACT-02" };
}
/** «Запланувати» в полі повідомлення. */
export const scheduleTo = (screen: string) =>
  DIRECT.includes(screen) || COMMUNITY.includes(screen) || PREVIEW.includes(screen) ? HERE : "MSG-05";
