import { useState } from "react";
import { IcTrash } from "../icons.jsx";
import { COLLECTIONS } from "../lib/schema.js";
import { BTN_CANCEL, BTN_PRIMARY, INPUT_CLS, LABEL_CLS } from "../ui.js";
import Modal from "./Modal.jsx";

/* どの一覧でも使える、追加・編集の画面です。
   lib/schema.js に書いた項目の表を見て、入力欄を自動で並べます。
   item に id があれば編集、なければ新しい追加として扱います。 */
export default function ItemSheet({ collection, item, hospitals, onSave, onDelete, onClose }) {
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
      <form onSubmit={submit} className="space-y-5">
        <fieldset disabled={viewOnly} className="space-y-5">
          {def.fields.map((f) => (
            <Field key={f.key} field={f} value={form[f.key]} onChange={(v) => set(f.key, v)} hospitals={hospitals} />
          ))}
        </fieldset>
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
            <button type="submit" className={BTN_PRIMARY}>
              {isNew ? "追加する" : "保存する"}
            </button>
          </div>
        )}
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
