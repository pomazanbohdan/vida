import { empty, project } from "../../test-app/src/tasks.ts";
import {
  deniedFileView,
  drawn,
  drawnFor,
  textForms,
  extraFields,
  fieldError,
  resolutions,
  requestStates,
  scenarios,
  scenariosFor,
  searchPages,
  withoutInvite,
} from "../../test-app/src/scenarios.ts";
import type { Node, Screen } from "../../test-app/src/types.ts";
import { expect, test } from "bun:test";
import {
  bindList,
  fixture,
  lists,
  searchContent,
  searchRows,
} from "../../test-app/src/fixtures.ts";
import { prune } from "../../test-app/src/state.ts";
import index from "../../test-app/src/generated/index.json";

const all = (await Promise.all(index.sections.map(async section => {
  const file = new URL(`../../test-app/src/generated/screens/s-${section}.json`, import.meta.url);
  return Object.values(await Bun.file(file).json() as Record<string, Screen>);
}))).flat();
function getScreen(id: string) {
  const found = all.find((s) => s.id === id);
  if (!found) throw Error(id);
  return found;
}

test("завантаження і помилка відповідають правилам UI та українському словнику", async () => {
  const spec = Bun.YAML.parse(
    await Bun.file(
      new URL("../../spec/ui/states.yaml", import.meta.url),
    ).text(),
  ) as {
    kinds: Record<string, { title: string; icon: string; action?: string }>;
    rules: Record<string, string[]>;
  };
  const uk = Bun.YAML.parse(
    await Bun.file(new URL("../../spec/l10n/uk.yaml", import.meta.url)).text(),
  ) as Record<string, { text: string }>;
  for (const state of requestStates) {
    const kind = spec.kinds[state.value];
    expect(kind.icon).toBe(state.icon);
    expect(uk[kind.title]?.text).toBe(state.label);
    expect(uk[kind.action ?? "button.cancel"]?.text).toBe(state.action);
    for (const group of ["list", "search", "detail"])
      expect(spec.rules[group]).toContain(state.value);
  }
  const screensFor = (mode: string) =>
    scenarios
      .filter((s) => s.value === mode)
      .flatMap((s) => s.anchors)
      .sort();
  const loading = screensFor("loading");
  expect(loading).toEqual(screensFor("error"));
  expect(new Set(loading).size).toBe(loading.length);
  for (const id of [
    ...Object.keys(lists),
    "CHL-07",
    "TASK-09",
    "NOTE-11",
    "FILE-05",
    "CON-09",
    "CAL-35",
  ])
    expect(loading).toContain(id);
});

test("демо перевіряє поля у порядку макета з однією основною дією", () => {
  const forms = scenarios.filter((s) => s.resource === "name-form");
  expect(forms.map((s) => s.value).sort()).toEqual([
    "invalid",
    "offline",
    "save-error",
  ]);
  const flatten = (node: Node): Node[] => [
    node,
    ...(node.ch ?? []).flatMap(flatten),
  ];
  for (const id of forms.find((s) => s.value === "offline")!.anchors) {
    const nodes = flatten(getScreen(id));
    const fields = nodes.filter((n) => n.l?.k === "field");
    const extra = extraFields[id] ?? [];
    expect(fields, id).toHaveLength(1 + extra.length);
    for (const [i, label] of extra.entries()) {
      const before = nodes.slice(
        0,
        nodes.findIndex((n) => n === fields[i + 1]),
      );
      expect(before.findLast((n) => n.t)?.t, id).toBe(label);
    }
    const form = textForms[id];
    if (form) {
      const submit = nodes.filter(
        (n) => n.l?.k === "button" && n.n === "Button " + form.submit,
      );
      expect(submit, id).toHaveLength(1);
      const to = submit[0]?.l?.to ?? "";
      if (to === "back" || /^(done|undo):[^>]+$/.test(to)) {
        expect(
          all.some((s) => flatten(s).some((n) => n.l?.to === id)),
          id,
        ).toBe(true);
      } else expect(to, id).toMatch(/(?:^|>)[A-Z]+-\d+$/);
      expect(scenariosFor(id)).toEqual(
        forms.filter((s) => s.value !== "invalid" || !!form.error),
      );
      expect(fieldError(id, 0, "  ")).toBe(form.error ?? "");
      continue;
    }
    expect(
      nodes.filter((n) => n.l?.k === "button"),
      id,
    ).toHaveLength(1);
    expect(
      nodes.some((n) => n.t?.startsWith("Назва") || n.t === "Імʼя"),
      id,
    ).toBe(true);
    expect(scenariosFor(id)).toEqual(forms);
  }
});

test("пошук зберігає переходи й відкидає невидимі рядки та службові назви", () => {
  const content = (id: string) => {
    const body = getScreen(id).ch?.find((n) => n.n === "Content");
    if (!body) throw Error(id);
    return body;
  };
  const links = (n: Node): string[] =>
    n.l?.k === "row" ? [n.l.to] : (n.ch?.flatMap(links) ?? []);
  for (const id of searchPages) {
    const original = content(id);
    const result = searchContent(id, original, "", false);
    expect(links(result.node), id).toEqual(links(original));
    expect(result.count, id).toBeGreaterThan(0);
    expect(searchContent(id, original, "Невідомий запис", false).count).toBe(0);
    expect(
      scenariosFor(id)
        .map((s) => s.value)
        .sort(),
    ).toEqual(["error", "loading", "no-results", "offline"]);
  }
  expect(
    searchContent("CAL-07", content("CAL-07"), "  ПЛАНІРКА ", true).count,
  ).toBe(2);
  expect(
    searchContent("CHN-22", content("CHN-22"), "Оновив макет", false).count,
  ).toBe(0);
  expect(searchContent("CON-06", content("CON-06"), "Софія", true).count).toBe(
    1,
  );
  expect(searchContent("CON-06", content("CON-06"), "Литвин", true).count).toBe(
    0,
  );
  expect(
    searchContent("CON-06", content("CON-06"), "Литвин", false).count,
  ).toBe(1);
  expect(
    searchContent("NAV-08", withoutInvite(content("NAV-08")), "invite", false)
      .count,
  ).toBe(0);
});

test("валідація розрізняє адресу посилання, пошту й опис", () => {
  expect(fieldError("CAL-19", 0, "")).toBe("Введіть імʼя");
  expect(fieldError("CON-27", 0, "  ")).toBe("Введіть імʼя");
  expect(fieldError("CON-43", 2, "")).toBe("");
  expect(fieldError("CON-43", 2, "a@")).not.toBe("");
  expect(fieldError("CON-27", 2, "person@example.org")).toBe("");
  for (const value of ["", "example.org", "javascript:void(0)", "https://"])
    expect(fieldError("TASK-66", 1, value)).not.toBe("");
  expect(fieldError("TASK-66", 1, "https://example.org/plan")).toBe("");
  expect(fieldError("SPC-05", 1, "без адреси")).toBe("");
});

test("кожен вибір версії прив’язаний до окремої кнопки макета", () => {
  const nodes = (n: Node): Node[] => [n, ...(n.ch ?? []).flatMap(nodes)];
  for (const [id, choices] of Object.entries(resolutions)) {
    const buttons = nodes(getScreen(id)).filter(
      (n) => n.l?.k === "button" && !n.n.startsWith("Button Переглянути"),
    );
    expect(buttons.map((n) => n.n.slice(7))).toEqual(Object.keys(choices));
    expect(new Set(Object.values(choices)).size).toBe(buttons.length);
  }
});

test("джерела назв зіставлено з єдиним вузлом, пошук зберігає дію", () => {
  for (const [id, count, term, to] of [
    ["NOTE-01", 6, "  ПЛАН ", "NOTE-11"],
    ["NOTE-02", 3, "бюджет", "NOTE-25"],
    ["FILE-01", 5, "PRINT.XLSX", "FILE-06"],
    ["CHL-01", 6, "бондар", "MSG-02"],
    ["CHL-28", 4, "rust", "CHN-20"],
    ["FILE-12", 2, "video", "FILE-08"],
    ["TASK-95", 3, "афіша", "FILE-14"],
    ["NOTE-54", 6, "книжки", "toast:Відкриється в особистому просторі"],
  ] as const) {
    const { node, titles } = bindList(id, getScreen(id), "layout");
    expect(titles.size).toBe(count);
    expect(searchRows(node, lists[id], term).map((n) => n.l?.to)).toEqual([to]);
    expect(searchRows(node, lists[id], "Невідомий запис")).toHaveLength(0);
  }
});

test("варіанти доступні тільки на екранах, яким належать", () => {
  for (const entry of drawn)
    for (const id of entry.anchors) {
      expect(drawnFor(id, entry.value)?.target).toBe(entry.target);
      expect(getScreen(id).states.map(([key]) => key)).toContain(entry.target);
      expect(drawnFor(id, null)).toBeUndefined();
      expect(drawnFor(entry.target, entry.value)).toBeUndefined();
    }
  expect(drawnFor("FILE-05", "no-space")).toBeUndefined();
  expect(drawnFor("TASK-09", "sync-error")).toBeUndefined();
});

test("закритий файл не з’являється у списках, пошуку та деталях", () => {
  const containsFile = (n: Node): boolean =>
    !!n.t?.includes(fixture("files.invite.name")) || !!n.ch?.some(containsFile);
  const references = all.filter(containsFile);
  expect(references.length).toBeGreaterThan(0);
  for (const screen of references) {
    const next = getScreen(
      drawnFor(screen.id, "no-access")?.target ?? screen.id,
    );
    const visible = deniedFileView(next)
      ? getScreen("FILE-10")
      : withoutInvite(next);
    expect(containsFile(visible), screen.id).toBe(false);
  }
});

test("видалений чат не повертається через пошук або дані демо", () => {
  const reduced = prune({ chatGone: true }, getScreen("CHL-01"));
  const { node, titles } = bindList("CHL-01", reduced, "visible");
  expect(titles.size).toBe(5);
  expect(searchRows(node, lists["CHL-01"], "бондар")).toHaveLength(0);
  expect(() => bindList("CHL-01", reduced, "layout")).toThrow("прив’язки");
});

test("пошкоджені прив’язки не проходять перевірку", () => {
  expect(() => fixture("files.unknown.name")).toThrow("Немає даних");
  expect(() => fixture("files.print")).toThrow("Немає назви");
  const s = getScreen("FILE-01");
  expect(() => bindList("FILE-01", { ...s, ch: [s, s] }, "layout")).toThrow(
    "повтор вузла",
  );
});

test("поля списків відповідають джерелам даних та макету", () => {
  for (const [id, binding] of Object.entries(lists)) {
    const { fields, titles } = bindList(id, getScreen(id), "layout");
    expect(titles.size).toBe(Object.keys(binding).length);
    for (const [original, path] of fields)
      expect(original.t).toBe(fixture(path));
    const modes = scenariosFor(id).map((s) => s.value);
    expect(modes).toContain("offline");
    expect(modes).toContain("no-results");
    expect(new Set(modes).size).toBe(modes.length);
  }
});

test("підписи залежать від контексту списку", () => {
  const paths = (id: string) => [
    ...bindList(id, getScreen(id), "layout").fields.values(),
  ];
  expect(paths("CAL-05")).toContain("events.meeting.time");
  expect(paths("CON-01")).toContain("contacts.petro.company");
  expect(paths("CON-35")).not.toContain("contacts.petro.company");
  expect(paths("TASK-22")).toContain("tasks.print-call.meta");
  expect(paths("TASK-24")).not.toContain("tasks.print-call.meta");
  expect(paths("CHL-01")).toContain("chats.andrii.time");
  expect(paths("NOTE-02")).toContain("notes.plan.body");
});

test("пошук у різних просторах зберігає потрібну картку", () => {
  for (const [id, term, target] of [
    ["CON-01", "ірина", "CON-09"],
    ["CON-35", "Ірина", "CON-38"],
    ["CAL-05", "огляд", "CAL-35"],
    ["TASK-01", "фестиваль", "TASK-42"],
    ["TASK-06", "макет", "TASK-09"],
  ] as const) {
    const { node } = bindList(id, getScreen(id), "visible");
    expect(searchRows(node, lists[id], term).map((r) => r.l?.to)).toEqual([
      target,
    ]);
  }
});

test("пошук задач зберігає локальні назви, приховує відкладені й не дублює шаблон", () => {
  const state = empty();
  state.postponed.push("print-pay");
  state.added.push({
    id: "new-1",
    list: "TASK-22",
    title: "Передати лист",
    meta: "Сьогодні",
  });
  const screen = project(getScreen("TASK-22"), state);
  const { node } = bindList(screen.id, screen, "visible");
  const find = (q: string) =>
    searchRows(node, lists[screen.id], q).map((r) => r.task);
  expect(find("оплатити")).toEqual([]);
  expect(find("передати")).toEqual(["new-1"]);
  expect(find("стрічки")).toEqual(["ribbons"]);
});
