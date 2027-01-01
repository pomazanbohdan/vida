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
