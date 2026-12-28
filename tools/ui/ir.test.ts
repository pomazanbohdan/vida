import { expect, test } from "bun:test";
import { action, lookup, missing, screenIr } from "./ir.ts";
import type { Screen } from "../../test-app/src/types.ts";

const known = new Set(["AAA-01", "AAA-02"]);
const sheets = new Set(["AAA-02"]);
const box = (extra: object) => ({ n: "Frame", r: [0, 0, 1, 1], ...extra });
const screen = (ch: object[]) => ({ ...box({ ch }), id: "AAA-01", name: "AAA-01 Тест", states: [], hot: [] }) as unknown as Screen;

test("дії типізовані, аркуш відрізняється від переходу", () => {
  expect(action("AAA-02", sheets, known)).toEqual({ type: "sheet", to: "AAA-02" });
  expect(action("confirm:Видалити?|Видалити|done:Видалено>AAA-01", sheets, known)).toEqual({
    type: "confirm",
    title: "Видалити?",
    button: "Видалити",
    then: { type: "done", text: "Видалено", to: "AAA-01" },
  });
});
test("невідома ціль і невідомий компонент зупиняють збірку", () => {
  expect(() => action("AAA-09", sheets, known)).toThrow("немає екрана");
  expect(() => action("fly:away", sheets, known)).toThrow("невідома дія");
  expect(() => screenIr(screen([box({ set: "Нове" })]), { fig: {} }, sheets, known)).toThrow("не описаний");
});
test("стан перемикача, аргумент дії й місце накладеного вузла не губляться", () => {
  const react = (a: string) => box({ l: { to: "back", k: "button", a } });
  const ir = screenIr(screen([box({ role: "switch", checked: true }), react("👍"), react("❤️"), box({ abs: true })]), { fig: {} }, sheets, known);
  const [toggle, up, heart, abs] = ir.children!;
  expect([toggle?.role, toggle?.checked]).toEqual(["switch", true]);
  expect([up?.source?.arg, heart?.source?.arg]).toEqual(["👍", "❤️"]);
  expect(abs?.rect).toEqual([0, 0, 1, 1]);
});
test("лічильник дістає ключ з аргументом, пропуск у закритому розділі видно", () => {
  const find = lookup([["onb.step", "КРОК {$n} З 5"], ["b.save", "Зберегти"]]);
  expect(find("КРОК 3 З 5")).toEqual({ key: "onb.step", args: { n: "3" } });
  expect(find("КРОК три З 5")).toBeUndefined();
  const named = lookup([["s", "ПРОСТІР «{$name}»"], ["g", "Привіт, {$name}"]]);
  expect(named("ПРОСТІР «МАЯК»")).toEqual({ key: "s", args: { name: "МАЯК" } });
  expect(named("Привіт, світе")).toBeUndefined();
  const free = lookup([["y", "Ви: {$text}", ["CHL"]], ["d", "Ви: {$text} · доставлено", ["CHL"]], ["p", ".input {$n :integer}\n.match $n\none {{{$n} чат}}\n* {{{$n} чатів}}"]]);
  expect(free("Ви: дякую · доставлено", "CHL")).toEqual({ key: "d", args: { text: "дякую" } });
  expect(free("Ви: схему додано · пн", "FRM")).toBeUndefined();
  expect(free("Ви: дякую", "CHL")).toEqual({ key: "y", args: { text: "дякую" } });
  expect(free("5 чатів")).toEqual({ key: "p", args: { n: "5" } });
  const ir = screenIr(screen([box({ t: "Нове" }), box({ t: "Дані" }), box({ t: "•" })]), { fig: {} }, sheets, known, find);
  expect(missing([{ screen: "AAA-01", root: ir }], ["AAA"], new Set(["Дані"]))).toEqual(["AAA-01: «Нове»"]);
  expect(missing([{ screen: "AAA-01", root: ir }], [], new Set())).toEqual([]);
});
test("однакові сусіди мають різні стабільні ID", () => {
  const ir = screenIr(screen([box({}), box({})]), { fig: {} }, sheets, known);
  expect(ir.children!.map((c) => c.id)).toEqual(["AAA-01/Frame", "AAA-01/Frame[1]"]);
});
