# ONB-01 · 29.12.2026

## Перетворення макета

1. [vd native](../../blood/tools/native/src/native.blood) оновлює UI IR через наявний експортер. [Генератор](../../blood/tools/native/src/welcome.blood) перевіряє набір компонентів, послідовність ключів і цілі дій ONB-01. Зміна контракту зупиняє збірку.
2. Тексти з українського каталогу, заголовки цілей і світла палітра за замовчуванням потрапляють у `build/native/<ціль>/kit/generated.blood`. В обох збірках вміст однаковий. [VIDA UI](../../blood/packages/ui/welcome.blood) обробляє дії та повернення.
3. [Windows](../../blood/apps/desktop/windows/main.blood) відтворює плитки через Oxy Native, [Android](../../blood/apps/mobile/android/view.blood) через Blood UI. Форма та розміри поки задані вручну. Наступний компонент додаємо з перевіркою властивостей IR, відображенням для обох хостів та тестом дії. Системні гліфи тимчасові. Наступні екрани показують заголовок і повернення.

## Докази

- Oxy 99cca4e, в окремій копії для Blood 0.0.26 автоматично замінено ui.app.Size на ui.Size. Windows x64 EXE без інсталятора. У build/native/windows команда `blood test vida.ui vida.desktop --engine native -k welcome` без кешу виконала 2 тести. Пройшли всі п’ять переходів і повернення. Візуальну відповідність не підтверджено.
- Android ARM64, API 28+, Vulkan 1.1. APK dev.vida.preview має підпис debug v3, zipalign 16 КБ, ANativeActivity_onCreate і чотири експорти Blood. Адаптація [Sample](https://github.com/Werner1201/Sample/tree/c41031015643e47152f44e2f785ff4731a7294d4) з MIT-повідомленням в APK.
- T3 бачить два AVD. Відкриття зупинилось на «Daemon registration ownership could not be verified». Залишились встановлення на сумісний образ, перевірка першого кадру, натискань, системного Back, відновлення стану й TalkBack.
- Незалежний огляд виявив розбіжності кольорів, гліфів, зон натискання та пропущений тест Oxy. Виправлено. Повторний статичний огляд пройдено з наведеними обмеженнями. vd verify перевірив 32 функції, 593 правила, 851 екран.

## Локалізація

[FernandoX7/blood-i18n 0.5.0](https://github.com/FernandoX7/blood-i18n/tree/2d27f8c89ceff1fdebd2a1145ae3a13dc42691d2) — MIT, Blood 0.0.26. Ізольований тест format_mf2 для files.count дав «1 файл», «2 файли», «11 файлів», «21 файл». Перед підключенням порівняти всі шаблони, RTL і розмір WASM. Залежність не додано.

## Інструменти для агентів

- [Callstack agent-device](https://github.com/callstack/agent-device/blob/main/website/docs/docs/commands.md) уже інтегрований у T3. Після відновлення сесії перевірити, чи видно підписи плиток у дереві доступності NativeActivity. Знімок екрана потрібен для перевірки фактичного рендерингу.
- [Android CLI та Skills](https://developer.android.com/tools/agents/android-cli) — керування SDK і віртуальними пристроями. [Device Streaming](https://developer.android.com/blog/posts/android-cli-device-streaming-and-skills) дає доступ до фізичних пристроїв у хмарі.
- [Maestro MCP](https://docs.maestro.dev/getting-started/maestro-mcp) — запис і повторюваний запуск сценаріїв регресії після перевірки доступності елементів.
- [Mobile MCP](https://github.com/mobile-next/mobile-mcp) — альтернатива для клієнтів без вбудованого керування пристроями. Підтримує дерево доступності й натискання за координатами. Додаткові сервери не встановлено.
