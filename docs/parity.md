# Parity checklist — mabubot-play

Production copy (`original/`) vs this redesign. Machine-checked items run
in `npm test` (`tests/parity.test.ts`); fixtures under `tests/fixtures/`
were extracted from the production copy before the redesign and contain
no secrets or real IDs.

## Machine-checked

- [x] Slash commands: 6 top-level (`rank`, `leaderboard`, `level`,
  `game`, `ping`, `help`), all subcommands/groups/options/choices/
  descriptions/default permissions identical
  (`tests/fixtures/commands.json`, deep-equal vs `allCommands.toJSON()`).
- [x] SQLite schema identical (`xp_users`, `level_rewards`, `cooldowns`,
  `idx_xp_guild_xp`; `tests/fixtures/schema.sql` vs a freshly created DB).
  Existing production DB (`data/mabubot-play.db`) opens unconverted.
- [x] Constants: message XP 15–25 / 60s cooldown, number-game TTL 30min,
  cooldown kinds `game_win_xp` / `number_game_xp`.
- [x] Ported production tests: XP math, games, store, reward-role
  hierarchy, backup, presence cycle, READY watchdog, exec-log format.

## Manually verified (code carried over, strings unchanged)

- [x] Japanese user-facing strings: help text, rank/leaderboard, game
  replies, level-up celebration, error embeds — handler bodies moved
  unchanged into `src/discord/`; only imports/log prefixes changed.
- [x] Automatic features: message XP (GuildText only, bots ignored),
  level-up reward roles (only actually-granted roles are announced),
  presence cycle (1min, JST), READY watchdog (120s), startup DB backup
  with retention, command exec log one-line format.
- [x] Scheduled jobs: presence cycle timer, watchdog interval (both now
  stopped on SIGINT/SIGTERM; client destroyed, store closed).
- [x] Env compatibility: `DISCORD_TOKEN`, `DISCORD_APPLICATION_ID`,
  `DATA_DIR`, `DB_BACKUP_RETENTION`, `DISCORD_GUILD_ID(S)` unchanged.

## Intentional changes (safety/public-readiness)

- Privileged intents are opt-in: `ENABLE_PRIVILEGED_INTENTS=true` is
  required to restore message XP/member fetching (startup warning when
  off). No other behaviour change.
- `EMBED_FOOTER` / `LOG_LEVEL` added; defaults preserve production.
- Invalid `DB_BACKUP_RETENTION` now fails fast (previously `NaN`).
- Personal infrastructure references removed from docs/comments; no
  guild/channel/role IDs were hardcoded in production code.
