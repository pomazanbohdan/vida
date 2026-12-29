# Збірки VIDA без WebView · огляд Blood

29.12.2026 · Windows x64 · VIDA 13f778a · [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26)

## Рішення для першого екрана

За [ADR-0022](../03-architecture/decisions/ADR-0022-blood-native.md) створюємо **VIDA UI поверх Blood UI**. У Windows це Win32, D3D12 і DirectWrite. Загальні стан, дії та компонування залишити в Blood. Для Android під’єднати ui.android до оболонки APK. На Mac перевірити Metal, для iOS підготувати UIKit і Xcode. Для браузера порівняти ui.web із наявним WASM ядром VIDA. Сьогоднішній Web використовує DOM і модуль навігації, тому збірка WASM ще не доводить однаковий рендеринг.

**Oxy Native** обрано оболонкою Windows. Його [нативний пакет](https://github.com/mysbryce/oxy/blob/99cca4ea03a394a5c1cd25d42b9535db0156aeac/pkg/oxy/native/package.blood) спирається на ui та ui.app. [Приклад](https://github.com/mysbryce/oxy/blob/99cca4ea03a394a5c1cd25d42b9535db0156aeac/examples/native/package.blood) не підключає oxy.webview. Є сторонній C у [спільному пакеті](https://github.com/mysbryce/oxy/blob/99cca4ea03a394a5c1cd25d42b9535db0156aeac/pkg/oxy/package.blood). [Workspace](https://github.com/mysbryce/oxy/blob/99cca4ea03a394a5c1cd25d42b9535db0156aeac/workspace.blood) фіксує 0.0.25. Потрібна окрема компіляція на 0.0.26. Успішна збірка Blood UI не є доказом сумісності Oxy.

**zrowui** варто випробувати першим серед незалежних рушіїв з усіма п’ятьма цілями. Бар’єри для VIDA — Mac як середовище складання Windows та неповна доступність Win32. Є [пакети Windows](https://github.com/StringNick/zrowui/blob/762087307dc2f8e585fafb98c238148802a957e4/pkg/platform_windows/package.blood) і [Android](https://github.com/StringNick/zrowui/blob/762087307dc2f8e585fafb98c238148802a957e4/pkg/platform_android/package.blood). Для [Vein від atresnjo](https://github.com/atresnjo/vein/blob/3fee6eb22f62ae3824d7347c3058fb757c69441c/docs/windows.md) автор прямо обмежує докази Windows віртуальною машиною. [Vein від jersco](https://github.com/jersco/vein/blob/cd03e6b8257a2db70d435ed24a57248791733da6/docs/platforms.md) використовує браузер на Windows і Linux.

## Що перевірено локально

| Артефакт | Перевірка | Межа доказу |
|---|---|---|
| Windows x64 | Мінімальна програма з українським текстом і кнопкою на ui.WindowHost. Зібрано COFF x64. Під час прихованого запуску через 2,2 с завантажено d3d12.dll, D3D12Core.dll, dxgi.dll, DWrite.dll. Із дочірніх процесів виявлено тільки conhost.exe. | У таблиці імпорту й серед завантажених модулів не знайдено WebView2. Видимість кадру, введення, NVDA й діалоги не перевірялися. |
| Android | Зібрано vida.runtime як ELF AArch64 з NDK 28.2.13676358. llvm-nm підтвердив експорти vida_back і vida_visit. | Це бібліотека навігації. Застосунок APK і мобільний UI не запускались. |
| Web | vd web build, перевірено формат wasm32 в build/apps/web/vida-runtime.wasm. | Браузерну взаємодію не перевіряли. |
| macOS та iOS | Перевірено [цілі компілятора](https://github.com/anomalyco/blood/blob/v0.0.26/docs/targets.md) та [документацію UI](https://github.com/anomalyco/blood/blob/v0.0.26/pkg/ui/README.md). | Немає локального доказу запуску на Apple. |

У [Blood UI](https://github.com/anomalyco/blood/blob/v0.0.26/docs/guide/ui.md) є спільні draw/on. Для [Android](https://github.com/anomalyco/blood/blob/v0.0.26/pkg/ui/android/README.md) ціль android-arm64 з API 28+ дає cdylib. Для iOS 17.4+ потрібні окремі staticlib для ios-arm64 й ios-sim-arm64. macOS ARM64 має CI, x64 позначено як кроскомпіляцію. Windows x64 експериментальний. Для [браузера](https://github.com/anomalyco/blood/blob/v0.0.26/pkg/ui/web/README.md) потрібні wasm32-unknown та JS-хост. WASI окремо не дає браузерного UI.

## Порівняння

Джерела — попередні [дослідження](blood-lang.md#платформи), оновлений [awesome-blood](https://github.com/monikalnbo/awesome-blood/blob/main/index.yaml) із 4 452 записами та 40 репозиторіїв. Вибірка охоплює знайдені клієнтські UI, платформи, пакувальники й суміжні інструменти. Не включено ігрові рушії, термінальні UI, суто серверні фреймворки й кінцеві застосунки. Посилання ведуть на ревізії, перевірені під час огляду. Для Blood використано реліз. Для решти — дані авторів, без локальної збірки кожного проєкту.

- Лок. — зібрано й запущено тут. Запуск — повідомлення автора. VM, Емул., Сим. і Телефон уточнюють середовище.
- Host — є опис нативного хоста чи шлях збірки. Код — знайдено реалізацію або адаптер без достатнього доказу запуску. Тест — обмежена перевірка. Експ. — експеримент.
- WASM — задокументовано браузерний шлях. Web — вебекспорт без підтвердження конкретного рушія. Демо — окремий приклад. PWA і WV2 не відповідають вимозі нативного вікна. План — ціль у планах. «—» — не підтверджено у перевірених джерелах.
- ¹ — формат пакування. Він не гарантує графічного хоста, підпису або готовності для магазину.

| Проєкт | Windows | Android | macOS | iOS | Web | Linux | Підстава й обмеження |
|---|---|---|---|---|---|---|---|
| [Blood UI 0.0.26](https://github.com/anomalyco/blood/blob/v0.0.26/pkg/ui/README.md) | Лок. | Host | Host | Host | WASM | Host | Win32 + D3D12 + DirectWrite. Для Android та iOS потрібні окремі оболонки. Базовий варіант VIDA. |
| [Oxy Native 0.7.16](https://github.com/mysbryce/oxy/blob/99cca4ea03a394a5c1cd25d42b9535db0156aeac/README.md) | Host | — | План | — | — | Код | Windows на pkg/ui. Linux має Vulkan-код, автор називає готовим вебрежим. Окремий oxy.webview виключено. Blood 0.0.25. |
| [zrowui](https://github.com/StringNick/zrowui/blob/762087307dc2f8e585fafb98c238148802a957e4/README.md) | Запуск | Host | Запуск | Host | WASM | Запуск | Win11 x64 з Mac, ARM64 лише збірка. У Windows скринридер бачить вікно без дерева елементів. Mac + Metal, Android + Vulkan, WebGL2. Blood 0.0.25. |
| [Vein · atresnjo](https://github.com/atresnjo/vein/blob/3fee6eb22f62ae3824d7347c3058fb757c69441c/README.md) | VM | Емул. | Запуск | Запуск | — | Тест | Blood 0.0.26. Windows 11 ARM64 у VM, D3D11, збірка на Mac. Android 9/15 в емуляторі, Linux GTK у контейнері. |
| [Vein · jersco](https://github.com/jersco/vein/blob/cd03e6b8257a2db70d435ed24a57248791733da6/README.md) | PWA | Емул. | Запуск | Сим. | WASM | PWA | Єдиний CLI для Mac, телефонів та WebGL2. На Windows і Linux встановлюється з браузера. Модифікований pkg/ui. |
| [Nako Native](https://github.com/QuillDev/nako-native/blob/8ec92081b9faea74620f133c80609f810d6d68be/README.md) | Host | Емул. | Host | — | WASM | Host | Blood 0.0.24. Свій рендерер. Android-клавіатура потребує Kotlin, меню виділення — Java. |
| [NiubeeUI](https://github.com/NiubeeSoft/NiubeeUI/blob/a92530713e12aa4ff591dd6ade4114c6a9bac6cc/README.md) | Експ. | Емул. | Код | Сим. | WASM | Код | Демонстраційний проєкт. Є APK та запуск AVD, XcodeGen, Web. Заявлені проблеми з відновленням стану. Не доведено запуск на кожній десктопній ОС. |
| [Blood Native · erkamyaman](https://github.com/erkamyaman/blood-native/blob/57046d91939df033e3085ebb797788350c4bfbb7/README.md) | — | Host | — | Host | Web | — | Plasma з нативними контролами експериментальна, компонування LTR. Expo має окремий JS-шлях. Є експорт браузерної версії. |
| [Bone Native](https://github.com/tuancookiez-hub/bone-native/blob/c93cfcf70958a81523ae0fb8c3ce2e07f9abe26f/README.md) | — | Емул. | — | Телефон | — | — | Автор описує TestFlight на iPhone, Android ARM64 в емуляторі. Wasm для оновлень не означає браузерний порт. |
| [BloodKit · copey02](https://github.com/copey02/bloodkit/blob/147b36ae8141dc2f0be9a8c2d78f60345ea187d3/README.md) | — | — | Host | Сим. | — | — | AppKit і UIKit. Приклади для iPad та iPhone, фізичні пристрої потребують перевірки. |
| [NativeScript Android Blood](https://github.com/herefishyfish/nativescript-android-blood/blob/0a2fa64a20a83b5d65a56b7a63456dff9c00d338/README.md) | — | Host | — | — | — | — | Генерація прив’язок до Android Views і Compose. Без JS-рушія. |
| [Sample](https://github.com/Werner1201/Sample/blob/c41031015643e47152f44e2f785ff4731a7294d4/README.md) | — | Емул. | — | — | — | — | NativeActivity та ui.android. Корисний приклад побудови APK з Windows на 0.0.26. |
| [SinewKit](https://github.com/ruiribeiro04/sinewkit/blob/2d53810fdca42888895fb6b037efec92b3f88b61/README.md) | — | Host | — | — | Демо | — | Android-first поверх Bone Native, WebAssembly для лабораторії компонентів. |
| [Blood Route Kit](https://github.com/carlosxfelipe/blood-route-kit/blob/338afca6a569142a0c51fc7bd5b023451f560539/README.md) | — | Host | — | Host | WASM | — | Стартовий проєкт Blood Native, Node, статичний експорт app.wasm. Заявлена Blood 0.0.23. |
| [SaltyUI](https://github.com/KVoltNeon/SaltyUI/blob/c7ead93613c6e7f8e1bac2cb39ef9a27803235d0/README.md) | Запуск | — | Host | — | — | Host | Windows x64 ZIP і демонстрації, інструкції Mac та Linux. Blood 0.0.25. |
| [Vein UI · pyro-swift](https://github.com/pyro-swift/vein-ui/blob/c347c7e4f41bc6e309849a2e94b6e2122ca3e099/README.md) | Host | — | Host | — | — | Host | Blood 0.0.26. Окремі адаптери Windows D3D11, Mac Metal і Linux. Потрібна підготовка коду хоста. |
| [Clots](https://github.com/devagrawal09/clots/blob/1901e645927d139fca44381f6f16d0d9b7797601/README.md) | — | — | Експ. | — | — | — | Експериментальний генератор обмеженого набору нативних екранів Mac. |
| [Ichor · pc-style](https://github.com/pc-style/ichor/blob/9efb932d4f88be216b8a9cb5e2cda08fb62915f7/README.md) | — | — | Host | — | — | Тест | Вікна Mac. На Linux описані тести без графічного вікна. |
| [blood-gui-framework](https://github.com/tthayer/blood-gui-framework/blob/18d91d136ec6756baad75478df3d091940c4cbca/README.md) | — | — | Host | — | — | — | Приклади власних Mac-адаптерів меню і друку. |
| [blood-native · Rhein](https://github.com/Rhein-Industries/blood-native/blob/87f0b27c15e94e9b5ff264432454c884e0385b8e/README.md) | — | — | Код | — | — | Запуск | GTK4 перевірено на Linux. AppKit ще не запускали на Mac. |
| [blood-gtk](https://github.com/nskier/blood-gtk/blob/513d1b1ba3cc89c33e37b5826cf91f4ffdfccb89/README.md) | — | — | — | — | — | Код | Прив’язки GTK4 та Libadwaita, не універсальне пакування. |
| [Vessel](https://github.com/hectoragofi/vessel/blob/4edec21b64fb3b872b1e3c064865bfc193eb77c5/README.md) | WV2 | — | — | — | — | — | Потребує WebView2. Виключити для нативної VIDA. |
| [Blood React](https://github.com/krishhgg/blood-react/blob/172528c28a455ca42eb6fcebefb4408c4a154feb/README.md) | План | — | План | — | План | План | React, TS і JSX. Початкова перевірка підходу, повний шлях застосунку не підтверджено. |
| [bloody-apps](https://github.com/lucasew/bloody-apps/blob/ccee093315577ec77b19c3d61d10fdd5da846c6e/README.md) | EXE¹ | APK¹ | app¹ | IPA¹ | — | Image¹ | Інструмент пакування на Blood 0.0.26. Для довільного desktop-проєкту потрібні сумісні мобільні експорти. |
| [blood-bundle](https://github.com/eiei114/blood-bundle/blob/6fd506a35581a88032cba400ad0b58fefbdd357e/README.md) | ZIP¹ | — | DMG¹ | — | — | deb¹ | Windows portable, ZIP, скрипт Inno Setup. Mac підпис, DMG, нотаризація. Linux AppImage та deb. |

## Суміжні інструменти

- [blood-web](https://github.com/anomalyco/blood-web/blob/49f7dca595840836a4edbdd2894113de9f5e3cd0/README.md) — HTML, статичні файли й інтерактивні WASM-компоненти. Не є нативною оболонкою.
- [ui-web](https://github.com/mgschiebel/ui-web/blob/9bd596f2e49d15a92c8337814475509078dce570/README.md) — Порт браузерного хоста, обробка введення та IME.
- [Platelix](https://github.com/kiranvm143/platelix/blob/12a18f2390c4b6c9b080ffb7160fdaab7f0da6a9/README.md) — WASM для браузера. Збірка використовує Node.
- [Bloodstro](https://github.com/entrptaher/bloodstro/blob/7da507be9a6f65e31188f2bf75724c34bc15b949/README.md) — Серверний HTML та WASM-компоненти.
- [Nako UI](https://github.com/QuillDev/nako-ui/blob/e61dc907d362d12b889d5338ad853016d88b330d/README.md) — Компоненти для Nako Native і Web.
- [blood-ui-d3d11](https://github.com/vertopolkaLF/blood-ui-d3d11/blob/415fa115a1b23ec2ff1b4430134447b8d0c219b1/README.md) — Альтернативний рендерер Windows x64 для Blood 0.0.22. Потрібен порт на 0.0.26.
- [blood-platform](https://github.com/tomaszbk/blood-platform/blob/da26e17ff4923c478d8f5dfcccdce927dab1bf03/README.md) — Системні сервіси Android, macOS та Linux. Не підключати модуль WebView.
- [Web Sim](https://github.com/nearbycoder/web-sim/blob/18d600de2409d9d5c750511e792e2bdfa09e43f8/README.md) — Запуск сумісних мобільних збірок у браузері. Не створює продуктовий Web-клієнт.
- [Cradle](https://github.com/fairly-certain/cradle/blob/6d2e8df7ea8c85c7921d99ea2e756a852a98fbb7/README.md) — Засіб запуску й автоматизації мобільних пристроїв, не рендерер.
- [Ichor · flazouh](https://github.com/flazouh/ichor/blob/1349c1507cfced91e7134d9c83af800c10b611b1/README.md) — Компоненти Mac на Blood 0.0.19.
- [BloodlineUI](https://github.com/boomytc/BloodlineUI/blob/52f80df097a37a73440312b5246faccbc0d8b4e2/README.md) — Настільна дизайн-система для Blood 0.0.26.
- [Blood Plasma · TechDev009](https://github.com/TechDev009/blood-plasma/blob/93ee465ad1301ca87fe3b684858a1594be0d887c/README.md) — Компоненти для ui та ui.web, варто порівняти з нашим UI Kit.
- [Plasma · dperrera](https://github.com/dperrera/blood-plasma/blob/e114331bde87f320921cccdff5dfd9f334177b8e/README.md) — Окрема бібліотека нативних компонентів.
- [bloodcn](https://github.com/dazacode/bloodcn/blob/61e18c43eec5372071c5197008e61724f54c890c/README.md) — Переносні компоненти й тести, без власного засобу пакування.
- [SerumUI](https://github.com/rishabhx29/serumui/blob/864db2351ac9614ce084a26638a970cb81ba0754/README.md) — Компоненти поверх pkg/ui та ui.kit.

## Що змінюється проти попереднього дослідження

- Oxy оновив пакети до 0.7.16. Нативний режим Windows і режим WebView перевіряти окремо. Прямий запуск Blood UI дає контрольний результат.
- bloody-apps уже описує 0.0.26. За наявності готової бібліотеки або пакета може допомогти з мобільним випуском. Не підміняти цим перевірку вводу, життєвого циклу та доступності.
- Для Windows + iOS + Android розширився вибір. У [Vein для Android](https://github.com/atresnjo/vein/blob/3fee6eb22f62ae3824d7347c3058fb757c69441c/docs/android.md) є запуск в емуляторі, у Bone Native автор описує окремий доказ на iPhone. Для Windows без Mac пріоритет зберігає прямий Blood UI.
- Основні ліцензії перевірено в [Blood](https://github.com/anomalyco/blood/blob/v0.0.26/LICENSE), [zrowui](https://github.com/StringNick/zrowui/blob/762087307dc2f8e585fafb98c238148802a957e4/LICENSE), [atresnjo/vein](https://github.com/atresnjo/vein/blob/3fee6eb22f62ae3824d7347c3058fb757c69441c/LICENSE) і [jersco/vein](https://github.com/jersco/vein/blob/cd03e6b8257a2db70d435ed24a57248791733da6/LICENSE) — MIT. Oxy пропонує [MIT](https://github.com/mysbryce/oxy/blob/99cca4ea03a394a5c1cd25d42b9535db0156aeac/LICENSE-MIT) або Apache-2.0. Перед інтеграцією окремо перевірити транзитивні ліцензії, нативні залежності та шрифти.

## Наступний доказ

Один сценарій ONB-01 і поле українського вводу на наступному екрані. На Windows перевірити кадр, DPI, табуляцію, вставлення, NVDA та відсутність браузерних модулів після відкриття всіх діалогів. На фізичному Android ARM64 — клавіатуру, повернення, відновлення та TalkBack. У Web — доступне дерево, історію та відновлення введення. На Apple — окремо Mac, симулятор і пристрій. Порівнювати Oxy та інші оболонки на однакових шрифтах і даних. До інтеграції перевірити сумісність і ліцензії залежностей.
