# Демо VIDA

PWA, згенерована з макета `design/screens/vida.fig` і переходів `spec/nav.yaml`. Не продуктовий клієнт: лише вигадані дані, без мережі, синхронізації й шифрування.

    bun install
    bun run app:generate   # після зміни макета чи переходів; src/generated руками не правити
    bun run app:dev        # http://localhost:8124
    bun run app:test       # відкриває кожен екран у headless-браузері (Bun.WebView)

Публікація — `.github/workflows/pages.yml` на кожен push у `main`.

Поведінка поза макетом (жести, меню, поля, перемикачі) — за `spec/behaviour.yaml`; `app:test` перевіряє її в браузері, а також назви для читача екрана, іконки маніфесту й відкриття без сервера. Дії класу `action` у `spec/stubs.yaml` поки лише показують повідомлення.

Задачі (TASK-06, 22, 23, 24, 29) зберігаються в `localStorage` (`vida:tasks`): виконання, відкладення, швидке додавання. Дані — `spec/data/tasks.yaml`, логіка — `src/tasks.ts`, сценарії — `bun test test-app/tests` і `app:test`. Вхід на ONB-01/02 збережених задач не скидає; щоб почати спочатку, очистіть дані сайту.

Service worker на localhost вмикається лише з `?sw`. Інтерфейс демо — тільки українською: перекладів, RTL і регіональних форматів тут немає. Дії класу `action` у `spec/stubs.yaml` поки лише показують повідомлення.
