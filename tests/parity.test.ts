import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import { allCommands } from "../src/discord/commands.js";
import { PlayStore } from "../src/platform/store.js";

// Fixtures were extracted from the production copy (original/) before the
// redesign: command definitions via allCommands.map(c => c.toJSON()) and
// the CREATE TABLE/INDEX statements from the original store. They contain
// no secrets or real IDs.
const fixtureDir = join(process.cwd(), "tests", "fixtures");

function normalizeSql(sql: string): string[] {
  return sql
    .split(";")
    .map((s) =>
      s
        .replace(/IF NOT EXISTS/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .sort();
}

describe("parity with production", () => {
  it("slash command definitions are identical to production", () => {
    const expected = JSON.parse(
      readFileSync(join(fixtureDir, "commands.json"), "utf8"),
    );
    assert.deepEqual(
      JSON.parse(JSON.stringify(allCommands.map((c) => c.toJSON()))),
      expected,
    );
  });
  it("SQLite schema is identical to production (existing DB opens unconverted)", () => {
    const dir = mkdtempSync(join(tmpdir(), "parity-"));
    try {
      const store = new PlayStore(dir);
      store.close();
      const db = new DatabaseSync(join(dir, "mabubot-play.db"), {
        readOnly: true,
      });
      const rows = db
        .prepare(
          "SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'",
        )
        .all() as Array<{ sql: string }>;
      db.close();
      const expected = normalizeSql(
        readFileSync(join(fixtureDir, "schema.sql"), "utf8"),
      );
      assert.deepEqual(
        normalizeSql(rows.map((r) => r.sql).join(";")),
        expected,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it("XP/game constants match production", async () => {
    const { XP_PER_MESSAGE_MIN, XP_PER_MESSAGE_MAX, XP_COOLDOWN_MS } =
      await import("../src/domain/level.js");
    const g = await import("../src/domain/games.js");
    assert.deepEqual(
      [XP_PER_MESSAGE_MIN, XP_PER_MESSAGE_MAX, XP_COOLDOWN_MS],
      [15, 25, 60_000],
    );
    assert.equal(g.NUMBER_GAME_TTL_MS, 30 * 60_000);
    assert.equal(g.GAME_XP_COOLDOWN_KIND, "game_win_xp");
    assert.equal(g.NUMBER_GAME_XP_COOLDOWN_KIND, "number_game_xp");
  });
});
