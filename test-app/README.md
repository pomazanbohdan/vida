# Демо VIDA

PWA, згенерована з макета `design/screens/vida.fig` і переходів `spec/nav.yaml`. Не продуктовий клієнт: лише вигадані дані, без мережі, синхронізації й шифрування.

    bun install
    bun run app:generate   # після зміни макета чи переходів; src/generated руками не правити
    bun run app:dev        # http://localhost:8124
    bun run app:test       # відкриває кожен екран у headless-браузері (Bun.WebView)

Публікація — `.github/workflows/pages.yml` на кожен push у `main`.

Ще не відтворено: свайпи й меню за утриманням (`spec/behaviour.yaml`), меню повідомлення, перемикання прапорців і радіо на місці.
