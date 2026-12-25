# Messenger and Forum behavior cases

These cases preserve the approved product behavior; they do not choose the unresolved direct-chat ownership, moderation or wire format.

| ID | Case | Required observation |
|---|---|---|
| CHL-01 | User writes to a group at 10:00 offline, local save succeeds, client restarts, message first publishes at 13:00 | Draft survives restart; main timeline shows publication at 13:00; written-at 10:00 is detail/audit; no premature Delivered. |
| MSG-01 | Two offline messages publish concurrently without a causal order | All clients eventually show the same deterministic operation-ID tie-break; individual recipient arrival and unsynchronized device clocks do not order them. |
| MSG-02 | Ciphertext reaches a mailbox, but no recipient device has applied it | Sender sees only “stored for delivery”; neither Synchronized nor Delivered is inferred. |
| FRM-02 | One of a recipient's two devices decrypts, validates and durably stores the message | Qualifying signed receipt makes that recipient Delivered; the second device is backfill, not a new recipient or approval vote. |
| FRM-05 | Group message has a fixed audience of three logical recipients; two have qualifying receipts | Show Delivered 2/3. Later device addition/removal does not rewrite the historical audience or reveal device counts. |
| MSG-16 | Recipient opens a message with sender-visible read receipts disabled | Local read may be recorded under applicable policy, but sender cannot infer “Read” from delivery or device ACK. |
| MSG-17 | Author edits and then deletes own message while another device is offline | Edit has visible marker; tombstone eventually removes managed content after sync; no claim that an exported or yet-unreached copy was erased. |
| ACT-10 | Project has chat plus forum; participant links a topic to a task, note and file | Topic retains stable ID/history; each target opens only if independently readable; inaccessible titles do not appear in preview/search. |
| CHL-18 | Access to a conversation or linked resource is revoked | Current read checks remove inaccessible content, snippets and metadata from local search, previews and notifications; offline shared-read lease follows Core policy. |
| CHL-02 | File/voice payload cannot be saved locally because storage is full | Explicit local failure or “not downloaded” state; no false saved/published claim and no silent deletion of a remote copy. |
| CHL-03 | Group call spans an authorized conversation | E2EE, capacity and lifecycle are proved by the adopted call-control/media conformance suite; screen sharing is visibly indicated; no recording UI is exposed. |
| CHL-04 | A transcript, local search index, preview or temporary attachment is present on a mobile device | Inspect local storage, OS backups and app-to-app exposure: protected content is not readable outside the authorized VIDA context; revoked content is absent from managed search/previews. |
| FRM-01 | Origin committed the message and Iroh/QUIC acknowledged transmission, but no independent authorized application replica has validated and durably applied it | Preserve “збережено локально” or transfer-in-progress status; do not show “синхронізовано”, “доставлено” or publication merely from transport evidence. |
| FRM-03 | Filter the list by Personal, Groups, Channels. | Each filter shows only that kind; unread from topics, discussion and forum counts on the parent conversation, which appears once. |
| FRM-06 | Enable topics in a group and create categories. | Topics open as separate chat threads under their category; the general topic remains; disabling a feature hides it without deleting history. |
| FRM-07 | Subscriber and publisher open a channel; comment on a post; open the linked discussion. | Only publishers can post; members comment when discussion is enabled; a comment appears under its post and in the discussion; without discussion no comment entry is shown. |
| CHN-01 | Create a forum topic, reply with a quote, pin and close it. | Posts are numbered and paged, quoting keeps the source, a closed topic refuses replies with a reason, views do not expose who viewed. |
| CHN-03 | Create a channel with defaults; open its link as a non-member; subscribe; then create a private one. | The default is public and says anyone with the link can read; subscribing is explicit and names the Persona shown to others; a private channel link alone grants nothing. |
| CHN-05 | Open the menu on own and on another person's message, with and without a gesture. | Edit and delete-for-all appear only where permitted; the other person's message offers report; every action is reachable without a gesture. |
| CHN-06 | Forward a message that links a protected Task to a chat without access. | A new message is created; the recipient sees no protected title or content. |
| CHN-09 | Delete for self, then delete for all. | The first hides it only for this Persona on its devices; the second syncs a tombstone and warns that saved copies remain. |
| CHN-10 | Mute, leave, block and report. | Mute applies at once with Undo; leave and block ask for a named confirmation; blocked senders reach no notifications or calls; the report names who receives it. |
| CHL-19 | Schedule a message and go offline past the time. | It stays visibly scheduled or pending and is never shown as sent; it publishes once after a device reconnects. |
| CHL-20 | Turn on disappearing messages. | Managed replicas remove expired messages; the UI never claims that saved or exported copies are erased. |
| CHN-02 | Restrict a member and turn on slow mode. | The member sees why sending is unavailable and when it returns; other clients reject operations made without the right. |
| CHN-08 | Close, move and merge forum topics. | A closed topic refuses replies with a reason; moving keeps post identity and links; merging asks for confirmation that it cannot be undone. |
| CHL-21 | Share a live location, then stop it or let it expire; revoke the platform permission. | Recipients see when sharing ended; no position is sent afterwards; refusal leaves messaging usable. |
| ACT-01 | Share the screen in a group call. | The sharer sees an active indicator and stops it at once; nothing is recorded. |

## State boundaries

| User-facing state | Evidence boundary |
|---|---|
| Збережено локально | Atomic local operation/outbox durability only. |
| Синхронізація | Authorized transfer/reconciliation in progress. |
| Синхронізовано | First independent authorized durable application replica receipt; not a recipient read or business approval. |
| Збережено для доставки | Mailbox durably retained ciphertext; recipient has not necessarily applied it. |
| Доставлено | At least one recipient-controlled device durably decrypted/validated/persisted the exact operation. |
| Прочитано | Separate privacy-permitted Persona-level read fact after presentation. |

Publication proof is a distinct open OQ-0065 contract. Do not infer it from any row above merely because a network packet was accepted.

Security cross-check: [OWASP MASVS-STORAGE-1](https://mas.owasp.org/MASVS/controls/MASVS-STORAGE-1/) covers sensitive local data, while the [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) requires deny-by-default and permission checks on every request. These are verification references, not a choice of cipher, database or key-store design.
