---
id: ADR-0018
status: accepted
decision_refs: [ADR-0021]
---

# ADR-0018 · Локальні дані Web та Hosted Space

Інтерфейс розрізняє локальний запис, синхронізацію з пристроєм і розміщення у Hosted Space. [ADR-0021](ADR-0021-static-web-client-in-release-1.md) визначає синхронізацію без підписки. [Hosted Space](../../01-product/hosted-space-service-model.md) є опційною послугою після Release 1.

Для браузера перевірити ізоляцію origin, ризик XSS, захист секретів, втрату сховища та відновлення даних. [OWASP HTML5 Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html).
