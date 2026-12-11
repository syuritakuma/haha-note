import { useState } from "react";
import { IcLeft, IcRight } from "../icons.jsx";
import { Badge, CheckButton, Section } from "../components/parts.jsx";
import { formatDay, parseDay } from "../lib/date.js";
import { annualInYear, doneKey, yen } from "../lib/plan.js";
import { useReadOnly } from "../readonly.js";
import { CARD } from "../ui.js";

/* 年間の予定：毎年くり返す予定を月ごとに並べ、年ごとに「済み」を付けられる画面です。
   その年の定期預金の満期と、期限のあるやることも一緒に並べます。 */
export default function YearScreen({ data, today, edit, add, toggleAnnual, toggleTodo }) {
  const readOnly = useReadOnly();
  const thisYear = parseDay(today).getFullYear();
  const [year, setYear] = useState(thisYear);

  const entries = [
    ...annualInYear(data.annual, year).map(({ item, date }) => ({
      key: doneKey(item.id, date),
      date,
      kind: "annual",
      category: item.category,
      title: item.title,
      note: item.note,
      done: !!data.doneAnnual[doneKey(item.id, date)],
      onToggle: () => toggleAnnual(doneKey(item.id, date)),
      onOpen: () => edit("annual", item),
    })),
    ...data.deposits
      .filter((d) => d.maturity && d.maturity.startsWith(String(year)))
      .map((d) => ({
        key: `dep-${d.id}`,
        date: d.maturity,
        kind: "deposit",
        title: `定期預金の満期（${yen(d.amount)}）`,
        note: d.autoRenew ? "自動継続の予定です。" : "",
        onOpen: () => edit("deposits", d),
      })),
    ...data.todos
      .filter((t) => t.due && t.due.startsWith(String(year)))
      .map((t) => ({
        key: `todo-${t.id}`,
        date: t.due,
        kind: "todo",
        title: t.title,
        note: t.note,
        done: !!t.done,
        onToggle: () => toggleTodo(t.id),
        onOpen: () => edit("todos", t),
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const months = Array.from({ length: 12 }, (_, i) => i + 1).map((m) => ({
    month: m,
    entries: entries.filter((e) => parseDay(e.date).getMonth() + 1 === m),
  }));
  const doneCount = entries.filter((e) => e.done).length;
  const checkable = entries.filter((e) => e.onToggle).length;
  const currentMonth = year === thisYear ? parseDay(today).getMonth() + 1 : 0;

  return (
    <div>
      <div className={CARD + " p-4 mb-5 flex items-center justify-between"}>
        <button onClick={() => setYear(year - 1)} className="p-2 rounded-xl text-gray-500 active:bg-gray-100" aria-label="前の年">
          <IcLeft size={22} />
        </button>
        <div className="text-center">
          <p className="text-xl font-extrabold text-gray-900">{year}年</p>
          <p className="text-xs text-gray-500 font-bold mt-0.5">
            済み {doneCount} / {checkable}件
          </p>
        </div>
        <button onClick={() => setYear(year + 1)} className="p-2 rounded-xl text-gray-500 active:bg-gray-100" aria-label="次の年">
          <IcRight size={22} />
        </button>
      </div>

      {months.map(({ month, entries: list }) => (
        <Section key={month} title={`${month}月${month === currentMonth ? "（今月）" : ""}`} count={list.length}>
          {list.length === 0 ? (
            <p className="px-4 py-3 text-xs text-gray-300">予定はありません</p>
          ) : (
            list.map((e) => (
              <div key={e.key} className={"flex items-start gap-3 px-4 py-3.5 " + (e.date < today && !e.done && e.onToggle ? "bg-red-50/40" : "")}>
                {e.onToggle ? <CheckButton checked={e.done} onClick={e.onToggle} label="済みにする" /> : <span className="w-[26px] flex-shrink-0" />}
                <button onClick={e.onOpen} className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge kind={e.kind} category={e.category} />
                    <span className="text-xs font-bold text-gray-500">{formatDay(e.date, `${year}-01-01`)}</span>
                  </div>
                  <p className={"font-bold leading-snug " + (e.done ? "text-gray-400 line-through" : "text-gray-900")}>{e.title}</p>
                  {e.note && <p className="text-xs text-gray-500 mt-1 leading-relaxed">{e.note}</p>}
                </button>
              </div>
            ))
          )}
        </Section>
      ))}

      {!readOnly && (
        <button
          onClick={() => add("annual", { category: "手続き" })}
          className="w-full py-3.5 rounded-2xl border border-dashed border-teal-300 text-teal-700 font-bold text-sm active:bg-teal-50"
        >
          ＋ 毎年の予定を追加する
        </button>
      )}
    </div>
  );
}
