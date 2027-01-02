# Рішення щодо бібліотек

Перед зміною коду онови каталог за потреби, виконай пошук і додай новий рядок для кожної функції. Додай цей файл до індексу разом із кодом. Гейт C10 читає лише додані рядки staged diff. Він перевіряє наявність декларації, а виконання пошуку та коректність рішення перевіряє рецензент.

Формат рядка з префіксом `- ` містить п’ять полів через ` | `. Назва функції, команда пошуку, кандидати або `none`, рішення `use пакет`, `own` чи `refactor`, пояснення. Для рефакторингу вкажи, чому залежності залишились без змін.

- QR із камери | blood-index search blood-qr | Xxcreepz/blood-qr, mcxen/blood-qrcode | use Xxcreepz/blood-qr | Нативний декодер читає квадрат із Y-каналу. ZXing залишається резервним.
- QR перевірка | blood-index search blood-qr | mcxen/blood-qrcode | use mcxen/blood-qrcode | Генерує незалежну матрицю для тесту декодування, обмежений версіями 1–10.
- Системна мова | blood-index search i18n | FernandoX7/blood-i18n, Kyza/blood-i18n, Bi18n | use FernandoX7/blood-i18n | MIT, Blood 0.0.28, Locale.parse для Android. Переклади залишаються у VIDA.
- Параметри документів | blood-index search blood-os | willsmanley/blood-os | use willsmanley/blood-os | FilePickOptions задає MIME і обмеження розміру без заміни Activity.
- Типи файлів | blood-index search android fs | vinny/blood-android-fs | use vinny/blood-android-fs | MimeFilter для галереї й документів. Життєвий цикл SAF залишається в Android.
- Аватар | blood-index search avatar | SDK image | use image | Перевірка заголовка перед декодуванням. Масштаб у Blood, растеризація в Canvas.
- Перевірка залежностей | blood-index search testing | blood-proptest | own | Для перевірки п’яти полів staged diff достатньо std.text і чинного Git-адаптера.
- Старт профілю й навігація | blood-index search navigation | pulse-blood, ui.android | use ui.android | Чинний стек екранів і системне повернення Android.
- Вибір маршрутів | blood-index search navigation | pulse-blood | own | Обхід у ширину на чинних Vec та Map для малого графа без додаткових залежностей.
- Межі пакетів SH1 | blood-index search duplicate | datasketch-blood | own | Точні послідовності токенів на наявному regex без імовірнісного індексу.
- Квитанція джерел APK | blood-index search receipt | Secret, bloodroute, tock | own | Кандидати про квитанції завдань, а не відбиток джерел збірки. Достатньо Git і std.crypto.
- Ревізія Blood із lock | blood-index search lockfile | none | own | Кілька рядків розбору власного package.lock на std.text без нової залежності.
- Ключ експорту без CRLF | blood-index search line endings | none | own | Одна заміна std.text перед std.crypto, зовнішній пакет не потрібен.
- Хеші вхідних файлів | blood-index search file hash | ShareX-Blood | own | ShareX-Blood є набором окремих інструментів, а не бібліотекою. Вистачає std.crypto.
- Запрошення пристрою | blood-index search invite | beichen-teams | own | Кандидат про команди Minecraft. Формат і строк дії перевіряються в vida.identity на std.enc.
- Тексти й кольори для Java | blood-index search i18n | FernandoX7/blood-i18n | own | Таблиці генеруються з каталогу VIDA; бібліотека перекладів не читає цей каталог для Java-екранів.
- preserve_tests | blood-index search test assertion diff | none | refactor | причини видалення тестів читаються з git diff локальним розбором
- gone_transitions | blood-index search navigation diff | none | refactor | порівняння переходів екранів із записаними причинами, власні дані макета
- claim release checkout | blood-index search temporary directory lock snapshot | none | refactor | сталий знімок гейта на std.sys.Fs і git read-tree
- ui-review paths guard | blood-index search grep allowlist | none | refactor | порожній список шляхів створює порожній файл, щоб grep відхиляв усе
- change_rules changed_sources promises | blood-index search test assertion diff | none | refactor | спільні правила про зміни від бази до індексу, локальний розбір тестів
- UI approval gate on Blood (vida.tools.review) | blood-index search git approval gate ssh signature | none | own | у реєстрі немає гейта погоджень: перенесено власний bash-скрипт, зовнішні git, ssh-keygen, ffmpeg і openpencil лишаються процесами
- UI gate без підписів | blood-index search git approval gate ssh signature | none | refactor | власник скасував підписи погоджень, з гейта прибрано ssh-перевірку й режим candidate
- pages лише для релізу | blood-index search git range page gate | none | refactor | власник вимагає сторінки для релізу, з режиму range прибрано перевірку кожного коміту
- погодження сторінки ONB-01 | blood-index search page approval receipt | none | own | докази погодження власника записано за форматом гейта сторінок
- RCV-01 за шаблоном | blood-index search android password form | none | own | платформна форма Android: підказка, кнопка показу, попередження і кнопки внизу
- RCV-15 один екран | blood-index search restore profile screen | none | refactor | Java-дубль екрана прибрано, лишився Blood-екран зі спільним пунктом списку
- відбиток нативних файлів після RCV-15 | blood-index search native proof hash | none | refactor | оновлено після перевірки збірок Android і Windows
- RCV-16 за шаблоном | blood-index search android password form | none | own | платформна форма Android: обраний файл, пароль, дії внизу
- DEV-02 за шаблоном | blood-index search qr scanner link device screen | none | refactor | прибрано невживаний Blood-дубль, камера і дії лишаються платформною формою Android
- DEV-04 за шаблоном | blood-index search text invitation form | none | own | повноекранна платформна форма замість аркуша, рішення власника
- код служби з власною збіркою образу поза картою компілятора | blood-index search compiler map gate | none | own | правило C8 гейта для deploy/relay, рішення власника 2027-01-02

- перевірка релея з пристрою | blood-index search iroh relay quic | biroh, bquic | use biroh | транспорт із ADR-0005; bquic лінкує офіційно вживану ним OpenSSL, власник дозволив її 2027-01-02 за ADR-0022
- екрани релеїв на Android і відбиток нативних файлів | blood-index search android settings form | none | own | платформні форми за погодженими DATA-08, DATA-09, DATA-18, DATA-29; оновлено після збірок Android і Windows
