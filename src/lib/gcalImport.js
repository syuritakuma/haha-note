/* Google カレンダーから、題名が「母：」で始まる予定を取り込みます。
   アプリは Google カレンダーを直接は読めないため、ユーザーの Google アカウントで動く
   Apps Script（apps-script/haha-note-calendar.gs）が予定を渡し、ここでアプリの記録に変えます。

   取り込みのきまり
   - 通院らしい予定（「通院」「受診」「診察」「検査」などの語があるか、登録した病院の名前があるもの）は「通院の記録」に入れます。
   - それ以外は「やること」に入れ、予定の日を期限にします。
   - アプリの「Googleカレンダーに追加」ボタンで作った予定（説明に目印があるもの）は、すでにアプリにあるので取り込みません。
   - 一度取り込んだ予定は id（cal_＋予定のID）で見分け、日時や題名がカレンダーで変わっていれば直します。
     メモ・済んだかどうか・支払った金額など、アプリで書き足したところは変えません。
   - カレンダーで消した予定も、アプリからは消しません。 */
import { parseDay } from "./date.js";
import { MARK } from "./gcal.js";

export const SOURCE = "（Googleカレンダー「Home」より）";
const PREFIX_RE = /^\s*母\s*[：:]\s*/;
const VISIT_RE = /通院|受診|診察|診療|再診|検査|リハビリ|処方/;
// 病院の名前から、よくある語を除いた呼び名を作ります（「よざクリニック」→「よざ」）
const COMMON = /(クリニック|病院|医院|診療所|歯科|眼科|脳外科|脳神経外科|整形外科|外科|内科|皮膚科|耳鼻科|耳鼻咽喉科|循環器科|科)/g;

export const isMotherEvent = (ev) => PREFIX_RE.test(String(ev && ev.title ? ev.title : ""));

const cleanText = (html) =>
  String(html || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const shortName = (h) =>
  String(h.name || "")
    .replace(COMMON, "")
    .trim();

export function findHospital(text, hospitals = []) {
  const t = String(text || "");
  return (
    hospitals.find((h) => h.name && t.includes(h.name)) ||
    hospitals.find((h) => {
      const short = shortName(h);
      return short.length >= 2 && t.includes(short);
    }) ||
    null
  );
}

const sameTitle = (a, b) => String(a || "").replace(/\s/g, "") === String(b || "").replace(/\s/g, "");

/* 1件の予定を、アプリの記録（どの一覧に入れるかと、その中身）に変えます。取り込まないものは null です */
export function eventToItem(ev, hospitals, today) {
  if (!isMotherEvent(ev)) return null;
  if (String(ev.description || "").includes(MARK)) return null;
  const date = String(ev.start || "").slice(0, 10);
  if (!parseDay(date) || !ev.id) return null;
  const rest = String(ev.title).replace(PREFIX_RE, "").trim();
  const id = `cal_${String(ev.id).replace(/@google\.com$/, "")}${ev.recurring ? `_${date.replace(/-/g, "")}` : ""}`;
  const desc = cleanText(ev.description);
  const note = [desc, SOURCE].filter(Boolean).join("\n");
  const hospital = findHospital(`${rest} ${ev.location || ""}`, hospitals);
  if (hospital || VISIT_RE.test(rest)) {
    const title = rest
      .replace(/^通院\s*[：:・、]?\s*/, "")
      .replace(hospital ? hospital.name : "\u0000", "")
      .replace(hospital && shortName(hospital).length >= 2 ? shortName(hospital) : "\u0000", "")
      .replace(/^[（(]\s*[)）]/, "")
      .replace(/^[\s・、]+|[\s・、]+$/g, "");
    return {
      collection: "visits",
      item: {
        id,
        date,
        time: ev.allDay ? "" : String(ev.start).slice(11, 16),
        hospitalId: hospital ? hospital.id : "",
        status: date < today ? "受診済み" : "予定",
        title: title || "通院",
        note,
      },
    };
  }
  return { collection: "todos", item: { id, title: rest || "予定", due: date, done: false, note } };
}

/* 予定の一覧をデータに取り込みます。新しいデータと、追加・更新した件数を返します */
export function mergeCalendar(data, events, today) {
  let next = data;
  const added = [];
  const updated = [];
  for (const ev of events || []) {
    const conv = eventToItem(ev, data.hospitals || [], today);
    if (!conv) continue;
    const { collection, item } = conv;
    const list = next[collection] || [];
    const existing = list.find((x) => x.id === item.id);
    if (existing) {
      const keys = collection === "visits" ? ["date", "time", "title", "hospitalId"] : ["due", "title"];
      const changes = {};
      for (const k of keys) if (item[k] && item[k] !== existing[k]) changes[k] = item[k];
      // 日にちが変わった予定は、まだ行っていなければ状態も合わせます
      if (collection === "visits" && changes.date && existing.status === "予定") changes.status = item.status;
      if (Object.keys(changes).length) {
        next = { ...next, [collection]: list.map((x) => (x.id === item.id ? { ...x, ...changes } : x)) };
        updated.push({ collection, item: { ...existing, ...changes } });
      }
      continue;
    }
    // id が違っても、同じ日に同じ内容のものがあれば足しません（定期の取り込みで入ったものなど）
    const dateKey = collection === "visits" ? "date" : "due";
    const dup = list.some(
      (x) =>
        x[dateKey] === item[dateKey] && (sameTitle(x.title, item.title) || (collection === "visits" && item.hospitalId && x.hospitalId === item.hospitalId)),
    );
    if (dup) continue;
    next = { ...next, [collection]: [...list, item] };
    added.push({ collection, item });
  }
  return { data: next, added, updated };
}

/* Apps Script のアドレスとして正しいかを確かめます */
export const isScriptUrl = (url) => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec(\?.*)?$/.test(String(url || "").trim());
