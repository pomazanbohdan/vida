# blood-index

CLI на Blood 0.0.26 для локального пошуку в розділі `packages` [awesome-blood](https://github.com/monikalnbo/awesome-blood/blob/main/index.yaml).

## Запуск

```powershell
blood-index update
blood-index search ui.android
blood-index search --names -n 3 yaml
blood-index search android host
blood-index search --all "command line"
```

Оновлення запускається вручну. Для HTTPS потрібен системний curl у PATH. Програма запускає його без оболонки, обмежує відповідь 16 МіБ і перевіряє YAML бібліотекою Blood `yaml`. Заміна файлу атомарна після звірки назви каталогу, лічильника та наявності назви й репозиторію кожного пакета.

Пошук працює офлайн. Усі терміни мають збігтися без урахування регістру в назві, описах, категорії, авторі або URL. Точна назва має пріоритет. Типово видно 20 результатів. Команди встановлення з каталогу лише відображаються. Перед використанням перевірте походження пакета, ліцензію та сумісність.

Кеш на Windows зберігається у `%LOCALAPPDATA%/awesome-blood/index.yaml`. Змінна `BLOOD_INDEX_DIR` задає іншу теку. Код виходу 0 означає успіх, зокрема порожню вибірку, 1 — помилку даних або завантаження, 2 — неправильні аргументи.

## Збірка з теки tools/blood-index

```powershell
blood check
blood test
blood lint
blood build -o blood-index.exe
.\blood-index.exe --help
```

Версію офіційної бібліотеки зафіксовано у `package.lock`. Для глобального запуску помістіть виконуваний файл у теку з PATH.
