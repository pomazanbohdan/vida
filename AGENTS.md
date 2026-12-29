# VIDA

- Джерела правди по черзі: графіка (`design/screens/vida.fig` і переходи), правила (`spec/features/`), ADR і `docs/04-specifications/`. PRD, epics, UX-тексти й дослідження — не норма.
- Щодо вигляду й взаємодії перемагає графіка; щодо безпеки, прав і даних — правило. Суперечність — дефект.
- Код продукту — лише Blood ([ADR-0022](docs/03-architecture/decisions/ADR-0022-blood-native.md), [план](docs/00-governance/blood-plan.md)). Flutter, Rust та інші екосистеми — тільки референси. Власні скрипти мігрують на Blood. GitHub Pages публікує Blood WASM. Браузерні тести і збірку PWA вилучено. Для пакетів Blood виконуй blood check, blood test, blood lint та blood build.
- Інструменти Blood — `blood/tools/<назва>/src/`, точки входу — `blood/tools/bin/<назва>/src/main.blood`, спільні пакети — `blood/packages/`, застосунки — `blood/apps/<назва>/`. Збірка `bun run tools:build` пише у `build/bin/`, `bun run web:build` у `build/apps/web/`.
- Для TypeScript усе дає системний Bun 1.5: `bun run`, `bun test`, `bun check` (типи), `bun lint --type-aware`, `bun fmt`, `bun build`. Без `npm`, `npx`, `pnpm`, Vite, `tsc`; пакет додавати, лише коли в Bun цього немає.
- ID екранів сталі: не перенумеровувати й не видавати вдруге. Реєстр — `spec/screens.yaml`.
- `test-app/` зберігає проміжні дані та моделі для IR. `test-app/src/generated/` руками не правити.
- Після зміни .fig чи spec/nav.yaml запускай `bun run design check`, `bun run ui:generate`, потім `bun run web:build`.
- Крок закрито, коли пройшли `bun run verify` і незалежний сліпий агент; звіт — у `spec/verify/`.
- Гейти коміту й пушу: `git config core.hooksPath .githooks`; не обходити (`--no-verify`) без дозволу власника ([опис](docs/00-governance/precommit-gates.md)).
- Для короткого контексту екранів виконуй `bun run spec FILE-01 FILE-05` одним запуском. Повні команди Blood та опис змін реєстру — `bun run spec --help`.
