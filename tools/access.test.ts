import { home, messageMoves, scheduleTo } from "../test-app/src/moves.ts";
import { expect, test } from "bun:test";

test("власне меню особистої розмови і команди відрізняється", () => {
  expect(messageMoves("MSG-02", true)).toEqual({ reply: "toast:Відкриється в цій розмові", hold: "MSG-45" });
  expect(messageMoves("MSG-02", false)?.hold).toBe("MSG-48");
  expect(messageMoves("MSG-01", false)).toEqual({ reply: "ACT-04", hold: "ACT-02" });
  expect(messageMoves("MSG-01", true)?.hold).toBe("ACT-01");
});

test("попередній перегляд і спільнота не відкривають командну дію", () => {
  expect(messageMoves("MSG-55", false)).toBeNull();
  expect(messageMoves("INF-11", true)).toBeNull();
  expect(messageMoves("CHN-03", true)?.hold).toBe("toast:Відкриється в цій розмові");
  expect(scheduleTo("MSG-55")).toBe("toast:Відкриється в цій розмові");
  expect(scheduleTo("MSG-01")).toBe("MSG-05");
});

test("аркуш з особистої розмови повертає в неї, а не в командну", () => {
  expect(home(["CHL-28", "MSG-02", "MSG-11", "MSG-12"], "MSG-13")).toBe("MSG-02");
  expect(home(["CHL-01", "MSG-01", "MSG-11", "MSG-12"], "MSG-13")).toBe("MSG-13");
  expect(home(["CHL-18"], "FILE-01")).toBe("FILE-01");
});
