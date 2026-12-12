/* 入力した内容を Google カレンダーに追加するための、リンクを作ります。
   Google カレンダーには、予定の題名や日時をアドレスに入れて開くと、
   その内容が入った「予定の作成画面」を出す仕組みがあります。
   アプリからはこの画面を開くだけで、保存は Google カレンダーの側で行います。 */
import { addDays, parseDay } from "./date.js";
import { medRunOut, occurrenceDate, parseMonths } from "./plan.js";

const BASE = "https://calendar.google.com/calendar/render?action=TEMPLATE";
// 題名の頭に付けます。カレンダーで母の予定と見分けるためです
const PREFIX = "母：";
// 説明の最後に付ける目印です。カレンダーからアプリへ取り込むとき、この目印がある予定は取り込みません
export const MARK = "（母のノートから追加）";

const compact = (key) => key.replace(/-/g, "");
const allDay = (key) => `${compact(key)}/${compact(addDays(key, 1))}`;

/* 「9:30」「9時30分」「９：３０」のような時刻を、[9, 30] にします。読めないときは null です。 */
export function parseTime(text) {
  const s = String(text || "")
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/：/g, ":");
  const m = s.match(/(\d{1,2})\s*(?::|時)\s*(\d{1,2})?/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] || 0);
  return h <= 23 && min <= 59 ? [h, min] : null;
}

// 時刻のある予定は1時間の枠にします
const timed = (key, [h, min]) => {
  const pad = (n) => String(n).padStart(2, "0");
  const end = h + 1;
  const endKey = end >= 24 ? addDays(key, 1) : key;
  return `${compact(key)}T${pad(h)}${pad(min)}00/${compact(endKey)}T${pad(end % 24)}${pad(min)}00`;
};

const lines = (...xs) => xs.filter((x) => x && String(x).trim() !== "").join("\n");
const yenText = (n) => (n === "" || n === null || n === undefined || !Number.isFinite(Number(n)) ? "" : `${Number(n).toLocaleString("ja-JP")}円`);

/* 年間の予定の、今日以降でいちばん近い日です */
export function nextAnnualDate(item, today) {
  const months = parseMonths(item.months);
  const year = Number(today.slice(0, 4));
  for (const y of [year, year + 1])
    for (const m of months) {
      const d = occurrenceDate(item, y, m);
      if (d >= today) return d;
    }
  return null;
}

/* 年間の予定の繰り返し（毎年◯月◯日）の書き方です。月末は -1 日と書きます */
function annualRule(item) {
  const months = parseMonths(item.months);
  const raw = String(item.day || "").trim();
  const day = raw === "末" || raw === "月末" ? -1 : Number(raw.replace(/[^\d]/g, ""));
  if (!months.length || !day) return null;
  return `RRULE:FREQ=YEARLY;BYMONTH=${months.join(",")};BYMONTHDAY=${day}`;
}

/* 予定の中身（題名・日時・場所・メモ）を決めます。日付が無いものは null です */
export function calendarEvent(collection, item, { hospitals = [], today }) {
  const hospital = hospitals.find((h) => h.id === item.hospitalId);
  switch (collection) {
    case "visits": {
      if (!parseDay(item.date)) return null;
      const t = parseTime(item.time);
      const where = hospital ? [hospital.name, hospital.dept].filter(Boolean).join(" ") : "";
      return {
        title: `${PREFIX}通院${where ? `（${where}）` : ""}${item.title ? ` ${item.title}` : ""}`,
        dates: t ? timed(item.date, t) : allDay(item.date),
        location: hospital ? hospital.address || hospital.name : "",
        details: lines(
          item.note,
          hospital && hospital.phone && `電話：${hospital.phone}`,
          hospital && hospital.patientNo && `診察券番号：${hospital.patientNo}`,
        ),
      };
    }
    case "todos":
      if (!parseDay(item.due)) return null;
      return { title: `${PREFIX}${item.title}`, dates: allDay(item.due), details: lines(item.note) };
    case "deposits":
      if (!parseDay(item.maturity)) return null;
      return {
        title: `${PREFIX}${item.kind || "定期預金"}の満期（${item.bank}）`,
        dates: allDay(item.maturity),
        details: lines(yenText(item.amount) && `金額：${yenText(item.amount)}`, item.autoRenew ? "自動継続になります。" : "", item.memo),
      };
    case "checkups":
      if (!parseDay(item.date)) return null;
      return { title: `${PREFIX}健診・検査${item.place ? `（${item.place}）` : ""}`, dates: allDay(item.date), details: lines(item.summary, item.detail) };
    case "meds": {
      const out = medRunOut(item);
      if (!out) return null;
      return {
        title: `${PREFIX}お薬がなくなる日（${item.name}）`,
        dates: allDay(out),
        location: hospital ? hospital.name : "",
        details: lines(item.howto && `飲み方：${item.howto}`, hospital && `処方：${hospital.name}`, "この日までに次のお薬をもらいます。"),
      };
    }
    case "annual": {
      const first = nextAnnualDate(item, today);
      const recur = annualRule(item);
      if (!first || !recur) return null;
      return { title: `${PREFIX}${item.title}`, dates: allDay(first), recur, details: lines(item.note) };
    }
    default:
      return null;
  }
}

/* Google カレンダーの作成画面を開くアドレスです。日付が無いときは null です */
export function calendarLink(collection, item, opts) {
  const ev = calendarEvent(collection, item, opts);
  if (!ev) return null;
  const q = new URLSearchParams({ text: ev.title, dates: ev.dates, ctz: "Asia/Tokyo" });
  // 定期の取り込みで、アプリにもう一度入らないように目印を付けます
  q.set("details", lines(ev.details, MARK));
  if (ev.location) q.set("location", ev.location);
  if (ev.recur) q.set("recur", ev.recur);
  return `${BASE}&${q.toString()}`;
}

/* Google カレンダーから取り込んだ予定かどうかです。
   取り込むときは id を cal_ で始めるか、メモに「Googleカレンダー」と書いています。 */
export const fromCalendar = (item) =>
  String(item.id || "").startsWith("cal_") || ["note", "memo", "detail"].some((k) => /Google\s*カレンダー/.test(String(item[k] || "")));

// この一覧の項目は、カレンダーに追加できるか（日付を持つ一覧か）
export const CALENDAR_COLLECTIONS = ["visits", "todos", "deposits", "checkups", "meds", "annual"];
