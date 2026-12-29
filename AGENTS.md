# VIDA

- Джерела правди по черзі: графіка (`design/screens/vida.fig` і переходи), правила (`spec/features/`), ADR і `docs/04-specifications/`. PRD, epics, UX-тексти й дослідження — не норма.
- Щодо вигляду й взаємодії перемагає графіка; щодо безпеки, прав і даних — правило. Суперечність — дефект.
- Код продукту — лише Blood ([ADR-0022](docs/03-architecture/decisions/ADR-0022-blood-native.md), [план](docs/00-governance/blood-plan.md)). Flutter, Rust та інші екосистеми — тільки референси. Власні CLI реалізовано на Blood. GitHub Pages публікує Blood WASM. Браузерні тести і збірку PWA вилучено. Для пакетів Blood виконуй blood check, blood test, blood lint та blood build.
- Інструменти Blood — `blood/tools/<назва>/src/`, точки входу — `blood/tools/bin/<назва>/src/main.blood`, спільні пакети — `blood/packages/`, застосунки — `blood/apps/<назва>/`. Збірка `vd build` пише у `build/bin/`, `vd web build` у `build/apps/web/`.
- З кореня запускай ./vd (PowerShell .\vd.cmd). Для макетів потрібен окремий OpenPencil CLI 0.19.0 у PATH або OPENPENCIL. Перевірки коду виконує Blood.
- ID екранів сталі: не перенумеровувати й не видавати вдруге. Реєстр — `spec/screens.yaml`.
- `test-app/` зберігає згенеровані дані для IR. `test-app/src/generated/` руками не правити.
- Після зміни .fig чи spec/nav.yaml запускай `vd design check`, `vd generate`, потім `vd web build`.
- Крок закрито, коли пройшли `vd verify` і незалежний сліпий агент; звіт — у `spec/verify/`.
- Гейти коміту й пушу: `git config core.hooksPath .githooks`; не обходити (`--no-verify`) без дозволу власника ([опис](docs/00-governance/precommit-gates.md)).
- Для короткого контексту екранів виконуй `vd spec FILE-01 FILE-05` одним запуском. Повні команди Blood та опис змін реєстру — `vd spec --help`.
