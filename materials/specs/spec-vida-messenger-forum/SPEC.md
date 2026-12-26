---
id: SPEC-vida-messenger-forum
status: draft
companions:
  - messaging-cases.md
  - conversation-ownership-options.md
  - ../../planning-artifacts/prds/prd-vida-2026-09-22/prd.md
  - ../../planning-artifacts/ux-designs/ux-vida-2026-09-22/EXPERIENCE.md
  - ../../../docs/01-product/v1-replacement-bundle.md
  - ../../../docs/04-specifications/operation-finality-contract.md
  - ../../../docs/04-specifications/durable-delivery-contract.md
  - ../../../docs/04-specifications/sync-presence-status-model.md
  - ../spec-vida-call-control/SPEC.md
sources: []
---

> **Release-1 product kernel.** Approved Messenger/Forum scope is captured here without selecting an unapproved direct-chat ownership model, moderation policy or OQ-0065 publication wire profile.

# VIDA Messenger and Forum

## Why

People coordinating personal and team work need quick conversation and durable, structured discussion beside their notes, tasks and files. VIDA must provide both within its Space model, remain usable offline, and show honestly whether a message is saved, published, delivered or read.

## Capabilities

- **CAP-1**
  - **intent:** Authorized people can hold direct and group conversations across their VIDA devices.
  - **success:** Text, voice message and file composition survive a confirmed offline local save and restart, then synchronize without a duplicate logical message.
- **CAP-2**
  - **intent:** A sender can understand the actual publication and delivery state of each message.
  - **success:** UI uses the distinct evidence thresholds in `messaging-cases.md`: durable origin commit for local save, independent authorized application-replica receipt for “synchronized”, mailbox retention only for “stored for delivery”, qualifying recipient receipt for “delivered”, and a separate privacy-permitted Persona read fact; publication has its own proof. Written time remains available in details while the main time/order reflects publication.
- **CAP-3**
  - **intent:** Participants can reply, react, edit, delete and pin messages within their ordinary rights.
  - **success:** Edits to an author's message show “edited”; delete-for-all synchronizes a tombstone on managed replicas; reconnect/duplicate delivery converges without promising erasure of exports or unsynchronized copies.
- **CAP-4**
  - **intent:** Every active group and Project context offers quick Chat and lasting Forum Topics with replies.
  - **success:** A topic has stable identity and history; its conversation and Chat remain available in the same owning context and link to permitted Project, Note, Task and File resources.
- **CAP-5**
  - **intent:** Conversation content can reference shared Files and other VIDA resources without duplicating their payload or widening access.
  - **success:** A link opens its target only after current authorization; a participant lacking target read permission sees neither protected content nor private title/snippet.
- **CAP-6**
  - **intent:** A person can find accessible Messages and Topics locally.
  - **success:** Search filters by Space, author and type; offline coverage is explicit; revocation removes inaccessible content and metadata from results.
- **CAP-7**
  - **intent:** Conversation participants can initiate or join 1:1 and group E2EE audio/video calls.
  - **success:** Call controls obey the separate call-control/media conformance contract, support up to eight total participants and offer screen sharing but no recording action in Release 1.

- **CAP-8**
  - **intent:** A person can tell personal chats, groups and channels apart and use the discussion form that fits each.
  - **success:** The conversation list filters by All, Personal, Groups and Channels. A group may enable topics (separate chat threads grouped by category, like Telegram topics) and a Forum. A channel publishes posts from authorized publishers and is public by default: anyone with its link or QR can read and subscribe, under a named Persona; its owner may make it private (invited Space members only). It may enable a linked discussion chat with per-post comments and a Forum. Personal chats have neither. Public content is not confidential and copies already received cannot be recalled. Inside an open chat, group, channel or forum there are no folder or section tabs; a linked forum or discussion opens from the conversation details (owner decision 2026-12-25).
- **CAP-9**
  - **intent:** Participants can hold lasting discussions in a classic forum.
  - **success:** The Forum is sections → topic list (author, replies, views, last post, pinned and closed marks) → paged numbered posts with quoting and a titled composer; it is not presented as a chat (no bubbles or message composer).

- **CAP-10**
  - **intent:** A person can act on a message and reuse it.
  - **success:** From a message menu (long press, with a non-gesture alternative) a person can react, reply, forward, copy, edit and delete own message, delete for self, pin with a chosen duration, save to a private Saved list, set a reminder, create a Task or Note linked to it, select several and open delivery details. Only permitted actions are shown. Forwarding creates a new message and never widens access to linked resources.
- **CAP-11**
  - **intent:** A person can control a conversation and protect themselves in it.
  - **success:** The conversation header opens its details: search inside it, media and files, notification mute for a chosen duration or forever, disappearing messages, leave or delete, block a person or channel, report. Reversible actions apply at once with Undo; irreversible ones require a named confirmation.
- **CAP-12**
  - **intent:** A composer can send more than plain text.
  - **success:** Attach a file or media, create a poll (single or multiple choice, optionally anonymous), schedule a send and set disappearing messages. A scheduled message is published when a device that holds it is online; a timer cannot erase copies others already saved.
- **CAP-13**
  - **intent:** Admins and moderators can keep groups, channels and forums in order.
  - **success:** A group sets member rights and slow mode, restricts, removes or bans a member, and members carry their own tag. A channel publisher edits, pins, deletes and schedules posts and sees subscriber, comment and reaction counts, never who viewed. A forum topic can be followed or muted, pinned, closed and reopened, tagged, moved, merged, archived and reported; merging cannot be undone. Rights are checked for every action.

- **CAP-14**
  - **intent:** Everyday messenger basics are available.
  - **success:** Send stickers, GIFs and emoji, a location (once or live for a chosen time) and a contact; archive chats and group them in folders; control read receipts, presence, typing and link previews; share the screen in a call. Location and contacts are sent only after an explicit choice; live location and screen sharing show that they are active and can be stopped at once.
- **CAP-15**
  - **intent:** A person can find a public channel and add one that search does not show.
  - **success:** Chat search returns own chats and channels, then public channels known to connected relays and to contacts, each with its origin; when relays are unreachable it says that only the device was searched. A channel can also be added by scanning its QR code, opening a file with the QR code, or pasting its link; the publisher can copy the link and save the QR code to a file. Finding or opening a channel never subscribes without an explicit action. The user sees the connected relays and can add or disable one.
- **CAP-16**
  - **intent:** A person organizes long lists into folders shown as tabs above the list (owner decision 2026-12-25).
  - **success:** Chats offer standard folders (All, always first; Personal, Groups, Channels, which can be hidden), own folders with chosen chats and chat types and with exclusions, suggested folders, reordering, adding a chat from its row, and deletion that keeps the chats. A folder of public groups and channels can be shared by link or QR. Notes, files, contacts and projects use the same tabs and folder management. Folders are a personal view and change no access.
- **CAP-17**
  - **intent:** A person keeps notes, links and files for themselves in a chat (owner decision 2026-12-25).
  - **success:** Every Persona has a built-in self chat "Збережене", pinned first by default in All and Personal; only its owner reads and writes it, it cannot gain other members, and its content is available on the owner’s devices. Saving or forwarding a message to it keeps a copy there.
- **CAP-18**
  - **intent:** Owners and administrators manage groups, channels and forums (owner decision 2026-12-25).
  - **success:** Roles are owner, administrator with separately granted rights, moderator and member. Management covers name and description, private or public type, invite links with expiry, join limit, approval and revocation, join requests, administrators, member permissions, reactions, reports, removed members and a log of recent actions; channels add discussion group, signed posts, subscribers and statistics; forums add sections, moderators, tags, rules and who may start topics. Only the owner transfers ownership or deletes, after confirmation. An action the role does not allow is not offered.
  - **open:** How peers enforce roles, revocation and history deletion without a central server is not designed.

## Constraints

- Channels, groups and shared folders have no unique human-readable names or handles, because no single source of truth can guarantee uniqueness (owner decision 2026-12-25). The address is generated from a key and is what links and QR carry; the title is free text that may repeat, so search and join screens show a short key fingerprint beside it.
- Messenger and Forum are bundled App capabilities composed inside Spaces and Project; they reuse Core identity, membership, ACL, Files, Relations, search and sync rather than inventing a separate authority model.
- A locally durable message is not thereby published, delivered or read. Iroh/QUIC ACK and mailbox ciphertext storage cannot be promoted to recipient or domain evidence.
- The primary displayed message time is publication time after synchronization. Canonical order follows causal/topological publication, with a deterministic operation-ID tie-break for incomparable publications; local sender time and recipient arrival order do not select the order.
- Group delivery is `N/M` logical recipient Personas against the immutable audience revision, not a count of their devices. Read is a separate Persona-level synchronized fact subject to privacy policy.
- Search, link previews and notifications must enforce current read rights without leaking hidden resource titles, snippets or metadata. AppPackage handlers cannot bypass Core governance or revocation.
- Transcripts, local search indexes, previews and temporary attachment copies are sensitive local data: storage and platform integration must protect them at rest and avoid leaking them through backups or other apps. Authorization is deny-by-default and rechecked for each action; no particular encryption/storage product is selected here.

## Non-goals

- City/business booking conversations, full Telegram/Discord feature parity and call recording in Release 1.
- Choosing direct-chat Space/container topology, forum moderation or retention defaults without an explicit decision.
- Defining OQ-0065 receipt bytes, operation envelope serialization or the E2EE media implementation in this product spec.

## Success signal

On Android, iOS and Windows, two people can exchange a direct message and use a Shared Project's Chat and Forum; one drafts offline, restarts, reconnects, observes publication and recipient delivery accurately, links a permitted Task/File, finds the topic locally, and completes an E2EE call. Revoked content does not appear in search or previews, and no unsent message is shown as delivered.

## Open Questions

- Who receives a report without a central server, especially for a public channel, and what may they see?
- How are slow mode, bans and member rights enforced when a modified or offline client publishes anyway?
- How does an anonymous poll hide voters from other members in an end-to-end encrypted, locally replicated conversation?
- Must scheduled sending work while all of the author's devices are offline?
- Which of CAP-10..CAP-13 may move out of Release 1 if it does not fit?
- Discovery of public channels goes through connected relays and the user’s contacts (owner decision 2026-12-25). Still open: which component indexes and answers a channel query (an Iroh relay only forwards traffic), what a relay or contact learns from a query, and which node keeps a public channel reachable when its publishers are offline.
- Which moderation, reporting and abuse controls must a public channel and its discussion have before Release 1, and is a public channel readable without a VIDA Persona?
- Changing a public channel to private: what happens to existing subscribers and already received posts?

- Where does a new direct 1:1 conversation live, and how are its initial membership, encryption and Space rights created without exposing either person's Personal Space?
- Which forum taxonomy, moderation actions, pin/archive rules and retention defaults should Owner/Admin and ordinary participants have?
- Should a Project-linked 1:1 chat be a separate private conversation linked to the Project, or a resource governed inside the Project Space?
- Which exact OQ-0065 application receipt fields, epoch/frontier and unread-frontier rules implement the already approved publication ordering?

## Invitations (owner decision 2026-12-26)

| Invitation | Uses | Default life | Revoked by |
|---|---|---|---|
| Device (`spec-vida-persona-recovery`, unchanged) | 1 | 5 minutes | owner |
| Contact without VIDA | 1 | 7 days | sender |
| Person into a space (role and scope fixed) | 1 | 7 days | Owner, Admin or the inviter |
| Group or private channel link | many, optional limit | 30 days; 1 day, 7 days or no expiry | administrator with that right |
| Public channel | many | no expiry | administrator (replaces the link) |

- Expiry and revocation are checked when the space accepts the join, not when the person pressed accept offline; such an acceptance can therefore fail with “invitation no longer valid”, and a new one can be requested.
- Revocation does not remove people who have already joined.
- An expired invitation stays in the list with an action to send a new one.

## Owner additions 2026-12-25

- Mentions (`@`) work in chats, channel comments, forum topics and notes; the mentioned person is notified.
- Community relays (owner decision 2026-12-26). Levels: space, group chat, channel, forum. A space defines relays; group chats, channels and forums inherit them, may add their own and cannot remove inherited ones.
  - Space relays are changed by a space Owner or Admin; relays added by a group, channel or forum — by its owner or an administrator with that right. A change is a signed action accepted by the current authority, as other policy changes; until accepted it is pending and the previous relays stay in effect.
  - A removed relay keeps receiving and serving data for 7 days so offline members can get the new list.
  - The last relay in use cannot be removed.
  - Personal Space relays (owner addition 2026-12-26). The relay owner chooses who may use it: only themselves, favourite contacts, selected contacts or all added contacts; which apps go through it (chats, notes, projects, tasks, files, calendar); retention period, storage per person and in total, with per-contact overrides. For a relay owned by someone else the user sees its limits and chooses only their own apps. When a storage limit is reached, the oldest data on the relay is removed to accept new data; copies on devices are kept (owner decision 2026-12-26). Only the relay owner sets the limits. A contact connected to a relay receives an informational notification: who connected them, for which apps, with what limits and what it enables.
  - A community sets retention, storage per member and in total for its relays (owner or administrator).
  - Relay functions approved for Release 1 (owner decision 2026-12-26):
    1. Data evicted before the recipient received it is shown to the sender as not delivered and can be sent again.
    2. Relays can be switched off entirely: only direct connections, the rest waits.
    3. Calls use a relay when no direct path exists; an option always relays calls to hide the IP address.
    4. Before connecting a relay the user sees its owner, functions, limits and what the owner can observe (IP address, time, volume; content stays encrypted).
    5. Relay status, last synchronization and switch to a backup relay.
    6. The relay owner sees usage per contact and can disconnect a contact.
    7. Contentless wake-up push through a relay, only where mobile availability allows it (never for an autonomous anonymous Persona).
  - Deferred, not in Release 1: temporary large-file storage; encrypted backup on a relay; a managed replica holding space keys; paid relay hosting.
  - Members see the list read-only; changes appear in recent actions. Channel subscribers receive the list with the link.
- Multiple reminders per item, including a custom offset.
