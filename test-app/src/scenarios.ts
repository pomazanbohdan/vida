export const scenarios = [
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

export function scenarioFor(screen: string) {
  return scenarios.find((s) => s.anchors.some((id) => id === screen));
}
