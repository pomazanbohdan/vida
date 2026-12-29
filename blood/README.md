# VIDA Web на Blood

Статичний пілот з українським каталогом. Поточна PWA залишається еталоном поведінки.

## Збірка з кореня репозиторію у PowerShell

```powershell
bun install --frozen-lockfile
bun run ui:ir
Set-Location blood
blood check
blood test
blood lint
blood build vida.web.main -o ../build/vida-web.exe
blood build vida.web_test.main -o ../build/vida-web-test.exe
../build/vida-web.exe
$env:VIDA_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
../build/vida-web-test.exe
```

Відкрити `build/web/index.html`. Для окремої перевірки без Chromium виконати з каталогу blood команду `blood run vida.web_test.main -- ../build/ui/vida-v1.json ../build/web --static`. Для порівняння збірок задавати новий вихідний каталог другим аргументом обох програм. Генератор перезаписує свої сторінки без очищення сторонніх файлів.

## Межі пакетів

У кожного пакета власні `package.blood` та `src/`. Спільний маніфест `workspace.blood` реєструє реалізовані пакети. Тести функцій лежать поруч із кодом. Інтеграційні тести запускаються окремо від застосунку.

| Пакет | Відповідальність |
|---|---|
| packages/ir | Читає структуру версії 1, перевіряє ID, компоненти, тексти, переходи й стани без доступу до файлів |
| apps/web | main керує введенням і файлами, render будує HTML та CSS. Обидва модулі використовують vida.ir |
| tests/web | Окремо обходить IR, звіряє посилання та запускає Chromium в тимчасовому профілі |

## Наступні пакети

- packages/runtime отримує історію, дії, ролі, жести та сценарії з test-app/src. packages/ports і packages/mock ізолюють демонстраційні дані.
- packages/ui, packages/tokens і packages/l10n відповідають за компоненти, стилі й повідомлення. packages/screens збирає екрани за розділами. apps/web/host зберігає платформну інтеграцію.
- tools/export переносить figma, generate та ui/ir. tools/states переносить правила, progress, classify і preview-states. tools/spec об'єднує пошук, units та access. tools/verify переносить перевірки й гейти. Кожен CLI має тонкий src/main.blood, логіка для повторного використання переходить до packages.
- tests/web отримує сценарії app:test. До перевірки всіх поведінок, станів, офлайн-режиму й історії залишаються обов'язковими чинні тести Bun.
