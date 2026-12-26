---
id: SPEC-vida-project-app
status: draft
companions:
  - project-conformance-cases.md
  - ../../../docs/01-product/v1-replacement-bundle.md
  - ../../../docs/01-product/composable-workspace-model.md
  - ../../../docs/02-requirements/native-client-requirements.md
  - ../../../docs/03-architecture/decisions/ADR-0017-concurrent-status-file-conflict.md
  - ../../../docs/02-requirements/transport-sync-requirements.md
sources: []
---

> **Decision-gated contract.** The approved Project App behavior is assembled here. This draft does not invent the unresolved project-container layout, serverless authority proof or dependency manifest.

# VIDA Project App

## Why

A person should manage private work and collaborate with a team in one connected context: tasks, knowledge, discussions and files. Project is a composed App, not a separate task silo or CRM.

## Capabilities

- **CAP-1**
  - **intent:** A user can start a personal project and explicitly create or choose a separate Shared Space for team work.
  - **success:** A personal project stays in Personal Space; inviting a team never silently shares that Space, and a team Project is accessible only under its Shared Space membership and grants.
- **CAP-2**
  - **intent:** A user can manage tasks and subtasks with statuses, assignees and dates in list or board form.
  - **success:** Authorized participants see the same task identity and state in both views; a change made in one view appears in the other after local apply/sync as appropriate.
- **CAP-3**
  - **intent:** A user can relate a task to a note, document, chat, forum topic or file.
  - **success:** The link opens an authorized target in context without copying its content or granting access merely because the relation exists.
- **CAP-4**
  - **intent:** A team can discuss the project in a chat stream, durable forum topics and task/document-specific conversations.
  - **success:** Participants use the standard Messenger/Forum capability inside Project; a discussion and its related resource remain addressable from either context.
- **CAP-5**
  - **intent:** A user can read locally available project data and prepare permitted task/link/file changes without a network.
  - **success:** A confirmed local save survives restart; pending, synchronized and conflicted outcomes remain distinguishable, and reconnect does not silently discard committed intent.
- **CAP-6**
  - **intent:** An authorized participant can understand and resolve incompatible task-status changes.
  - **success:** Comparable domain acceptances keep the first accepted value; incomparable accepted branches show both variants with no implicit winner, and a resolution is a new authorized action that preserves history.
- **CAP-7**
  - **intent:** A participant sees the whole project on one page assembled from blocks.
  - **success:** The page shows status, task progress and only the enabled, non-empty blocks: notes, files, discussions, milestones, timeline, people, time, questions. Each block opens the existing capability filtered by the project; back returns to the project. There is no second navigation and no copy of the content.
- **CAP-8**
  - **intent:** A user can create an object inside a project or link an existing one.
  - **success:** A created object is linked at once; linking and unlinking never change rights, move or delete the target. The object stays visible in its own App.
- **CAP-9**
  - **intent:** A team records the goal, start and end dates, the responsible person, pinned links and milestones.
  - **success:** A task belongs to at most one milestone; milestone progress is the share of its done tasks.
- **CAP-10**
  - **intent:** A participant publishes a project status: on track, at risk or behind, with a comment.
  - **success:** The latest status heads the project page, history is kept, members are notified.
- **CAP-11**
  - **intent:** A user sets that a task waits for other tasks and sees tasks on a timeline by dates.
  - **success:** Cycles are rejected; a dependency warns but does not block a status change.
- **CAP-12**
  - **intent:** A participant tracks time on tasks with a timer or a manual entry.
  - **success:** Entries work offline; only one timer runs per Persona; the block is off by default.
- **CAP-13**
  - **intent:** A team sets up recurring questions and collects answers.
  - **success:** Questions repeat daily, weekly or monthly; answers are visible to project participants; the block is off by default.
- **CAP-14**
  - **intent:** An authorized user creates a project from a template, archives, restores or deletes it.
  - **success:** A template copies blocks, tasks and milestones without people, files or history. An archived project is read-only. Deletion removes tasks, milestones, statuses, time entries and links; notes, files and chats remain.
- **CAP-15**
  - **intent:** Every project action respects rights and stays understandable offline and for limited participants.
  - **success:** A guest sees only that project and no actions they lack; Members with the project role create and edit content and publish status; changing blocks, archiving, restoring and deleting need the project owner, a Space Owner or Admin. Offline changes are shown as pending. Status reports are history and are not rewritten; a person may correct their own answer and time entry. Deleting a milestone keeps its tasks; unlinking keeps the object.

## Constraints

- Project is a bundled schema-driven `AppInstance` composed with standard Notes/Knowledge, Messenger/Forum and Files in a Space. It does not define a second identity, ACL, storage or sync plane.
- Space membership and action grants govern every task and linked resource. Neither dependency activation nor a resource relation grants access to another resource.
- Offline local commit is not domain acceptance. Shared read follows the approved seven-day rights-proof rule; equal devices and client timestamps have no authority priority.
- Task-status conflict behavior follows [ADR-0017](../../../docs/03-architecture/decisions/ADR-0017-concurrent-status-file-conflict.md); text/document merge and file alternatives retain their own domain policies.
- Android, iOS and full Flutter Windows Release-1 clients must cover the same Project journey, including offline/restart, keyboard and accessibility conformance.

## Non-goals

- CRM, City Portal, business booking, payments, budgeting and advanced analytics in Release 1. Timeline, dependencies and time tracking are in scope (owner decision 2026-12-26, CAP-11, CAP-12).
- An isolated Project messenger or knowledge database that duplicates the bundled Apps.
- Selecting a task-authority implementation from an Iroh or CRDT library without accepted protocol fixtures.

## Success signal

One user creates a private project, makes a task and linked note offline, restarts and synchronizes without losing either. They create a separate Shared Space for a team project, link its tasks to chat, forum and files, and resolve an accepted status conflict without exposing the Personal Space. The [conformance cases](project-conformance-cases.md) make these behaviors testable.

## Behaviour specified, not yet designed (recorded 2026-12-26)

These are requirements for CAP-7–CAP-15 that have no screen yet; they are not open questions.

| ID | Required behaviour |
|---|---|
| PRJ-D1 | Lists opened from a project by a guest or from an archived project are read-only: no create, add, link or delete actions. |
| PRJ-D2 | Milestone and time-entry changes made offline show as pending; incompatible changes of a milestone date keep both values until an authorized person chooses one. |
| PRJ-D3 | A milestone can be renamed. |
| PRJ-D4 | The author or a Space Owner/Admin can delete a user template; existing projects do not change. |
| PRJ-D5 | The project page on Windows and Web shows the same blocks and rights in a wide layout. |

## Open Questions

- What Project Container hierarchy, move/copy behavior and relation ownership follow from the unresolved resource-domain choices (`OQ-0003`)?
- What verifiable authority frontier and acceptance proof govern serverless exclusive task-status operations (`OQ-0033/0034`)?
- What exact dependent-App manifest and default cross-App grants does Project activation use (`OQ-0070`)?
