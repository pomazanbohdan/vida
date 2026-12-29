# VIDA Web на Blood

Пілот навігації Blood WebAssembly з українським каталогом. Поточна PWA залишається еталоном поведінки.

## Короткі запити з кореня

- bun run access --graph MSG-01 FILE-01 повертає екрани без повторів у порядку графа. Перегляд графа пропускає аудит.
- bun run spec find доступ -n 2 показує до двох правил і двох назв екранів. Загальна кількість екранів зберігається.
- bun run units README.md --count показує кількість одиниць. Замість --count можна вказати -n 3 для перших трьох записів.
- bun run repo --sources -n 5 показує перші п’ять шляхів. Без --sources ліміт стосується помилок.
- У repo й access без режиму експорту та в обох командах Web -q або --quiet прибирає звіти про успіх. -n або --limit потребує додатного числа. Аудит при обмеженні виводу перевіряє всі записи.
- Для кожної команди доступна довідка --help. Повні формати для verify не допускають скорочення.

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

## Перевірка маніфесту

`bun run repo` перевіряє відстежувані й нові файли Git та друкує один рядок або список пропусків. Параметр `--sources` залишає тільки шляхи norm і migrate. Обидва режими повертають 1 за наявності пропусків. Для автоматизації `--json` повертає sources і missing з кодом 0 після успішного обходу, тож споживач перевіряє missing. Довідка — `bun run repo --help`. Запуск без Bun із каталогу blood — `blood run vida.repo.main`.

Маніфест підтримує точний шлях, піддерево з кінцевим /** та перелік шляхів у фігурних дужках. Непідтримувані шаблони зупиняють перевірку. Для verify, baseline і повного pre-push тепер потрібні Blood у PATH і пакети yaml та regex з package.lock. Команда `blood pkg fetch --frozen` з каталогу blood готує залежності заздалегідь.

## Одиниці реєстру

`bun run units docs/02-requirements/access-control-requirements.md` друкує JSON Lines з ID і текстами. Другим аргументом можна передати точний заголовок розділу з символами #. Використовуйте шлях від кореня з прямими рисками, бо шлях входить в ID. Режим `--all` експортує всі джерела реєстрів. Під час verify команда `--check` отримує масиви rules, cases і screens через stdin і повертає лише помилки. Опції описано у `bun run units --help`.

## Перевірка просторів

`bun run access` перевіряє переходи прототипу, стани, приховані в жестах дії та обмеження перегляду. Короткий звіт завершується кодом 1 для порушень. `--json` повертає масив повідомлень. `--graph` виводить окремий запис на екран з ID, визначеним простором та списком цілей. Довідка — `bun run access --help`. Прямий запуск із каталогу blood — `blood run vida.access.main`.

Спільні групи розмов і цілі жестів лежать у spec/ui/rooms.json. При зміні цих даних перевіряти і Blood, і демо. spec/access.yaml використовує регулярні вирази для заголовків, точні переходи, зірочки й альтернативи у фігурних дужках для винятків. Це аудит графа демо. Перевірка серверних повноважень залишається за межами демо.

## Межі пакетів

У кожного пакета власні `package.blood` та `src/`. Спільний маніфест `workspace.blood` реєструє реалізовані пакети. Тести функцій лежать поруч із кодом. Інтеграційні тести запускаються окремо від застосунку.

| Пакет | Відповідальність |
|---|---|
| tools/access | Зони лише для читання, простори, стани й жести демо |
| tools/units | Розбір Markdown та перевірка реєстрів джерел за один виклик |
| tools/repo | Зіставлення шляхів Git з manifest.yaml. verify повторно використовує результат під час capture |
| tools/spec | Короткий пошук, find, show, screen та ids. YAML зафіксовано у package.lock |
| packages/ir | Читає структуру версії 1, перевіряє ID, компоненти, тексти, переходи й стани без доступу до файлів |
| packages/runtime | Правила переходів, варіанти екранів і межа повернення. Збирається у WebAssembly |
| apps/web | main керує введенням і файлами, render будує HTML та CSS. host/browser.js зв’язує DOM, dialog та History API з Wasm |
| tests/web | Окремо обходить IR, звіряє посилання та запускає Chromium в тимчасовому профілі. Перевіряє шаблони й посилання, переходи, аркуш та повернення в історії |

## Наступні пакети

- packages/runtime отримає решту дій, ролі, жести та сценарії з test-app/src. packages/ports і packages/mock ізолюють демонстраційні дані.
- packages/ui, packages/tokens і packages/l10n відповідають за компоненти, стилі й повідомлення. packages/screens збирає екрани за розділами. apps/web/host зберігає платформну інтеграцію.
- tools/export переносить figma, generate та ui/ir. tools/states переносить правила, progress, classify і preview-states. tools/verify переносить перевірки й гейти. Кожен CLI має тонкий src/main.blood, логіка для повторного використання переходить до packages.
- tests/web отримує сценарії app:test. До перевірки всіх поведінок, станів, офлайн-режиму й історії залишаються обов'язковими чинні тести Bun.
