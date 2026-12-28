---
id: ADR-0015
status: accepted
last_updated: 2026-12-23
source_refs:
  - ../stack-selection-brief.md
  - ../windows-client-options.md
decision_refs:
  - ADR-0005
  - ADR-0014
supersedes: []
superseded_by:
  - ADR-0022 (мова й UI-стек)
---

# ADR-0015: Android, iOS і Windows у v1; Flutter для мобільного UI

> **Стек замінено [ADR-0022](ADR-0022-blood-native.md) (2026-12-28):** реалізація — Blood. Flutter, Dart і Rust нижче читати як Blood; вимоги до платформ і поведінки чинні.

## Рішення

- Публічний v1 `MUST` включати встановлювані Android, iOS і Windows-клієнти з усіма трьома базовими Apps та погодженою offline-поведінкою.
- Android/iOS presentation layer `MUST` використовувати Flutter. Спільна доменна авторизація, синхронізація й обробка операцій залишаються у VIDA core, а не дублюються в Dart UI.
- Повний профіль Windows визначає [ADR-0020](ADR-0020-flutter-windows-in-release-1.md) та REQ-CLIENT-006.

## Наслідки й перевірка

- Release conformance для кожної ОС перевіряє Messenger, Notes/Knowledge, Projects/Tasks, offline durability, conflict UX, rights reconciliation та accessibility. Beta можуть виходити поетапно, але не замінюють повний публічний v1.
- Flutter mobile binding до Rust core має пройти prototype/release tests для cancellation, background lifecycle, process restart і secure local storage; вибір binding — `OQ-0035`.
- Перевірено 2026-09-20: [OWASP MASVS-STORAGE-1](https://mas.owasp.org/MASVS/controls/MASVS-STORAGE-1/) вимагає захисту sensitive data на пристрої. Для VIDA це стосується pending operations, альтернативних версій і ключів; acceptance test має шукати plaintext/ключі в незахищеному mobile storage після restart. OWASP не визначає UI framework чи набір ОС.
