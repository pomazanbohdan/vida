# Покриття вимог екранами

Правило — у [AGENTS.md](../AGENTS.md), «Екрани за специфікаціями». Доказ для всіх рядків із екраном — макет у `screens/vida.fig` і маршрут у прототипі; це не виконаний тест продукту. Платформа: телефон 390×844, якщо не сказано інше (`WEB` — браузер).

Перевірені всі теки `materials/specs/`. Швидкий пошук: [покажчик специфікацій](#покажчик-специфікацій) тут і [всі екрани](screens.md) (генерується збіркою).

Для трьох перших розділів звірено кожен кейс; для решти — CAP-цілі та кейси, без повного прочитання companion-документів і stories.

## Покажчик специфікацій

| Специфікація | Тека `materials/specs/` | Екрани |
|---|---|---|
| Перший запуск | [spec-vida-first-run](../../materials/specs/spec-vida-first-run/SPEC.md) | CON-03, CON-05, CON-08, NAV-01, NOTE-03, NOTE-05, NOTE-08, ONB-01, ONB-02, ONB-03, ONB-04, ONB-05, ONB-06, ONB-07, ONB-09, ONB-10, ONB-11, ONB-17, SET-01, SPC-01, SPC-06, SPC-07, SPC-08 |
| Відновлення Persona | [spec-vida-persona-recovery](../../materials/specs/spec-vida-persona-recovery/SPEC.md) | ONB-04, ONB-07, ONB-09, ONB-10, ONB-13, ONB-14, ONB-15, ONB-16, ONB-17, SET-08, SET-09, SET-10, SET-11, SET-12, SET-13, SET-14, SET-15, SET-16, SET-17, SET-18, SET-19 |
| Підключення пристрою | [spec-vida-persona-recovery](../../materials/specs/spec-vida-persona-recovery/SPEC.md) | NAV-04, NAV-05, NAV-10, NAV-11, NAV-12, NAV-13, NAV-14, NAV-15, NAV-16, NAV-17, NAV-18, NAV-19, NAV-20, WEB-01, WEB-02, WEB-03, WEB-04 |
| Доступність | [spec-vida-accessibility](../../materials/specs/spec-vida-accessibility/SPEC.md) | SET-20, WIN-01, WIN-02, WIN-03 |
| Пакети застосунків | [spec-vida-app-packages](../../materials/specs/spec-vida-app-packages/SPEC.md) | ONB-03, SET-06, SPC-06, SPC-07, SPC-08, SPC-09, SPC-10, SPC-11, SPC-12, SPC-13, SPC-14 |
| Підтвердження | [spec-vida-approval-process](../../materials/specs/spec-vida-approval-process/SPEC.md) | APR-01, APR-02, APR-03, APR-04, APR-05 |
| Дзвінки | [spec-vida-call-control](../../materials/specs/spec-vida-call-control/SPEC.md) | CALL-01, CALL-02, CALL-03, CALL-04, CALL-05, CALL-06, CALL-07 |
| Контакти | [spec-vida-contact-core](../../materials/specs/spec-vida-contact-core/SPEC.md) | CON-01, CON-02, CON-03, CON-04, CON-05, CON-06, CON-07, CON-08, CON-09 |
| Сповіщення між пристроями | [spec-vida-cross-device-notifications](../../materials/specs/spec-vida-cross-device-notifications/SPEC.md) | FILE-03, NAV-07, NAV-21, PRJ-04, PRJ-06, SET-21 |
| Діагностика | [spec-vida-diagnostics](../../materials/specs/spec-vida-diagnostics/SPEC.md) | SET-05, SET-29 |
| Виключні дії | [spec-vida-exclusive-authority](../../materials/specs/spec-vida-exclusive-authority/SPEC.md) | APR-02, APR-04, APR-06, SPC-02 |
| Файли | [spec-vida-files](../../materials/specs/spec-vida-files/SPEC.md) | FILE-01, FILE-02, FILE-03, FILE-04, FILE-05, FILE-06, FILE-07, NOTE-03 |
| Пошук | [spec-vida-local-search](../../materials/specs/spec-vida-local-search/SPEC.md) | FILE-07, NAV-08, NAV-09, NAV-22 |
| Локалізація | [spec-vida-localization](../../materials/specs/spec-vida-localization/SPEC.md) | SET-20 |
| Месенджер і форум | [spec-vida-messenger-forum](../../materials/specs/spec-vida-messenger-forum/SPEC.md) | CALL-01, CALL-02, MSG-01, MSG-02, MSG-03, MSG-04, MSG-05, MSG-06, MSG-07, MSG-08, MSG-09, MSG-10, MSG-28, MSG-32, MSG-40, MSG-54, NAV-08 |
| Доступність на мобільних | [spec-vida-mobile-availability](../../materials/specs/spec-vida-mobile-availability/SPEC.md) | CALL-03, NAV-04, NAV-07, ONB-06, SET-22 |
| Нотатки | [spec-vida-notes-knowledge](../../materials/specs/spec-vida-notes-knowledge/SPEC.md) | NAV-08, NOTE-01, NOTE-02, NOTE-03, NOTE-04, NOTE-05, NOTE-06, NOTE-07, NOTE-09 |
| Конверт операції | [spec-vida-operation-envelope](../../materials/specs/spec-vida-operation-envelope/SPEC.md) | NOTE-09, SET-06 |
| Платформні звʼязки | [spec-vida-platform-bindings](../../materials/specs/spec-vida-platform-bindings/SPEC.md) | NAV-07, WEB-06, WIN-04 |
| Переносний експорт | [spec-vida-portable-export](../../materials/specs/spec-vida-portable-export/SPEC.md) | SET-07, SET-23, SET-24, SET-28 |
| Наслідки дій | [spec-vida-post-commit-effects](../../materials/specs/spec-vida-post-commit-effects/SPEC.md) | PRJ-09, PRJ-10, PRJ-11, SPC-15 |
| Проєкти | [spec-vida-project-app](../../materials/specs/spec-vida-project-app/SPEC.md) | NOTE-03, PRJ-01, PRJ-02, PRJ-03, PRJ-04, PRJ-05, PRJ-06, PRJ-07, PRJ-08 |
| Сумісність версій | [spec-vida-release-compatibility](../../materials/specs/spec-vida-release-compatibility/SPEC.md) | NOTE-09, PRJ-12, SET-06, SPC-11, SPC-16, WEB-06 |
| Докази безпеки | [spec-vida-release-security-evidence](../../materials/specs/spec-vida-release-security-evidence/SPEC.md) | — |
| Ресурси й права | [spec-vida-resource-domain](../../materials/specs/spec-vida-resource-domain/SPEC.md) | FILE-02, NAV-08, NOTE-02, PRJ-04, PRJ-12, SET-23, SPC-17 |
| Звірка прав | [spec-vida-rights-reconciliation-proof](../../materials/specs/spec-vida-rights-reconciliation-proof/SPEC.md) | NAV-09, NAV-23 |
| Еволюція схем | [spec-vida-schema-evolution](../../materials/specs/spec-vida-schema-evolution/SPEC.md) | NOTE-09, PRJ-12, SET-06, SPC-16 |
| Журнал операцій | [spec-vida-signed-log-engine](../../materials/specs/spec-vida-signed-log-engine/SPEC.md) | FILE-03, NAV-07, NOTE-04, PRJ-06, SET-26 |
| Сховище | [spec-vida-storage-provider](../../materials/specs/spec-vida-storage-provider/SPEC.md) | FILE-05, MSG-07, ONB-13, SET-25, SET-26, SET-27, SPV-07, STO-22, WEB-05 |
| Режим Tor | [spec-vida-tor-network-mode](../../materials/specs/spec-vida-tor-network-mode/SPEC.md) | SET-03, SET-04, SET-30, SET-31, SPC-18, WEB-07 |
| Оболонка Windows | [spec-vida-windows-shell](../../materials/specs/spec-vida-windows-shell/SPEC.md) | WIN-01, WIN-02, WIN-03, WIN-05 |

## Перший запуск — `spec-vida-first-run`

Роль: власник Persona.

| Вимога | Сценарій | Екран / стан |
|---|---|---|
| ONB-F01 | Нова автономна Persona без акаунта | ONB-01, ONB-02 |
| ONB-F02 | Друга Persona, перемикання | NAV-01, ONB-01 |
| ONB-F03 | Збереження секрету й пакета до активації | ONB-04, ONB-18, ONB-09, ONB-17 (лише експорт) |
| ONB-F14 | Кроки позначаються самі, пакет зберігається з дотику | ONB-04, ONB-18, ONB-22, ONB-23, ONB-25, ONB-26, ONB-28 |
| ONB-F03 | Відкласти крок, нагадування, повернення до нього | ONB-24, NAV-24, ONB-10, SET-32 |
| Атомарне створення | Локальний запис не вдався | ONB-11 |
| ONB-F04 | Відновлення без чинних матеріалів | ONB-07 |
| ONB-F05, F06 | Вибір Apps після збереження; ввімкнення пізніше | ONB-03, SPC-06, SPC-07, SPC-08 |
| ONB-F07 | Відмова в контактах | ONB-05 |
| ONB-F08 | Імпорт з адресної книги з переглядом | CON-03, CON-05, CON-08 |
| ONB-F09 | Підвищена доступність Android: вибір, дозвіл, відмова, увімкнення з налаштувань | ONB-06, ONB-29, ONB-30, ONB-31, SET-01, SET-35, SET-33, SET-36, SET-34 |
| ONB-F10 | iOS лише з push не Online | Окремого екрана немає: це правило статусу |
| ONB-F15 | Кроки лише вперед; відкладене відновлення має «Налаштувати зараз»; поновлення після перезапуску | ONB-03, ONB-32, ONB-06, ONB-22 |
| ONB-F11 | Нотатка офлайн, «Збережено локально» | NOTE-03, NOTE-08 |
| REQ-FINALITY-013 | Причина «лише на цьому пристрої»: офлайн, немає пристроїв, пристрої не в мережі; потім синхронізовано | NOTE-03, NOTE-10, NOTE-11, NOTE-12. Для чатів, задач і файлів **Немає**: той самий блок |
| ONB-F12 | Перша співпраця за бажанням | NAV-06, NOTE-05, SPC-01 |
| ONB-F16 | Після першого запуску одразу головний екран, наступні кроки на ньому | NAV-06, NAV-24 |
| ONB-F13 | Android, iOS, Windows | **Немає:** макетів першого запуску для Windows та iOS |

## Відновлення Persona — `spec-vida-persona-recovery`

Роль: власник Persona.

| Вимога | Сценарій | Екран / стан |
|---|---|---|
| REC-F01 | Створення, перезапуск, відкладення, підтвердження | ONB-04, ONB-18, ONB-09, ONB-10, ONB-24, NAV-24, SET-32 |
| REC-F35 | Умови пароля, показ, надійність | ONB-04, ONB-25, ONB-27, SET-11 |
| REC-F34 | Позначки кроків, системне збереження, скасування | ONB-04, ONB-18, ONB-22, ONB-23, ONB-25, ONB-26 |
| REC-F03 | Відновлення: керування, ключі, дані окремо | ONB-14 |
| REC-F03, F07 | Тимчасовий (provisional) стан | ONB-16 |
| REC-F04 | Немає копії даних | ONB-15 |
| REC-F05, F06 | Не той секрет; чужий або пошкоджений пакет | ONB-07 |
| REC-F06 | Непідтримувана версія пакета | ONB-13 |
| REC-F08 | Повтор після збою | ONB-07, ONB-10 |
| REC-F09 | Відкликати пристрій | SET-08 |
| REC-F09a, F16 | Комплект міг витекти | SET-09, SET-12 |
| REC-F10, F27 | Копії та розклад, місце недоступне | SET-09, SET-10, SET-18 |
| REC-F11 | Компанія блокує робочий акаунт | **Немає:** залежить від `OQ-0049` |
| REC-F13, F17, F18 | Несумісні рішення, обирає власник | SET-15 |
| REC-F14 | Комплект уже відкликано, локальний текст | SET-16 |
| REC-F15 | Заміна комплекту | SET-11 |
| REC-F22 | Копія покриває не все | ONB-14, SET-19 |
| REC-F23 | Копія не пройшла перевірку | SET-18, ONB-17 |
| REC-F24 | Добровільна перевірка відновлення | SET-17 |
| REC-F25 | Стан змінився під час заміни | SET-13 |
| REC-F26 | Пробне відновлення не пройшло | SET-14 |
| REC-F28 | Старий знімок прибирається явно | SET-10 |
| REC-F12, F29, F33 | Журнали, scoped grants, без IP у запрошенні | Без окремого екрана |

## Підключення пристрою — та сама специфікація

Ролі: довірений пристрій (Д), новий пристрій (Н).

| Вимога | Роль | Екран / стан |
|---|---|---|
| Одноразове запрошення (REC-F02, F20) | Д | NAV-04, NAV-10 |
| Відкрити: камера, картинка чи файл, текст | Н | NAV-11, NAV-15, NAV-16, WEB-01 |
| Код звіряння | Н / Д | NAV-12, WEB-03 / NAV-05 |
| Надіслане запрошення: сильніше застереження | Д | NAV-20 |
| Немає звʼязку | Н | NAV-17, WEB-02 |
| Успіх | Н / Д | NAV-18 / NAV-13 (сповіщення, REC-F32) |
| Невірний код, прострочено, повтор (REC-F30, F31) | Н / Д | NAV-19 / NAV-14 |
| Браузер втратив ключі | Н | WEB-04 |
| Один ноутбук в Personal і Work (REC-F21) | Д | **Немає:** окремого вибору простору під час підключення |

## Доступність — `spec-vida-accessibility`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2: клавіатура, читач екрана | Без окремих екранів: перевіряється на зібраному клієнті; WIN-01, WIN-02, WIN-03 |
| CAP-3–CAP-5: стани текстом, великий текст, RTL, reduced motion | SET-20. **Немає:** макетів із великим текстом і справа наліво |

## Пакети застосунків — `spec-vida-app-packages`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-4, CAP-5: джерела й маркетплейс | SPC-09, SPC-10 |
| CAP-2, CAP-3: базові й окремі екземпляри | ONB-03, SPC-06 |
| CAP-6, CAP-7: оновлення й розширення | SET-06, SPC-13 |
| CAP-8: простір продукту | SPC-14 |
| PKG-T01, T02: пакет відхилено | SPC-11 |
| DEP-F02, F09: залежність недоступна | SPC-12 |
| PKG-T04: кроки підключення | SPC-06, SPC-07, SPC-08 |

## Підтвердження — `spec-vida-approval-process`

| Вимога | Екран / стан |
|---|---|
| CAP-1: правило для процесу | APR-01 |
| CAP-2: запит і підсумок | APR-02, APR-04 |
| CAP-3, CAP-4: голос за редакцію | APR-03, APR-05. **Немає:** редактор послідовних етапів |
| CAP-5: автоматично | APR-01 |

## Дзвінки — `spec-vida-call-control`

| Вимога | Екран / стан |
|---|---|
| CAP-1: доступ | CALL-01, CALL-07 |
| CAP-2: кілька пристроїв | CALL-04, CALL-05 |
| CAP-3, CAP-5: стан | CALL-02, CALL-03, CALL-06 |
| CAP-4: ключі після видалення | CALL-07 |

## Контакти — `spec-vida-contact-core`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | CON-01, CON-02, CON-04 |
| CAP-3: напрям обміну | CON-03, CON-05, CON-08 |
| CAP-4: vCard і платформи | CON-08, CON-09. **Немає:** звіт про втрату полів vCard |
| CAP-5: поділитися | CON-06 |
| CAP-6: три окремі обʼєкти | CON-07 |
| CAP-7, REQ-CONTACT-017: постійне оновлення з телефона (вибір, увімкнено, немає доступу, розбіжність, вимкнення) | CON-03, CON-10, CON-11, CON-12, CON-13, CON-14 |

## Сповіщення між пристроями — `spec-vida-cross-device-notifications`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-3, CAP-4 | NAV-21, SET-21. Зникнення системного банера — поза макетом |
| CAP-2 | NAV-07, PRJ-04 |
| CAP-5, CAP-6: конфлікти | PRJ-06, FILE-03 |

## Діагностика — `spec-vida-diagnostics`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-3 | SET-05 |
| DIAG-F06: невдале надсилання | SET-29 |

## Виключні дії — `spec-vida-exclusive-authority`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-4 | APR-02, APR-04, APR-06, SPC-02 |

## Файли — `spec-vida-files`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | FILE-01, FILE-02 |
| CAP-3, FILE-F04 | NOTE-03, FILE-05 |
| CAP-4: великий файл | FILE-04, FILE-05 |
| CAP-5: перерване передавання | FILE-06 |
| CAP-6: дві версії | FILE-03 |
| FILE-F13, F15: немає прав | FILE-07 |

## Пошук — `spec-vida-local-search`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-3 | NAV-08, NAV-22 |
| CAP-4, CAP-5: недоступний результат | FILE-07, NAV-09 |

## Локалізація — `spec-vida-localization`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2, CAP-4: вибір і запасна мова | SET-20 |
| CAP-3: RTL, CJK, множина | **Немає:** мовних варіантів макетів |

## Месенджер і форум — `spec-vida-messenger-forum`

| Вимога | Екран / стан |
|---|---|
| CAP-1 | MSG-01, MSG-02, MSG-03, MSG-09 |
| CAP-2: стан доставки | MSG-06 |
| CAP-3: видалення | MSG-08 |
| CAP-4–CAP-6 | MSG-04, MSG-05, NAV-08 |
| CAP-7: дзвінки | CALL-01, CALL-02 |
| MSG-10: немає місця | MSG-07 |
| CAP-8: види чатів, фільтри, теми груп, канали й обговорення | MSG-01, MSG-09, MSG-10, MSG-11, MSG-12, MSG-13, MSG-17, MSG-18, MSG-19, MSG-21, MSG-22, MSG-23, MSG-24 |
| Публічний канал за замовчуванням: посилання, підписка, приватний вибір. **Немає:** пошук каналів, модерація, зміна публічного на приватний | MSG-12, MSG-24, MSG-25, MSG-26, MSG-27 |
| CAP-9: класичний форум (розділи, теми, дописи) | MSG-04, MSG-14, MSG-05, MSG-15, MSG-16, MSG-20, MSG-55 (закрита тема) |
| CAP-10: дії з повідомленням | MSG-28, MSG-29, MSG-30, MSG-31, MSG-32, MSG-33, MSG-38, MSG-06, MSG-08 |
| CAP-11: керування розмовою й захист | MSG-39, MSG-40, MSG-41, MSG-42, MSG-43, MSG-47, MSG-48, MSG-49, MSG-50, MSG-63, SET-37 |
| CAP-12: вкладення, опитування, відкладене, таймер | MSG-34, MSG-35, MSG-36, MSG-37, MSG-60, MSG-61, MSG-62 |
| CAP-13: права, модерація, канал, форум | MSG-44, MSG-45, MSG-46, MSG-51, MSG-52, MSG-53, MSG-54, MSG-56, MSG-57, MSG-58, MSG-59, MSG-64, MSG-65, MSG-66 |
| CAP-14: базові функції | MSG-67, MSG-68, MSG-69, MSG-70, MSG-71, MSG-72, SET-38, SET-39, CALL-08 |
| Календарі й файли контактів (базові, PRD 6.1a) | CAL-04, CAL-05, CON-15, CON-05 |

## Доступність на мобільних — `spec-vida-mobile-availability`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-4: перепідключення | NAV-07, CALL-03 |
| CAP-2: лічильник онлайн | NAV-04 |
| CAP-3: Android і пробудження | ONB-06, SET-22 |

## Нотатки — `spec-vida-notes-knowledge`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | NOTE-01, NOTE-02 |
| CAP-3: спільне редагування | NOTE-02, NOTE-03, NOTE-04 |
| CAP-4: поділитися | NOTE-05, NOTE-06 |
| CAP-5, CAP-6 | NAV-08, NOTE-07 |
| NOTE-F12: новіший формат | NOTE-09 |

## Конверт операції — `spec-vida-operation-envelope`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-5 | Протокол без власного UI; несумісна версія — SET-06, NOTE-09 |

## Платформні звʼязки — `spec-vida-platform-bindings`

| Вимога | Екран / стан |
|---|---|
| CAP-2, CAP-3 | NAV-07 |
| CAP-5: один writer | WIN-04 |
| CAP-6: версії | WEB-06 |
| CAP-1, CAP-4 | Без окремого екрана |

## Переносний експорт — `spec-vida-portable-export`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-4 | SET-07, SET-23, SET-24, SET-28 |
| CAP-2 | SET-24 |
| CAP-3: незалежний читач | Окремий інструмент, **немає** макета |

## Наслідки дій — `spec-vida-post-commit-effects`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | Фонова поведінка, без екрана |
| CAP-3: чекає підтвердження | PRJ-09 |
| CAP-4: результат невідомий | PRJ-10 |
| CAP-5: виправлення | PRJ-11 |
| CAP-6: боти | SPC-15 |

## Проєкти — `spec-vida-project-app`

| Вимога | Екран / стан |
|---|---|
| CAP-1 | PRJ-01, PRJ-08 |
| CAP-2–CAP-4 | PRJ-02, PRJ-03, PRJ-04, PRJ-05 |
| CAP-5, CAP-6 | PRJ-06, PRJ-07, NOTE-03 |

## Сумісність версій — `spec-vida-release-compatibility`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | SET-06, SPC-11 |
| CAP-3: перехід не пройшов | SPC-16 |
| CAP-4: старий клієнт | PRJ-12, NOTE-09, WEB-06 |

## Докази безпеки — `spec-vida-release-security-evidence`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-4 | Процес релізу, UI немає |

## Ресурси й права — `spec-vida-resource-domain`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-3, CAP-4 | NOTE-02, PRJ-04, FILE-02 |
| CAP-2: чому заборонено | SPC-17 |
| CAP-5: обовʼязкове поле | PRJ-12 |
| CAP-6 | NAV-08, SET-23 |

## Звірка прав — `spec-vida-rights-reconciliation-proof`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-3 | NAV-09 |
| CAP-4: чернетка без читання | NAV-23 |
| CAP-5: Personal без блокування | Без окремого екрана |

## Еволюція схем — `spec-vida-schema-evolution`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | PRJ-12 |
| CAP-3 | SPC-16 |
| CAP-4 | SET-06, NOTE-09 |
| CAP-5 | Без окремого екрана |

## Журнал операцій — `spec-vida-signed-log-engine`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-4 | Рушій без власного UI; стани — NAV-07, SET-26 |
| CAP-5: конфлікти | NOTE-04, PRJ-06, FILE-03 |
| CAP-6: вибір рушія | UI немає |

## Сховище — `spec-vida-storage-provider`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-3: немає місця | SET-25, FILE-05, MSG-07 |
| CAP-2: перебудова | SET-26 |
| CAP-4 | UI немає |
| CAP-5, SPV-07 | SET-27, ONB-13 |
| STO-22: браузер | WEB-05 |

## Режим Tor — `spec-vida-tor-network-mode`

| Вимога | Екран / стан |
|---|---|
| CAP-1: синхронізація вибору | SET-03, SET-30, SET-31 |
| CAP-2: суворий чат чи простір | SPC-18 |
| CAP-3, CAP-4 | SET-04 |
| Web | WEB-07 |

## Оболонка Windows — `spec-vida-windows-shell`

| Вимога | Екран / стан |
|---|---|
| CAP-1 | WIN-01, WIN-02, WIN-03. **Немає:** desktop-варіантів більшості екранів |
| CAP-3: меню й трей | WIN-05 |
| CAP-2, CAP-4 | Перевіряється на збірці |

## Ще немає

- Темні копії нових екранів на сторінці `10`.
- Desktop-варіанти нових екранів, крім `WEB-04`.
- Виміри швидкості KDF і byte-формат файла (`OQ-0024`).

## Простір і Persona — `spec-vida-first-run`

| Вимога | Екран / стан |
|---|---|
| REQ-ACL-021: приєднання до простору за запрошенням | NAV-02, NAV-25, NAV-26, NAV-27, NAV-28, NAV-29 |
| Додати ще одну Persona зі шторки | NAV-01, NAV-02, NAV-31, NAV-30 |
