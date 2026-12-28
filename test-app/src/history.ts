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

/** history.go асинхронний: доки крок не зроблено, сторінка це позначає */
function go(delta: number, then?: () => void) {
  document.documentElement.dataset.moving = "";
  addEventListener(
    "popstate",
    () => {
      then?.();
      delete document.documentElement.dataset.moving;
    },
    { once: true },
  );
  history.go(delta);
}

/** Поточним стає id, а шляхом до нього — keep (початок чинного шляху). */
export function settle(id: string, keep: string[] = trail()) {
  const apply = () => {
    history.replaceState({ trail: keep }, "", `#${id}`);
    changed();
  };
  const steps = trail().length - keep.length;
  if (steps <= 0) return apply();
  go(-steps, apply);
}

/** «Назад» за прямим посиланням не виводить із демо. */
export function back(steps = 1) {
  const have = trail().length;
  if (have) go(-Math.min(steps, have));
  else if (screenOf() !== START) settle(START, []);
}
