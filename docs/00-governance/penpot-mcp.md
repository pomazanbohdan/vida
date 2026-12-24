# Penpot MCP — довідка для сесій

Основний шлях — **вбудований MCP вашого self-hosted Penpot** (`https://opc3.tailb86d.ts.net:8446`), ендпоїнт `/mcp/stream?userToken=<TOKEN>`. Перевірено: `initialize` + `tools/list` відповідають. Інструменти:

- `high_level_overview` — прочитати **першим** (instructed serverom)
- `execute_code` — виконання коду в контексті файла дизайну
- `penpot_api_info` — довідка Plugin API
- `export_shape` — експорт елементів (PNG тощо)

Токен — user token з налаштувань Penpot. У конфігах він передається через змінну оточення `PENPOT_USER_TOKEN` (у репо секрети не комітимо; правило з work.md).

## Конфігурація харнесів (URL один)

`https://opc3.tailb86d.ts.net:8446/mcp/stream?userToken=${PENPOT_USER_TOKEN}`

| Харнес | Де | Примітки |
|---|---|---|
| Claude Code та сумісні | `.mcp.json` у корені (type http) | `${VAR}` підставляє сам |
| Pi-Bolt | user-level `~/.pi/agent/mcp.json` (literal-токен) | Перевірено: Pi НЕ розгортає `${…}` в URL; проєктний `.pi/mcp.json` прибрано, токен лише у user-конфізі поза репо |
| Codex | `~/.codex/config.toml`: `[mcp_servers.penpot]`, `url = "…"` | user-level |
| T3 Code | через `t3_mcp_server_update` | user-level |
| Claude Desktop (stdio-only) | `bunx -y mcp-remote "https://opc3.tailb86d.ts.net:8446/mcp/stream?userToken=…"` | проксі до streamable HTTP |

Змінну `PENPOT_USER_TOKEN` додати в оточення shells/сервісів, які стартують харнеси (наприклад, у профілі оболонки або через launcher).

## Запасний шлях — локальний стек (якщо вбудований ендпоїнт зламається)

Зібрано bun-ем у `D:/project/penpot-mcp` (`@penpot/mcp` 2.15.4, поза репо). Node 26 без corepack — не використовувати `pnpm`/`corepack`, усе через bun.

```bash
cd /d/project/penpot-mcp/packages/server && node dist/index.js   # 4401 /mcp, WS 4402, REPL 4403
cd /d/project/penpot-mcp/packages/plugin && bunx vite build --watch --config vite.config.ts   # 4400
```

У Penpot: Plugins → load `http://localhost:4400/manifest.json` → «Connect to MCP server», не закривати UI плагіна; Chromium запитає дозвіл на локачну мережу (PNA) — дозволити. Перезбірка: `bun install` у корені, `bun run build` у `packages/common`, esbuild-команда `build:server` + `node scripts/copy-resources.js` у `packages/server`.

## Перевірка (F0-01)

Прочитати цільовий файл VIDA через `high_level_overview` → `execute_code`. Якщо MCP недоступний — блокер тільки для макетів; аналіз вимог/специфікацій продовжувати.
