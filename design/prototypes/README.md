# Клікабельний прототип VIDA

Відкрити `index.html` у браузері (сервер не потрібен). `H` — показати зони кліку, `Esc` — назад.

Джерело: `../screens/vida.fig`. OpenPencil 0.19 не моделює прототипні переходи, тому вони описані в `tools/routes.py`.

## Перезібрати після змін у .fig
Потрібні `@open-pencil/cli` 0.19, Python із Pillow. У тимчасовій теці:

1. `openpencil eval vida.fig --stdin --json < dump-screens.js > screens.json`
2. Експортувати сторінки 01–09 з `--scale 2` у `light2/01.png` … `09.png`.
3. `openpencil eval vida.fig --stdin -o dark.fig < dark.js`, потім експортувати `dark.fig` так само в `dark2/`.
4. `python build.py screens.json light2 dark2`

`componentize.js` — одноразовий скрипт, яким створено компоненти; повторно не запускати.
