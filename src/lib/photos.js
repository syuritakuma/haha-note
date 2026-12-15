/* 写真の保存と、写真のファイルの書き出し・読み込みです。
   写真は大きいので、データ（localStorage）には入れず、端末の中の写真置き場（IndexedDB）に入れます。
   記録の側には、写真の id の一覧（photos: ["ph…", …]）だけを持たせます。

   ドライブには、データファイルとは別に「写真のファイル」（haha-note-photos-日付.json）として書き出します。
   データファイルを小さく保つためと、毎週の自動更新がデータファイルだけを書きかえられるようにするためです。 */
import { COLLECTION_KEYS } from "./schema.js";

export const PHOTOS_APP = "haha-note-photos";
const DB_NAME = "haha-note-photos";
const STORE = "photos";

/* データの中の記録が使っている写真の id を、重なりなく集めます */
export function referencedPhotoIds(data) {
  const ids = new Set();
  for (const key of COLLECTION_KEYS) for (const item of (data && data[key]) || []) for (const id of item.photos || []) if (id) ids.add(id);
  return [...ids];
}

// 書き出す写真のファイルです。{ id: 写真（data URL） } の形で入れます
export function photosFile(photos, todayKey, now = new Date()) {
  return {
    text: JSON.stringify({ app: PHOTOS_APP, exportedAt: now.toISOString(), photos }),
    fileName: `haha-note-photos-${todayKey}.json`,
  };
}

// 写真のファイルを読み取ります。形が違うときは null を返します
export function parsePhotosFile(text) {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || parsed.app !== PHOTOS_APP || !parsed.photos || typeof parsed.photos !== "object") return null;
    const out = {};
    for (const [id, url] of Object.entries(parsed.photos)) if (typeof url === "string" && url.startsWith("data:image/")) out[id] = url;
    return out;
  } catch {
    return null;
  }
}

export const newPhotoId = () => `ph${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/* ---- 端末の写真置き場（IndexedDB） ---- */
let dbPromise = null;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function run(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(STORE, mode);
    const result = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(result && "result" in result ? result.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const putPhotos = (map) => run("readwrite", (s) => Object.entries(map).forEach(([id, url]) => s.put(url, id)));

export async function getPhotos(ids) {
  const out = {};
  if (!ids || !ids.length) return out;
  try {
    const d = await db();
    await new Promise((resolve, reject) => {
      const tx = d.transaction(STORE, "readonly");
      const s = tx.objectStore(STORE);
      for (const id of ids) {
        const req = s.get(id);
        req.onsuccess = () => {
          if (req.result) out[id] = req.result;
        };
      }
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* 写真置き場が使えないときは、写真なしで表示します */
  }
  return out;
}

export const clearPhotos = () => run("readwrite", (s) => s.clear()).catch(() => {});

/* 写真を、文字が読める大きさ（長い辺 1600px）に縮めて JPEG にします。
   スマートフォンの写真はそのままだと大きすぎるためです。 */
export function shrinkImage(file, max = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("写真を読めませんでした"));
    };
    img.src = url;
  });
}

// 貼り付けた中身から、画像だけを取り出します
export function imagesFromClipboard(e) {
  const cd = e.clipboardData;
  if (!cd) return [];
  const files = [...(cd.files || [])].filter((f) => f.type.startsWith("image/"));
  if (files.length) return files;
  return [...(cd.items || [])]
    .filter((it) => it.kind === "file" && it.type.startsWith("image/"))
    .map((it) => it.getAsFile())
    .filter(Boolean);
}
