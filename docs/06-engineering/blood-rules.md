---
id: ENG-BLOOD-RULES-001
status: draft
last_updated: 2026-12-28
---

# Правила коду на Blood та інструкції агентам

Діють для `blood/` ([ADR-0022](../03-architecture/decisions/ADR-0022-blood-native.md), [план](../00-governance/blood-plan.md)). Мовні правила (стиль, помилки, памʼять, тести) допишуться після етапу 1, коли інструментарій буде встановлено й перевірено: наперед їх не вигадуємо.

## Звідки що брати

| Питання | Джерело |
|---|---|
| вигляд і переходи | `design/screens/vida.fig`, `spec/nav.yaml` |
| безпека, права, дані | `spec/features/` |
| компонент | `spec/ui/components.yaml` |
| дія | `spec/ui/actions.yaml` |
| напис | `spec/l10n/` |
| розміри, шрифт | `spec/ui/tokens.yaml`; кольори — `design/system/palettes.json` |
| дані демо, стани | `spec/ui/fixtures/`, `spec/ui/states.yaml` |
| опис екрана | `bun run ui:ir` → `build/ui/ir.json` |

## Правила

1. Залежності лише вниз: `apps → screens → ui/kit → ui/tokens`; `screens → runtime → ports`.
2. `blood/ui/tokens`, `blood/l10n/generated`, `blood/screens` генеруються; руками не правити.
3. Екран не містить літералів тексту, кольору чи розміру — лише ключі й токени.
4. Новий фрагмент, що повторюється, — кандидат у `ui/kit` і запис у реєстрі.
5. Компонент має стани, фокус, назву для читача екрана, зону дотику ≥ 44, RTL через «початок / кінець».
6. Чого не вдалося згенерувати — запис у `spec/ui/gaps.yaml`, а не тиха заглушка.
7. Залежність — лише після перевірки ліцензії та версії; [джерела пакетів](../research/blood-packages.md) називають, що агентам читати не можна.

## Крок закрито

`bun run verify`, `bun test`, гейти коміту й пушу, незалежний сліпий агент зі звітом у `spec/verify/`.
