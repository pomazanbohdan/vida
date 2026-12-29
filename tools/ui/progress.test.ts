import { packets, validate } from "./classify.ts";
import { expect, test } from "bun:test";
import { measure } from "./progress.ts";
import { screens } from "./ir.ts";
import { scenarios } from "../../test-app/src/scenarios.ts";

const all = await screens();
const sample = all.slice(0, 2);
const id = sample[0]?.id ?? "";
const spec = {
  kinds: { error: {}, offline: {}, loading: {}, "no-access": {} },
  rules: {
    list: ["offline", "loading"],
    search: ["loading", "error"],
    form: ["error", "offline"],
    detail: ["no-access"],
  },
  scope: [{ types: ["list", "search"], screens: [id] }],
  exceptions: {},
};
const binding = (value: string) => ({
  anchors: [id],
  resource: "sample",
  value,
});

test("однаковий стан на одному екрані рахується один раз, додатковий не збільшує відсоток", () => {
  const result = measure(sample, spec, [
    binding("loading"),
    binding("conflict"),
  ]);
  expect(result.summary).toMatchObject({
    classified: 1,
    unclassified: 1,
    registered: 2,
    covered: 1,
    required: 3,
    remaining: 2,
    percent: 33.3,
  });
  expect(result.rows[0]?.missing).toEqual(["offline", "error"]);
  expect(result.unclassified[0]?.id).toBe(sample[1]?.id);
  expect(measure(sample, spec, []).summary.remaining).toBe(3);
});

test("порожній список без дії створення лишається в залишку", () => {
  const list = {
    ...spec,
    kinds: { empty: {} },
    rules: { list: ["empty"] },
    scope: [{ types: ["list"], screens: [id] }],
  };
  const empty = binding("empty");
  const partial = measure(sample, list, [empty]);
  expect(partial.summary).toMatchObject({
    covered: 0,
    remaining: 1,
    incomplete: 1,
  });
  expect(partial.rows[0]?.incomplete.empty).toBe("Немає дії створення");
  expect(
    measure(sample, list, [{ ...empty, create: ["missing", "Створити"] }])
      .summary.covered,
  ).toBe(0);
  expect(
    measure(sample, list, [{ ...empty, create: [id, "Створити"] }]).summary
      .complete,
  ).toBe(1);
});

test("помилка збереження покриває форму, закрите вкладення не закриває ресурс", () => {
  const form = { ...spec, scope: [{ types: ["form"], screens: [id] }] };
  expect(
    measure(sample, form, [binding("save-error")]).rows[0]?.missing,
  ).toEqual(["offline"]);
  expect(measure(sample, spec, [binding("save-error")]).summary.covered).toBe(
    0,
  );
  const detail = { ...spec, scope: [{ types: ["detail"], screens: [id] }] };
  const file = { ...binding("no-access"), attachment: true };
  expect(measure(sample, detail, [file]).summary.remaining).toBe(1);
  expect(
    measure(sample, detail, [file, binding("resource-denied")]).summary
      .complete,
  ).toBe(1);
});

test("невідомі екрани, правила та повтори не дають хибного прогресу", () => {
  expect(() =>
    measure(sample, spec, [binding("offline"), binding("offline")]),
  ).toThrow("Повтор сценарію");
  expect(() =>
    measure(sample, { ...spec, scope: spec.scope.concat(spec.scope) }, []),
  ).toThrow("Повтор типу");
  expect(() =>
    measure(
      sample,
      { ...spec, scope: [{ types: ["missing"], screens: [id] }] },
      [],
    ),
  ).toThrow("Невідоме правило");
  expect(() => measure([], spec, [])).toThrow("Невідомий екран");
});

test("звіт за поточними макетами розподіляє всі екрани та всі обов’язкові пари", async () => {
  const source = Bun.file(
    new URL("../../spec/ui/states.yaml", import.meta.url),
  );
  const config = Bun.YAML.parse(await source.text()) as Parameters<
    typeof measure
  >[1];
  const { summary, rows, unclassified, separate, byState } = measure(
    all,
    config,
    scenarios,
  );
  expect(
    new Set([...rows, ...unclassified, ...separate].map((row) => row.id)).size,
  ).toBe(all.length);
  expect(summary.registered).toBe(scenarios.flatMap((s) => s.anchors).length);
  expect(summary.remaining).toBe(rows.flatMap((row) => row.missing).length);
  expect(summary.remaining).toBe(
    Object.values(byState).flatMap((row) => row.missing).length,
  );
  expect(summary.required).toBe(summary.remaining + summary.covered);
});

test("окремий екран не збільшує покриття або кількість реалізованих екранів", () => {
  const other = sample[1].id;
  const cfg = { ...spec, standalone: [{ reason: "меню", screens: [other] }] };
  expect(measure(sample, cfg, []).summary).toMatchObject({
    classified: 2,
    standalone: 1,
    applicable: 1,
    complete: 0,
    required: 3,
    covered: 0,
    unclassified: 0,
  });
  for (const screens of [[id], [other, other], ["UNKNOWN"]])
    expect(() =>
      measure(
        sample,
        { ...spec, standalone: [{ reason: "меню", screens }] },
        [],
      ),
    ).toThrow("standalone");
});
test("пакети зберігають розділи й не перетинаються", () => {
  const parts = packets(all);
  expect(parts).toHaveLength(3);
  expect(
    parts
      .flat()
      .map((s) => s.id)
      .sort(),
  ).toEqual(all.map((s) => s.id).sort());
  const sections = parts.flatMap((p) => [
    ...new Set(p.map((s) => s.id.split("-")[0])),
  ]);
  expect(new Set(sections).size).toBe(sections.length);
  expect(packets([])).toEqual([]);
});
test("рішення агентів допускають кілька правил і відхиляють неповні або суперечливі відповіді", () => {
  expect(validate([id], { list: [id], search: [id] })).toEqual([
    { id, types: ["list", "search"] },
  ]);
  for (const data of [
    {},
    { list: ["UNKNOWN"] },
    { list: [id, id] },
    { list: [id], other: [id] },
    { review: [id], form: [id] },
    { missing: [id] },
    { list: id },
  ])
    expect(() => validate([id], data)).toThrow();
});
