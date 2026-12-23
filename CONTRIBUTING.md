# Розробка VIDA

Почніть із [плану підготовки](docs/00-governance/development-readiness.md). Він містить пропозиції для обговорення. Рішення звіряйте з [ADR](docs/03-architecture/decisions/README.md) і [відкритими питаннями](docs/00-governance/open-questions.md).

## Як запустити наявні компоненти

Для ядра потрібні Rust і Cargo з підтримкою Cargo.lock v4. З кореня репозиторію виконайте

```sh
rustc -Vv
cargo -V
cargo test --locked -p vida-core
```

Для презентаційного сайту потрібні Node.js і npm. З кореня репозиторію виконайте

```sh
cd website
node --version
npm --version
npm ci
npm run test:sites
npm run build:pages
```

Запишіть версії інструментів і результат у PR. Збірка сайту перевіряє демонстрацію. Вона не запускає Rust-ядро чи мережу VIDA.

## Де вносити зміни

| Задача | Початкова точка |
| --- | --- |
| Історія подій, повноваження, об’єднання | [controller.rs](crates/vida-core/src/controller.rs) |
| Експорт, відновлення, ротація | [recovery.rs](crates/vida-core/src/recovery.rs) |
| Модель запису і збоїв | [storage.rs](crates/vida-core/src/storage.rs) |
| Пакет і його активація | [Специфікація runtime](docs/04-specifications/app-package-runtime-baseline.md) |
| Продукт і технічні контракти | [Індекс docs](docs/README.md) |
| Докази й альтернативи | [Дослідження](research/) і [матеріали планування](_bmad-output/) |
| Демонстрація | [website](website/README.md) |

## Як підготувати зміну

За [робочою угодою](docs/00-governance/working-agreement.md) обмежте PR одним контуром. Вкажіть сценарій, пов’язане рішення або відкрите питання, змінені файли, спосіб відтворення і залишкові ризики. Для зміни формату додайте приклад читання попередніх даних без реальних секретів. Для оновлення бібліотеки вкажіть джерело, версії до і після та відповідний lock-файл.
