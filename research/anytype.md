# E1 · Anytype, Heart та Any-Sync

[Heart](https://github.com/anyproto/anytype-heart/blob/ba5737bfa42b01671523bb48ba4fe82b5dd50f9d/README.md) — спільне ядро клієнтів Anytype на Go. Його [маніфест](https://github.com/anyproto/anytype-heart/blob/ba5737bfa42b01671523bb48ba4fe82b5dd50f9d/go.mod) фіксує Any-Sync v0.14.3. Джерела звірено з цим тегом. Збірки та вимірювання не виконані.

## Від клієнта до ресурсу

| Anytype | Застосування у VIDA |
|---|---|
| [Desktop](https://github.com/anyproto/anytype-ts/blob/a18a7e6de03581d73693aa635e3d54bfae46764d/README.md) генерує типи Protobuf і реєстр gRPC. [Android](https://github.com/anyproto/anytype-kotlin/blob/a6222c0b5e0c5101580ca12143051db1bae897e8/README.md) та [iOS](https://github.com/anyproto/anytype-swift/blob/751c23e084e0de79bb9aa3b495dafced70ff5e13/README.md) підключають Heart як залежність | Для [SDK](client-sdk.md) порівнювати результати однакових команд у Flutter, Web та незалежному клієнті. Версії оболонки, API й формату даних перевіряти окремо |
| [SmartBlock](https://github.com/anyproto/anytype-heart/blob/ba5737bfa42b01671523bb48ba4fe82b5dd50f9d/pkg/lib/pb/model/protos/models.proto) містить блоки, властивості, типи й посилання на відношення. [Зміни](https://github.com/anyproto/anytype-heart/blob/ba5737bfa42b01671523bb48ba4fe82b5dd50f9d/pb/protos/changes.proto) розрізняють переміщення блока, зміну типу та відношення | Зберігати ідентичність Resource при зміні подання. Перевірити міграцію типу, невідоме поле й паралельне переміщення блока. AppPackage описує подання та команди в межах [Runtime](app-runtime.md) |
| [Зворотні посилання](https://github.com/anyproto/anytype-heart/blob/ba5737bfa42b01671523bb48ba4fe82b5dd50f9d/docs/Flow.md) обчислює ObjectStore. [Підписка](https://github.com/anyproto/anytype-heart/blob/ba5737bfa42b01671523bb48ba4fe82b5dd50f9d/docs/Subscriptions.md) повертає початкове вікно й зміни складу, порядку та полів | Після втрати події звірити вікно з новим запитом. При відкликанні прав прибрати також лічильники, назви, підказки й зворотні посилання |

## Права та синхронізація

1. **Повноваження.** [ACL простору](https://github.com/anyproto/any-sync/blob/ad4f578e9207b9d924e367786f03ba5231785802/commonspace/object/acl/aclrecordproto/protos/aclrecord.proto) містить ролі, запрошення та ключі читання. [Зміна дерева](https://github.com/anyproto/any-sync/blob/ad4f578e9207b9d924e367786f03ba5231785802/commonspace/object/tree/treechangeproto/protos/treechange.proto) посилається на ревізію ACL, ключ і базовий знімок. [Валідатор](https://github.com/anyproto/any-sync/blob/ad4f578e9207b9d924e367786f03ba5231785802/commonspace/object/tree/objecttree/objecttreevalidator.go) перевіряє право автора на вказаній ревізії та порядок ревізій відносно батьків. У VIDA історична перевірка не дає права читати зараз. Застосовувати [ADR-0001](../docs/03-architecture/decisions/ADR-0001-layered-access-control.md) до поля й дії.
2. **Розбіжності.** [HeadSync](https://github.com/anyproto/any-sync/blob/ad4f578e9207b9d924e367786f03ba5231785802/commonspace/headsync/diffsyncer.go) зіставляє хеші стану й визначає об’єкти для дозавантаження. Порівняти з журналом VIDA за трафіком після довгого офлайну, часом відновлення та обсягом метаданих, видимих Guest.
3. **Вузли.** [Any-Sync](https://github.com/anyproto/any-sync/blob/ad4f578e9207b9d924e367786f03ba5231785802/README.md) розділяє зберігання дерев і файлів, перевірку ACL та координацію мережі. Коли ввімкнені [Sync Grants](https://github.com/anyproto/anytype-heart/blob/ba5737bfa42b01671523bb48ba4fe82b5dd50f9d/docs/SyncGrants.md), підписаний дозвіл координатора регулює запис на вузли. Для VIDA це окремий сигнал доступності реплікації. [Стани операції](../docs/04-specifications/operation-finality-contract.md) визначаються власними доказами.

## Перевірки VIDA

| Сценарій | Очікуваний результат |
|---|---|
| Вузол відмовляє після локального запису | Показати локальне збереження й причину затримки. Після відновлення повторити з тим самим ID без дубля |
| Офлайн-зміна й відкликання надходять у різному порядку | Звірити рішення щодо зміни за правилами домену. Після відкликання закрити читання навіть зі старого знімка |
| Метадані надійшли раніше за файл | Окремо показати доступність байтів. Перед відновленням завантаження повторити перевірку прав |

## Погоджено · 24.12.2026

- **E1-ANY1.** Оцінити спільний контракт підписок «знімок + зміни» з відновленням після пропусків для всіх клієнтів.
- **E1-ANY2.** Розділити перевірки історичних повноважень автора, чинного доступу користувача та дозволу вузла на запис.
- **E1-ANY3.** Порівняти звірку хешів із журналом VIDA без перенесення серверної топології. [Any-Sync](https://github.com/anyproto/any-sync/blob/ad4f578e9207b9d924e367786f03ba5231785802/LICENSE.md) має MIT, [Heart](https://github.com/anyproto/anytype-heart/blob/ba5737bfa42b01671523bb48ba4fe82b5dd50f9d/LICENSE.md) — Any Source Available License 1.0 з обмеженнями комерційного використання. Heart залишити архітектурним референсом.
