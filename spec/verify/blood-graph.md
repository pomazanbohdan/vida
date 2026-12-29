# Граф переходів на Blood · 2026-12-29

База `ba178c3`. Замість tools/build.ts граф формує blood/tools/graph. Точка входу в blood/tools/bin/graph. Перевірка verify викликає бібліотеку напряму. Команда `bun run design check` підтримує старий виклик через tools/design.ts. Окремий вхід `bun run graph` підтримує --check, --refresh, --audit, --json, -q і --help.

## Результат

- Пряме читання design/screens/vida.fig через три наявні скрипти Plugin API в одному виклику OpenPencil. Зібрані JSON і Markdown збігаються побайтно з design/prototypes/screens.json та design/coverage/screens.md. Аудит елементів без дії збігся з TS усіма 18 183 байтами.
- Доступний 851 екран з 851, 5 876 переходів, 605 перемикачів, глухих кутів немає. Перевірки поведінки в spec/behaviour.yaml тепер охоплюють graph, links, nav та svg.
- Окремий тимчасовий Git-репозиторій підтвердив відмову --check для відсутнього та зміненого файла, відновлення обох файлів, відмову для зламаного маршруту і невідомого стану без перезапису графа. Невідома опція та --json разом із -q повертають код 2.
- Windows, Bun 1.5, повторне використання результатів OpenPencil. Один прогрів і три повтори з урахуванням запуску процесу, обробки даних і git diff --check. Для TS `bun tools/design.ts check` отримано 275, 364, 265 мс, для готового `vida-graph.exe` 150, 169, 149 мс. Медіана 275 → 150 мс, пришвидшення 1,83×. Компіляція Blood і обгортка bun run не входять у ці заміри.
- Обсяг за git, LF, без маніфестів. tools/**/*.ts 6 → 5 файлів, 1293 → 1045 рядків. Blood у blood/tools і blood/packages/{cli,design} 5707 → 6213 рядків. Два адаптери JS без змін, 122 рядки. Разом 7122 → 7380 рядків, 333 610 → 348 931 байт.
- Пройшли незалежне сліпе рев’ю PiBolt проти ba178c3, blood check, blood lint, blood test (88), bun check, bun test (24), bun tools/gate.ts ci HEAD, verify --fast і повний verify (20 функцій, 357 правил, 851 екран).
