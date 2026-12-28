---
id: ADR-0020
status: accepted
last_updated: 2026-12-23
source_refs:
  - ../../../materials/planning-artifacts/prfaq-vida.md
  - ../windows-client-options.md
decision_refs:
  - ADR-0014
  - ADR-0015
  - ADR-0018
---

# ADR-0020: Flutter Windows у Release 1; WinUI 3 після Release 1

> **Стек замінено [ADR-0022](ADR-0022-blood-native.md) (2026-12-28):** реалізація — Blood. Flutter, Dart і Rust нижче читати як Blood; вимоги до платформ і поведінки чинні.

## Рішення

- Public Release 1 `MUST` включати встановлювані Flutter clients для Android, iOS і Windows зі спільним Rust core.
- Кожна з трьох ОС `MUST` мати окремі platform specifications, lifecycle/permission adapters, packaging/signing/distribution і conformance profiles у монорепозиторії.
- Flutter Windows `MUST` пройти той самий core functional gate, що Android та iOS: Messenger, Notes/Knowledge, Projects/Tasks, files, forums, calls, offline durability, multi-device sync і conflict UX.
- Windows profile додатково `MUST` довести keyboard-first workflows, system menus, tray integration і screen-reader accessibility.
- WinUI 3/C# `MAY` бути окремою нативною Windows-реалізацією після Release 1; вона не входить у Release-1 critical path.
- Tauri не є обраним Release-1 Windows stack. Його можна повернути до розгляду лише новим рішенням із конкретною потребою.

