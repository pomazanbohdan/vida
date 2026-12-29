# Знімки OpenPencil на Blood · 2026-12-29

База `edcd39e`. Скрипти TS для знімків не змінювались з `ffa83be`, на якому записано контрольний JSON. Команди snapshot, verify і baseline використовують одну реалізацію в blood/tools/verify. Адаптер snapshot.js читає Plugin API й експортує PNG в одному процесі OpenPencil. Спільний запуск для генератора і знімків міститься в blood/packages/design/src/reader.blood.

- Запуск snapshot --refresh --json з читанням .fig за 210,394 с дав той самий JSON, що й TS. Збіглися всі 2 877 109 байтів, 859 знімків (851 екран і 8 темних варіантів), 377 записів бібліотеки. Окремо перевірено хеші 859 PNG.
- В ізольованій копії baseline записав screens.jsonl і library.jsonl з тими ж SHA-256, що в репозиторії. Для sources.txt використано один контрольний документ. Робочий каталог spec/baseline не змінювався.
- Перевірено --help, код 2 для --json разом з -q, --capture, автоматичне відновлення пошкодженого PNG та JSON з кешу сирих даних.
- Windows, Bun 1.5, готовий бінарник Blood. Час від запуску процесу до отримання повного JSON, один прогрів і три повтори. TS `bun tools/baseline.ts --snapshot` 294, 286, 285 мс. Blood `vida-verify snapshot --json` 76, 76, 78 мс. Медіана 286 → 76 мс (3,76×). Результат включає виграш від кешування та пропуску перезапису PNG. Холодний запуск TS не вимірювався.
- Обсяг коду за git, LF, без package.blood. tools/*.ts рекурсивно 10 → 6 файлів, 1548 → 1293 рядки. blood/tools і blood/packages/{cli,design} 5396 → 5707 рядок Blood. Адаптери OpenPencil 69 → 122 рядки JS. Разом 7013 → 7122 рядків, 324 885 → 333 610 байтів.
- Пройшли blood check --frozen, blood lint, blood test --frozen (84), bun check, bun test (24), bun tools/gate.ts ci HEAD та bun run verify (20 функцій, 357 правил, 851 екран).
- Незалежне сліпе рев’ю PiBolt проти edcd39e пройдено. За зауваженням про відсутню змінну кольору збережено порожню позицію у списку фарб. Додано тест і повторно звірено JSON та PNG.
