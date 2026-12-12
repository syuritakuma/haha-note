/* データの保存と読み込みです。
   このアプリには個人のデータを一切組み込んでいません。母のデータは、Googleドライブ「02_母」フォルダに
   置いたデータファイル（haha-note-data.json）を、最初に1回だけ読み込んで使います。
   読み込んだデータと、あとから入力した内容は、この端末のブラウザの中（localStorage）だけに保存し、
   どこにも送りません。 */
import { COLLECTION_KEYS } from "./schema.js";

export const DATA_KEY = "haha_note_data_v1";
export const APP_ID = "haha-note";

// 何も入っていないデータです（「空のまま始める」を選んだときと、読み込んだファイルに無い一覧を補うときに使います）
export const emptyData = () => ({
  version: 1,
  ...Object.fromEntries(COLLECTION_KEYS.map((k) => [k, []])),
  inheritance: { heirs: 1, insurance: 0, debts: 0, funeral: 0 },
  // 年間の予定の「済み」の印です。キーは「予定のid@日付」です。
  doneAnnual: {},
});

/* 足りない一覧や設定を空のもので補い、形をそろえます。
   古いファイルを読み込んだときや、あとから一覧を増やしたときのためです。 */
export function normalize(raw) {
  const base = emptyData();
  if (!raw || typeof raw !== "object") return base;
  const out = { ...base };
  for (const key of COLLECTION_KEYS) {
    out[key] = Array.isArray(raw[key]) ? raw[key].filter((x) => x && typeof x === "object" && x.id) : [];
  }
  out.inheritance = { ...base.inheritance, ...(raw.inheritance || {}) };
  out.doneAnnual = raw.doneAnnual && typeof raw.doneAnnual === "object" ? raw.doneAnnual : {};
  if (typeof raw.asOf === "string") out.asOf = raw.asOf;
  // 書き出した日時です。見るだけの端末で「いつのデータか」を表示するのに使います
  if (typeof raw.exportedAt === "string") out.exportedAt = raw.exportedAt;
  return out;
}

// 端末に保存したデータを読み出します。まだ一度も読み込んでいなければ null を返します。
export function loadData() {
  try {
    const text = localStorage.getItem(DATA_KEY);
    return text ? normalize(JSON.parse(text)) : null;
  } catch (e) {
    return null;
  }
}

export function saveData(data) {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}

export function clearData() {
  try {
    localStorage.removeItem(DATA_KEY);
  } catch (e) {
    // 消せなくても、画面のほうは空に戻します
  }
}

// 書き出すファイルです。ドライブに置くデータファイルと同じ形なので、そのまま読み込み直せます。
export function backupFile(data, todayKey, now = new Date()) {
  return {
    text: JSON.stringify({ app: APP_ID, ...data, exportedAt: now.toISOString() }, null, 2),
    fileName: `haha-note-data-${todayKey}.json`,
  };
}

// データファイルを読み取ります。形が違うときは null を返します。
export function parseBackup(text) {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || parsed.app !== APP_ID) return null;
    return normalize(parsed);
  } catch (e) {
    return null;
  }
}

/* 一覧（collection）の中の1件を、追加・更新・削除した新しいデータを返します。 */
export const newId = (prefix) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const upsertItem = (data, collection, item) => {
  const list = data[collection];
  const exists = item.id && list.some((x) => x.id === item.id);
  const next = exists ? list.map((x) => (x.id === item.id ? item : x)) : [...list, { ...item, id: item.id || newId(collection.slice(0, 3)) }];
  return { ...data, [collection]: next };
};

export const removeItem = (data, collection, id) => ({ ...data, [collection]: data[collection].filter((x) => x.id !== id) });

/* Googleカレンダー取り込み用の Apps Script のアドレスです。
   データファイルには入れず、この端末だけに覚えておきます（家族に渡るファイルに入れないためです）。 */
const GCAL_URL_KEY = "haha_note_gcal_url";
export function loadCalendarUrl() {
  try {
    return localStorage.getItem(GCAL_URL_KEY) || "";
  } catch {
    return "";
  }
}
export function saveCalendarUrl(url) {
  try {
    if (url) localStorage.setItem(GCAL_URL_KEY, url);
    else localStorage.removeItem(GCAL_URL_KEY);
  } catch {
    /* 保存できなくても、そのまま使えます */
  }
}
