/* 日付まわりの小さな道具です。画面からは独立しているので、テストもしやすくなっています。
   日付は "2026-11-19" のような文字列（以下「日付キー」）でやり取りします。 */

export const WEEK_DAYS = ["日", "月", "火", "水", "木", "金", "土"];

const pad = (n) => String(n).padStart(2, "0");

export const dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};

// "2026-11-19" を、その日の午前0時の Date にします（時差でずれないよう、年月日から作ります）
export const parseDay = (key) => {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (key, n) => {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};

// a から b まで何日あるか（b が後なら正の数）
export const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);

// カレンダーは月曜始まりです。曜日の並びと、月の1日の前に空けるマスの数を返します。
export const WEEK_DAYS_MON = ["月", "火", "水", "木", "金", "土", "日"];
export const leadingBlanksMon = (firstOfMonth) => (new Date(firstOfMonth).getDay() + 6) % 7;

export const lastDayOfMonth = (year, month) => new Date(year, month, 0).getDate();

// 「11月19日（木）」の形にします。年が今年と違うときは年も付けます。
export const formatDay = (key, todayKey) => {
  const d = parseDay(key);
  if (!d) return "";
  const md = `${d.getMonth() + 1}月${d.getDate()}日（${WEEK_DAYS[d.getDay()]}）`;
  if (todayKey && parseDay(todayKey).getFullYear() === d.getFullYear()) return md;
  return `${d.getFullYear()}年${md}`;
};

// 「あと3日」「今日」「5日前」のような、今日からの距離の言い方です
export const relativeLabel = (key, todayKey) => {
  const n = daysBetween(todayKey, key);
  if (n === 0) return "今日";
  if (n === 1) return "明日";
  if (n > 0) return `あと${n}日`;
  return `${-n}日過ぎ`;
};
