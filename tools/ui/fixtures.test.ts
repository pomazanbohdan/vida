import { expect, test } from "bun:test";
import {
  bindList,
  fixture,
  lists,
  searchRows,
} from "../../test-app/src/fixtures.ts";
import { prune } from "../../test-app/src/state.ts";
import { screens } from "./ir.ts";

const all = await screens();
function getScreen(id: string) {
  const found = all.find((s) => s.id === id);
  if (!found) throw Error(id);
  return found;
}

test("джерела назв зіставлено з єдиним вузлом, пошук зберігає дію", () => {
  for (const [id, count, term, to] of [
    ["NOTE-01", 6, "  ПЛАН ", "NOTE-11"],
    ["NOTE-02", 3, "бюджет", "NOTE-25"],
    ["FILE-01", 5, "PRINT.XLSX", "FILE-06"],
    ["CHL-01", 6, "бондар", "MSG-02"],
  ] as const) {
    const { node, titles } = bindList(id, getScreen(id), "layout");
    expect(titles.size).toBe(count);
    expect(searchRows(node, lists[id], term).map((n) => n.l?.to)).toEqual([to]);
    expect(searchRows(node, lists[id], "Невідомий запис")).toHaveLength(0);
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
