# E1 · Selfchat і VIDA

Selfchat — месенджер зі спільнотами. Для VIDA корисні сценарії взаємодії пристроїв і серверів. Сумісність протоколів, клієнтів і моделей доступу не доведена.

## Залежності

Зріз десяти публічних репозиторіїв. Версії з маніфестів і Cargo.lock, без запуску збірок.

| Компонент | selfchat-proto | Межа повторного використання |
|---|---|---|
| [client 0.32.3](https://github.com/selfchat/client/blob/83a957fd016f45df54354d62903f3438fdaef118/Cargo.lock) | Core і Tauri 0.46.0, вбудована скринька 0.40.0, GIF 0.36.0 | Порівняти поділ Rust Core і оболонки, SQLCipher та системне сховище ключів. Flutter, iOS і Web потребують власної перевірки |
| [proto 0.46.0](https://github.com/selfchat/proto/blob/e7153b175b3aaf351823b78805fa809b2b9a93a9/Cargo.toml) | [Rust → TypeScript](https://github.com/selfchat/proto/tree/e7153b175b3aaf351823b78805fa809b2b9a93a9) | Генерація серверних типів корисна для SDK. Окремо перевіряти байтове представлення, помилки та невідомі поля |
| [mailbox-server 0.36.1](https://github.com/selfchat/mailbox-server/blob/8b8b3209cccc374555b579424236fe1adfc85b74/Cargo.lock) | 0.45.0 | Контрольний приклад SQLite, квот і сповіщень. Кластерні гарантії VIDA потребують окремих доказів |
| [community-server 0.9.0](https://github.com/selfchat/community-server/blob/861b80192ecff167dd922144cb2c29052f03b103/Cargo.lock) | 0.46.0 | SQLite/PostgreSQL. [Оператор читає канали](https://github.com/selfchat/community-server/tree/861b80192ecff167dd922144cb2c29052f03b103). Виключити як сховище приватних Space |
| [gif-relay 0.2.0](https://github.com/selfchat/gif-relay/blob/26d762e0195babdbef4491d1b8135a2f0a929409/Cargo.lock) | 0.36.0 | [Проксі](https://github.com/selfchat/gif-relay/tree/26d762e0195babdbef4491d1b8135a2f0a929409) приховує ключ провайдера, але бачить запит і обліковий запис. Оцінювати лише для явно дозволених зовнішніх запитів |

Чотири виконувані компоненти фіксують Iroh 1.5.0, клієнт — OpenMLS 0.10.0-rc.2. Звірити з [профілями VIDA](iroh-compatibility.md). Різні версії бібліотеки самі по собі не доводять розбіжності мережевого формату.

## Довіра й доставка

- [DM](https://github.com/selfchat/proto/blob/e7153b175b3aaf351823b78805fa809b2b9a93a9/crates/selfchat-proto/src/dm.rs) звіряє сертифікат з Iroh endpoint. Кожен пристрій — член MLS навіть у діалозі. Для VIDA перевірити прив’язку до поточної Persona, офлайн-вступ і повідомлення до Commit.
- [Відкликання](https://github.com/selfchat/proto/blob/e7153b175b3aaf351823b78805fa809b2b9a93a9/crates/selfchat-proto/src/device_removal.rs) відсікає попередні сертифікати. Викрадена фраза дозволяє видати новий і відкриває [копії](https://github.com/selfchat/client/blob/83a957fd016f45df54354d62903f3438fdaef118/crates/selfchat-core/src/backup.rs). Перевіряти зміну кореневого ключа окремо від втрати пристрою. Зберегти [E1-K3](identity-messaging.md).
- [Окремі адреси скриньок](https://github.com/selfchat/proto/blob/e7153b175b3aaf351823b78805fa809b2b9a93a9/crates/selfchat-proto/src/inbox.rs) зменшують зв’язність між операторами. [ACK усіх пристроїв, що забирають пошту](https://github.com/selfchat/mailbox-server/blob/8b8b3209cccc374555b579424236fe1adfc85b74/crates/selfchat-mailbox/src/mailbox.rs) керує видаленням. У VIDA перша чинна квитанція пристрою може підтвердити доставку 1:1. Окремо перевірити очищення після відкликання другого пристрою.
- [Push](https://github.com/selfchat/mailbox-server/tree/8b8b3209cccc374555b579424236fe1adfc85b74) розкриває ретранслятору токен і тип події. За [E1-D3](offline-delivery.md) перевірити повну втрату push, дубль через прямий маршрут і дві скриньки. [Пошук вузлів](https://github.com/selfchat/client/tree/83a957fd016f45df54354d62903f3438fdaef118) через Mainline DHT і mDNS оцінювати окремо для кожного мережевого профілю.

## Медіа й супровід

[Приватні дзвінки](https://github.com/selfchat/client/blob/83a957fd016f45df54354d62903f3438fdaef118/crates/selfchat-core/src/net/call.rs) передають Opus кожному учаснику датаграмами Iroh. Для восьми учасників це 28 пар і сім вихідних потоків на пристрій. [Голосові канали](https://github.com/selfchat/community-server/tree/861b80192ecff167dd922144cb2c29052f03b103) пересилає сервер. Порівняти з [E1-M1–M3](calls-media.md) за трафіком, повторним входом і відкликанням ключів.

[Website](https://github.com/selfchat/website/tree/c2822c2bbd54af0d629703a74ef4226e20eabd7f) містить інструкції, [.github](https://github.com/selfchat/.github/blob/16ddb678a5f389cc5dad0a720449331229e7dc5b/SECURITY.md) — приватне повідомлення про вразливості. [Client releases](https://github.com/selfchat/client-releases/tree/e8e8e8944f948ce32ea480c6b51549a477592047) дублює інсталятори й канал оновлень. [Mailbox](https://github.com/selfchat/mailbox-server-releases/tree/2582d4f918481d4976488a6a4055af3aeaedda28) та [Community](https://github.com/selfchat/community-server-releases/tree/7511641d84bedfdab060d9b3ecf2a92392b15b52) спрямовують до релізів вихідних репозиторіїв. Для VIDA перевіряти підпис артефакту незалежно від дзеркала.

## Погоджено · 24.12.2026

- **E1-SC1.** Використати [сценарії Selfchat](https://github.com/selfchat/client/blob/83a957fd016f45df54354d62903f3438fdaef118/crates/selfchat-core/tests) для власних перевірок VIDA без копіювання коду. Перед запозиченням, підключенням або модифікацією оцінити [AGPL-3.0-or-later, зокрема §13](https://github.com/selfchat/proto/blob/e7153b175b3aaf351823b78805fa809b2b9a93a9/LICENSE) для способу поширення й мережевого доступу.
- **E1-SC2.** Першими порівняти багатопристроєву доставку, відкликання й відновлення. Розділити підтвердження доставки, очищення черги та доступ до історії.
- **E1-SC3.** Для Core, SDK і сервісів VIDA перевіряти незалежне оновлення клієнта й сервера в обох порядках. Міст із Selfchat відкласти до окремої потреби.
