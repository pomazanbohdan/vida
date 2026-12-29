import { expect, test } from "bun:test";
import { chatStates } from "./states.ts";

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
  const result = chatStates([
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
  expect(result.review.map((r) => r.value)).toEqual(["loading"]);
});

test("доступ до файлу і доставка повідомлення незалежні", () => {
  const { matches } = chatStates([
    sample("MSG-29", "msg.file_no_access", "msg.delivered_of", "field.message"),
  ]);
  expect(matches[0]?.facts.map((f) => [f.resource, f.value])).toEqual([
    ["delivery", "group-count"],
    ["file", "no-access"],
  ]);
});

test("перевірка прав і карантин чернетки не залежать від індикатора мережі", () => {
  const { matches } = chatStates([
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
  const result = chatStates(screens);
  expect(result.scanned).toBe(3);
  expect(result.review.map((r) => r.value)).toEqual(["not-sent"]);
  expect(result.unclassifiedVariants).toEqual(["MSG-45"]);
  expect(
    chatStates([
      ...screens,
      sample("MSG-99", "field.message", "msg.status.failed"),
    ]).review,
  ).toEqual([]);
});

test("порожні нотатки не закривають прогалину списку чатів", () => {
  const result = chatStates([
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
  expect(result.review.map((r) => r.value)).toEqual(["empty"]);
});

test("два індикатори доставки мають окремі джерела в макеті", () => {
  const { matches } = chatStates([
    sample("MSG-52", "msg.synced", "msg.sending"),
  ]);
  expect(matches[0]?.facts.map((f) => f.nodes)).toEqual([
    ["msg.sending"],
    ["msg.synced"],
  ]);
});

test("запит доступу ще не відкриває файл", () => {
  const { matches } = chatStates([sample("MSG-31", "msg.request_sent")]);
  expect(matches[0]?.facts.map((f) => f.value)).toEqual([
    "no-access",
    "request-sent",
  ]);
});
