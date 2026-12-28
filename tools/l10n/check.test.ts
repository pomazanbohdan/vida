import { expect, test } from "bun:test";
import { catalogs, check, hash, parse } from "./check.ts";

const en = { "a.b": { text: "Hi {$name}" } };
const ok = { text: "Привіт, {$name}", source: hash("Hi {$name}") };

test("зайві дужки й повторені варіанти відхиляються", () => {
  const head = ".input {$n :integer}\n.match $n\n";
  for (const body of ["one {{a {$n}}\n* {{c}}", "one {{a {oops}}\n* {{c}}", "one {{a}}\none {{b}}\n* {{c}}", "* {{a}}\n* {{b}}"])
    expect(check({ en: { k: { text: head + body } } }, "en").length).toBeGreaterThan(0);
});

test("зламаний варіант між справними не поглинається", () => {
  const catalog = { k: { text: ".input {$n :integer}\n.match $n\none {{a}}\nbroken {{b}}\n* {{c}}" } };
  expect(check({ en: catalog }, "en").join()).toContain("зламаний варіант");
});

test("каталоги репозиторію цілі", async () => {
  const { base, all } = await catalogs();
  expect(check(all, base)).toEqual([]);
});
test("кожен дефект із таблиці гейта видно", () => {
  const bad = (uk: object) => check({ en, uk: uk as typeof en }, "en").join();
  expect(bad({ "a.b": ok })).toBe("");
  expect(bad({})).toContain("немає a.b");
  expect(bad({ "a.b": ok, "c.d": ok })).toContain("зайвий c.d");
  expect(bad({ "a.b": { ...ok, text: "Привіт" } })).toContain("інші аргументи");
  expect(bad({ "a.b": { ...ok, source: "000000" } })).toContain("застарілий");
  expect(() => parse(".input {$n :integer}\n.match $n\none {{x}}")).toThrow("немає варіанта *");
});
test("простий рядок замість множини провалює", () => {
  const msg = ".input {$n :integer}\n.match $n\none {{{$n} file}}\n* {{{$n} files}}";
  const uk = { k: { text: "{$n} файл", source: hash(msg) } };
  expect(check({ en: { k: { text: msg } }, uk }, "en").join()).toContain("немає множини");
});
test("відсутня форма множини провалює", () => {
  const msg = ".input {$n :integer}\n.match $n\none {{{$n} файл}}\n* {{{$n} файлу}}";
  expect(check({ en: { k: { text: msg } }, uk: { k: { text: msg, source: hash(msg) } } }, "en").join()).toContain("few");
});
