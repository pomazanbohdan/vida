# E1 · Iroh для VIDA

23.12.2026 · Дослідження. [ADR-0005](../docs/03-architecture/decisions/ADR-0005-iroh-transport-foundation.md) визначає 1.2. [1.7.0](https://github.com/n0-computer/iroh/releases/tag/v1.7.0) — кандидат для порівняння. Обидва маніфести вимагають Rust 1.91. Оцінка за діапазонами залежностей, без збірок.

## Сумісність

| Компонент | Вимога до core | Наслідок |
|---|---|---|
| [Blobs 0.105](https://github.com/n0-computer/iroh-blobs/blob/v0.105.0/Cargo.toml) | ^1.0.0 | 1.2 і 1.7. Кандидат для передачі зашифрованих об’єктів. Права, зберігання й видалення контролює VIDA |
| [Gossip 0.103](https://github.com/n0-computer/iroh-gossip/blob/v0.103.0/Cargo.toml) | ^1.4 з net | 1.2 не підходить. Передавати сповіщення про зміни, пропуски відновлювати через журнал |
| [Docs 0.101](https://github.com/n0-computer/iroh-docs/blob/v0.101.0/Cargo.toml) | ^1 | Залежить від Blobs 0.103.x і Gossip 0.101.x. Спільне підключення з рядками вище створює паралельні версії. Окремий експеримент |
| [mDNS 0.6.1](https://docs.rs/crate/iroh-mdns-address-lookup/0.6.1/source/Cargo.toml) | ^1.0.0 | Локальний пошук за згодою. Для ізольованої мережі достатньо відомих адрес |
| [FFI 2.0](https://github.com/n0-computer/iroh-ffi/blob/v2.0.0/Cargo.toml) і [Services 2.1](https://github.com/n0-computer/iroh-services/blob/iroh-services-v2.1.0/iroh-services/Cargo.toml) | ^1.7 | Обидва поза 1.2. FFI дає доступ до транспорту, клієнтам потрібен API VIDA. Передавання метрик Services потребує окремого дозволу |

^1.2 дозволяє Cargo вибрати 1.7. Для порівняння потрібні окремі набори 1.2.x та 1.7.x. Перевірити єдину версію типів Endpoint, сумарні features, ALPN, взаємодію різних версій вузлів. [Cargo](https://doc.rust-lang.org/cargo/reference/specifying-dependencies.html).

## Прямий шлях і relay

[Стандартний сценарій](https://github.com/n0-computer/iroh/blob/v1.7.0/iroh/src/lib.rs) допускає початок з’єднання через relay. [ADR-0021](../docs/03-architecture/decisions/ADR-0021-static-web-client-in-release-1.md) дозволяє сигналізацію, але затримує прикладні дані до прямого шляху або завершення обмеженої спроби. [Спостереження за шляхом](https://github.com/n0-computer/iroh/blob/v1.7.0/iroh/src/endpoint/connection.rs) саме по собі не гарантує маршруту наступного пакета.

- **LAN.** Відомі адреси, relay вимкнено, публічний lookup відсутній. [N0](https://github.com/n0-computer/iroh/blob/v1.7.0/iroh/src/endpoint/presets.rs) додає пошук і relay окремо. Заміни relay недостатньо.
- **Інтернет.** Власні relay VIDA і явна політика пошуку. [Relay](https://github.com/n0-computer/iroh/blob/v1.7.0/iroh-relay/README.md) типово відкритий. Для пілота розглянути список EndpointId, для масштабування — HTTP-перевірку доступу. Стабільний список потребує окремої оцінки приватності анонімних сесій.
- **Сумісність relay.** [v3](https://github.com/n0-computer/iroh/blob/v1.7.0/iroh/src/endpoint.rs) потребує relay ≥1.6 із налаштованими URL. Мінімум v3 може відсікти старі relay віддалених вузлів. Перевірити домашній relay обох сторін, відмову та повторне підключення. Без шляху операція лишається в локальній черзі.

## WebRTC усередині Iroh

[Custom transport і PathSelector](https://github.com/n0-computer/iroh/blob/v1.7.0/iroh/src/endpoint.rs) мають нестабільний API. Збіг версійного діапазону не доводить працездатність.

| Кандидат | Сумісність і межі доказів |
|---|---|
| [mbe24](https://github.com/mbe24/iroh-webrtc-transport/blob/229c5fd15aecba4684edd267334f1424451ef4ce/Cargo.toml) | ^1, webrtc-rs. [Демо](https://github.com/mbe24/iroh-webrtc-transport) для Web ↔ Web у LAN. Перевірити однопотокове припущення Wasm |
| [BlankMauser](https://github.com/BlankMauser/iroh-webrtc-transport-alpha2/blob/b553d989c2fd6e30279a536c38e3bb3d5af68f3f/crates/iroh-webrtc-transport/Cargo.toml) | ^1.3. [Автор](https://github.com/BlankMauser/iroh-webrtc-transport-alpha2) описує перевірки компіляції Wasm. Кандидат Web ↔ Android |
| [haydenflinner](https://github.com/haydenflinner/iroh-webrtc-transport/blob/6af318c1a09fc0ad44dfedd9f0793f61b692fbfa/Cargo.toml) | ^1.3, str0m. Альтернатива для порівняння сигналізації та мобільних витрат |
| [anchalshivank](https://github.com/anchalshivank/iroh-webrtc-transport/blob/a982968c07536b6033be0ca5e69e5c151b1410ac/Cargo.toml) і [SuddenlyHazel](https://docs.rs/iroh-webrtc-transport/0.1.0-alpha.2/iroh_webrtc_transport/) | 0.97 і 0.98.2 відповідно. Потрібне портування |

[libp2p WebRTC](https://github.com/libp2p/specs/blob/master/webrtc/README.md) дає іншу модель встановлення з’єднання. [Quinn](https://docs.rs/quinn/0.11.12/quinn/) дає QUIC без готового профілю VIDA. Обидва потребують нового рішення при заміні Iroh. WebTransport через шлюз не доводить прямий зв’язок пристроїв.

## Потрібні докази

1. Web ↔ Android та Web ↔ Web у різних мережах. Зафіксувати сигналізацію, фактичний маршрут першого прикладного байта та перемикання після втрати прямого шляху. TURN класифікувати як ретрансляцію.
2. Заблокувати прямий шлях, далі обидва шляхи. Очікування — обмежена спроба, relay VIDA, локальна черга, одне прийняття після відновлення.
3. У LAN без інтернету підтвердити відсутність зовнішніх DNS/Pkarr і relay-запитів. Для мобільних пристроїв окремо перевірити зміну мережі та пробудження.

## Погоджено для дослідження · 23.12.2026

- **E1-I1.** Дослідити перехід на 1.7.x, зберігши 1.2.x для порівняння. Зміна ADR після доказів.
- **E1-I2.** Перший профіль — core і протоколи VIDA. Blobs та Gossip окремо за потреби, Docs поза базовим профілем.
- **E1-I3.** Дозволено оцінку нестабільного API лише в адаптері WebRTC. Першими порівняти BlankMauser та mbe24. Невдача блокує відповідність ADR-0021 до окремого рішення.
