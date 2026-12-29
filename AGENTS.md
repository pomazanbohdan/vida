# VIDA

- Джерела правди по черзі: графіка (`design/screens/vida.fig` і переходи), правила (`spec/features/`), ADR і `docs/04-specifications/`. PRD, epics, UX-тексти й дослідження — не норма.
- Щодо вигляду й взаємодії перемагає графіка; щодо безпеки, прав і даних — правило. Суперечність — дефект.
- Код продукту — лише Blood ([ADR-0022](docs/03-architecture/decisions/ADR-0022-blood-native.md), [план](docs/00-governance/blood-plan.md)). Flutter, Rust та інші екосистеми — тільки референси. Власні скрипти, Web-демо та браузерні перевірки мігрують на Blood за [планом](docs/00-governance/blood-migration.md). Чинні TypeScript-команди працюють до перевірки паритету. Для пакетів Blood виконуй blood check, blood test, blood lint та blood build.
- Для TypeScript усе дає системний Bun 1.5: `bun run`, `bun test`, `bun check` (типи), `bun lint --type-aware`, `bun fmt`, `bun build`. Без `npm`, `npx`, `pnpm`, Vite, `tsc`; пакет додавати, лише коли в Bun цього немає.
- ID екранів сталі: не перенумеровувати й не видавати вдруге. Реєстр — `spec/screens.yaml`.
- `test-app/` — демонстраційна PWA, не продуктовий клієнт. `test-app/src/generated/` руками не правити.
- Демо: `bun run app:generate` після зміни `.fig` чи `spec/nav.yaml`, далі `bun run app:test`.
- Крок закрито, коли пройшли `bun run verify` і незалежний сліпий агент; звіт — у `spec/verify/`.
- Гейти коміту й пушу: `git config core.hooksPath .githooks`; не обходити (`--no-verify`) без дозволу власника ([опис](docs/00-governance/precommit-gates.md)).
- Для короткого контексту екранів виконуй `bun run spec FILE-01 FILE-05` одним запуском. Повні команди Blood та опис змін реєстру — `bun run spec --help`.
