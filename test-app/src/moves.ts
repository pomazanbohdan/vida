import rooms from "../../spec/ui/rooms.json";

const { direct: DIRECT, community: COMMUNITY, preview: PREVIEW, team: TEAM, here: HERE } = rooms;
const OWN = [...DIRECT, ...COMMUNITY, ...rooms.extra];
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
  if (PREVIEW.includes(screen) || rooms.noActions.includes(screen)) return null;
  if (COMMUNITY.includes(screen)) return { reply: HERE, hold: HERE };
  if (DIRECT.includes(screen)) return { reply: HERE, hold: mine ? rooms.directMine : rooms.directOther };
  return { reply: rooms.reply, hold: mine ? rooms.teamMine : rooms.teamOther };
}
/** «Запланувати» в полі повідомлення. */
export const scheduleTo = (screen: string) =>
  DIRECT.includes(screen) || COMMUNITY.includes(screen) || PREVIEW.includes(screen) ? HERE : rooms.schedule;
