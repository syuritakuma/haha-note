import { IcBox, IcCheckBox } from "../icons.jsx";
import { formatDay } from "../lib/date.js";
import { CONDITIONS, MED_CHECKS, diaryOn } from "../lib/diary.js";
import { eventsInRange } from "../lib/plan.js";
import { useReadOnly } from "../readonly.js";
import { CARD } from "../ui.js";
import Modal from "./Modal.jsx";
import { Badge } from "./parts.jsx";

const CONDITION_ON = {
  良い: "bg-emerald-600 text-white border-emerald-600",
  ふつう: "bg-gray-600 text-white border-gray-600",
  悪い: "bg-red-600 text-white border-red-600",
};

/* 日ごとの画面です。その日の予定と、体調・お薬のチェックをその場で記録できます。
   血圧・体重・メモは「くわしく書く」から入力します。 */
export default function DaySheet({ data, date, today, onChange, onEdit, onAdd, onClose }) {
  const readOnly = useReadOnly();
  const rec = diaryOn(data, date) || {};
  const events = eventsInRange(data, date, date).get(date) || [];
  const extra = [rec.bpHigh > 0 && `血圧 ${rec.bpHigh}/${rec.bpLow || "—"}`, rec.weight > 0 && `体重 ${rec.weight}kg`].filter(Boolean).join("　");

  return (
    <Modal title={formatDay(date, today)} onClose={onClose}>
      <h3 className="text-sm font-extrabold text-gray-700 mb-2">体調</h3>
      <div className="grid grid-cols-3 gap-2 mb-6">
        {CONDITIONS.map((c) => (
          <button
            key={c}
            onClick={() => onChange({ condition: rec.condition === c ? "" : c })}
            disabled={readOnly}
            className={
              "py-3 rounded-2xl border font-bold " + (rec.condition === c ? CONDITION_ON[c] : "bg-white border-gray-200 text-gray-600 active:bg-gray-100")
            }
          >
            {c}
          </button>
        ))}
      </div>

      <h3 className="text-sm font-extrabold text-gray-700 mb-2">お薬</h3>
      <div className="grid grid-cols-2 gap-2 mb-6">
        {MED_CHECKS.map((c) => (
          <button
            key={c.key}
            onClick={() => onChange({ [c.key]: !rec[c.key] })}
            disabled={readOnly}
            aria-pressed={!!rec[c.key]}
            className={
              "flex items-center gap-2 px-3 py-3 rounded-2xl border font-bold text-sm " +
              (rec[c.key] ? "bg-teal-50 border-teal-400 text-teal-800" : "bg-white border-gray-200 text-gray-600 active:bg-gray-100")
            }
          >
            {rec[c.key] ? <IcCheckBox size={22} className="text-teal-600" /> : <IcBox size={22} className="text-gray-300" />}
            {c.label}
          </button>
        ))}
      </div>

      <h3 className="text-sm font-extrabold text-gray-700 mb-2">血圧・体重・メモ</h3>
      <button
        onClick={() => onEdit("diary", diaryOn(data, date) || { date })}
        disabled={readOnly && !(extra || rec.memo || (rec.photos || []).length)}
        className={CARD + " w-full text-left p-4 mb-6 active:bg-gray-50"}
      >
        {extra || rec.memo || (rec.photos || []).length ? (
          <>
            {extra && <p className="font-bold text-gray-900">{extra}</p>}
            {rec.memo && <p className="text-sm text-gray-600 mt-1 whitespace-pre-line leading-relaxed">{rec.memo}</p>}
            {(rec.photos || []).length > 0 && <p className="text-sm text-gray-600 mt-1">写真 {rec.photos.length}枚</p>}
            <p className="text-xs font-bold text-teal-700 mt-2">{readOnly ? "押してくわしく見る" : "押して直す"}</p>
          </>
        ) : (
          <p className={"text-sm font-bold " + (readOnly ? "text-gray-400" : "text-teal-700")}>
            {readOnly ? "記録はありません" : "＋ くわしく書く（血圧・体重・できごと）"}
          </p>
        )}
      </button>

      <h3 className="text-sm font-extrabold text-gray-700 mb-2">この日の予定</h3>
      <div className={CARD + " divide-y divide-gray-100 overflow-hidden mb-3"}>
        {events.length === 0 ? (
          <p className="px-4 py-5 text-center text-sm text-gray-400">予定はありません</p>
        ) : (
          events.map((e) => (
            <button key={e.key} onClick={() => onEdit(e.collection, e.ref)} className="w-full text-left px-4 py-3 active:bg-gray-50">
              <Badge kind={e.kind} category={e.category} />
              <p className={"font-bold mt-1 leading-snug " + (e.done ? "text-gray-400 line-through" : "text-gray-900")}>{e.title}</p>
            </button>
          ))
        )}
      </div>
      {!readOnly && (
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onAdd("visits", { date, status: date >= today ? "予定" : "受診済み" })}
            className="py-3 rounded-2xl border border-dashed border-sky-300 text-sky-700 font-bold text-sm active:bg-sky-50"
          >
            ＋ 通院
          </button>
          <button
            onClick={() => onAdd("todos", { due: date })}
            className="py-3 rounded-2xl border border-dashed border-teal-300 text-teal-700 font-bold text-sm active:bg-teal-50"
          >
            ＋ やること
          </button>
        </div>
      )}
    </Modal>
  );
}
