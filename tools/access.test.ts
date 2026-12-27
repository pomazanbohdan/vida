import { expect, test } from "bun:test";
import { check, spaceOf } from "./access.ts";

const screen = (...to: string[]) => ({
  links: to.map((t) => ({ to: t, k: "row", r: [] })),
  states: [],
});

test("чужий простір і дії з перегляду ловляться, застарілий борг теж", () => {
  const found = check(
    {
      spaces: {},
      switches: { "*>NAV-03": "" },
      readonly: { гість: { screens: ["G-01"], may: ["toast:*"] } },
      debt: { "A-01>Z-99": "" },
      shared: [],
    },
    {
      "A-01": screen("B-01", "NAV-03", "done:Ок>B-01"),
      "B-01": screen("back"),
      "NAV-03": screen(),
      "G-01": screen("toast:ні", "B-01"),
    },
    { "A-01": "особистий", "B-01": "команда", "NAV-03": "команда" },
  );
  expect(found.map((f) => f.split(" ")[0])).toEqual([
    "A-01>B-01",
    "G-01>B-01",
    "A-01>Z-99:",
  ]);
});

test("дві назви в шапці — простір невідомий", () => {
  const spaces = { а: "^А$", б: "^Б$" };
  const top = (t: string) => ({ t, r: [0, 10] });
  expect(spaceOf({ r: [], ch: [top("А")] }, spaces)).toBe("а");
  expect(spaceOf({ r: [], ch: [top("А"), top("Б")] }, spaces)).toBe("");
});
