# E1 · Екосистема VIDA

24.12.2026 · Документальне порівняння. Версії API й маніфесту перевірено окремо. Rust і ліцензія стосуються тільки зазначеного маніфесту. «—» означає відсутність підтвердженого мінімуму.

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
| [automerge](https://docs.rs/automerge/0.13.0/) | 0.13.0 | [0.13.0](https://github.com/automerge/automerge/blob/rust/automerge-0.13.0/rust/automerge/Cargo.toml) | 1.90.0 | MIT |
| [yrs](https://docs.rs/yrs/0.28.2/) | 0.28.2 | [0.28.2](https://github.com/y-crdt/y-crdt/blob/v0.28.2/yrs/Cargo.toml) | — | MIT |
| [rhai](https://docs.rs/rhai/1.27.0/) | 1.27.0 | [1.27.0](https://docs.rs/crate/rhai/1.27.0/source/Cargo.toml) | 1.66.0 | MIT OR Apache-2.0 |
| [wasmtime](https://docs.rs/wasmtime/52.0.1/) | 52.0.1 | [52.0.1](https://github.com/bytecodealliance/wasmtime/blob/v52.0.1/Cargo.toml) | 1.98.0 | Apache-2.0 WITH LLVM-exception |
| [wasmi](https://docs.rs/wasmi/2.0.6/) | 2.0.6 | [2.0.6](https://github.com/wasmi-labs/wasmi/blob/v2.0.6/Cargo.toml) | 1.86 | MIT / Apache-2.0 |

## Що впливає на вибір

[Порівняння VIDA з Anytype, Berty, SimpleX, Briar, Matrix, Jami, Willow та Iroh](comparative-systems.md)

- **Anytype.** [Heart, об’єкти, ACL і синхронізація](anytype.md)
- **Willow.** [Meadowcap, вибіркова синхронізація та Iroh](willow.md)
- **Транспорт.** [Iroh — сумісність, WebRTC, relay та питання для погодження](iroh-compatibility.md).
- **Клієнти.** [Rust/Wasm, FFI та SDK](client-sdk.md) · [Сценарії сумісності](../docs/00-governance/client-interoperability-review.md)
- **Дані.** [Зберігання та синхронізація](storage-sync.md). 
- **Пошук.** [FTS5, Tantivy та вектори](local-search.md)
- **Локальний AI.** [Моделі й рушії поза Release 1](local-ai.md)
- **Формати.** [Серіалізація та сумісність](serialization.md)
- **Ідентичність і повідомлення.** [MLS, ключі й відновлення](identity-messaging.md) · [Екосистема Selfchat](selfchat.md)
- **Доставка.** [Офлайн-черги, ретранслятори й push](offline-delivery.md)
- **Медіа.** [Дзвінки, E2EE та альтернативи](calls-media.md)
- **Нотатки.** [Редактори, CRDT та матриця сумісності](collaborative-editing.md)
- **Пакети.** [AppPackage, WIT, рушії та ізоляція](app-runtime.md)

До вибору версій звірити розбіжні маніфести, ліцензії Flutter-пакетів, транзитивні залежності й підтримку цільових платформ. Сумісність збірками не підтверджена.
