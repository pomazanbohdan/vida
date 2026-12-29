import type { IrNode } from "./ir.ts";

type Screen = { screen: string; root: IrNode; states: string[] };
type Layer = "access" | "content" | "action" | "connection" | "resource";
type Fact = {
  layer: Layer;
  resource: string;
  value: string;
  evidence: string[];
  nodes: string[];
};
type Pattern = [
  layer: Layer,
  resource: string,
  value: string,
  ...keys: [string, ...string[]],
];

// Ключі одного рядка мають бути присутні разом. Кілька рядків можуть збігтися.
// Це спостереження за макетом, не дозвіл на читання чи виконання дії.
const patterns: Record<string, Pattern[]> = {
  CHL: [
    ["content", "chat-list", "present", "tab.all", "chat.space_chat"],
    [
      "content",
      "chat-list",
      "present",
      "chat.saved_messages",
      "chat.preview.you",
    ],
    ["content", "chat-list", "empty", "tab.all", "state.empty"],
    ["content", "chat-search", "loading", "field.search", "state.loading"],
    [
      "content",
      "chat-list",
      "present",
      "tab.channels",
      "chat.preview.public_channel",
    ],
    ["content", "chat-search", "present", "chat.chl07.public_channels_relays"],
    [
      "content",
      "chat-search",
      "partial",
      "chat.chl08.relays_unavailable_searching_this_device",
      "chat.chl07.my_chats_and_channels",
    ],
    [
      "connection",
      "relay",
      "unavailable",
      "chat.chl08.relays_unavailable_searching_this_device",
    ],
    [
      "content",
      "chat-search",
      "no-results",
      "field.search",
      "state.no_results",
    ],
    [
      "content",
      "channel-link",
      "error",
      "chat.chl25.channel_not_opened",
      "button.retry",
    ],
  ],
  MSG: [
    ["resource", "delivery", "waiting", "status.waiting"],
    ["resource", "delivery", "on-device", "msg.on_device"],
    ["resource", "delivery", "sending", "msg.sending"],
    ["resource", "delivery", "not-sent", "msg.status.failed", "field.message"],
    ["resource", "delivery", "synced", "msg.synced"],
    ["resource", "delivery", "delivered", "msg.delivered_at"],
    ["resource", "delivery", "read", "msg.read_at"],
    ["resource", "delivery", "group-count", "msg.delivered_of"],
    ["resource", "delivery", "undelivered", "msg.undelivered_retry"],
    [
      "resource",
      "delivery",
      "undelivered",
      "msg.undelivered",
      "msg.relay_dropped",
    ],
    ["resource", "message", "not-saved", "msg.no_space"],
    ["resource", "message", "scheduled", "msg.scheduled_tomorrow"],
    ["resource", "file", "not-downloaded", "msg.file_not_loaded"],
    ["resource", "file", "downloading", "msg.file_loading"],
    ["resource", "upload", "waiting-wifi", "msg.waiting_wifi"],
    ["access", "file", "no-access", "msg.file_no_access"],
    ["access", "file", "no-access", "msg.request_sent"],
    ["access", "file-recipients", "partial", "msg.members_no_access"],
    ["access", "file-recipients", "no-access", "msg.time_no_access"],
    ["action", "file", "cannot-share", "msg.cannot_share"],
    ["action", "file", "open-to-all", "msg.open_to_all", "msg.all_will_see"],
    ["action", "file", "request-sent", "msg.request_sent"],
    ["access", "photos", "no-access", "msg.no_photo_access"],
    ["access", "microphone", "no-access", "msg.no_mic"],
    ["access", "location", "no-access", "msg.no_location_permission"],
    ["connection", "live-location", "disconnected", "msg.updated_min_offline"],
    ["action", "message", "slow-mode", "msg.slow_mode_wait"],
    ["action", "community", "join", "msg.join_community"],
    ["content", "delivery-help", "reference", "msg.status_help"],
  ],
  NAV: [
    ["content", "notes", "empty", "nav.no_notes", "action.create_note"],
    [
      "content",
      "search",
      "no-results",
      "state.no_results",
      "button.clear_filters",
    ],
    ["content", "search", "partial", "nav.search_local_only", "field.search"],
    ["resource", "file", "not-downloaded", "nav.file_not_downloaded_item"],
    ["connection", "network", "offline", "status.offline"],
    ["access", "space", "check-required", "nav.rights_need_check"],
    ["access", "space", "locked", "nav.space_locked"],
    ["access", "space", "revoked", "spc.access_revoked"],
    ["content", "notification", "access-terminated", "nav.access_terminated"],
    [
      "action",
      "draft",
      "quarantined",
      "nav.space_locked",
      "nav.draft_saved_after_check",
    ],
    ["resource", "external-action", "not-performed", "nav.not_performed"],
  ],
};

// Кандидати для обговорення, а не вимога малювати окремий екран.
const candidates: Pattern[] = [
  ["content", "chat-list", "empty", "CHL-01"],
  ["content", "chat-search", "loading", "CHL-07"],
  ["resource", "delivery", "not-sent", "MSG-01", "MSG-02"],
  ["access", "space", "revoked", "NAV-10"],
];

export function chatStates(ir: Screen[]) {
  const matches: { screen: string; facts: Fact[] }[] = [];
  const scanned = new Set<string>();
  const variants = new Map<string, string[]>();
  for (const { screen, root, states } of ir) {
    const rules = patterns[screen.split("-")[0]];
    if (!rules) continue;
    scanned.add(screen);
    for (const id of states) {
      const parents = variants.get(id) ?? [];
      parents.push(screen);
      variants.set(id, parents);
    }
    const keys = new Map<string, string[]>();
    function visit(node: IrNode) {
      if (node.text && "key" in node.text) {
        const ids = keys.get(node.text.key) ?? [];
        ids.push(node.id);
        keys.set(node.text.key, ids);
      }
      node.children?.forEach(visit);
    }
    visit(root);
    const facts: Fact[] = [];
    for (const [layer, resource, value, ...evidence] of rules) {
      if (!evidence.every((k) => keys.has(k))) continue;
      if (
        facts.some(
          (f) =>
            f.layer === layer && f.resource === resource && f.value === value,
        )
      )
        continue;
      const nodes = evidence.flatMap((k) => keys.get(k) ?? []);
      facts.push({ layer, resource, value, evidence, nodes });
    }
    if (facts.length) matches.push({ screen, facts });
  }
  const mapped = new Set(matches.map((m) => m.screen));
  const review = candidates.flatMap(([layer, resource, value, ...anchors]) =>
    anchors.some((id) => scanned.has(id)) &&
    !matches.some((m) =>
      m.facts.some(
        (f) =>
          f.layer === layer && f.resource === resource && f.value === value,
      ),
    )
      ? [{ layer, resource, value, anchors }]
      : [],
  );
  return {
    scanned: scanned.size,
    matches: matches.map((m) => ({
      ...m,
      variantOf: variants.get(m.screen) ?? [],
    })),
    review,
    unclassifiedVariants: [...variants.keys()].filter(
      (id) => scanned.has(id) && !mapped.has(id),
    ),
  };
}
