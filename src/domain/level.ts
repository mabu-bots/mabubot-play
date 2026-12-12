export const XP_PER_MESSAGE_MIN = 15;
export const XP_PER_MESSAGE_MAX = 25;
export const XP_COOLDOWN_MS = 60_000;

// 報酬ロールを登録時点で弾くべき理由、なければ null。
// "not-editable": Bot 自身が付与できないロール（Bot の最上位ロール
// 以下にない、または連携管理ロール）で、受け付けてもレベルアップ時に
// 黙って失敗するだけになる。
// "above-executor": 実行者がそのロールを上回っていない。登録を許すと
// 「自分より上のロールを登録して、レベルを上げて自分で受け取る」
// 権限昇格の経路になる。サーバーオーナーは全ロールを上回る。
// 実行者の位置が不明な場合は安全側（拒否）に倒す
export type RewardRoleRejection = "not-editable" | "above-executor";

export function rewardRoleRejection(
  role: { editable: boolean; position: number },
  executorHighestPosition: number | null,
  isGuildOwner: boolean,
): RewardRoleRejection | null {
  if (!role.editable) return "not-editable";
  if (isGuildOwner) return null;
  if (
    executorHighestPosition === null ||
    role.position >= executorHighestPosition
  ) {
    return "above-executor";
  }
  return null;
}
