# E1 · Rust, Wasm і клієнтський SDK

24.12.2026 · OQ-0035 / OQ-0037 · Документальна оцінка. [Офіційні клієнти й незалежні реалізації](../docs/00-governance/client-interoperability-review.md).

## Контракт SDK

Rust Core перевіряє права, виконує команди й визначає результат. Клієнт керує UI, дозволами ОС і життєвим циклом. SDK надає сесію, запит, команду, читання результату за ID, підписку з позицією та потокове передавання вкладень. Типи Iroh, ключі й об’єкти БД залишаються всередині ядра.

- До першого запису звірити версії API, адаптера, згенерованих типів і бібліотеки, потім обов’язкові можливості. Версії мережевого протоколу й AppPackage перевіряти окремо.
- [Скасування очікування](https://cjycode.com/flutter_rust_bridge/guides/how-to/cancel) не відкочує запис. За втрати відповіді запитати результат за ID. Розрізняти відмову, невідомий результат і підтверджений запис.
- Обмежити черги. При переповненні потоку UI запросити знімок. Закриття підписки від’єднує виробника. Відкликання прав припиняє видачу даних навіть із буфера.

## Встановлені клієнти

| Варіант | Перевірка |
|---|---|
| Flutter Android, iOS, Windows | [FRB 2.13.0](https://github.com/fzyzcjy/flutter_rust_bridge/tree/v2.13.0) першим. [Dart](https://github.com/fzyzcjy/flutter_rust_bridge/blob/v2.13.0/frb_dart/pubspec.yaml) ≥3.9.2 і <4. Мінімум Rust 1.70 для бібліотеки, 1.74 для генератора, 1.91 з [Iroh](iroh-compatibility.md). Перевірити комплект генератор + Dart + Rust |
| [Dart FFI](https://docs.flutter.dev/platform-integration/bind-native-code) | Контроль через вузький C ABI. Явне володіння пам’яттю, ручна робота з потоками й [закриттям callback](https://api.dart.dev/dart-ffi/NativeCallable/NativeCallable.listener.html) |
| Kotlin / Swift | [UniFFI 0.33](https://docs.rs/uniffi/0.33.0/) для незалежного UI. Окремо оцінити Android ABI, [потоки JNI](https://developer.android.com/training/articles/perf-jni) та [XCFramework](https://developer.apple.com/documentation/xcode/creating-a-multi-platform-binary-framework-bundle) для пристрою й симулятора |
| .NET / WinUI | P/Invoke поверх C ABI та [SafeHandle](https://learn.microsoft.com/en-us/dotnet/standard/native-interop/best-practices). Перевірити завершення callback до звільнення ресурсу |
| Rust CLI / Node.js | Прямий Rust API або [Node-API](https://nodejs.org/api/n-api.html). Стабільність Node-API не покриває сторонні нативні залежності |

Для C ABI пропонуються непрозорі дескриптори з поколінням сесії, числа фіксованої ширини та окрема функція звільнення на боці власника. [Паніка Rust](https://doc.rust-lang.org/nomicon/ffi.html#ffi-and-unwinding) не має перетинати ABI. Після аварійного завершення відновлювати стан із журналу.

## Статичний Web

[Flutter Web](https://docs.flutter.dev/platform-integration/web/wasm) і [Rust/Wasm](https://doc.rust-lang.org/rustc/platform-support/wasm32-unknown-unknown.html) збираються окремо. Навіть за JS-рендерингу правила VIDA виконує Rust/Wasm. Файли, таймери, мережа й сховище потребують браузерних API.

1. Основний кандидат — один Worker для Rust і [локальної БД](storage-sync.md), wasm-bindgen 0.2.130 з [JS-завантажувачем](https://wasm-bindgen.github.io/wasm-bindgen/reference/cli.html), Dart через dart:js_interop. Той самий обмін повідомленнями доступний TypeScript. Якщо API доступний лише в головному потоці, делегувати йому вузьку операцію без передачі доменних прав.
2. Контроль — FRB Web. [Пул потоків FRB](https://cjycode.com/flutter_rust_bridge/guides/how-to/cross-origin) та багатопотоковий рендеринг Flutter налаштовуються окремо. Без COOP/COEP спершу оцінити один Worker без спільної пам’яті. Один Worker сам собою не гарантує одного власника БД між вкладками.
3. Для [великих чисел](https://dart.dev/resources/language/number-representation) не використовувати JS Number поза безпечним діапазоном. Зберігати точні байти до переходу в BigInt. Після [передачі ArrayBuffer](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects) відправник втрачає доступ. Для повтору читати дані зі сховища.

[WIT](https://component-model.bytecodealliance.org/design/wit.html) варто порівняти для інтерфейсів компонентів пакетів. Вибір WIT не визначає браузерний міст або рушій застосунків.

## Погоджено для дослідження · 24.12.2026

- **E1-B1.** Єдиний поведінковий контракт SDK. Версіонувати фізичні адаптери окремо.
- **E1-B2.** FRB першим для встановлених клієнтів, C ABI контрольним. UniFFI й .NET оцінювати без розширення Release 1.
- **E1-B3.** Для Web порівняти Worker + wasm-bindgen із FRB Web за [BND-W01–05](../materials/specs/spec-vida-platform-bindings/binding-behavior.md#web-parity-addendum--candidate-fixtures). Перевірки не виконувалися.
