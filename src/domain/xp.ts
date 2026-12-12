// Pure XP/level math (no Discord imports).
// 📐 xpForLevel(n): レベル n から n+1 へ上がるのに必要な XP
export function xpForLevel(n: number): number {
  return 5 * n * n + 50 * n + 100;
}

// 📐 レベル 0 から `level` に到達するまでの累計 XP
// sum_{i=0}^{level-1} (5i^2 + 50i + 100) の閉形式で O(1) にする
export function totalXpForLevel(level: number): number {
  if (level <= 0) return 0;
  return (
    (5 * (level - 1) * level * (2 * level - 1)) / 6 +
    25 * (level - 1) * level +
    100 * level
  );
}

export interface LevelInfo {
  level: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
}

// 📐 累計 XP から現在のレベルとレベル内の進捗を求める
export function levelFromTotalXp(totalXp: number): LevelInfo {
  let level = 0;
  let remaining = Math.max(0, totalXp);
  for (;;) {
    const needed = xpForLevel(level);
    if (remaining < needed) {
      return { level, xpIntoLevel: remaining, xpNeededForNext: needed };
    }
    remaining -= needed;
    level++;
  }
}

// ------------------------------------------
// 🎲 汎用ユーティリティ
// ------------------------------------------
// 🎲 min〜max（両端含む）の一様な整数乱数
export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function progressBar(into: number, needed: number, width = 10): string {
  const filled = Math.round((into / needed) * width);
  return (
    "▰".repeat(Math.max(0, Math.min(width, filled))) +
    "▱".repeat(Math.max(0, width - Math.min(width, filled)))
  );
}
