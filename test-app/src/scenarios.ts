export const scenarios = [
  {
    layer: "content",
    resource: "note-list",
    value: "empty",
    anchors: ["NOTE-01", "NOTE-02"],
    label: "Тут поки порожньо",
  },
  {
    layer: "content",
    resource: "file-list",
    value: "empty",
    anchors: ["FILE-01"],
    label: "Тут поки порожньо",
  },
  {
    layer: "connection",
    resource: "network",
    value: "offline",
    anchors: ["FILE-01", "NOTE-01", "NOTE-02", "CHL-01"],
    label: "Офлайн",
  },
  {
    layer: "content",
    resource: "search",
    value: "no-results",
    anchors: ["FILE-01", "NOTE-01", "NOTE-02", "CHL-01"],
    label: "Нічого не знайдено",
  },
  {
    layer: "content",
    resource: "chat-list",
    value: "empty",
    anchors: ["CHL-01"],
    label: "Тут поки порожньо",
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
