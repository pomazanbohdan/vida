# VIDA

Документація платформи для створення застосунків у персональних і спільних просторах. Перший набір охоплює Messenger, Notes і Projects. Iroh забезпечує транспорт між вузлами.

| Завдання | Звідки почати |
|---|---|
| Продовжити локально | [work.md · план, стан і стартовий промпт](work.md) |
| Стек і порядок розробки | [ADR-0022: тільки Blood](docs/03-architecture/decisions/ADR-0022-blood-native.md) · [Глобальний план](docs/00-governance/blood-plan.md) |
| Зрозуміти продукт | [Межі](docs/01-product/product-boundary.md) · [Release 1](docs/01-product/v1-replacement-bundle.md) |
| Спроєктувати застосунок | [Композиція](docs/01-product/composable-workspace-model.md) · [AppPackage](docs/04-specifications/app-package-runtime-baseline.md) |
| Створити сумісний клієнт | [Сумісність](docs/02-requirements/open-interoperability-requirements.md) · [Варіанти інтеграції](docs/00-governance/client-interoperability-review.md) |
| Перевірити рішення | [ADR](docs/03-architecture/decisions/README.md) · [Відкриті питання](docs/00-governance/open-questions.md) |
| Підготувати розробку | [План](docs/00-governance/development-readiness.md) · [Правила](docs/00-governance/working-agreement.md) |

[Документація](docs/README.md) · [Дослідження](research/README.md) · [Проєктні матеріали](materials/README.md)

## Збірка застосунку

З кореня у PowerShell — `.\vd.cmd app all --verify`. На Linux для Web — `./vd app web`. Обгортка компілює CLI через Blood. Для зміненого макета потрібен OpenPencil CLI 0.19.0. Команда звіряє експорт, виконує одну конвертацію для вибраних платформ і показує розміри файлів у `build/apps/`.

- `vd app android` — підписаний debug APK для ARM64. Потрібні Windows, JDK, Android SDK, Build Tools і NDK версій із `.toolchain` та ANDROID_HOME.
- `vd app windows` — EXE x64 з перевіркою переходів.
- `vd app web --empty NOTE-46 --backend off` — WASM з однією порожньою сторінкою.
- `--check` примусово перевіряє макет. `--verify` звіряє еталони. `-q` приховує успіхи. `--verbose` показує всі кроки. Інші опції — `vd app --help`.

Після push у main CI публікує перевірений Web на Pages за зміни вхідних файлів. Для нативних змін Actions зберігає APK і EXE на 7 днів. Кожен чистий runner створює новий debug-ключ Android. Оновлення поверх іншого підпису може бути недоступне. Ручний запуск обох збірок — Actions → ci → Run workflow на main.

## Ліцензії

Код — MIT, документи й макети — CC BY 4.0: [LICENSES](LICENSES/README.md). Внески — [CONTRIBUTING](CONTRIBUTING.md).
