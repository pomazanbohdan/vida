import { expect, test } from "bun:test";
import { patterns } from "./state-rules.ts";
import { screenStates, type StateCache } from "./states.ts";

function sample(screen: string, ...keys: string[]) {
  return {
    screen,
    states: [] as string[],
    root: {
      id: "root",
      kit: "frame",
      children: keys.map((key) => ({ id: key, kit: "text", text: { key } })),
    },
  };
}

test("недоступний релей не ховає локальні результати й не означає офлайн", () => {
  const base = sample("CHL-07", "chat.chl07.public_channels_relays");
  base.states.push("CHL-08", "CHL-09");
  const result = screenStates([
    sample(
      "CHL-08",
      "chat.chl08.relays_unavailable_searching_this_device",
      "chat.chl07.my_chats_and_channels",
    ),
    sample("CHL-09", "state.no_results", "field.search"),
    base,
  ]);
  expect(result.matches[0]?.variantOf).toEqual(["CHL-07"]);
  expect(result.matches[0]?.facts.map((f) => f.value)).toEqual([
    "partial",
    "unavailable",
  ]);
  expect(result.matches[1]?.facts.map((f) => f.value)).toEqual(["no-results"]);
  expect(result.review.map((r) => r.value)).toEqual([
    "offline",
    "loading",
    "error",
  ]);
});

test("розбіжність номера потребує обох способів вирішення", () => {
  const base = sample("CON-20");
  base.states.push("CON-22");
  const keys = ["con.number_changed_here_and_phone", "con.keep_in_vida"];
  expect(
    screenStates([base, sample("CON-22", ...keys)]).review.map((r) => r.value),
  ).toEqual(["conflict"]);
  expect(
    screenStates([base, sample("CON-22", ...keys, "con.take_from_phone")])
      .review,
  ).toEqual([]);
});

test("доступ до файлу і доставка повідомлення незалежні", () => {
  const { matches } = screenStates([
    sample("MSG-29", "msg.file_no_access", "msg.delivered_of", "field.message"),
  ]);
  expect(matches[0]?.facts.map((f) => [f.resource, f.value])).toEqual([
    ["delivery", "group-count"],
    ["file", "no-access"],
  ]);
});

test("перевірка прав і карантин чернетки не залежать від індикатора мережі", () => {
  const { matches } = screenStates([
    sample("NAV-10", "status.offline", "nav.rights_need_check"),
    sample(
      "NAV-11",
      "status.online",
      "nav.space_locked",
      "nav.draft_saved_after_check",
    ),
  ]);
  expect(matches.map((m) => m.facts.map((f) => f.value))).toEqual([
    ["offline", "check-required"],
    ["locked", "quarantined"],
  ]);
});

test("довідка та меню не є станом доставки, невідомі варіанти видно", () => {
  const base = sample("MSG-01", "status.waiting");
  base.states.push("MSG-45", "ACT-02");
  const screens = [
    base,
    sample("MSG-45"),
    sample("MSG-53", "msg.status_help", "msg.status.failed"),
    sample("ACT-02"),
  ];
  const result = screenStates(screens);
  expect(result.scanned).toBe(4);
  expect(result.review.map((r) => r.value)).toEqual(["not-sent"]);
  expect(result.unclassifiedVariants).toEqual(["MSG-45", "ACT-02"]);
  const failed = sample("MSG-99", "field.message", "msg.status.failed");
  expect(screenStates([...screens, failed]).review).toEqual(result.review);
  base.states.push("MSG-99");
  expect(screenStates([...screens, failed]).review).toEqual([]);
});

test("порожні нотатки не закривають прогалину списку чатів", () => {
  const result = screenStates([
    sample(
      "CHL-01",
      "tab.all",
      "chat.space_chat",
      "chat.saved_messages",
      "chat.preview.you",
    ),
    sample("NAV-28", "nav.no_notes", "action.create_note"),
    sample("CHL-18", "chat.saved_messages", "field.message"),
  ]);
  expect(result.matches.map((m) => m.facts.length)).toEqual([1, 1]);
  expect(result.review.map((r) => r.value).sort()).toEqual([
    "empty",
    "error",
    "loading",
    "no-results",
    "offline",
  ]);
});

test("два індикатори доставки мають окремі джерела в макеті", () => {
  const { matches } = screenStates([
    sample("MSG-52", "msg.synced", "msg.sending"),
  ]);
  expect(matches[0]?.facts.map((f) => f.nodes)).toEqual([
    ["msg.sending"],
    ["msg.synced"],
  ]);
});

test("запит доступу ще не відкриває файл", () => {
  const { matches } = screenStates([sample("MSG-31", "msg.request_sent")]);
  expect(matches[0]?.facts.map((f) => f.value)).toEqual([
    "no-access",
    "request-sent",
  ]);
});

test("прогалина належить конкретному екрану, навіть коли в розділі є збіг", () => {
  const list = sample("CHL-01", "tab.all");
  const search = sample("CHL-07", "field.search", "tab.all", "state.empty");
  expect(
    screenStates([list, search])
      .review.filter((r) => r.value === "empty" || r.value === "loading")
      .map((r) => r.anchors),
  ).toEqual([["CHL-01"], ["CHL-01"], ["CHL-07"]]);
  const group = sample("MSG-01", "field.message", "msg.status.failed");
  expect(screenStates([group, sample("MSG-02")]).review[0]?.anchors).toEqual([
    "MSG-02",
  ]);
});

test("довідки, факти та екрани без збігів утворюють неперетинні групи", () => {
  const out = screenStates([
    sample("FILE-13", "file.not_downloaded"),
    sample("SPC-78", "status.offline"),
    sample("FILE-08", "file.not_downloaded"),
    sample("NOTE-01"),
  ]);
  expect(out.reference).toEqual(["FILE-13", "SPC-78"]);
  expect(out.matches.map((m) => m.screen)).toEqual(["FILE-08"]);
  expect(out.unclassified).toEqual(["NOTE-01"]);
});

test("зміна правила зачіпає один розділ, повний і швидкий результат збігаються", () => {
  const ir = [
    sample("NOTE-26", "status.offline"),
    sample("SPC-81", "spc.access_revoked"),
    sample("MSG-52", "msg.sending"),
  ];
  const cache: StateCache = new Map();
  const first = screenStates(ir, cache);
  const changed: string[] = [];
  expect(screenStates(ir, cache, changed)).toEqual(first);
  expect(changed).toEqual([]);
  const saved = patterns.MSG;
  try {
    patterns.MSG = [];
    const after = screenStates(ir, cache, changed);
    expect(changed).toEqual(["MSG"]);
    expect(after).toEqual(screenStates(ir));
    expect(after.matches.map((m) => m.screen)).toEqual(["NOTE-26", "SPC-81"]);
  } finally {
    patterns.MSG = saved;
  }
});
