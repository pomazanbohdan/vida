import { home } from "../test-app/src/moves.ts";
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
      owns: {},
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

test("аркуш з особистої розмови повертає в неї, а не в командну", () => {
  expect(home(["CHL-28", "MSG-02", "MSG-11", "MSG-12"], "MSG-13")).toBe("MSG-02");
  expect(home(["CHL-01", "MSG-01", "MSG-11", "MSG-12"], "MSG-13")).toBe("MSG-13");
  expect(home(["CHL-18"], "FILE-01")).toBe("FILE-01");
});
