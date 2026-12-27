// Переходи, які демо додає кодом, а не з nav.yaml. Їх же читає tools/access.ts.
/** особисті розмови 1:1 і «Збережене»: власне меню повідомлення, нічого командного */
const DIRECT = ["MSG-02", "MSG-19", "INF-11", "MSG-52", "CHL-18"];
/** чат спільноти: меню повідомлень команди тут не діє */
const COMMUNITY = ["MSG-54"];
/** перегляд без вступу: жодних дій із повідомленнями */
const PREVIEW = ["MSG-55"];
const HERE = "toast:Відкриється в цій розмові";

export interface Moves {
  reply: string;
  hold: string;
}
/** Свайп і утримання повідомлення; null — дій немає. */
export function messageMoves(screen: string, mine: boolean): Moves | null {
  if (PREVIEW.includes(screen)) return null;
  if (COMMUNITY.includes(screen)) return { reply: HERE, hold: HERE };
  if (DIRECT.includes(screen)) return { reply: HERE, hold: mine ? "MSG-45" : "MSG-48" };
  return { reply: "ACT-04", hold: mine ? "ACT-01" : "ACT-02" };
}
/** «Запланувати» в полі повідомлення. */
export const scheduleTo = (screen: string) =>
  DIRECT.includes(screen) || COMMUNITY.includes(screen) || PREVIEW.includes(screen) ? HERE : "MSG-05";
