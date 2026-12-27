// Шлях демо — це історія браузера: кожен пройдений екран є одним записом, а його
// стан памʼятає шлях до нього. Тому «Назад» на екрані й системна роблять те саме,
// а закритий аркуш не лишається позаду.
export const START = "ONB-01";
export const screenOf = () => location.hash.slice(1) || START;
/** пройдені екрани без поточного */
export const trail = (): string[] => (history.state as { trail?: string[] } | null)?.trail ?? [];

const changed = () => dispatchEvent(new HashChangeEvent("hashchange"));

export function push(id: string) {
  history.pushState({ trail: [...trail(), screenOf()] }, "", `#${id}`);
  changed();
}

/** Поточним стає id, а шляхом до нього — keep (початок чинного шляху). */
export function settle(id: string, keep: string[] = trail()) {
  const apply = () => {
    history.replaceState({ trail: keep }, "", `#${id}`);
    changed();
  };
  const steps = trail().length - keep.length;
  if (steps <= 0) return apply();
  addEventListener("popstate", apply, { once: true });
  history.go(-steps);
}

/** «Назад» за прямим посиланням не виводить із демо. */
export function back(steps = 1) {
  const have = trail().length;
  if (have) history.go(-Math.min(steps, have));
  else if (screenOf() !== START) settle(START, []);
}
