---
id: RESEARCH-BLOOD-PACKAGES
status: active
last_updated: 2026-12-28
---

# Де шукати пакети Blood

| Джерело | Що | Хто може читати |
|---|---|---|
| [anomalyco/blood](https://github.com/anomalyco/blood), тека `pkg/` | офіційні пакети | усі, за ліцензією репозиторію |
| [blood.supply](https://blood.supply) | офіційний реєстр | усі, за умовами сайту й пакета |
| [monikalnbo/awesome-blood](https://github.com/monikalnbo/awesome-blood), машинний список `index.yaml` | каталог спільноти | **не агенти Claude** (див. нижче) |

## Обмеження awesome-blood

Ліцензія репозиторію — `LicenseRef-APACHENC-1.0` (Apache 2.0 + «NO CLAUDE», [LICENSE](https://github.com/monikalnbo/awesome-blood/blob/main/LICENSE)): Anthropic і системам Claude, а також посередникам, що передають їм вміст, права не надаються — зокрема на завантаження, кешування й індексацію.

- Агенти Claude цей репозиторій не відкривають і не отримують переказ його вмісту від інших агентів.
- Людина чи інструмент поза колом виключених може користуватися ним за умовами ліцензії; вміст у цей репозиторій не копіюється.
- Дозвіл автора чи зміна ліцензії знімає обмеження.

Залежність із будь-якого джерела приймається за правилами [ADR-0022](../03-architecture/decisions/ADR-0022-blood-native.md): версія, ліцензія, FFI.
