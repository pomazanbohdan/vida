# VIDA Web на Blood

Пілот навігації Blood WebAssembly з українським каталогом. Поточна PWA залишається еталоном поведінки.

## Збірка з кореня репозиторію у PowerShell

```powershell
bun install --frozen-lockfile
bun run ui:ir
Set-Location blood
blood check
blood test
blood lint
blood build vida.runtime --target wasm32-unknown-unknown --emit cdylib -o ../build/vida-runtime.wasm
blood build vida.web.main -o ../build/vida-web.exe
blood build vida.web_test.main -o ../build/vida-web-test.exe
../build/vida-web.exe
$env:VIDA_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
../build/vida-web-test.exe
```

Потрібні Blood 0.0.26, clang, wasm-ld і Chromium. Відкрити `build/web/index.html` та вибрати екран або перейти до `build/web/demo.html#FILE-01`. Модуль Wasm вбудовано у файл демо. Після зміни runtime повторно збирати Wasm перед генерацією. Для окремої перевірки без Chromium виконати з каталогу blood команду `blood run vida.web_test.main -- ../build/ui/vida-v1.json ../build/web --static`. Для порівняння збірок задавати новий вихідний каталог другим аргументом обох програм. Генератор перезаписує свої сторінки без очищення сторонніх файлів.

## Пошук по специфікаціях

У корені `bun run spec FILE-01 FILE-05` дає назви, прямі цілі, функції й ID правил із прямим посиланням. Пакет читає каталог правил і файл екранів один раз. Повний контекст разом із загальними правилами дає `bun run spec screen FILE-01`. Для прямого запуску з каталогу blood використовуйте `blood run vida.spec.main -- FILE-01 FILE-05`. Для частих запитів один раз зберіть `blood build vida.spec.main -o ../build/vida-spec.exe`, потім з каталогу blood запускайте `../build/vida-spec.exe FILE-01`.

Довідка з прикладами доступна через `bun run spec --help`. Аргументи `--help` і `-h` підтримують також генератор та перевірка Web. Тільки команда `spec ids` змінює реєстр і максимуми в design/tools/lib.js. Генерація та перевірка Web мають окремі команди.

## Межі пакетів

У кожного пакета власні `package.blood` та `src/`. Спільний маніфест `workspace.blood` реєструє реалізовані пакети. Тести функцій лежать поруч із кодом. Інтеграційні тести запускаються окремо від застосунку.

| Пакет | Відповідальність |
|---|---|
| tools/spec | Короткий пошук, find, show, screen та ids. YAML зафіксовано у package.lock |
| packages/ir | Читає структуру версії 1, перевіряє ID, компоненти, тексти, переходи й стани без доступу до файлів |
| packages/runtime | Правила переходів, варіанти екранів і межа повернення. Збирається у WebAssembly |
| apps/web | main керує введенням і файлами, render будує HTML та CSS. host/browser.js зв’язує DOM, dialog та History API з Wasm |
| tests/web | Окремо обходить IR, звіряє посилання та запускає Chromium в тимчасовому профілі. Перевіряє шаблони й посилання, переходи, аркуш та повернення в історії |

## Наступні пакети

- packages/runtime отримає решту дій, ролі, жести та сценарії з test-app/src. packages/ports і packages/mock ізолюють демонстраційні дані.
- packages/ui, packages/tokens і packages/l10n відповідають за компоненти, стилі й повідомлення. packages/screens збирає екрани за розділами. apps/web/host зберігає платформну інтеграцію.
- tools/export переносить figma, generate та ui/ir. tools/states переносить правила, progress, classify і preview-states. До tools/spec додаємо units та access. tools/verify переносить перевірки й гейти. Кожен CLI має тонкий src/main.blood, логіка для повторного використання переходить до packages.
- tests/web отримує сценарії app:test. До перевірки всіх поведінок, станів, офлайн-режиму й історії залишаються обов'язковими чинні тести Bun.
