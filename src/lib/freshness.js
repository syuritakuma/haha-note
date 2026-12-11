/* 見るだけの端末で「いつ書き出したデータを表示しているか」を文章にします */
import { dayKey, daysBetween } from "./date.js";

// 例：「12月11日（3日前）」。書き出した日時が分からないときは null を返します
export function exportedLabel(exportedAt, todayKey) {
  if (!exportedAt) return null;
  const d = new Date(exportedAt);
  if (isNaN(d)) return null;
  const n = daysBetween(dayKey(d), todayKey);
  const rel = n <= 0 ? "今日" : n === 1 ? "昨日" : `${n}日前`;
  return `${d.getMonth() + 1}月${d.getDate()}日（${rel}）`;
}
