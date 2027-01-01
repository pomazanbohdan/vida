# Ретранслятор VIDA

`https://relay.pomazan.xyz` — ретранслятор, сумісний з Iroh ([ADR-0005](../../docs/03-architecture/decisions/ADR-0005-iroh-transport-foundation.md)). Повідомлень не зберігає, вмісту трафіку не бачить.

Працює на `opc3` у `/opt/docker/vida-relay` за Traefik. Файли тут — ті, з яких його зібрано.

## Рішення власника

2027-01-01: ретранслятор будується на [biroh](https://github.com/pomazanbohdan/biroh) (`vida/windows`, коміт `089e114`) і bquic (`4e9261f`), з готовим OpenSSL у складі bquic. Обидві бібліотеки ще без стабільного випуску й без незалежної перевірки безпеки. Застосунок VIDA це рішення не охоплює: biroh до нього не під’єднано.

## Налаштування для клієнта

| Поле `iroh.Relay` | Значення |
|---|---|
| `url` | `https://relay.pomazan.xyz` |
| `token` | значення `VIDA_TOKEN` з `.env` на сервері |
| `reflector_port` | `7842` |

Кореневі сертифікати: `iroh.MOZILLA_ROOTS` (`Config.roots`), бо на Android системні не знаходяться.

## Що на сервері

- TLS знімає й поновлює Traefik (`certresolver: http`); у контейнері `socat` передає трафік на `127.0.0.1:3000`, бо без сертифіката ретранслятор слухає лише свою машину.
- Вхід тільки з токеном, до 2 МіБ/с на клієнта.
- `7842/udp` опубліковано повз Traefik; його треба дозволити в Security List консолі Oracle.
- DNS у Cloudflare: A `relay` → `138.2.183.46`, без проксі.

## Образ і запуск

GitHub Actions ([relay.yml](../../.github/workflows/relay.yml)) збирає образи для `amd64` і `arm64` під одним тегом (Docker сам бере потрібний), перевіряє `/ping` і з `main` публікує `ghcr.io/pomazanbohdan/vida-relay` з тегами `latest` та SHA коміту.

```sh
scp compose.yaml opc@opc3:/opt/docker/vida-relay/
ssh opc@opc3
cd /opt/docker/vida-relay
test -f .env || (umask 077; echo "VIDA_TOKEN=$(openssl rand -hex 32)" > .env)
docker compose pull && docker compose up -d
curl -s -o /dev/null -w '%{http_code}\n' https://relay.pomazan.xyz/ping   # 200
```

Зібрати на місці замість завантаження: скопіюйте також `Dockerfile`, `.dockerignore` і `src`, далі `docker compose up -d --build`. Якщо пакет у GHCR приватний, спершу `docker login ghcr.io`.

`.env` у репозиторій не кладеться.

## Перевірено 2027-01-01

- Сертифікат дійсний, `/ping` — 200, без токена вхід відхилено.
- Windows ↔ Windows і телефон Android (мобільна мережа, без Tailscale) ↔ Windows: 60 із 60 рядків, з увімкненням і вимкненням Wi-Fi, переважно прямим шляхом.

## Не перевірено й відомі обмеження

- Доступність `7842/udp` ззовні.
- Навантаження та багато клієнтів одночасно.
- Токен, вшитий у застосунок, можна витягти: це лише перший бар’єр.
- `Dockerfile` бере кінчик гілки `vida/windows` і зупиняється, якщо там уже інший коміт. Архів Blood і пакети Debian не закріплені контрольними сумами.
