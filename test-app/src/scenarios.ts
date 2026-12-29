import { lists } from "./fixtures.ts";
import type { Node, Screen } from "./types.ts";

// Той самий файл трапляється також у пошуку, медіа та історії версій.
export function withoutInvite<T extends Node>(node: T): T {
  return node.ch
    ? {
        ...node,
        ch: node.ch
          .filter((c) => c.n !== "Row invite-v3.png")
          .map((c) => withoutInvite(c)),
      }
    : node;
}

export function deniedFileView(screen: Screen) {
  return ["FILE-05", "FILE-11", "FILE-16", "FILE-19", "NOTE-34"].includes(
    screen.id,
  );
}

const collections = [
  {
    resource: "project-notes",
    anchors: ["TASK-47"],
    create: ["NOTE-11", "Створити нотатку"],
  },
  {
    resource: "project-files",
    anchors: ["TASK-48"],
    create: ["TASK-87", "Додати файл"],
  },
  {
    resource: "note-list",
    anchors: ["NOTE-01", "NOTE-02"],
    create: ["NOTE-21", "Створити нотатку"],
  },
  {
    resource: "file-list",
    anchors: ["FILE-01"],
    create: ["FILE-20", "Створити папку"],
  },
  {
    resource: "chat-list",
    anchors: ["CHL-01", "CHL-02", "CHL-03", "CHL-05", "CHL-26"],
    create: ["CHL-19", "Нова розмова"],
  },
  {
    resource: "channels",
    anchors: ["CHL-04"],
    create: ["CHL-22", "Новий канал"],
  },
  {
    resource: "personal-chats",
    anchors: ["CHL-28"],
    create: ["CHL-29", "Нова розмова"],
  },
  {
    resource: "personal-notes",
    anchors: ["NOTE-54"],
    create: ["NOTE-55", "Створити нотатку"],
  },
  {
    resource: "projects",
    anchors: ["TASK-01"],
    create: ["TASK-04", "Новий проєкт"],
  },
  {
    resource: "project-tasks",
    anchors: ["TASK-06"],
    create: ["TASK-10", "Нова задача"],
  },
  {
    resource: "tasks",
    anchors: ["TASK-22", "TASK-23", "TASK-24"],
    create: ["TASK-29", "Додати задачу"],
  },
  {
    resource: "contacts",
    anchors: ["CON-01"],
    create: ["CON-05", "Додати контакт"],
  },
  {
    resource: "agenda",
    anchors: ["CAL-05"],
    create: ["CAL-08", "Створити в календарі"],
  },
] as const;

const searchable = Object.keys(lists);
export const searchPages = [
  "CAL-07",
  "CHN-22",
  "CON-06",
  "INF-06",
  "INF-43",
  "NAV-08",
  "SET-38",
];
const details = [
  "FILE-05",
  "NOTE-11",
  "NOTE-26",
  "NOTE-27",
  "TASK-09",
  "TASK-42",
  "CON-09",
  "CAL-35",
];
const requests = [
  { resource: "list", anchors: searchable },
  { resource: "search", anchors: searchPages },
  { resource: "chat-search", anchors: ["CHL-07"] },
  { resource: "detail", anchors: details },
] as const;
export const requestStates = [
  {
    value: "loading",
    label: "Завантаження…",
    icon: "refresh-cw",
    action: "Скасувати",
  },
  {
    value: "error",
    label: "Не вдалося завантажити",
    icon: "triangle-alert",
    action: "Спробувати ще раз",
  },
] as const;
export const extraFields: Record<string, string[]> = {
  "CAL-20": ["Повідомлення"],
  "CON-13": ["Телефон"],
  "CON-27": ["Телефон", "E-mail", "Нотатка"],
  "CON-43": ["Телефон", "E-mail", "Нотатка"],
  "FRM-17": ["Опис"],
  "INF-16": ["Опис"],
  "SPC-05": ["Опис"],
  "TASK-52": ["Дата"],
  "TASK-66": ["Адреса"],
};

// Додаткові текстові форми. Без повідомлення поле можна залишити порожнім.
export const textForms: Record<
  string,
  { submit: string; editing?: boolean; error?: string }
> = {
  "CAL-25": { submit: "Зберегти опис", editing: true },
  "INF-08": { submit: "Зберегти", editing: true },
  "INF-16": { submit: "Зберегти", editing: true, error: "Введіть назву" },
  "INF-25": { submit: "Зберегти", editing: true },
  "NOTE-38": { submit: "Створити папку", error: "Введіть назву папки" },
  "NOTE-43": { submit: "Створити", error: "Введіть назву" },
  "PRF-03": { submit: "Зберегти", editing: true, error: "Введіть імʼя" },
  "PRF-04": { submit: "Зберегти", editing: true },
  "PRF-05": { submit: "Зберегти", editing: true, error: "Введіть статус" },
  "PRF-07": { submit: "Зберегти", editing: true, error: "Введіть імʼя" },
  "PRF-09": { submit: "Зберегти", editing: true, error: "Введіть назву поля" },
  "SPC-58": { submit: "Створити категорію", error: "Введіть назву категорії" },
  "TASK-13": { submit: "Зберегти підзадачі" },
  "TASK-29": { submit: "Додати", error: "Введіть назву задачі" },
  "TASK-32": { submit: "Зберегти" },
  "CON-13": { submit: "Зберегти", error: "Введіть імʼя" },
  "FRM-19": { submit: "Зберегти", editing: true },
  "INF-20": { submit: "Створити", error: "Введіть назву" },
  "INF-45": { submit: "Зберегти", editing: true },
  "INF-47": { submit: "Зберегти", editing: true },
  "PRF-14": { submit: "Зберегти", editing: true },
  "PRF-15": { submit: "Зберегти", editing: true },
  "PRF-16": { submit: "Зберегти", editing: true, error: "Введіть назву поля" },
  "PRF-17": { submit: "Зберегти", editing: true, error: "Введіть назву поля" },
  "PRF-18": { submit: "Зберегти", editing: true, error: "Введіть назву поля" },
  "PRF-19": { submit: "Зберегти", editing: true, error: "Введіть назву поля" },
  "PRF-20": { submit: "Зберегти", editing: true, error: "Введіть назву поля" },
  "PRF-21": { submit: "Зберегти", editing: true },
  "SET-40": { submit: "Надіслати", error: "Введіть повідомлення" },
  "SPC-54": { submit: "Зберегти вступ", editing: true },
  "TASK-16": { submit: "Зберегти", error: "Вкажіть бюджетну статтю" },
  "TASK-54": { submit: "Опублікувати" },
  "TASK-60": { submit: "Створити запитання", error: "Введіть запитання" },
  "TASK-72": { submit: "Надіслати", error: "Введіть відповідь" },
};

export function fieldError(id: string, index: number, value: string) {
  const text = value.trim();
  if (textForms[id])
    return !text && index === 0 ? (textForms[id].error ?? "") : "";
  if (index === 0 && !text)
    return id === "CAL-19" || (id.startsWith("CON-") && extraFields[id])
      ? "Введіть імʼя"
      : "Введіть назву";
  const label = extraFields[id]?.[index - 1];
  if (
    label === "Адреса" &&
    (!/^https?:\/\//i.test(text) || !URL.canParse(text))
  )
    return "Введіть адресу http:// або https://";
  if (label === "E-mail" && text && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text))
    return "Перевірте адресу електронної пошти";
  return "";
}

export const editingForms = [
  "CAL-36",
  "CHL-11",
  "CON-03",
  "CON-27",
  "CON-43",
  "FILE-03",
  "FRM-17",
  "FRM-21",
  "NOTE-41",
  "NOTE-64",
  "NOTE-66",
  "SPC-05",
  "SPC-55",
  "SPC-56",
  "TASK-03",
];
const nameForms = [
  ...Object.keys(textForms).filter((id) => !extraFields[id]),
  ...Object.keys(extraFields),
  ...editingForms.filter((id) => !extraFields[id]),
  "CAL-09",
  "CAL-19",
  "CAL-21",
  "CHL-21",
  "CHL-22",
  "CHL-30",
  "CON-39",
  "FILE-20",
  "TASK-04",
  "TASK-40",
  "TASK-74",
  "TASK-100",
];
// Окремі екрани порівняння вже мають власні переходи в макеті.
export const resolutions: Record<string, Record<string, string>> = {
  "NOTE-25": {
    "Прийняти поточне": "Бюджет · Сцена: оренда 8 000 грн",
    "Застосувати моє": "Бюджет · Сцена: власна, доставка 2 500 грн",
  },
  "FILE-06": {
    "Прийняти поточне": "print.xlsx · Поточна версія · 48 КБ",
    "Зберегти мою як ревізію": "print.xlsx · Нова ревізія · 51 КБ",
    "Створити окрему копію": "print.xlsx · Оригінал 48 КБ і окрема копія 51 КБ",
  },
};
export const drawn = [
  {
    layer: "connection",
    resource: "chat-search",
    value: "offline",
    anchors: ["CHL-07"],
    target: "CHL-08",
    label: "Офлайн",
  },
  {
    layer: "content",
    resource: "chat-search",
    value: "no-results",
    anchors: ["CHL-07"],
    target: "CHL-09",
    label: "Нічого не знайдено",
  },
  {
    layer: "resource",
    resource: "task",
    value: "conflict",
    anchors: ["TASK-09"],
    target: "TASK-18",
    label: "Конфлікт статусу",
  },
  {
    layer: "resource",
    resource: "contact",
    value: "conflict",
    anchors: ["CON-20"],
    target: "CON-22",
    label: "Розбіжність у картці",
  },
  {
    layer: "access",
    resource: "file",
    value: "no-access",
    anchors: ["FILE-05"],
    target: "FILE-10",
    label: "Немає доступу",
  },
  {
    layer: "resource",
    resource: "file",
    value: "interrupted",
    anchors: ["FILE-08"],
    target: "FILE-07",
    label: "Передавання перервано",
  },
  {
    layer: "resource",
    resource: "file",
    value: "no-space",
    anchors: ["FILE-08"],
    target: "FILE-09",
    label: "Бракує місця",
  },
  {
    layer: "access",
    resource: "file",
    value: "no-access",
    anchors: ["NOTE-11"],
    attachment: true,
    target: "NOTE-51",
    label: "Файл без доступу",
  },
  {
    layer: "access",
    resource: "file",
    value: "no-access",
    anchors: ["TASK-09"],
    attachment: true,
    target: "TASK-89",
    label: "Файл без доступу",
  },
  {
    layer: "resource",
    resource: "project",
    value: "pending-sync",
    anchors: ["TASK-42"],
    target: "TASK-79",
    label: "Офлайн · зміни чекають",
  },
  {
    layer: "resource",
    resource: "note",
    value: "synced",
    anchors: ["NOTE-26"],
    target: "NOTE-27",
    label: "Синхронізовано",
  },
  {
    layer: "connection",
    resource: "note",
    value: "device-only",
    anchors: ["NOTE-26"],
    target: "NOTE-28",
    label: "Лише на пристрої",
  },
  {
    layer: "connection",
    resource: "note",
    value: "peers-offline",
    anchors: ["NOTE-26"],
    target: "NOTE-29",
    label: "Інші пристрої не в мережі",
  },
] as const;

export function drawnFor(id: string, mode: string | null) {
  return drawn.find(
    (s) => s.value === mode && s.anchors.some((anchor) => anchor === id),
  );
}
export const scenarios = [
  ...drawn,
  {
    layer: "connection",
    resource: "network",
    value: "offline",
    anchors: details,
    label: "Офлайн",
  },
  {
    layer: "access",
    resource: "detail",
    value: "resource-denied",
    anchors: details.filter((id) => id !== "FILE-05"),
    label: "Немає доступу до запису",
  },
  {
    layer: "resource",
    resource: "note",
    value: "conflict",
    anchors: ["NOTE-25"],
    label: "Конфлікт нотатки",
  },
  {
    layer: "resource",
    resource: "file",
    value: "conflict",
    anchors: ["FILE-06"],
    label: "Конфлікт файла",
  },
  {
    layer: "action",
    resource: "name-form",
    value: "invalid",
    anchors: nameForms.filter((id) => fieldError(id, 0, "")),
    label: "Введіть назву",
  },
  {
    layer: "action",
    resource: "name-form",
    value: "save-error",
    anchors: nameForms,
    label: "Не вдалося зберегти зміни",
  },
  {
    layer: "connection",
    resource: "name-form",
    value: "offline",
    anchors: nameForms,
    label: "Офлайн · Чернетка на пристрої",
  },
  {
    layer: "resource",
    resource: "note",
    value: "sync-error",
    anchors: ["NOTE-27"],
    label: "Не вдалося синхронізувати",
  },
  {
    layer: "resource",
    resource: "task",
    value: "sync-error",
    anchors: ["TASK-09"],
    label: "Не вдалося синхронізувати",
  },
  ...collections.map(
    (c) =>
      ({
        ...c,
        layer: "content",
        value: "empty",
        label: "Тут поки порожньо",
      }) as const,
  ),
  {
    layer: "content",
    resource: "list",
    value: "empty",
    anchors: searchable.filter(
      (id) =>
        !collections.some((group) =>
          group.anchors.some((anchor) => anchor === id),
        ),
    ),
    label: "Тут поки порожньо",
  },
  {
    layer: "connection",
    resource: "network",
    value: "offline",
    anchors: [...searchable, ...searchPages],
    label: "Офлайн",
  },
  {
    layer: "content",
    resource: "search",
    value: "no-results",
    anchors: [...searchable, ...searchPages],
    label: "Нічого не знайдено",
  },
  ...requests.flatMap((group) =>
    requestStates.map(
      (state) =>
        ({
          ...group,
          ...state,
          layer: "content",
        }) as const,
    ),
  ),
  {
    layer: "resource",
    resource: "delivery",
    value: "not-sent",
    anchors: ["MSG-01", "MSG-02"],
    label: "Не надіслано",
  },
  {
    layer: "access",
    resource: "space",
    value: "revoked",
    anchors: ["NAV-10"],
    label: "Доступ відкликано",
  },
] as const;

export function scenariosFor(screen: string) {
  return scenarios.filter((s) => s.anchors.some((id) => id === screen));
}
