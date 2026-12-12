import { randomInt } from "./xp.js";

export interface NumberGame {
  answer: number;
  attempts: number;
  maxAttempts: number;
  startedAtMs: number;
}

export const NUMBER_GAME_TTL_MS = 30 * 60_000;

export function numberGameExpired(game: NumberGame, now = Date.now()): boolean {
  return now - game.startedAtMs > NUMBER_GAME_TTL_MS;
}

// ⏳ 数当て勝利の +30 XP には専用のクールダウンがある: ヒント付きの
// 二分探索なら数回で勝てるため、無いと報酬を連続で稼げてしまう。
// プレイ（と勝利）自体はブロックせず、XP 付与だけを止める。
// クールダウンはストアに保存し（下の kind）、メッセージ XP の
// クールダウンとは分ける。範囲は XP と同じギルド＋ユーザー単位
// （チャンネルを変えてもリセットされない）
export const NUMBER_GAME_XP_COOLDOWN_MS = 10 * 60_000;
export const NUMBER_GAME_XP_COOLDOWN_KIND = "number_game_xp";

// ⏳ 数当て XP を再び付与できるまでの残りミリ秒（今すぐ付与できる場合は 0）
export function numberGameXpCooldownRemainingMs(
  lastAwardedAtMs: number | null,
  now = Date.now(),
): number {
  if (lastAwardedAtMs === null) return 0;
  const remaining = NUMBER_GAME_XP_COOLDOWN_MS - (now - lastAwardedAtMs);
  return remaining > 0 ? remaining : 0;
}

// ⏳ じゃんけん／スロット勝利の +10 XP は1つのクールダウンを共有する
// （数当て XP と同じ設計: ストア保存、ギルド＋ユーザー単位、プレイ
// 自体はブロックしない）。無いと +10 をコマンド連打で稼げてしまう
export const GAME_XP_COOLDOWN_MS = 10 * 60_000;
export const GAME_XP_COOLDOWN_KIND = "game_win_xp";

// ⏳ ゲーム勝利 XP を再び付与できるまでの残りミリ秒（付与できる場合は 0）
export function gameXpCooldownRemainingMs(
  lastAwardedAtMs: number | null,
  now = Date.now(),
): number {
  if (lastAwardedAtMs === null) return 0;
  const remaining = GAME_XP_COOLDOWN_MS - (now - lastAwardedAtMs);
  return remaining > 0 ? remaining : 0;
}

export function numberGameKey(
  guildId: string,
  channelId: string,
  userId: string,
): string {
  return `${guildId}:${channelId}:${userId}`;
}

export const JANKEN = {
  goo: { label: "グー", emoji: "✊" },
  choki: { label: "チョキ", emoji: "✌️" },
  paa: { label: "パー", emoji: "🖐️" },
} as const;

export type JankenChoice = keyof typeof JANKEN;

export function jankenWinner(
  user: JankenChoice,
  bot: JankenChoice,
): "win" | "lose" | "draw" {
  if (user === bot) return "draw";
  if (
    (user === "goo" && bot === "choki") ||
    (user === "choki" && bot === "paa") ||
    (user === "paa" && bot === "goo")
  ) {
    return "win";
  }
  return "lose";
}

// ------------------------------------------
// 🎰 スロット
// ------------------------------------------
export const SLOT_SYMBOLS = ["🍒", "🍋", "🍇", "⭐", "🔔", "💎"];

export function slotResult(): {
  symbols: [string, string, string];
  win: boolean;
  jackpot: boolean;
} {
  const pick = (): string =>
    SLOT_SYMBOLS[randomInt(0, SLOT_SYMBOLS.length - 1)]!;
  const symbols: [string, string, string] = [pick(), pick(), pick()];
  const win = symbols[0] === symbols[1] && symbols[1] === symbols[2];
  return { symbols, win, jackpot: win && symbols[0] === "💎" };
}
