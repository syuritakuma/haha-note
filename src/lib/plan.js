/* 予定の計算です。年間の予定・定期預金の満期・通院・お薬・やることを、日付の並んだ一覧にまとめます。 */
import { addDays, dayKey, daysBetween, lastDayOfMonth, parseDay } from "./date.js";

/* 「2,4,6」のような月の書き方を、[2, 4, 6] にします。1〜12以外は捨てます。 */
export const parseMonths = (text) =>
  [...new Set(String(text || "")
    .split(/[,、，\s]+/)
    .map((s) => Number(s.replace(/[^\d]/g, "")))
    .filter((m) => Number.isInteger(m) && m >= 1 && m <= 12))].sort((a, b) => a - b);

/* その年・その月で、予定が来る日付（日付キー）を返します。
   「末」は月末、31日のように月に無い日は月末にそろえます。 */
export const occurrenceDate = (item, year, month) => {
  const last = lastDayOfMonth(year, month);
  const raw = String(item.day || "").trim();
  const day = raw === "末" || raw === "月末" ? last : Math.min(Number(raw.replace(/[^\d]/g, "")) || 1, last);
  return dayKey(new Date(year, month - 1, day));
};

// その年に来る、年間の予定の一覧です（日付順）
export const annualInYear = (annual, year) =>
  annual
    .flatMap((item) => parseMonths(item.months).map((m) => ({ item, date: occurrenceDate(item, year, m) })))
    .sort((a, b) => a.date.localeCompare(b.date));

export const doneKey = (itemId, date) => `${itemId}@${date}`;

/* お薬がなくなる日の目安です。処方日を1日目として数えます（60日分なら59日後が最後の日）。
   処方日か日数が無いときは null です。 */
export const medRunOut = (med) => {
  if (!med.prescribedOn || !(Number(med.days) > 0) || !parseDay(med.prescribedOn)) return null;
  return addDays(med.prescribedOn, Number(med.days) - 1);
};

// 次の通院の予定（今日以降で一番近いもの）です
export const nextVisit = (visits, today) =>
  visits
    .filter((v) => v.status === "予定" && v.date && v.date >= today)
    .sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")))[0] || null;

/* ホーム画面に出す「これからの予定」です。
   今日から days 日先までのものと、期限を過ぎてまだ済んでいないもの（過去 lookback 日まで）を並べます。
   kind は表示の色分けに使います。 */
export function upcoming(data, today, { days = 60, lookback = 30 } = {}) {
  const end = addDays(today, days);
  const start = addDays(today, -lookback);
  const items = [];
  const inRange = (d) => d && d >= start && d <= end;

  // 年間の予定（今年と来年の分から、範囲に入るものを拾います）
  const year = parseDay(today).getFullYear();
  for (const y of [year - 1, year, year + 1]) {
    for (const { item, date } of annualInYear(data.annual, y)) {
      if (!inRange(date)) continue;
      const done = !!data.doneAnnual[doneKey(item.id, date)];
      // 過ぎた予定は、済んでいないものだけ残します
      if (date < today && done) continue;
      items.push({ key: doneKey(item.id, date), date, kind: "annual", category: item.category, title: item.title, note: item.note, done, ref: item });
    }
  }

  for (const dep of data.deposits) {
    if (dep.maturity && dep.maturity >= today && dep.maturity <= end) {
      items.push({ key: `dep-${dep.id}`, date: dep.maturity, kind: "deposit", title: `定期預金の満期（${yen(dep.amount)}）`, note: dep.autoRenew ? "自動継続の予定です。" : "", ref: dep });
    }
  }

  for (const v of data.visits) {
    if (v.status === "予定" && v.date && v.date >= today && v.date <= end) {
      const h = data.hospitals.find((x) => x.id === v.hospitalId);
      items.push({ key: `vis-${v.id}`, date: v.date, kind: "visit", title: `通院：${h ? h.name : "病院未選択"}${v.time ? " " + v.time : ""}`, note: v.title, ref: v });
    }
  }

  for (const m of data.meds) {
    if (m.status === "終了") continue;
    const out = medRunOut(m);
    if (out && out >= start && out <= addDays(today, 30)) {
      items.push({ key: `med-${m.id}`, date: out, kind: "med", title: `お薬がなくなる目安：${m.name}`, note: m.purpose, ref: m });
    }
  }

  for (const t of data.todos) {
    if (!t.done && t.due && t.due <= end) {
      items.push({ key: `todo-${t.id}`, date: t.due, kind: "todo", title: t.title, note: t.note, ref: t });
    }
  }

  return items.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

export const isOverdue = (item, today) => item.date < today && !item.done;

export const daysUntil = (today, date) => daysBetween(today, date);

export const yen = (n) => (Number.isFinite(Number(n)) && n !== "" && n !== null ? `${Number(n).toLocaleString("ja-JP")}円` : "—");

// 今日の日付キー（テストで日付を差し替えられるよう、引数で受け取れるようにしています）
export const todayKey = (now = new Date()) => dayKey(now);

/* start〜end（日付キー、両端を含む）に来る予定を、日付ごとにまとめた Map で返します。
   カレンダーの印と、日ごとの画面で使います。過ぎた予定や済んだ予定も含めます。 */
export function eventsInRange(data, start, end) {
  const map = new Map();
  const put = (date, ev) => {
    if (!date || date < start || date > end) return;
    if (!map.has(date)) map.set(date, []);
    map.get(date).push(ev);
  };
  const y1 = parseDay(start).getFullYear();
  const y2 = parseDay(end).getFullYear();
  for (let y = y1; y <= y2; y++) {
    for (const { item, date } of annualInYear(data.annual, y)) {
      const key = doneKey(item.id, date);
      put(date, { key, kind: "annual", category: item.category, title: item.title, done: !!data.doneAnnual[key], collection: "annual", ref: item });
    }
  }
  for (const d of data.deposits) put(d.maturity, { key: `dep-${d.id}`, kind: "deposit", title: `定期預金の満期（${yen(d.amount)}）`, collection: "deposits", ref: d });
  for (const v of data.visits) {
    const h = data.hospitals.find((x) => x.id === v.hospitalId);
    const label = v.status === "予定" ? "通院の予定" : "通院";
    put(v.date, { key: `vis-${v.id}`, kind: "visit", title: `${label}：${h ? h.name : "病院未選択"}${v.time ? " " + v.time : ""}`, collection: "visits", ref: v });
  }
  for (const m of data.meds) {
    if (m.status === "終了") continue;
    put(medRunOut(m), { key: `med-${m.id}`, kind: "med", title: `お薬がなくなる目安：${m.name}`, collection: "meds", ref: m });
  }
  for (const t of data.todos) put(t.due, { key: `todo-${t.id}`, kind: "todo", title: t.title, done: !!t.done, collection: "todos", ref: t });
  return map;
}
