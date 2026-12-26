import { beforeEach, describe, expect, test } from "bun:test";
import json from "../src/generated/screens/s-TASK.json";
import * as tasks from "../src/tasks.ts";
import type { Node, Screen } from "../src/types.ts";

const screens = json as unknown as Record<string, Screen>;
const memory = new Map<string, string>();
const store: tasks.Store = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => void memory.set(k, v),
};
beforeEach(() => memory.clear());

const all = (n: Node): Node[] => [n, ...(n.ch?.flatMap(all) ?? [])];
const rows = (n: Node) => all(n).filter((x) => x.set === "Task row");
const view = (id: string) => tasks.project(screens[id], tasks.read(store));
/** заголовки секцій і назви задач у порядку на екрані */
const lines = (id: string) =>
  all(view(id).ch!.find((n) => n.n === "Content")!)
    .filter(
      (n) => n.n === "Назва" || / · \d+$/.test(n.t ?? "") || n.t === "СЬОГОДНІ",
    )
    .map((n) => n.t!);
const after = (id: string, header: RegExp) => {
  const l = lines(id);
  const from = l.findIndex((x) => header.test(x));
  return from < 0 ? [] : l.slice(from + 1);
};

describe("дані", () => {
  test("збігаються з макетом", () => {
    const seen = new Set<string>();
    for (const id of tasks.DATA.screens)
      for (const row of rows(screens[id])) {
        const text = (name: string) => all(row).find((n) => n.n === name)!.t;
        const seed = tasks.DATA.tasks.find((t) => t.title === text("Назва"));
        expect(seed, `${id}: ${text("Назва")}`).toBeDefined();
        // підпис тієї самої задачі в різних списках макета може відрізнятися
        expect(Boolean(seed!.done)).toBe(
          all(row).some((n) => n.i === "circle-check"),
        );
        seen.add(seed!.id);
      }
    expect([...seen].sort()).toEqual(tasks.DATA.tasks.map((t) => t.id).sort());
  });
  test("без змін екран лишається як намальований", () => {
    expect(lines("TASK-22")).toEqual([
      "Оплатити друк",
      "СЬОГОДНІ",
      "Подзвонити друкарні",
      "Купити стрічки",
      "Полити квіти",
      "ВИКОНАНІ · 1",
      "Забронювати сцену",
    ]);
  });
});

describe("сценарії", () => {
  test("виконана задача переходить у «Готово», лічильники оновлюються", () => {
    tasks.setDone(store, "stage-order", true);
    expect(after("TASK-06", /^ГОТОВО · 2$/)).toEqual([
      "Дозвіл міської ради",
      "Замовити сцену",
    ]);
    expect(lines("TASK-06")).toContain("ЗРОБИТИ · 1");
  });
  test("повернута в роботу — у «Сьогодні», порожня секція зникає", () => {
    tasks.setDone(store, "stage-book", false);
    expect(after("TASK-22", /^СЬОГОДНІ$/)).toContain("Забронювати сцену");
    expect(lines("TASK-22").some((x) => x.startsWith("ВИКОНАНІ"))).toBe(false);
  });
  test("секція виконаних з'являється там, де її не намальовано", () => {
    tasks.setDone(store, "poster-idea", true);
    expect(after("TASK-23", /^ВИКОНАНІ · 1$/)).toEqual(["Ідея для афіші"]);
  });
  test("стан спільний для списків", () => {
    tasks.setDone(store, "print-call", true);
    for (const id of ["TASK-22", "TASK-24"])
      expect(after(id, /^ВИКОНАНІ/)).toContain("Подзвонити друкарні");
  });
  test("відкладена зникає й повертається", () => {
    tasks.setPostponed(store, "flowers", true);
    expect(lines("TASK-22")).not.toContain("Полити квіти");
    tasks.setPostponed(store, "flowers", false);
    expect(lines("TASK-22")).toContain("Полити квіти");
  });
  test("створена задача зберігається у своєму списку, порожня — ні", () => {
    expect(tasks.add(store, "  ", "TASK-23")).toBe(false);
    expect(tasks.add(store, "Купити воду", "TASK-23")).toBe(true);
    expect(lines("TASK-23")).toContain("Купити воду");
    expect(lines("TASK-22")).not.toContain("Купити воду");
    tasks.setDone(store, "new-1", true);
    expect(after("TASK-23", /^ВИКОНАНІ/)).toEqual(["Купити воду"]);
  });
  test("координати рядків унікальні, намальований екран не змінюється", () => {
    const before = JSON.stringify(screens["TASK-22"]);
    tasks.add(store, "Купити воду", "TASK-22");
    const keys = rows(view("TASK-22")).map((r) => String(r.r));
    expect(new Set(keys).size).toBe(keys.length);
    expect(JSON.stringify(screens["TASK-22"])).toBe(before);
  });
  test("зіпсоване сховище не ламає екран", () => {
    memory.set("vida:tasks", "{");
    expect(tasks.read(store)).toEqual(tasks.empty());
  });
});
