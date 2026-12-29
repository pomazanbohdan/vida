# Покриття вимог екранами

Правило — у [AGENTS.md](../AGENTS.md), «Екрани за специфікаціями». Доказ для всіх рядків із екраном — макет у `screens/vida.fig` і маршрут у прототипі; це не виконаний тест продукту. Платформа: телефон 390×844, якщо не сказано інше (`WEB` — браузер).

Перевірені всі теки `materials/specs/`. Швидкий пошук: [покажчик специфікацій](#покажчик-специфікацій) тут і [всі екрани](screens.md) (генерується збіркою).

Для трьох перших розділів звірено кожен кейс; для решти — CAP-цілі та кейси, без повного прочитання companion-документів і stories.

## Покажчик специфікацій

| Специфікація | Тека `materials/specs/` | Екрани |
|---|---|---|
| Перший запуск | [spec-vida-first-run](../../materials/specs/spec-vida-first-run/SPEC.md) | CON-17, CON-16, CON-23, NAV-02, NOTE-26, NOTE-22, NOTE-30, ONB-01, ONB-02, ONB-04, RCV-01, ONB-06, ONB-07, RCV-11, RCV-09, RCV-10, ONB-03, RCV-08, SET-01, SPC-01, APP-01, APP-11, APP-16 |
| Відновлення Persona | [spec-vida-persona-recovery](../../materials/specs/spec-vida-persona-recovery/SPEC.md) | RCV-01, RCV-11, RCV-09, RCV-10, ONB-11, RCV-12, RCV-13, RCV-14, RCV-08, DEV-13, BKP-01, BKP-02, BKP-07, BKP-10, BKP-11, BKP-06, BKP-12, BKP-13, BKP-05, BKP-03, BKP-04 |
| Підключення пристрою | [spec-vida-persona-recovery](../../materials/specs/spec-vida-persona-recovery/SPEC.md) | PRF-01, DEV-06, DEV-01, DEV-02, DEV-05, DEV-09, DEV-11, DEV-03, DEV-04, DEV-08, DEV-10, DEV-12, DEV-07, WEB-01, WEB-02, WEB-03, WEB-04 |
| Доступність | [spec-vida-accessibility](../../materials/specs/spec-vida-accessibility/SPEC.md) | SET-03, WIN-01, WIN-02, WIN-03 |
| Пакети застосунків | [spec-vida-app-packages](../../materials/specs/spec-vida-app-packages/SPEC.md) | ONB-04, SET-13, APP-01, APP-11, APP-16, APP-02, APP-08, APP-10, APP-12, APP-13, SPC-02 |
| Підтвердження | [spec-vida-approval-process](../../materials/specs/spec-vida-approval-process/SPEC.md) | APR-01, APR-02, APR-03, APR-04, APR-05 |
| Дзвінки | [spec-vida-call-control](../../materials/specs/spec-vida-call-control/SPEC.md) | CALL-01, CALL-08, CALL-10, CALL-07, CALL-05, CALL-06, CALL-11 |
| Контакти | [spec-vida-contact-core](../../materials/specs/spec-vida-contact-core/SPEC.md) | CON-01, CON-09, CON-17, CON-13, CON-16, CON-14, CON-15, CON-23, CON-24 |
| Сповіщення між пристроями | [spec-vida-cross-device-notifications](../../materials/specs/spec-vida-cross-device-notifications/SPEC.md) | FILE-06, NAV-06, NAV-07, TASK-09, TASK-18, SET-04 |
| Діагностика | [spec-vida-diagnostics](../../materials/specs/spec-vida-diagnostics/SPEC.md) | DATA-15, DATA-16 |
| Виключні дії | [spec-vida-exclusive-authority](../../materials/specs/spec-vida-exclusive-authority/SPEC.md) | APR-02, APR-04, APR-06, SPC-03 |
| Файли | [spec-vida-files](../../materials/specs/spec-vida-files/SPEC.md) | FILE-01, FILE-05, FILE-06, FILE-08, FILE-09, FILE-07, FILE-10, NOTE-26 |
| Пошук | [spec-vida-local-search](../../materials/specs/spec-vida-local-search/SPEC.md) | FILE-10, NAV-08, NAV-10, NAV-09 |
| Локалізація | [spec-vida-localization](../../materials/specs/spec-vida-localization/SPEC.md) | SET-03 |
| Месенджер і форум | [spec-vida-messenger-forum](../../materials/specs/spec-vida-messenger-forum/SPEC.md) | CALL-01, CALL-08, CHL-01, MSG-01, MSG-02, FRM-02, FRM-05, MSG-17, MSG-18, ACT-10, CHL-19, CHL-02, ACT-01, ACT-07, INF-02, FRM-11, NAV-08 |
| Доступність на мобільних | [spec-vida-mobile-availability](../../materials/specs/spec-vida-mobile-availability/SPEC.md) | CALL-10, PRF-01, NAV-06, ONB-07, SET-05 |
| Нотатки | [spec-vida-notes-knowledge](../../materials/specs/spec-vida-notes-knowledge/SPEC.md) | NAV-08, NOTE-01, NOTE-11, NOTE-26, NOTE-25, NOTE-22, NOTE-23, NOTE-24, NOTE-20 |
| Конверт операції | [spec-vida-operation-envelope](../../materials/specs/spec-vida-operation-envelope/SPEC.md) | NOTE-20, SET-13 |
| Платформні звʼязки | [spec-vida-platform-bindings](../../materials/specs/spec-vida-platform-bindings/SPEC.md) | NAV-06, WEB-06, WIN-04 |
| Переносний експорт | [spec-vida-portable-export](../../materials/specs/spec-vida-portable-export/SPEC.md) | DATA-01, DATA-02, DATA-03, DATA-04 |
| Наслідки дій | [spec-vida-post-commit-effects](../../materials/specs/spec-vida-post-commit-effects/SPEC.md) | TASK-19, TASK-20, TASK-21, APP-14 |
| Проєкти | [spec-vida-project-app](../../materials/specs/spec-vida-project-app/SPEC.md) | NOTE-26, TASK-01, TASK-06, TASK-08, TASK-09, TASK-10, TASK-18, TASK-17, TASK-05 |
| Сумісність версій | [spec-vida-release-compatibility](../../materials/specs/spec-vida-release-compatibility/SPEC.md) | NOTE-20, TASK-16, SET-13, APP-10, APP-15, WEB-06 |
| Докази безпеки | [spec-vida-release-security-evidence](../../materials/specs/spec-vida-release-security-evidence/SPEC.md) | — |
| Ресурси й права | [spec-vida-resource-domain](../../materials/specs/spec-vida-resource-domain/SPEC.md) | FILE-05, NAV-08, NOTE-11, TASK-09, TASK-16, DATA-02, SPC-16 |
| Звірка прав | [spec-vida-rights-reconciliation-proof](../../materials/specs/spec-vida-rights-reconciliation-proof/SPEC.md) | NAV-10, NAV-11 |
| Еволюція схем | [spec-vida-schema-evolution](../../materials/specs/spec-vida-schema-evolution/SPEC.md) | NOTE-20, TASK-16, SET-13, APP-15 |
| Журнал операцій | [spec-vida-signed-log-engine](../../materials/specs/spec-vida-signed-log-engine/SPEC.md) | FILE-06, NAV-06, NOTE-25, TASK-18, DATA-06 |
| Сховище | [spec-vida-storage-provider](../../materials/specs/spec-vida-storage-provider/SPEC.md) | FILE-09, MSG-18, ONB-11, DATA-05, DATA-06, DATA-07, SPV-07, STO-22, WEB-05 |
| Режим Tor | [spec-vida-tor-network-mode](../../materials/specs/spec-vida-tor-network-mode/SPEC.md) | DATA-10, DATA-11, DATA-12, DATA-13, DATA-14, WEB-07 |
| Оболонка Windows | [spec-vida-windows-shell](../../materials/specs/spec-vida-windows-shell/SPEC.md) | WIN-01, WIN-02, WIN-03, WIN-05 |

## Перший запуск — `spec-vida-first-run`

Роль: власник Persona.

| Вимога | Сценарій | Екран / стан |
|---|---|---|
| ONB-F01 | Нова автономна Persona без акаунта | ONB-01, ONB-02 |
| ONB-F02 | Друга Persona, перемикання | NAV-02, ONB-01 |
| ONB-F03 | Збереження секрету й пакета до активації | RCV-01, RCV-09, RCV-08 (лише експорт) |
| ONB-F14 | Кроки позначаються самі, пакет зберігається з дотику | RCV-01, RCV-05, RCV-06, RCV-03, RCV-04 |
| ONB-F03 | Відкласти крок, нагадування, повернення до нього | RCV-07, NAV-12, RCV-10 |
| Атомарне створення | Локальний запис не вдався | ONB-03 |
| ONB-F04 | Відновлення без чинних матеріалів | RCV-11 |
| ONB-F05, F06 | Вибір Apps після збереження; ввімкнення пізніше | ONB-04, APP-01, APP-11, APP-16 |
| ONB-F07 | Відмова в контактах | ONB-06 |
| ONB-F08 | Імпорт з адресної книги з переглядом | CON-17, CON-16, CON-23 |
| ONB-F09 | Підвищена доступність Android: вибір, дозвіл, відмова, увімкнення з налаштувань | ONB-07, ONB-08, ONB-09, ONB-10, SET-01, SET-06, SET-07, SET-08, SET-09 |
| ONB-F10 | iOS лише з push не Online | Окремого екрана немає: це правило статусу |
| ONB-F15 | Кроки лише вперед; відкладене відновлення має «Налаштувати зараз»; поновлення після перезапуску | ONB-04, ONB-05, ONB-07, RCV-05 |
| ONB-F11 | Нотатка офлайн, «Збережено локально» | NOTE-26, NOTE-30 |
| REQ-FINALITY-013 | Причина «лише на цьому пристрої»: офлайн, немає пристроїв, пристрої не в мережі; потім синхронізовано | NOTE-26, NOTE-28, NOTE-29, NOTE-27. Для чатів, задач і файлів **Немає**: той самий блок |
| ONB-F12 | Перша співпраця за бажанням | NAV-01, NOTE-22, SPC-01 |
| ONB-F16 | Після першого запуску одразу головний екран, наступні кроки на ньому | NAV-01, NAV-12 |
| ONB-F13 | Android, iOS, Windows | **Немає:** макетів першого запуску для Windows та iOS |

## Відновлення Persona — `spec-vida-persona-recovery`

Роль: власник Persona.

| Вимога | Сценарій | Екран / стан |
|---|---|---|
| REC-F01 | Створення, перезапуск, відкладення, підтвердження | RCV-01, RCV-09, RCV-10, RCV-07, NAV-12 |
| REC-F35 | Умови пароля, показ, надійність | RCV-01, RCV-03, RCV-02, BKP-07 |
| REC-F34 | Позначки кроків, системне збереження, скасування | RCV-01, RCV-05, RCV-06, RCV-03, RCV-04 |
| REC-F03 | Відновлення: керування, ключі, дані окремо | RCV-12 |
| REC-F03, F07 | Тимчасовий (provisional) стан | RCV-14 |
| REC-F04 | Немає копії даних | RCV-13 |
| REC-F05, F06 | Не той секрет; чужий або пошкоджений пакет | RCV-11 |
| REC-F06 | Непідтримувана версія пакета | ONB-11 |
| REC-F08 | Повтор після збою | RCV-11, RCV-10 |
| REC-F09 | Відкликати пристрій | DEV-13 |
| REC-F09a, F16 | Комплект міг витекти | BKP-01, BKP-10 |
| REC-F10, F27 | Копії та розклад, місце недоступне | BKP-01, BKP-02, BKP-03 |
| REC-F11 | Компанія блокує робочий акаунт | **Немає:** залежить від `OQ-0049` |
| REC-F13, F17, F18 | Несумісні рішення, обирає власник | BKP-12 |
| REC-F14 | Комплект уже відкликано, локальний текст | BKP-13 |
| REC-F15 | Заміна комплекту | BKP-07 |
| REC-F22 | Копія покриває не все | RCV-12, BKP-04 |
| REC-F23 | Копія не пройшла перевірку | BKP-03, RCV-08 |
| REC-F24 | Добровільна перевірка відновлення | BKP-05 |
| REC-F25 | Стан змінився під час заміни | BKP-11 |
| REC-F26 | Пробне відновлення не пройшло | BKP-06 |
| REC-F28 | Старий знімок прибирається явно | BKP-02 |
| REC-F12, F29, F33 | Журнали, scoped grants, без IP у запрошенні | Без окремого екрана |

## Підключення пристрою — та сама специфікація

Ролі: довірений пристрій (Д), новий пристрій (Н).

| Вимога | Роль | Екран / стан |
|---|---|---|
| Одноразове запрошення (REC-F02, F20) | Д | PRF-01, DEV-01 |
| Відкрити: камера, картинка чи файл, текст | Н | DEV-02, DEV-03, DEV-04, WEB-01 |
| Код звіряння | Н / Д | DEV-05, WEB-03 / DEV-06 |
| Надіслане запрошення: сильніше застереження | Д | DEV-07 |
| Немає звʼязку | Н | DEV-08, WEB-02 |
| Успіх | Н / Д | DEV-10 / DEV-09 (сповіщення, REC-F32) |
| Невірний код, прострочено, повтор (REC-F30, F31) | Н / Д | DEV-12 / DEV-11 |
| Браузер втратив ключі | Н | WEB-04 |
| Один ноутбук в Personal і Work (REC-F21) | Д | **Немає:** окремого вибору простору під час підключення |

## Доступність — `spec-vida-accessibility`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2: клавіатура, читач екрана | Без окремих екранів: перевіряється на зібраному клієнті; WIN-01, WIN-02, WIN-03 |
| CAP-3–CAP-5: стани текстом, великий текст, RTL, reduced motion | SET-03. **Немає:** макетів із великим текстом і справа наліво |

## Пакети застосунків — `spec-vida-app-packages`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-4, CAP-5: джерела й маркетплейс; пошук, фільтр, джерела, пакет із файлу | APP-02, APP-03, APP-06, APP-07, APP-08, APP-09 |
| CAP-2, CAP-3: базові й окремі екземпляри | ONB-04, APP-01 |
| CAP-6, CAP-7: оновлення й розширення; перевірка оновлень, деталі пакета | APP-04, APP-05, SET-13, APP-13. Роллінг-реліз: APP-04, APP-05, SET-13, APP-08, APP-15 |
| CAP-8: простір продукту | SPC-02 |
| PKG-T01, T02: пакет відхилено | APP-10 |
| DEP-F02, F09: залежність недоступна | APP-12 |
| PKG-T04: кроки підключення | APP-01, APP-11, APP-16 |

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
| CAP-1: доступ | CALL-01, CALL-11 |
| CAP-2: кілька пристроїв | CALL-07, CALL-05 |
| CAP-3, CAP-5: стан | CALL-08, CALL-10, CALL-06 |
| CAP-4: ключі після видалення | CALL-11 |

## Контакти — `spec-vida-contact-core`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | CON-01, CON-09, CON-13 |
| CAP-3: напрям обміну | CON-17, CON-16, CON-23 |
| CAP-4: vCard і платформи | CON-23, CON-24. CON-33, CON-34; доступ і відкликання — CON-31, CON-32 |
| CAP-5: поділитися | CON-14 |
| CAP-6: три окремі обʼєкти | CON-15 |
| CAP-7, REQ-CONTACT-017: постійне оновлення з телефона (вибір, увімкнено, немає доступу, розбіжність, вимкнення) | CON-17, CON-18, CON-19, CON-20, CON-21, CON-22 |

## Сповіщення між пристроями — `spec-vida-cross-device-notifications`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-3, CAP-4 | NAV-07, SET-04. Зникнення системного банера — поза макетом |
| CAP-2 | NAV-06, TASK-09 |
| CAP-5, CAP-6: конфлікти | TASK-18, FILE-06 |

## Діагностика — `spec-vida-diagnostics`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-3 | DATA-15 |
| DIAG-F06: невдале надсилання | DATA-16 |

## Виключні дії — `spec-vida-exclusive-authority`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-4 | APR-02, APR-04, APR-06, SPC-03 |

## Файли — `spec-vida-files`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | FILE-01, FILE-05 |
| CAP-3, FILE-F04 | NOTE-26, FILE-09 |
| CAP-4: великий файл | FILE-08, FILE-09 |
| CAP-5: перерване передавання | FILE-07 |
| CAP-6: дві версії | FILE-06 |
| FILE-F13, F15: немає прав | FILE-10 |

## Пошук — `spec-vida-local-search`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-3 | NAV-08, NAV-09 |
| CAP-4, CAP-5: недоступний результат | FILE-10, NAV-10 |

## Локалізація — `spec-vida-localization`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2, CAP-4: вибір і запасна мова | SET-03 |
| CAP-3: RTL, CJK, множина | **Немає:** мовних варіантів макетів |

## Месенджер і форум — `spec-vida-messenger-forum`

| Вимога | Екран / стан |
|---|---|
| CAP-1 | CHL-01, MSG-01, MSG-02, CHL-19 |
| CAP-2: стан доставки | MSG-17 |
| CAP-3: видалення | ACT-10 |
| CAP-4–CAP-6 | FRM-02, FRM-05, NAV-08 |
| CAP-7: дзвінки | CALL-01, CALL-08 |
| CHL-02: немає місця | MSG-18 |
| CAP-8: види чатів, фільтри, теми груп, канали й обговорення | CHL-01, CHL-19, CHL-02, CHL-03, CHL-04, FRM-01, CHN-01, CHN-03, CHN-05, CHN-09, CHN-10, CHL-21, CHL-22 |
| Публічний канал за замовчуванням: посилання, підписка, приватний вибір. **Немає:** модерація, зміна публічного на приватний | CHL-04, CHL-22, CHN-02, CHN-08, CHL-23 |
| CAP-9: класичний форум (розділи, теми, дописи) | FRM-02, FRM-03, FRM-05, FRM-06, FRM-07, CHN-06, FRM-12 (закрита тема) |
| CAP-10: дії з повідомленням | ACT-01, ACT-02, ACT-05, ACT-06, ACT-07, ACT-08, CHL-18, MSG-17, ACT-10 |
| CAP-11: керування розмовою й захист | INF-01, INF-02, INF-03, INF-05, INF-06, INF-12, CHN-07, INF-11, SET-12 |
| CAP-12: вкладення, опитування, відкладене, таймер | MSG-11, MSG-12, MSG-05, INF-04, ACT-09, MSG-13, MSG-06, MSG-07 |
| CAP-13: права, модерація, канал, форум | INF-09, INF-07, INF-08, CHN-04, CHN-11, CHN-12, FRM-11, FRM-09, FRM-10, FRM-13, FRM-14, INF-10, INF-13, INF-14 |
| CAP-14: базові функції | MSG-14, MSG-15, MSG-16, CHL-17, CHL-10, CHL-11, SET-11, SET-10, CALL-09 |
| CAP-15: пошук і додавання публічного каналу (посилання, QR, файл QR), релеї | CHL-07, CHL-08, CHL-09, CHL-23, CHL-24, CHL-25, CHN-02, CHN-08, DATA-08, DATA-09 |
| CAP-16: папки чатів та ті самі папки в нотатках, файлах, контактах і проєктах | CHL-05, CHL-10, CHL-11, CHL-12, CHL-13, CHL-14, CHL-15, CHL-16, NOTE-04, NOTE-05, FILE-02, FILE-03, CON-02, CON-03, TASK-02, TASK-03 |
| CAP-17: чат із собою «Збережене», закріплений | CHL-01, CHL-02, CHL-18, ACT-07 |
| CAP-18: керування групою, каналом і форумом | INF-02, INF-15, INF-16, INF-17, INF-19, INF-20, INF-21, INF-22, INF-23, INF-24, INF-25, INF-26, INF-27, INF-28, INF-29, CHN-09, CHN-13, CHN-14, CHN-15, CHN-16, CHN-17, FRM-02, FRM-15, FRM-16, FRM-17, FRM-18, FRM-19 |
| Notes CAP-7: картки, швидке створення, організація | NOTE-01, NOTE-04, NOTE-02, NOTE-03, NOTE-13, NOTE-14, NOTE-10, NOTE-08, NOTE-09, NOTE-16, NOTE-17, NOTE-18, NOTE-19, NOTE-15 |
| Календарі й файли контактів (базові, PRD 6.1a) | CAL-23, CAL-22, CON-16 |

## Доступність на мобільних — `spec-vida-mobile-availability`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-4: перепідключення | NAV-06, CALL-10 |
| CAP-2: лічильник онлайн | PRF-01 |
| CAP-3: Android і пробудження | ONB-07, SET-05 |

## Нотатки — `spec-vida-notes-knowledge`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | NOTE-01, NOTE-11 |
| CAP-3: спільне редагування | NOTE-11, NOTE-26, NOTE-25 |
| CAP-4: поділитися | NOTE-22, NOTE-23 |
| CAP-5, CAP-6 | NAV-08, NOTE-24 |
| NOTE-F12: новіший формат | NOTE-20 |

## Конверт операції — `spec-vida-operation-envelope`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-5 | Протокол без власного UI; несумісна версія — SET-13, NOTE-20 |

## Платформні звʼязки — `spec-vida-platform-bindings`

| Вимога | Екран / стан |
|---|---|
| CAP-2, CAP-3 | NAV-06 |
| CAP-5: один writer | WIN-04 |
| CAP-6: версії | WEB-06 |
| CAP-1, CAP-4 | Без окремого екрана |

## Переносний експорт — `spec-vida-portable-export`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-4 | DATA-01, DATA-02, DATA-03, DATA-04 |
| CAP-2 | DATA-03 |
| CAP-3: незалежний читач | Окремий інструмент, **немає** макета |

## Наслідки дій — `spec-vida-post-commit-effects`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | Фонова поведінка, без екрана |
| CAP-3: чекає підтвердження | TASK-19 |
| CAP-4: результат невідомий | TASK-20 |
| CAP-5: виправлення | TASK-21 |
| CAP-6: боти | APP-14 |

## Проєкти — `spec-vida-project-app`

| Вимога | Екран / стан |
|---|---|
| CAP-1 | TASK-01, TASK-05 |
| CAP-2–CAP-4 | TASK-06, TASK-08, TASK-09, TASK-10 |
| CAP-5, CAP-6 | TASK-18, TASK-17, NOTE-26 |
| CAP-7 | TASK-42, TASK-43, TASK-61, TASK-47–TASK-50 |
| CAP-8 | TASK-45, TASK-46 |
| CAP-9 | TASK-44, TASK-51, TASK-52 |
| CAP-10 | TASK-53, TASK-54 |
| CAP-11 | TASK-55, TASK-56 |
| CAP-12 | TASK-57, TASK-58 |
| CAP-13 | TASK-59, TASK-60 |
| CAP-14 | TASK-62–TASK-65, TASK-74, TASK-76 |
| CAP-15: права, офлайн, гість | TASK-79, TASK-80 |
| Доповнення ревізії | TASK-09, TASK-66–TASK-73, TASK-75, TASK-77, TASK-78, NAV-07 |

## Сумісність версій — `spec-vida-release-compatibility`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | SET-13, APP-10 |
| CAP-3: перехід не пройшов | APP-15 |
| CAP-4: старий клієнт | TASK-16, NOTE-20, WEB-06 |

## Докази безпеки — `spec-vida-release-security-evidence`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-4 | Процес релізу, UI немає |

## Ресурси й права — `spec-vida-resource-domain`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-3, CAP-4 | NOTE-11, TASK-09, FILE-05 |
| CAP-2: чому заборонено | SPC-16 |
| CAP-5: обовʼязкове поле | TASK-16 |
| CAP-6 | NAV-08, DATA-02 |

## Звірка прав — `spec-vida-rights-reconciliation-proof`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-3 | NAV-10 |
| CAP-4: чернетка без читання | NAV-11 |
| CAP-5: Personal без блокування | Без окремого екрана |

## Еволюція схем — `spec-vida-schema-evolution`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-2 | TASK-16 |
| CAP-3 | APP-15 |
| CAP-4 | SET-13, NOTE-20 |
| CAP-5 | Без окремого екрана |

## Журнал операцій — `spec-vida-signed-log-engine`

| Вимога | Екран / стан |
|---|---|
| CAP-1–CAP-4 | Рушій без власного UI; стани — NAV-06, DATA-06 |
| CAP-5: конфлікти | NOTE-25, TASK-18, FILE-06 |
| CAP-6: вибір рушія | UI немає |

## Сховище — `spec-vida-storage-provider`

| Вимога | Екран / стан |
|---|---|
| CAP-1, CAP-3: немає місця | DATA-05, FILE-09, MSG-18 |
| CAP-2: перебудова | DATA-06 |
| CAP-4 | UI немає |
| CAP-5, SPV-07 | DATA-07, ONB-11 |
| STO-22: браузер | WEB-05 |

## Режим Tor — `spec-vida-tor-network-mode`

| Вимога | Екран / стан |
|---|---|
| CAP-1: синхронізація вибору | DATA-10, DATA-12, DATA-13 |
| CAP-2: суворий чат чи простір | DATA-14 |
| CAP-3, CAP-4 | DATA-11 |
| Web | WEB-07 |

## Оболонка Windows — `spec-vida-windows-shell`

| Вимога | Екран / стан |
|---|---|
| CAP-1 | WIN-01, WIN-02, WIN-03. **Немає:** desktop-варіантів більшості екранів |
| CAP-3: меню й трей | WIN-05 |
| CAP-2, CAP-4 | Перевіряється на збірці |

## Ще немає

- Темні копії нових екранів на сторінці `26`.
- Desktop-варіанти нових екранів, крім `WEB-04`.
- Виміри швидкості KDF і byte-формат файла (`OQ-0024`).

## Простір і Persona — `spec-vida-first-run`

| Вимога | Екран / стан |
|---|---|
| REQ-ACL-021: приєднання до простору за запрошенням | NAV-03, SPC-10, SPC-11, SPC-12, SPC-13, SPC-14 |
| Додати ще одну Persona зі шторки | NAV-02, NAV-03, NAV-05, PRF-11 |

## Профіль — `identity-requirements`

| Вимога | Екран / стан |
|---|---|
| REQ-ID-019: профіль Persona, видимість, статус | PRF-02, PRF-04, PRF-05, PRF-06, PRF-03, ONB-02 |
| REQ-ID-020: профіль у Space | PRF-07 (із меню простору SPC-04) |
| REQ-ID-021: робочі поля | PRF-07, PRF-08, PRF-09, PRF-10 |

## Реакції та жести

| Вимога | Екран / стан |
|---|---|
| Усі емодзі з кнопки біля повідомлення та з меню | ACT-03, MSG-01, ACT-01, ACT-02 |
| Меню утриманням і правою кнопкою, свайпи | прототип: MSG-01, CHL-01 |
| Надсилання: зараз, без звуку, заплановано | MSG-03, MSG-04, MSG-05 |
| Відповідь, запис голосового, згадка | ACT-04, MSG-08, MSG-09 |
| Вигляди календаря, дії з подією | CAL-01, CAL-05, CAL-02, CAL-17 |
| Календар як Google Calendar (PRD 6.1a) | CAL-01, CAL-02, CAL-05, CAL-09, CAL-17, CAL-04, CAL-03, CAL-06, CAL-08, CAL-07, CAL-10, CAL-11, CAL-13, CAL-15, CAL-18, CAL-19, CAL-20, CAL-21, CAL-16, CAL-24 |
| Особисті задачі як TickTick | NAV-04, TASK-01, TASK-22, TASK-23, TASK-24, TASK-25, TASK-26, TASK-27, TASK-29, TASK-30, TASK-31, TASK-32, TASK-33, TASK-34, TASK-35, TASK-28, TASK-37, TASK-38, TASK-39, TASK-40, TASK-41, TASK-36 |
| Фільтр і сортування списків | FILE-04, TASK-07, NOTE-07, CON-04 |
| Тека нотаток, контакт без VIDA | NOTE-06, CON-10 |

## Доповнення 2026-12-25

| Вимога | Екрани |
|---|---|
| Додавання VIDA-контакту й запрошення | CON-05, CON-06, CON-07, CON-08, CON-11, CON-12 |
| Додавання людей, згадки, звʼязування ресурсу | CHL-20, MSG-10, TASK-15 |
| Власне повторення й нагадування | CAL-12, CAL-14 |
| Нова нотатка й коментарі нотатки | NOTE-12, NOTE-21 |
| Релеї спільноти й простору | INF-18 |
| Новий проєкт, вигляд чатів | TASK-04, CHL-06 |

## Доповнення 2026-12-26

| Вимога | Екрани |
|---|---|
| `spec-vida-call-control` CAP-1, CAP-5: особистий дзвінок — вихідний, аудіо, відео | CALL-02, CALL-03, CALL-04. **Немає:** відмови в мікрофоні та камері, «зайнято», «не відповідає» |
| `spec-vida-project-app` CAP-2: поля нової задачі | TASK-11, TASK-12, TASK-13, TASK-14 |
| `REQ-ACL-009`: налаштування простору, вихід, передача власності | SPC-05, SPC-06, SPC-07 |
| Видалення спільного простору | `REQ-ACL-022`: SPC-08, SPC-22–SPC-26, NAV-07 |
| `SPEC-ID-012`: одна людина на встановлення, замок застосунку | PRF-11, SET-14, SET-15, SET-16. **Немає:** вхідний дзвінок на заблокованому пристрої (не вирішено) |
| Релеї спільноти за рівнями (`spec-vida-messenger-forum`, доповнення 2026-12-26) | SPC-18, SPC-19, INF-18, INF-30, INF-31, INF-32, INF-33, CHN-18, CHN-19, FRM-20 |
| `SPEC-ID-012`: розблокування пальцем чи обличчям | SET-14, SET-15, SET-17. **Немає:** власних екранів невдалої спроби — це системне вікно |
| Релеї особистого простору: доступ, застосунки, строк і обсяг (доповнення 2026-12-26) | DATA-08, DATA-17, DATA-18, DATA-19, DATA-20, DATA-21, DATA-22, DATA-23, DATA-24, DATA-25, DATA-26, INF-34. NAV-13 (повідомлення контакту). **Немає:** вимоги до забезпечення лімітів чужим релеєм |
| Функції релеїв Release 1 (1–7) | MSG-19, MSG-20, DATA-08, DATA-27, DATA-28, DATA-29, DATA-30, DATA-31, CALL-12, SET-18, SET-19, NAV-13. Відкладено: великі файли, копія на релеї, managed replica, платний хостинг |
| Строки й відкликання запрошень (рішення 2026-12-26) | CON-11, CON-12, CON-25, SPC-09, SPC-03, SPC-20, SPC-21, SPC-14, INF-19, INF-20, INF-35 |
| Автоматичні копії до сховищ | `REQ-BKP-001–007`: BKP-02, BKP-14–BKP-25, BKP-04, SPC-40, RCV-13 |
| Порядок застосунків у просторі | `REQ-APP-022–024`: NAV-04, NAV-14–NAV-16, CHL-26, SPC-05 |
| Спільнота (`REQ-COMM-001–024`, після v1) | SPC-41–SPC-65, CHL-27, WEB-11, NAV-03, NAV-05 |
| Корпоративний маршрут простору | `REQ-ROUTE-001–008`: SPC-28–SPC-33, SPC-05 |
| Сервіси простору (після v1) | `REQ-SVC-001–007`: SPC-34–SPC-39 |
| Блокування робочого акаунта компанією | `REQ-ID-022`: SPC-27, NAV-07 |
| `REQ-BROWSER-010`: створення Persona у Web | WEB-01, WEB-08, WEB-09, WEB-10, WEB-04 |
| `REQ-ACL-023`: доступ і відкликання | NOTE-31–NOTE-36, NOTE-11, FILE-05, TASK-50 |
| `REQ-CLIENT-030`: відмова в дозволах | CALL-13, CALL-14, DEV-14, MSG-21, MSG-22, SET-20, CON-21, SET-09 |
| Дзвінок без відповіді, зайнятий, другий вхідний | CALL-15–CALL-18 |
| Теки нотаток і «Згадано в» | NOTE-37–NOTE-42, NOTE-06, NOTE-07, NOTE-11, NOTE-16 |
| Колишні заглушки прототипу | NOTE-43–NOTE-45, TASK-81–TASK-83, FRM-21, FILE-11, FILE-12, CON-26, CON-27, CAL-25 |
| `REQ-L10N-010–013`: мова, регіон, приклади en/de/ar | SET-03, SET-21, ONB-01, SET-22–SET-24, TASK-84–TASK-86, NOTE-46–NOTE-48, CALL-19–CALL-21 |
| `REQ-ACL-024`: вкладення без доступу | MSG-23–MSG-32, MSG-11, NOTE-49–NOTE-51, TASK-87–TASK-89, CAL-26–CAL-28 |
| `REQ-DL-001–008`: автозавантаження й мобільна мережа | SET-01, SET-25–SET-30, MSG-32–MSG-36 |
| Доповнення 2026-12-26: вибори, дата й час, ролі запрошення, журнали, картка, стікери | SET-31–SET-35, CAL-29–CAL-34, SPC-66–SPC-74, TASK-90, NOTE-52, CON-28–CON-30, DATA-32, APP-17, MSG-37–MSG-41, PRF-12, PRF-13, BKP-26 |
| Доступ до картки та відкликання (`REQ-CONTACT-014`), імпорт `.vcf` (`REQ-CONTACT-010/011`) | CON-31–CON-34 |
| Місце наживо: активне, зупинка, відмова в дозволі; повільний режим | MSG-42–MSG-44 |
| Дзвінки: чужий показ екрана, вхідний особистий | CALL-22, CALL-23, CALL-13–CALL-17 |
| Приватність (`REQ-PRIV-003`), прибрати джерело застосунків, помилка сховища | SET-36, APP-18, BKP-27 |
| Чат 1:1: тихе видалення повідомлення й чату (`OQ-0082`) | MSG-45–MSG-47 |
| Права: очікування Owner, відхилення, блокування через годинник (`OQ-0033/0031/0053`) | SPC-75–SPC-77 |
| Пакети: зміна видавця, нові дозволи, запит на увімкнення (`OQ-0041/0039`) | APP-19–APP-21 |
| Відкладена дія без правила в новій версії (`OQ-0048`) | NAV-17 |
| Живе місце в чаті: картка, смуга свого поширення, завершення, карта (`REQ-CHAT-017`) | MSG-49–MSG-51 |
| Меню чужого повідомлення 1:1 | MSG-48 |
| Стани повідомлення (`REQ-CHAT-032`) | MSG-52, MSG-53 |
| Чати: ще не намальовано | час написання в деталях, фільтри пошуку за простором, автором і типом |

## Сценарії макета 2026-12-29

Ці рядки позначають поведінку макета. Приймання правил і реалізація перевіряються окремо.

| Сценарій | Екрани |
|---|---|
| `spec-vida-approval-process` Результат схвалення з переходом до пояснення статусу | APR-08 |
| `spec-vida-call-control` Заповнений дзвінок, активне аудіо і повтор після невдалого відновлення | CALL-24, CALL-26, CALL-27 |
| Власна подія, відповіді гостей і відкриття форми зміни події | CAL-35, CAL-36 |
| Підключений календар, перемикання та підтвердження від’єднання | CAL-37 |
| Особисте меню з переходом до модулів і стан порожнього робочого простору | NAV-27, NAV-28 |
