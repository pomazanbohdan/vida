import data from "../../spec/ui/fixtures/scenarios.json";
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

export const { searchPages, editingForms, requestStates } = data;
export const extraFields: Record<string, string[]> = data.extraFields;
export const textForms: Record<
  string,
  { submit: string; editing?: boolean; error?: string }
> = data.textForms;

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

const nameForms = [
  ...Object.keys(textForms).filter((id) => !extraFields[id]),
  ...Object.keys(extraFields),
  ...editingForms.filter((id) => !extraFields[id]),
  ...data.additionalForms,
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

const listIds = Object.keys(lists);
const collections = new Set(
  data.scenarios.flatMap((s) =>
    s.create && Array.isArray(s.anchors) ? s.anchors : [],
  ),
);
const groups: Record<string, string[]> = {
  lists: listIds,
  searchPages,
  searchable: [...listIds, ...searchPages],
  withoutCreate: listIds.filter((id) => !collections.has(id)),
  details: data.details,
  denied: data.details.filter((id) => id !== "FILE-05"),
  forms: nameForms,
  invalid: nameForms.filter((id) => fieldError(id, 0, "")),
};

type Basic = {
  anchors: string[];
  resource: string;
  layer: string;
  value: string;
  label: string;
  attachment?: boolean;
};
type Scenario =
  | Basic
  | (Basic & { create: [string, string] })
  | (Basic & { target: string })
  | (Basic & { icon: string; action: string });

export const scenarios: Scenario[] = data.scenarios.flatMap<Scenario>(
  (entry) => {
    const { anchors: ref, resource } = entry;
    const anchors = Array.isArray(ref) ? ref : groups[ref];
    if (!Array.isArray(anchors))
      throw Error("Невідома група сценаріїв " + String(ref));
    if (entry.request)
      return requestStates.map((state) => ({
        resource,
        anchors,
        ...state,
        layer: "content",
      }));
    if (
      !entry.value ||
      !entry.label ||
      !entry.layer ||
      (entry.create && entry.create.length !== 2)
    )
      throw Error("Некоректний сценарій " + resource);
    const base = {
      ...entry,
      anchors,
      value: entry.value,
      layer: entry.layer,
      label: entry.label,
    };
    if (entry.create) {
      const create: [string, string] = [entry.create[0], entry.create[1]];
      return [{ ...base, create }];
    }
    return [base];
  },
);
export const drawn = scenarios.filter((s) => "target" in s);

export function drawnFor(id: string, mode: string | null) {
  return drawn.find(
    (s) => s.value === mode && s.anchors.some((anchor) => anchor === id),
  );
}
export function scenariosFor(screen: string) {
  return scenarios.filter((s) => s.anchors.some((id) => id === screen));
}
