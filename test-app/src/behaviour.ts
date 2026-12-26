/** Поведінка поза макетом: spec/behaviour.yaml. */
export interface Action {
  label: string;
  toast?: string;
  go?: string;
  /** прибирає рядок із «Скасувати» */
  remove?: boolean;
}
export interface Swipe {
  right: Action[];
  left: Action[];
}
/** Дії з видимим результатом; решта заглушок лишається повідомленням. */
export const LOCAL: Record<string, "add" | "press" | "reveal"> = {
  "toast:Пункт додано": "add",
  "toast:Додано рядок підзадачі": "add",
  "toast:Додано ще одне поле варіанта": "add",
  "toast:Мікрофон увімкнено": "press",
  "toast:Мікрофон вимкнено": "press",
  "toast:Камеру вимкнено": "press",
  "toast:Пароль показано": "reveal",
};
const tasks: Swipe = {
  right: [{ label: "Готово", toast: "Позначено готовим" }],
  left: [{ label: "Відкласти", toast: "Відкладено", remove: true }],
};
const archive: Action[] = [{ label: "Архів", toast: "Заархівовано", remove: true }];
export const SWIPE: Record<string, Swipe> = {
  "CHL-01": {
    right: [
      { label: "Закріпити", toast: "Закріплено" },
      { label: "Прочитано", toast: "Позначено прочитаним" },
      { label: "В папку", go: "CHL-15" },
    ],
    left: [
      { label: "Архів", toast: "В архів", remove: true },
      { label: "Без звуку", toast: "Звук вимкнено" },
    ],
  },
  "TASK-06": tasks,
  "TASK-22": tasks,
  "TASK-23": tasks,
  "TASK-24": tasks,
  "TASK-25": tasks,
  "NOTE-02": { right: archive, left: archive },
  "FILE-01": {
    right: [{ label: "Поділитися", toast: "Відкриється спільний доступ" }],
    left: [{ label: "Видалити", toast: "Видалено", remove: true }],
  },
};
