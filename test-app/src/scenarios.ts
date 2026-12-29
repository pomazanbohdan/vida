const collections = [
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
    anchors: ["CHL-01"],
    create: ["CHL-19", "Нова розмова"],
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

// В особистих контактах макет не має переходу створення.
const searchable = [
  ...collections.flatMap((c) => c.anchors),
  "CON-35",
] as const;
export const scenarios = [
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
    layer: "connection",
    resource: "network",
    value: "offline",
    anchors: searchable,
    label: "Офлайн",
  },
  {
    layer: "content",
    resource: "search",
    value: "no-results",
    anchors: searchable,
    label: "Нічого не знайдено",
  },
  {
    layer: "content",
    resource: "chat-search",
    value: "loading",
    anchors: ["CHL-07"],
    label: "Завантаження…",
  },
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
