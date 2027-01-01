# Звірка макетів з експортом без демоданих

Порівняно 851 ID, назви й масиви станів у screens.json та vida-v1.json. Усі збігаються. Для непорожніх text.key та labelKey знайдено тексти. Це не перевіряє правильність перекладів.

Усі 140 пар знайдено у вихідних вузлах generated/screens до фільтрації. Для кожної пари вказано правило першого відсутнього вузла на шляху до дії. Це пояснює різницю експорту. Доступність після появи реальних даних потребує окремої перевірки.

- list (70) — lists у spec/ui/fixtures/demo.yaml.
- message (67) — Message in або Message own у sample_child.
- demoOnly (1) — рядок зразка файлу RCV-16.
- label (2) — fixture_action за «Маяк» та літералом «Друк афіш» з spec/l10n/data.yaml.

## 01 Старт · Перший запуск

Екранів 1 · розбіжностей прямих переходів 0

## 02 Старт · Відновлення

Екранів 19 · розбіжностей прямих переходів 1

- RCV-16 → RCV-15 (demoOnly)

## 03 Оболонка · Навігація, пошук, сповіщення

Екранів 29 · розбіжностей прямих переходів 0

## 04 Профіль і Persona

Екранів 22 · розбіжностей прямих переходів 0

## 05 Пристрої

Екранів 15 · розбіжностей прямих переходів 0

## 06 Простори · Учасники й доступ

Екранів 94 · розбіжностей прямих переходів 0

## 07 Простори · Застосунки й автоматизації

Екранів 27 · розбіжностей прямих переходів 0

## 08 Чати · Списки й створення

Екранів 29 · розбіжностей прямих переходів 21

- CHL-01 → CHL-18 (list), CHN-01 (list), FRM-01 (list), MSG-01 (list), MSG-02 (list)
- CHL-02 → CHL-18 (list), MSG-02 (list)
- CHL-03 → FRM-01 (list), MSG-01 (list)
- CHL-04 → CHN-01 (list)
- CHL-05 → FRM-01 (list), MSG-01 (list)
- CHL-18 → ACT-03 (message)
- CHL-26 → CHL-18 (list), CHN-01 (list), FRM-01 (list), MSG-01 (list), MSG-02 (list)
- CHL-28 → CHL-18 (list), CHN-20 (list), MSG-02 (list)

## 09 Чати · Розмова

Екранів 67 · розбіжностей прямих переходів 50

- MSG-01 → ACT-03 (message), FILE-06 (message), TASK-09 (message)
- MSG-02 → ACT-03 (message)
- MSG-03 → ACT-03 (message), FILE-06 (message), TASK-09 (message)
- MSG-08 → ACT-03 (message), FILE-06 (message), TASK-09 (message)
- MSG-09 → ACT-03 (message), FILE-06 (message), TASK-09 (message)
- MSG-13 → ACT-03 (message)
- MSG-19 → ACT-03 (message)
- MSG-26 → ACT-03 (message), MSG-27 (message), TASK-09 (message)
- MSG-29 → ACT-03 (message), MSG-30 (message), TASK-09 (message)
- MSG-31 → ACT-03 (message), TASK-09 (message)
- MSG-33 → ACT-03 (message), TASK-09 (message)
- MSG-34 → ACT-03 (message), TASK-09 (message)
- MSG-35 → ACT-03 (message), MSG-36 (message), TASK-09 (message)
- MSG-37 → MSG-39 (label)
- MSG-44 → ACT-03 (message), FILE-06 (message), TASK-09 (message)
- MSG-49 → ACT-03 (message), FILE-06 (message), TASK-09 (message)
- MSG-50 → ACT-03 (message), FILE-06 (message), TASK-09 (message)
- MSG-52 → ACT-03 (message)
- MSG-54 → ACT-03 (message)
- MSG-56 → ACT-03 (message)
- MSG-60 → ACT-03 (message)
- MSG-61 → ACT-03 (message)
- MSG-62 → ACT-03 (message)
- MSG-63 → ACT-03 (message)
- MSG-64 → ACT-03 (message)
- MSG-65 → ACT-03 (message)
- MSG-66 → ACT-03 (message)

## 10 Чати · Дії з повідомленнями

Екранів 10 · розбіжностей прямих переходів 9

- ACT-04 → ACT-03 (message), FILE-06 (message), TASK-09 (message)
- ACT-05 → ACT-03 (message), FILE-06 (message), TASK-09 (message)
- ACT-06 → ACT-03 (message), FILE-06 (message), TASK-09 (message)

## 11 Чати · Про розмову та модерація

Екранів 48 · розбіжностей прямих переходів 3

- INF-10 → ACT-03 (message), FILE-06 (message), TASK-09 (message)

## 12 Чати · Канали

Екранів 20 · розбіжностей прямих переходів 4

- CHN-03 → ACT-03 (message)
- CHN-05 → ACT-03 (message), FILE-06 (message), TASK-09 (message)

## 13 Чати · Форум

Екранів 25 · розбіжностей прямих переходів 0

## 14 Дзвінки

Екранів 27 · розбіжностей прямих переходів 0

## 15 Нотатки

Екранів 71 · розбіжностей прямих переходів 28

- NOTE-01 → NOTE-06 (list), NOTE-11 (list), NOTE-25 (list), NOTE-26 (list), NOTE-71 (list)
- NOTE-02 → NOTE-11 (list), NOTE-25 (list)
- NOTE-06 → NOTE-11 (list), NOTE-20 (list), NOTE-71 (list)
- NOTE-08 → NOTE-67 (list), NOTE-68 (list)
- NOTE-09 → NOTE-69 (list)
- NOTE-12 → ACT-03 (message)
- NOTE-45 → NOTE-13 (list), NOTE-26 (list)
- NOTE-59 → NOTE-11 (list), NOTE-25 (list), NOTE-71 (list)
- NOTE-60 → NOTE-11 (list), NOTE-25 (list), NOTE-26 (list)
- NOTE-61 → NOTE-11 (list), NOTE-13 (list), NOTE-25 (list), NOTE-26 (list)
- NOTE-62 → NOTE-13 (list), NOTE-71 (list)
- NOTE-46 і NOTE-47 — мовні стани NOTE-31. Кнопка доступу в експорті порожня. Перевірити статус довідкових макетів разом з NOTE-48.

## 16 Проєкти · Задачі

Екранів 79 · розбіжностей прямих переходів 8

- TASK-01 → TASK-42 (list)
- TASK-06 → TASK-09 (list), TASK-17 (list)
- TASK-56 → TASK-97 (label)
- TASK-76 → TASK-64 (list)
- TASK-83 → TASK-42 (list)
- TASK-94 → NOTE-56 (list)
- TASK-95 → FILE-14 (list)

## 17 Проєкти · Погодження

Екранів 8 · розбіжностей прямих переходів 0

## 18 Задачі · Особисті

Екранів 22 · розбіжностей прямих переходів 1

- TASK-22 → TASK-34 (list)

## 19 Календар

Екранів 37 · розбіжностей прямих переходів 3

- CAL-05 → CAL-17 (list), CAL-19 (list), CAL-35 (list)

## 20 Контакти

Екранів 51 · розбіжностей прямих переходів 4

- CON-01 → CON-09 (list), CON-10 (list), CON-26 (list)
- CON-35 → CON-38 (list)

## 21 Файли

Екранів 22 · розбіжностей прямих переходів 8

- FILE-01 → FILE-05 (list), FILE-06 (list), FILE-08 (list), FILE-09 (list)
- FILE-12 → FILE-05 (list), FILE-08 (list)
- FILE-17 → FILE-06 (list)
- FILE-18 → FILE-09 (list)

## 22 Налаштування · Загальні

Екранів 44 · розбіжностей прямих переходів 0

## 23 Налаштування · Відновлення й копії

Екранів 29 · розбіжностей прямих переходів 0

## 24 Налаштування · Дані, мережа, діагностика

Екранів 36 · розбіжностей прямих переходів 0

## 25 Windows і Web

Екранів 19 · розбіжностей прямих переходів 0
