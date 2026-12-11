/* 各画面で使い回す、小さな部品です */
import { IcBox, IcCheckBox, IcPlus, IcRight } from "../icons.jsx";
import { useReadOnly } from "../readonly.js";
import { CARD, KIND_LABEL, KIND_STYLE } from "../ui.js";

// 見出しと「追加」ボタンの付いたまとまりです
export function Section({ title, count, onAdd, children, note }) {
  const readOnly = useReadOnly();
  return (
    <section className="mb-7">
      <div className="flex items-end justify-between mb-2.5 px-1">
        <h2 className="text-base font-extrabold text-gray-800">
          {title}
          {count !== undefined && <span className="ml-1.5 text-xs font-bold text-gray-400">{count}件</span>}
        </h2>
        {onAdd && !readOnly && (
          <button onClick={onAdd} className="flex items-center gap-1 text-sm font-bold text-teal-700 px-2 py-1 rounded-xl active:bg-teal-50">
            <IcPlus size={16} /> 追加
          </button>
        )}
      </div>
      {note && <p className="text-xs text-gray-500 leading-relaxed mb-2.5 px-1">{note}</p>}
      <div className={CARD + " divide-y divide-gray-100 overflow-hidden"}>{children}</div>
    </section>
  );
}

// 押すと編集画面が開く1行です
export function Row({ title, sub, right, rightSub, onClick, tone }) {
  return (
    <button onClick={onClick} className="w-full text-left px-4 py-3.5 flex items-center gap-3 active:bg-gray-50">
      <div className="flex-1 min-w-0">
        <p className={"font-bold leading-snug " + (tone === "muted" ? "text-gray-400" : "text-gray-900")}>{title}</p>
        {sub && <p className="text-xs text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{sub}</p>}
      </div>
      {(right || rightSub) && (
        <div className="text-right flex-shrink-0">
          {right && <p className={"font-extrabold text-sm " + (tone === "alert" ? "text-red-600" : "text-gray-900")}>{right}</p>}
          {rightSub && <p className="text-[11px] text-gray-400 mt-0.5">{rightSub}</p>}
        </div>
      )}
      <IcRight size={16} className="text-gray-300 flex-shrink-0" />
    </button>
  );
}

export function Empty({ children }) {
  return <p className="px-4 py-6 text-center text-sm text-gray-400">{children}</p>;
}

export function Badge({ kind, category }) {
  const key = kind === "annual" ? category || "手続き" : kind;
  return (
    <span className={"inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border " + (KIND_STYLE[key] || KIND_STYLE.手続き)}>
      {kind === "annual" ? category || "予定" : KIND_LABEL[kind]}
    </span>
  );
}

// 済み／まだを切り替える四角です
export function CheckButton({ checked, onClick, label }) {
  const readOnly = useReadOnly();
  return (
    <button
      onClick={onClick}
      disabled={readOnly}
      aria-pressed={checked}
      aria-label={label}
      className={"p-1.5 -m-1.5 rounded-xl flex-shrink-0 " + (checked ? "text-teal-600" : readOnly ? "text-gray-300" : "text-gray-300 active:text-gray-500")}
    >
      {checked ? <IcCheckBox size={26} /> : <IcBox size={26} />}
    </button>
  );
}

export function Stat({ label, value, sub, tone }) {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-3.5">
      <p className="text-[11px] font-bold text-gray-400">{label}</p>
      <p className={"text-lg font-extrabold mt-0.5 " + (tone === "alert" ? "text-red-600" : "text-gray-900")}>{value}</p>
      {sub && <p className="text-[11px] text-gray-400 mt-0.5 leading-snug">{sub}</p>}
    </div>
  );
}
