import { IcAlert, IcHospital } from "../icons.jsx";
import { Badge, CheckButton, Empty, Section, Stat } from "../components/parts.jsx";
import { formatDay, relativeLabel } from "../lib/date.js";
import { assetSummary } from "../lib/money.js";
import { medRunOut, nextVisit, upcoming } from "../lib/plan.js";
import { MED_CHECKS, diaryOn, medDone } from "../lib/diary.js";
import { useReadOnly } from "../readonly.js";
import { CARD } from "../ui.js";

/* ホーム：近いうちにやることと、次の通院をまとめて見る画面です */
export default function HomeScreen({ data, today, edit, add, toggleAnnual, toggleTodo, goTab, openDay }) {
  const readOnly = useReadOnly();
  const items = upcoming(data, today);
  const overdue = items.filter((i) => i.date < today);
  const coming = items.filter((i) => i.date >= today);
  const visit = nextVisit(data.visits, today);
  const visitHospital = visit && data.hospitals.find((h) => h.id === visit.hospitalId);
  const summary = assetSummary(data);
  const openTodos = data.todos.filter((t) => !t.done);
  const noDueTodos = openTodos.filter((t) => !t.due);
  const todayRec = diaryOn(data, today);
  const shortMeds = data.meds.filter((m) => m.status !== "終了" && medRunOut(m) && medRunOut(m) <= today);

  const toggle = (item) => {
    if (item.kind === "annual") toggleAnnual(item.key);
    else if (item.kind === "todo") toggleTodo(item.ref.id);
  };
  const open = (item) => {
    const map = { annual: "annual", deposit: "deposits", visit: "visits", med: "meds", todo: "todos" };
    edit(map[item.kind], item.ref);
  };

  return (
    <div>
      <button
        onClick={() => (visit ? edit("visits", visit) : add("visits", { status: "予定" }))}
        className={CARD + " w-full text-left p-5 mb-4 flex items-center gap-4 active:bg-gray-50"}
      >
        <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
          <IcHospital size={26} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-gray-400">次の通院</p>
          {visit ? (
            <>
              <p className="text-lg font-extrabold text-gray-900 leading-snug">
                {formatDay(visit.date, today)} {visit.time}
              </p>
              <p className="text-sm text-gray-600 font-medium">{visitHospital ? visitHospital.name : "病院未選択"}</p>
            </>
          ) : (
            <p className="text-sm font-bold text-gray-500 mt-1">{readOnly ? "まだ登録されていません。" : "まだ登録されていません。押して登録します。"}</p>
          )}
        </div>
        {visit && <span className="text-sky-700 font-extrabold text-sm">{relativeLabel(visit.date, today)}</span>}
      </button>

      <button onClick={() => openDay(today)} className={CARD + " w-full text-left px-5 py-4 mb-4 flex items-center gap-3 active:bg-gray-50"}>
        <div className="flex-1">
          <p className="text-xs font-bold text-gray-400">今日の記録</p>
          <p className="font-extrabold text-gray-900 mt-0.5">
            {todayRec && todayRec.condition ? `体調：${todayRec.condition}` : "体調：まだ"}
            <span className="ml-3">
              お薬：{medDone(todayRec)}/{MED_CHECKS.length}
            </span>
          </p>
        </div>
        <span className="text-sm font-bold text-teal-700">{readOnly ? "見る" : "記録する"}</span>
      </button>

      <div className="grid grid-cols-3 gap-2.5 mb-6">
        <Stat label="預金（定期＋普通）" value={`${Math.round(summary.cash / 10000).toLocaleString()}万円`} />
        <Stat label="やること" value={`${openTodos.length}件`} />
        <Stat label="切れたお薬" value={`${shortMeds.length}件`} tone={shortMeds.length ? "alert" : undefined} />
      </div>

      {overdue.length > 0 && (
        <Section title="期限を過ぎてまだ済んでいないもの" count={overdue.length}>
          {overdue.map((item) => (
            <PlanRow key={item.key} item={item} today={today} onToggle={toggle} onOpen={open} alert />
          ))}
        </Section>
      )}

      <Section title="これから60日の予定" count={coming.length}>
        {coming.length === 0 ? (
          <Empty>60日以内の予定はありません。</Empty>
        ) : (
          coming.map((item) => <PlanRow key={item.key} item={item} today={today} onToggle={toggle} onOpen={open} />)
        )}
      </Section>

      <Section title="期限のないやること" count={noDueTodos.length} onAdd={() => add("todos", {})}>
        {noDueTodos.length === 0 ? (
          <Empty>ありません。</Empty>
        ) : (
          noDueTodos.map((t) => (
            <div key={t.id} className="flex items-start gap-3 px-4 py-3.5">
              <CheckButton checked={false} onClick={() => toggleTodo(t.id)} label="済みにする" />
              <button onClick={() => edit("todos", t)} className="flex-1 text-left">
                <p className="font-bold text-gray-900 leading-snug">{t.title}</p>
                {t.note && <p className="text-xs text-gray-500 mt-1 leading-relaxed">{t.note}</p>}
              </button>
            </div>
          ))
        )}
      </Section>

      {summary.missing.length > 0 && (
        <button onClick={() => goTab("assets")} className="w-full text-left bg-amber-50 border border-amber-200 rounded-3xl p-4 flex gap-3 active:bg-amber-100">
          <IcAlert size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800 font-medium leading-relaxed">
            資産の合計には、まだ金額が入っていないものが{summary.missing.length}件あります。「資産」タブで入力すると、相続の試算が正確になります。
          </p>
        </button>
      )}
    </div>
  );
}

function PlanRow({ item, today, onToggle, onOpen, alert }) {
  const checkable = item.kind === "annual" || item.kind === "todo";
  return (
    <div className="flex items-start gap-3 px-4 py-3.5">
      {checkable ? <CheckButton checked={item.done} onClick={() => onToggle(item)} label="済みにする" /> : <span className="w-[26px] flex-shrink-0" />}
      <button onClick={() => onOpen(item)} className="flex-1 text-left min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <Badge kind={item.kind} category={item.category} />
          <span className="text-xs font-bold text-gray-500">{formatDay(item.date, today)}</span>
        </div>
        <p className={"font-bold leading-snug " + (item.done ? "text-gray-400 line-through" : "text-gray-900")}>{item.title}</p>
        {item.note && <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">{item.note}</p>}
      </button>
      <span className={"text-xs font-extrabold flex-shrink-0 mt-0.5 " + (alert ? "text-red-600" : "text-teal-700")}>{relativeLabel(item.date, today)}</span>
    </div>
  );
}
