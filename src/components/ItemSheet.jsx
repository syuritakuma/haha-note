import { useState } from "react";
import { IcCalendar, IcTrash } from "../icons.jsx";
import { CALENDAR_COLLECTIONS, calendarLink, fromCalendar } from "../lib/gcal.js";
import { COLLECTIONS } from "../lib/schema.js";
import { BTN_CANCEL, BTN_PRIMARY, INPUT_CLS, LABEL_CLS } from "../ui.js";
import { imagesFromClipboard, newPhotoId, putPhotos, shrinkImage } from "../lib/photos.js";
import Modal from "./Modal.jsx";
import PhotoField from "./PhotoField.jsx";

/* どの一覧でも使える、追加・編集の画面です。
   lib/schema.js に書いた項目の表を見て、入力欄を自動で並べます。
   item に id があれば編集、なければ新しい追加として扱います。 */
export default function ItemSheet({ collection, item, hospitals, today, onSave, onDelete, onClose }) {
  const def = COLLECTIONS[collection];
  const isNew = !item.id;
  // 保存先が渡されていないときは、見るだけの画面にします
  const viewOnly = !onSave;
  const [form, setForm] = useState(() => {
    const init = { ...item };
    for (const f of def.fields) if (init[f.key] === undefined || init[f.key] === null) init[f.key] = f.type === "bool" ? false : "";
    return init;
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const photoIds = Array.isArray(form.photos) ? form.photos : [];

  // 撮った写真・選んだ写真・貼り付けた写真を縮めて写真置き場に入れ、この記録に付けます
  const addPhotos = async (files) => {
    const images = files.filter((f) => !f.type || f.type.startsWith("image/"));
    if (!images.length) return;
    setBusy(true);
    setError("");
    try {
      const added = {};
      for (const f of images) added[newPhotoId()] = await shrinkImage(f);
      await putPhotos(added);
      setForm((cur) => ({ ...cur, photos: [...(Array.isArray(cur.photos) ? cur.photos : []), ...Object.keys(added)] }));
    } catch {
      setError("写真を取り込めませんでした。別の写真で試してください。");
    } finally {
      setBusy(false);
    }
  };
  const removePhoto = (id) => setForm((cur) => ({ ...cur, photos: (cur.photos || []).filter((x) => x !== id) }));

  // メモ欄などに写真を貼り付けたときは、文字の代わりに写真として付けます
  const onPaste = (e) => {
    if (viewOnly) return;
    const images = imagesFromClipboard(e);
    if (!images.length) return;
    e.preventDefault();
    addPhotos(images);
  };

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e) => {
    e.preventDefault();
    const missing = def.fields.find((f) => f.required && String(form[f.key] ?? "").trim() === "");
    if (missing) {
      setError(`「${missing.label}」を入力してください。`);
      return;
    }
    // 金額と数は数値にそろえます（空欄は空欄のまま残します）
    const out = { ...form };
    for (const f of def.fields) {
      if ((f.type === "yen" || f.type === "number") && out[f.key] !== "") {
        const n = Number(String(out[f.key]).replace(/[,，円\s]/g, ""));
        out[f.key] = Number.isFinite(n) ? n : "";
      }
    }
    onSave(out);
  };

  return (
    <Modal title={viewOnly ? def.title : `${def.title}を${isNew ? "追加" : "編集"}`} onClose={onClose}>
      <form onSubmit={submit} onPaste={onPaste} className="space-y-5">
        <fieldset disabled={viewOnly} className="space-y-5">
          {def.fields.map((f) => (
            <Field key={f.key} field={f} value={form[f.key]} onChange={(v) => set(f.key, v)} hospitals={hospitals} />
          ))}
        </fieldset>
        <PhotoField ids={photoIds} onAdd={viewOnly ? null : addPhotos} onRemove={viewOnly ? null : removePhoto} busy={busy} />
        {error && <p className="text-sm font-bold text-red-600">{error}</p>}
        {viewOnly ? (
          <button type="button" onClick={onClose} className={BTN_PRIMARY + " w-full"}>
            閉じる
          </button>
        ) : (
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className={BTN_CANCEL}>
              やめる
            </button>
            <button type="submit" disabled={busy} className={BTN_PRIMARY + " disabled:opacity-50"}>
              {isNew ? "追加する" : "保存する"}
            </button>
          </div>
        )}
        {CALENDAR_COLLECTIONS.includes(collection) && <CalendarButton collection={collection} form={form} hospitals={hospitals} today={today} />}
        {!isNew && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(item)}
            className="w-full mt-2 py-3.5 rounded-2xl border border-red-200 text-red-600 font-bold text-sm active:bg-red-50 flex items-center justify-center gap-2"
          >
            <IcTrash size={17} /> 削除する
          </button>
        )}
      </form>
    </Modal>
  );
}

/* 入力中の内容で、Google カレンダーの予定の作成画面を開くボタンです。
   カレンダーから取り込んだ予定は、二重に入らないようにボタンを出しません。 */
function CalendarButton({ collection, form, hospitals, today }) {
  if (fromCalendar(form)) {
    return (
      <p className="text-xs text-gray-400 text-center leading-relaxed">
        この予定は Google カレンダーから取り込んだものなので、すでにカレンダーに入っています。
      </p>
    );
  }
  const href = calendarLink(collection, form, { hospitals, today });
  if (!href) {
    return <p className="text-xs text-gray-400 text-center leading-relaxed">日付を入れると、Google カレンダーに追加できます。</p>;
  }
  return (
    <div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full py-3.5 rounded-2xl border border-blue-200 bg-blue-50 text-blue-700 font-bold text-sm active:bg-blue-100 flex items-center justify-center gap-2"
      >
        <IcCalendar size={17} /> Googleカレンダーに追加
      </a>
      <p className="text-xs text-gray-400 mt-1.5 leading-relaxed text-center">Google カレンダーの画面が開きます。そこで「保存」を押すと追加されます。</p>
    </div>
  );
}

function Field({ field, value, onChange, hospitals }) {
  const id = `f-${field.key}`;
  let input;
  if (field.type === "textarea") {
    input = <textarea id={id} rows={4} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT_CLS + " leading-relaxed"} />;
  } else if (field.type === "select") {
    input = (
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT_CLS}>
        <option value="">（選ばない）</option>
        {field.options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  } else if (field.type === "hospital") {
    input = (
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT_CLS}>
        <option value="">（選ばない）</option>
        {hospitals.map((h) => (
          <option key={h.id} value={h.id}>
            {h.name}
          </option>
        ))}
      </select>
    );
  } else if (field.type === "bool") {
    return (
      <label className="flex items-center gap-3 font-bold text-gray-700">
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} className="w-6 h-6 accent-teal-600" />
        {field.label}
      </label>
    );
  } else {
    const type = field.type === "date" ? "date" : "text";
    const mode = field.type === "yen" ? "numeric" : field.type === "number" ? "decimal" : undefined;
    input = <input id={id} type={type} inputMode={mode} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT_CLS} />;
  }
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLS}>
        {field.label}
        {field.required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {input}
      {field.hint && <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">{field.hint}</p>}
    </div>
  );
}
