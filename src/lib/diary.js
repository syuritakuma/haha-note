/* 日々の記録（体調・お薬・血圧・体重・メモ）の計算です。記録は1日に1件で、日付で探します。 */
import { lastDayOfMonth } from "./date.js";
import { upsertItem } from "./storage.js";

// 毎日チェックするお薬です。今の処方（朝食後の飲み薬、寝る前の飲み薬、1日2回の目薬）に合わせています。
export const MED_CHECKS = [
  { key: "medMorning", label: "朝のお薬" },
  { key: "medNight", label: "寝る前のお薬" },
  { key: "eyeAm", label: "目薬（朝）" },
  { key: "eyePm", label: "目薬（夜）" },
];

export const CONDITIONS = ["良い", "ふつう", "悪い"];

export const diaryOn = (data, date) => data.diary.find((d) => d.date === date) || null;

/* その日の記録の一部を書きかえます。まだ記録が無い日なら、新しく作ります。 */
export function updateDiary(data, date, changes) {
  const current = diaryOn(data, date);
  return upsertItem(data, "diary", current ? { ...current, ...changes } : { date, ...changes });
}

export const medDone = (rec) => (rec ? MED_CHECKS.filter((c) => rec[c.key]).length : 0);

// 何か1つでも書いてあれば「記録した日」として数えます
export const hasContent = (rec) =>
  !!rec && (medDone(rec) > 0 || !!rec.condition || rec.bpHigh > 0 || rec.weight > 0 || String(rec.memo || "").trim() !== "");

/* 1か月分のまとめです。今日より先の日は数えません。 */
export function monthStats(data, year, month, today) {
  const prefix = `${year}-${String(month).padStart(2, "0")}-`;
  const recs = data.diary.filter((d) => d.date && d.date.startsWith(prefix) && d.date <= today);
  const days = Math.min(
    lastDayOfMonth(year, month),
    today.startsWith(prefix) ? Number(today.slice(8)) : today < prefix ? 0 : lastDayOfMonth(year, month),
  );
  const bp = recs.filter((r) => r.bpHigh > 0 && r.bpLow > 0);
  const avg = (list, key) => (list.length ? Math.round(list.reduce((s, r) => s + Number(r[key]), 0) / list.length) : null);
  return {
    days,
    recorded: recs.filter(hasContent).length,
    allMeds: recs.filter((r) => medDone(r) === MED_CHECKS.length).length,
    bpCount: bp.length,
    bpHigh: avg(bp, "bpHigh"),
    bpLow: avg(bp, "bpLow"),
  };
}
