# Свідомі видалення тестів і переходів

Гейт пропускає зниклий тест, `assert` (C3) чи перехід (C5) лише з новим рядком у тому ж коміті:
`- файл | test "назва" або assert … | причина`.

- blood/packages/ui/welcome.blood | assert photo | ONB-02 прибрано зі створення профілю; імʼя й фото редагуються в налаштуваннях профілю (рішення власника 2027-01-01)
- blood/tools/blood-index/src/main.blood | assert packages(yaml.parse(valid)?).is_some() | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/blood-index/src/main.blood | assert packages(yaml.parse(std.text.replace(valid, ": 1", ": 2"))?).is_none() | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/blood-index/src/main.blood | assert packages(yaml.parse("name: unrelated")?).is_none() | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/blood-index/src/main.blood | assert packages(yaml.parse("name: awesome-blood\ntotal_entries: 1\npackages: [{name: ui}]")?).is_none() | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/l10n/src/ui_tests.blood | assert ui_catalog(locales,yaml.parse("literals: [VIDA]")?,[]).is_none() | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/l10n/src/ui_tests.blood | assert ui_catalog(yaml.parse("done: ONB")?,data,[]).is_none() | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/l10n/src/ui_tests.blood | assert catalog(yaml.parse("a: {text: text, screens: CHL}")?,true,patterns()?)?.is_none() | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/native/src/routes.blood | test "live profile route only skips a single-action menu" | --live більше не згортає меню; замість нього перевіряється повнота графа (test "both roots required and undeclared, duplicate or unreachable pages fail")
- blood/tools/native/src/routes.blood | assert shortest(live_routes(graph),"NAV-03","PRF-11") == "NAV-03 → PRF-11" | --live більше не згортає меню; замість нього перевіряється повнота графа (test "both roots required and undeclared, duplicate or unreachable pages fail")
- blood/tools/native/src/routes.blood | assert shortest(live_routes(graph),"NAV-03","PRF-11") == "NAV-03 → NAV-05 → PRF-11" | --live більше не згортає меню; замість нього перевіряється повнота графа (test "both roots required and undeclared, duplicate or unreachable pages fail")
- blood/tools/repo/src/main.blood | assert parse(yaml.parse("rules: [{path: 'a/*.ts', fate: norm}]")?).is_none() | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/spec/src/retirement_tests.blood | assert load_registry(yaml.parse("issued: {ABC: 3}\nretired: [ABC-02]")?,mut issued,mut retired) | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/spec/src/verify.blood | assert check_registry(yaml.parse("issued: {ABC: 1}\nretired: [ABC-01]\n")?,present,mut issues) | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/states/src/tests.blood | assert read_scope(yaml.parse("$header$row")?,mut cfg).is_empty() | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/states/src/tests.blood | assert !read_scope(yaml.parse("$header$bad")?,mut fresh).is_empty() | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- blood/tools/verify/src/navigation.blood | assert !check_stubs(stubs,yaml.parse("routes: []")?,mut issues) | Blood 0.0.29: yaml.parse замінено на yaml.Doc.parse, перевірка та сама
- design/prototypes/screens.json | NAV-01>PRF-02 | пункт веде на інший екран за порівнянням v4 (налаштування замість PRF-02)
- design/prototypes/screens.json | PRF-01>NAV-06 | екран пристроїв перероблено за порівнянням v4-PRF-01 (QR, список пристроїв, адреса запрошення)
- design/prototypes/screens.json | PRF-01>PRF-02 | екран пристроїв перероблено за порівнянням v4-PRF-01 (QR, список пристроїв, адреса запрошення)
- design/prototypes/screens.json | PRF-01>DEV-01 | екран пристроїв перероблено за порівнянням v4-PRF-01 (QR, список пристроїв, адреса запрошення)
- design/prototypes/screens.json | PRF-01>DEV-16 | екран пристроїв перероблено за порівнянням v4-PRF-01 (QR, список пристроїв, адреса запрошення)
- design/prototypes/screens.json | PRF-01>BKP-01 | екран пристроїв перероблено за порівнянням v4-PRF-01 (QR, список пристроїв, адреса запрошення)
- design/prototypes/screens.json | PRF-01>CHL-28 | екран пристроїв перероблено за порівнянням v4-PRF-01 (QR, список пристроїв, адреса запрошення)
- design/prototypes/screens.json | PRF-01>NOTE-54 | екран пристроїв перероблено за порівнянням v4-PRF-01 (QR, список пристроїв, адреса запрошення)
- design/prototypes/screens.json | PRF-01>TASK-22 | екран пристроїв перероблено за порівнянням v4-PRF-01 (QR, список пристроїв, адреса запрошення)
- design/prototypes/screens.json | PRF-01>NAV-27 | екран пристроїв перероблено за порівнянням v4-PRF-01 (QR, список пристроїв, адреса запрошення)
- design/prototypes/screens.json | PRF-01>NAV-03 | екран пристроїв перероблено за порівнянням v4-PRF-01 (QR, список пристроїв, адреса запрошення)
- design/prototypes/screens.json | SET-01>NAV-06 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>SET-38 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>SET-10 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>SET-04 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>SET-06 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>DATA-08 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>APP-01 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>SPC-03 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>SET-25 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>SET-14 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>DATA-01 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>DATA-15 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>SET-39 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>SET-40 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>SET-36 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
- design/prototypes/screens.json | SET-01>SET-41 | екран налаштувань за порівнянням v4-SET-01 містить лише вибрані налаштування профілю
