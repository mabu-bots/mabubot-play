# mabubot-play

Discord bot for mini-games and an XP/level system. TypeScript + discord.js
v14, Node.js >= 22 (24 recommended), SQLite via the built-in `node:sqlite`
(no native dependencies). Standalone: it does not connect to any other bot
or service.

📜 Changelog: [CHANGELOG.md](CHANGELOG.md) · Parity checklist:
[docs/parity.md](docs/parity.md)

## ✨ Features

- **📊 Levels/XP**: messages award XP (15–25, 60s cooldown per guild+user);
  level-ups post a celebration and grant configured reward roles.
  Level `n` → `n+1` needs `5n² + 50n + 100` XP.
- **🎮 Mini-games**: janken / coin / slot / number guessing, with XP rewards
  (+10 janken/slot, +30 number game; each with a 10-minute XP cooldown).
  Number games live in memory (guild+channel+user), 10 attempts, 30-minute
  expiry.
- **🎮 Presence cycle**: Playing status alternating every minute between
  elapsed time and current JST time.
- Reward-role registration checks the role hierarchy (the bot must be able
  to grant it, and it must be below the executor's highest role) to prevent
  privilege escalation.

## ⌨️ Commands

`/level reward` requires Manage Guild; everything else is open to all.

| コマンド | 説明 | 備考 |
| --- | --- | --- |
| `/rank [user]` | 自分（または指定した人）のレベル・XP・次のレベルまでの進捗・順位を表示 | 公開表示 |
| `/leaderboard` | レベルランキング上位10人を表示 | 公開表示 |
| `/level reward add level:<レベル> role:<役職>` | レベル報酬ロールを追加（レベルは1〜100） | 管理者 |
| `/level reward list` | レベル報酬ロールの一覧 | 管理者 |
| `/level reward remove level:<レベル>` | レベル報酬ロールを削除 | 管理者 |
| `/game janken choice:<グー/チョキ/パー>` | じゃんけん（勝利で +10 XP） | 公開表示 |
| `/game coin` | コイントス | 公開表示 |
| `/game slot` | スロット（3つそろったら +10 XP） | 公開表示 |
| `/game number start` | 数当てゲームを開始（1〜100、10回まで） | 公開表示 |
| `/game number guess number:<数字>` | 数字を当てる（正解で +30 XP） | 公開表示 |
| `/ping` | 応答確認 | |
| `/help` | コマンド一覧を表示 | 公開表示 |

Command registration happens only via `npm run sync:commands` (overwrite
sync with verification); the bot never syncs on startup.
`npm run clear:commands` deletes all commands of the application
(global, plus guild-scoped ones when `DISCORD_GUILD_IDS` is set).

## 🚀 Quickstart

1. Create a Discord application + bot in the
   [Developer Portal](https://discord.com/developers/applications).
2. Enable the privileged intents you need (see below), invite the bot with
   View Channel / Send Messages / Embed Links / Manage Roles.
3. Configure and run:

```bash
cp .env.example .env   # set DISCORD_TOKEN / DISCORD_APPLICATION_ID
npm ci
npm run build
npm run sync:commands  # first run / after command changes
npm start
```

> [!NOTE]
> `.env` is not loaded automatically by the bot itself. Export the
> variables in your shell, use systemd `EnvironmentFile=`
> (see `deploy/mabubot-play.service`), or start via pm2
> (`pm2 start deploy/ecosystem.config.cjs`), which reads `.env` for you.
> Without a token the process exits immediately with a clear error and
> sends nothing.

Development: `npm run dev`, `npm run typecheck`, `npm test`,
`npm run check` (layer boundaries + public-readiness scan),
`npm run format:check`. `./build.sh` / `build.bat` run install →
typecheck → build → test in one go.

## ⚙️ Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DISCORD_TOKEN` | yes | Bot token |
| `DISCORD_APPLICATION_ID` | for sync/clear | Application ID |
| `ENABLE_PRIVILEGED_INTENTS` | for full function | `true` enables GuildMembers + MessageContent intents (also enable them in the Developer Portal). **Default off**: without it, message XP is not awarded. Alias: `PRIVILEGED_INTENTS_ENABLED` |
| `DATA_DIR` | no | SQLite directory. Default `./data` (`data/mabubot-play.db`) |
| `DB_BACKUP_RETENTION` | no | Startup DB backups kept under `data/backups/`. Default `10` |
| `LOG_LEVEL` | no | `debug`/`info`/`warn`/`error`. Default `info` |
| `EMBED_FOOTER` | no | Embed footer text. Default `✨ まぶさば` |
| `DISCORD_GUILD_IDS` / `DISCORD_GUILD_ID` | no | Guild IDs for `clear:commands` (comma-separated; old singular name still works) |

Unknown variables that look like ours (e.g. `DISCORD_TOKNE`) produce a
startup warning so typos are visible. Invalid values fail fast.

## 🔐 Intents & permissions

- Intents: Guilds, GuildMessages always; GuildMembers + MessageContent
  (both privileged) only with `ENABLE_PRIVILEGED_INTENTS=true`.
- Permissions: View Channel, Send Messages, Embed Links, Manage Roles
  (level-reward roles must be below the bot's highest role).

## 🔀 Migrating from the previous deployment

- The DB format is unchanged: point `DATA_DIR` at the existing `data/`
  directory (or copy `mabubot-play.db` plus `-wal`/`-shm` while stopped)
  and the bot opens it unconverted. Schema parity is covered by tests
  (`tests/parity.test.ts`).
- **Required new setting**: set `ENABLE_PRIVILEGED_INTENTS=true` to restore
  message XP and member fetching exactly as before.
- Do not run the old and new builds at the same time (double XP /
  double level-up notices). In-progress number games are in-memory and
  end on restart, as before.

## 🗂️ Structure

- `src/config/` env parsing/validation (only place reading `process.env`)
- `src/platform/` logger, SQLite store, DB backup, READY watchdog core
- `src/domain/` pure logic (XP math, games, level rules, presence, exec log)
- `src/discord/` discord.js adapters (commands, events, embeds, sync/clear)
- `src/index.ts` composition root only

Layer rules are enforced by `scripts/check-boundaries.mjs`;
`scripts/check-public.mjs` scans for secrets/personal data. Both run in CI.

## License

MIT — see [LICENSE](LICENSE). (`"private": true` in package.json is kept
until the owner decides on publishing.)
