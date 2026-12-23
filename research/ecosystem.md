# E1 · Екосистема VIDA

23.12.2026 · Документальне порівняння. Версії API й маніфесту перевірено окремо. Rust і ліцензія стосуються тільки зазначеного маніфесту. «—» означає відсутність підтвердженого мінімуму.

| Бібліотека | API | Маніфест | Rust від | Ліцензія |
|---|---|---|---|---|
| [iroh](https://docs.rs/iroh/1.7.0/) | 1.7.0 | [1.7.0](https://docs.rs/crate/iroh/1.7.0/source/Cargo.toml) | 1.91 | MIT OR Apache-2.0 |
| [iroh-blobs](https://docs.rs/iroh-blobs/0.105.0/) | 0.105.0 | [0.105.0](https://docs.rs/crate/iroh-blobs/0.105.0/source/Cargo.toml) | 1.91 | MIT OR Apache-2.0 |
| [iroh-docs](https://docs.rs/iroh-docs/0.101.0/) | 0.101.0 | [0.101.0](https://docs.rs/crate/iroh-docs/0.101.0/source/Cargo.toml) | 1.91 | MIT/Apache-2.0 |
| [iroh-gossip](https://docs.rs/iroh-gossip/0.103.0/) | 0.103.0 | [0.103.0](https://docs.rs/crate/iroh-gossip/0.103.0/source/Cargo.toml) | 1.91 | MIT/Apache-2.0 |
| [rusqlite](https://docs.rs/rusqlite/0.44.0/) | 0.44.0 | [0.44.0](https://docs.rs/crate/rusqlite/0.44.0/source/Cargo.toml) | 1.89.0 | MIT |
| [minicbor](https://docs.rs/minicbor/2.3.1/) | 2.3.1 | [2.3.1](https://docs.rs/crate/minicbor/2.3.1/source/Cargo.toml) | — | BlueOak-1.0.0 |
| [wasm-bindgen](https://docs.rs/wasm-bindgen/0.2.130/) | 0.2.130 | [0.2.130](https://docs.rs/crate/wasm-bindgen/0.2.130/source/Cargo.toml) | 1.81 | MIT OR Apache-2.0 |
| [uniffi](https://docs.rs/uniffi/0.33.0/) | 0.33.0 | [0.33.0](https://docs.rs/crate/uniffi/0.33.0/source/Cargo.toml) | — | MPL-2.0 |
| [loro](https://docs.rs/loro/1.21.2/) | 1.21.2 | [1.21.2](https://docs.rs/crate/loro/1.21.2/source/Cargo.toml) | — | MIT |
| [automerge](https://docs.rs/automerge/0.13.0/) | 0.13.0 | [0.10.0](https://docs.rs/crate/automerge/0.10.0/source/Cargo.toml) | 1.89.0 | MIT |
| [yrs](https://docs.rs/yrs/0.28.2/) | 0.28.2 | [0.25.0](https://docs.rs/crate/yrs/0.25.0/source/Cargo.toml) | — | MIT |
| [rhai](https://docs.rs/rhai/1.27.0/) | 1.27.0 | [1.27.0](https://docs.rs/crate/rhai/1.27.0/source/Cargo.toml) | 1.66.0 | MIT OR Apache-2.0 |
| [wasmtime](https://docs.rs/wasmtime/52.0.0/) | 52.0.0 | [47.0.3](https://docs.rs/crate/wasmtime/47.0.3/source/Cargo.toml) | 1.94.0 | Apache-2.0 WITH LLVM-exception |

## Що впливає на вибір

- **Транспорт.** [ADR-0005](../docs/03-architecture/decisions/ADR-0005-iroh-transport-foundation.md) визначає Iroh 1.2. Для кандидата 1.7 перевірити Router, ALPN, relay і єдину версію core для адаптерів. [WebRTC](https://www.iroh.computer/blog/iroh-and-the-web) потребує підтримки з обох боків. Критерій — [ADR-0021](../docs/03-architecture/decisions/ADR-0021-static-web-client-in-release-1.md).
- **Клієнти.** [flutter_rust_bridge 2.13.0](https://pub.dev/packages/flutter_rust_bridge/versions/2.13.0) для Flutter, UniFFI для Swift/Kotlin, wasm-bindgen для браузера. Порівняти скасування, відновлення підписок і помилки за [єдиним контрактом](../docs/00-governance/client-interoperability-review.md).
- **Дані.** rusqlite для встановлених клієнтів, [SQLite Wasm OPFS](https://sqlite.org/wasm/doc/trunk/persistence.md) для Web. Перевірити атомарність журналу й черги, конкуренцію вкладок, квоту та втрату сховища. Для minicbor потрібні еталонні байти й правила детермінованого кодування. [bincode](https://rustsec.org/advisories/RUSTSEC-2025-0141) не підтримується.
- **Редактор.** Loro порівняти з Automerge та Yrs за одночасними правками, розміром історії й відновленням. Узгодження тексту не визначає права.
- **Медіа.** [LiveKit 2.16.0](https://pub.dev/packages/livekit_client/versions/2.16.0) для груп та [flutter_webrtc 1.8.0](https://pub.dev/packages/flutter_webrtc/versions/1.8.0) для прямих дзвінків. Порівняти E2EE, зміну учасників і відновлення зв’язку.
- **Пакети.** Rhai та Wasmtime оцінити окремо за лімітами ресурсів, доступом до host API й підтримкою iOS/Web. Жоден рушій не обов’язковий для ядра.

До вибору версій звірити розбіжні маніфести, ліцензії Flutter-пакетів, транзитивні залежності й підтримку цільових платформ. Сумісність збірками не підтверджена.
