# E1 · Локальні дані та синхронізація

23.12.2026 · Кандидати для [OQ-0036](../docs/00-governance/open-questions.md). Висновки за документацією та маніфестами. Реалізацію й сумісність на пристроях не перевірено.

## Сховище

| Варіант | Для чого перевіряти | Обмеження |
|---|---|---|
| [SQLite 3.55.0](https://sqlite.org/changes.html) через [rusqlite 0.44](https://github.com/rusqlite/rusqlite/tree/v0.44.0) | Основний кандидат Android, iOS, Windows. Журнал, черга й проєкції в одній БД, один записувач | [WAL + synchronous FULL](https://sqlite.org/pragma.html#pragma_synchronous) для профілю стійкості до втрати живлення. Контролювати checkpoint, довгі читання, вільне місце та реальний sync носія |
| [SQLCipher 4.22](https://github.com/sqlcipher/sqlcipher/releases/tag/v4.22.0) | Шифрування БД та приватного пошуку | Окремі ключі й захист для файлів, експорту, тимчасових даних. Перевірити зміну ключа та відновлення |
| [redb 5.0.1](https://docs.rs/redb/5.0.1/redb/enum.Durability.html) | Контрольний Rust KV з Immediate, перевірка незалежності контракту від SQL | Окремі індекси, пошук і міграції. Порівнювати повний адаптер |
| [Fjall 3.1.13](https://docs.rs/fjall/3.1.13/fjall/enum.PersistMode.html) | Резерв для інтенсивного запису. Виміряти SyncAll | Оцінити пікове місце, затримки ущільнення й запис на флешпам’ять |

**Версійна прогалина.** Звичайна [bundled-збірка](https://github.com/rusqlite/rusqlite/blob/v0.44.0/libsqlite3-sys/sqlite3/sqlite3.h) містить SQLite 3.55.0. Для native bundled-sqlcipher [маніфест](https://github.com/rusqlite/rusqlite/blob/v0.44.0/libsqlite3-sys/Cargo.toml) фіксує [421.0.0](https://github.com/LucaCappelletti94/sqlcipher-src/blob/3700d338c419d8f0e24bad13282b5e3cea84628a/Cargo.toml) з SQLCipher 4.21 і SQLite 3.54.1. Для 4.22 порівняти окреме зв’язування з оновленою збіркою адаптера. Перед вибором зафіксувати фактичні версії рушія, FTS5 і параметри збірки кожної ОС.

## Web

[SQLite Wasm](https://sqlite.org/wasm/doc/trunk/persistence.md) в окремому Worker. Для одного власника БД — opfs-sahpool без вимоги COOP/COEP, друга вкладка передає запити власнику або явно чекає. Для паралельних вкладок порівняти opfs та opfs-wl. У цьому Wasm VFS режим WAL потребує ексклюзивного блокування. Не переносити native-профіль автоматично.

[IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/transaction) — незалежний варіант зі спільною транзакцією для потрібних object stores і запитом strict. Окремий пошук. [Постійність](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) може бути відхилена. За REQ-BROWSER-002/005 потрібні стан єдиної копії, перевірений зашифрований експорт і збереження видимого тексту при помилці запису.

## Від запису до синхронізації

1. **Файл.** Спершу надійно записати й перевірити зашифровані байти. Потім у транзакції зафіксувати посилання й захист від видалення. Очищати залишки після збою лише за відсутності посилань, активних публікацій і конфліктних варіантів. [BlobStore](../docs/04-specifications/blob-store-contract.md).
2. **Операція.** Однією транзакцією зберегти операцію, чергу відправлення, дані дедуплікації й межу надійно записаної історії. Лише після підтвердження запису показати «Збережено локально». Після перезапуску повторно передавати той самий ID без повторного виконання команди.
3. **Обмін.** За [Device Sync](../docs/04-specifications/device-sync-session.md) звірити права, обмінятися межами історії, передати відсутні залежності через Iroh. Gossip може прискорити виявлення змін. Пропущене сповіщення не повинно втрачати операцію.
4. **Підтвердження.** Розрізняти отримання, запис, застосування й бізнес-прийняття. За [REQ-FINALITY-003](../docs/04-specifications/operation-finality-contract.md) для типового статусу «Синхронізовано» потрібна незалежна репліка в іншому домені відмови. Дві вкладки не зараховуються.
5. **Відновлення.** [Знімок SQLite](https://sqlite.org/backup.html) доповнити маніфестом файлів того ж зрізу. Перевірити відновлення черги, ключів, версій і невирішених конфліктів. Пошуковий індекс перебудовується з доступних даних. Видалення слідів перевірити окремо для [FTS5](https://sqlite.org/fts5.html#the_secure_delete_configuration_option), WAL і резервних копій.

## Межі альтернатив

- [SQLite Session](https://sqlite.org/sessionintro.html) передає зміни таблиць, пропускає віртуальні таблиці й не визначає повноважень. [PowerSync](https://docs.powersync.com/intro/powersync-overview) передбачає серверну синхронізацію. Для рівноправних пристроїв основою лишається [SyncLog](../docs/04-specifications/sync-log-contract.md).
- Для тексту Notes [Loro](https://loro.dev/docs/tutorial/sync) обмінюється версіями та змінами, [Automerge](https://docs.rs/automerge/latest/automerge/sync/) потребує надійного впорядкованого потоку між парами, [Yrs](https://docs.rs/yrs/latest/yrs/) дає сумісність з Yjs. Порівнювати за [єдиними сценаріями](../docs/04-specifications/crdt-editor-conformance.md). Для непорівнюваних змін статусів і замін файлів зберігати обидва варіанти за ADR-0017.

## Погоджено для дослідження · 23.12.2026

- **E1-S1.** SQLite як перший native-кандидат, SQLCipher 4.22 як профіль шифрування для оцінки, redb як контроль, Fjall у резерві.
- **E1-S2.** Web почати з одного власника SQLite OPFS на профіль БД. IndexedDB порівняти за тими ж гарантіями. Недоступність сховища не повинна створювати іншу порожню БД автоматично.
- **E1-S3.** Перевіряти надійність раніше за швидкість. [STO-01–23](../materials/specs/spec-vida-storage-provider/storage-behavior.md#initial-conformance-matrix). Вибір провайдера лишається відкритим.
