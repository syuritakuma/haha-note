import { useState } from "react";
import { IcLeft, IcRight } from "../icons.jsx";
import { Stat } from "../components/parts.jsx";
import { WEEK_DAYS_MON, dayKey, lastDayOfMonth, leadingBlanksMon, parseDay } from "../lib/date.js";
import { MED_CHECKS, diaryOn, medDone, monthStats } from "../lib/diary.js";
import { eventsInRange } from "../lib/plan.js";
import { CARD } from "../ui.js";

// カレンダーの小さな丸の色です（予定の種類ごと）
const DOT = {
  税金: "bg-red-500",
  収入: "bg-emerald-500",
  不動産: "bg-amber-500",
  健康: "bg-sky-500",
  手続き: "bg-gray-400",
  deposit: "bg-violet-500",
  visit: "bg-sky-500",
  med: "bg-orange-500",
  todo: "bg-teal-500",
};
const CONDITION_STYLE = { 良い: "text-emerald-600", ふつう: "text-gray-500", 悪い: "text-red-600" };
const CONDITION_MARK = { 良い: "◎", ふつう: "○", 悪い: "△" };

/* 記録：月のカレンダーで、毎日の記録と予定を見る画面です。日付を押すと、その日の画面が開きます。 */
export default function CalendarScreen({ data, today, openDay }) {
  const t = parseDay(today);
  const [ym, setYm] = useState({ y: t.getFullYear(), m: t.getMonth() + 1 });
  const { y, m } = ym;
  const move = (diff) => {
    const d = new Date(y, m - 1 + diff, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() + 1 });
  };

  const first = new Date(y, m - 1, 1);
  const last = lastDayOfMonth(y, m);
  const start = dayKey(first);
  const end = dayKey(new Date(y, m - 1, last));
  const events = eventsInRange(data, start, end);
  const stats = monthStats(data, y, m, today);

  // 月曜始まりで、先頭の空きマス（月の1日の前の分）と、その月の日付を並べます
  const cells = [...Array(leadingBlanksMon(first)).fill(null), ...Array.from({ length: last }, (_, i) => dayKey(new Date(y, m - 1, i + 1)))];

  return (
    <div>
      <div className={CARD + " p-3 mb-4"}>
        <div className="flex items-center justify-between mb-2">
          <button onClick={() => move(-1)} className="p-2 rounded-xl text-gray-500 active:bg-gray-100" aria-label="前の月">
            <IcLeft size={22} />
          </button>
          <p className="text-lg font-extrabold text-gray-900">
            {y}年{m}月
          </p>
          <button onClick={() => move(1)} className="p-2 rounded-xl text-gray-500 active:bg-gray-100" aria-label="次の月">
            <IcRight size={22} />
          </button>
        </div>

        <div className="grid grid-cols-7 text-center text-[11px] font-bold mb-1">
          {WEEK_DAYS_MON.map((w) => (
            <span key={w} className={w === "日" ? "text-red-500" : w === "土" ? "text-sky-600" : "text-gray-400"}>
              {w}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((date, i) =>
            date ? <DayCell key={date} date={date} today={today} rec={diaryOn(data, date)} events={events.get(date) || []} onClick={() => openDay(date)} /> : <span key={`e${i}`} />,
          )}
        </div>
      </div>

      {(y < t.getFullYear() || (y === t.getFullYear() && m <= t.getMonth() + 1)) && (
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          <Stat label="記録した日" value={`${stats.recorded}日`} sub={`${stats.days}日のうち`} />
          <Stat label="お薬を全部" value={`${stats.allMeds}日`} sub={`${MED_CHECKS.length}つ全部できた日`} />
          <Stat label="血圧の平均" value={stats.bpHigh ? `${stats.bpHigh}/${stats.bpLow}` : "—"} sub={stats.bpCount ? `${stats.bpCount}回分` : "記録なし"} />
        </div>
      )}

      <div className="text-[11px] text-gray-500 leading-relaxed px-1 space-y-1">
        <p>日付を押すと、その日の予定の確認と、体調・お薬・血圧・体重・メモの記録ができます。</p>
        <p>
          日付の下の印は、体調（◎良い ○ふつう △悪い）と、お薬のチェックの数です。小さな丸は予定で、赤が税金、緑が収入、青が通院・健康、橙がお薬、紫が満期、緑青がやることです。
        </p>
      </div>
    </div>
  );
}

function DayCell({ date, today, rec, events, onClick }) {
  const d = parseDay(date);
  const isToday = date === today;
  const wd = d.getDay();
  const done = medDone(rec);
  const dots = events.slice(0, 4);
  return (
    <button
      onClick={onClick}
      className={
        "h-[4.4rem] rounded-xl flex flex-col items-center pt-1 border active:bg-teal-50 " +
        (isToday ? "border-teal-500 bg-teal-50/60" : "border-transparent bg-gray-50") +
        (date > today ? " opacity-80" : "")
      }
      aria-label={`${d.getMonth() + 1}月${d.getDate()}日`}
    >
      <span className={"text-sm font-extrabold " + (isToday ? "text-teal-700" : wd === 0 ? "text-red-500" : wd === 6 ? "text-sky-600" : "text-gray-800")}>{d.getDate()}</span>
      <span className="flex gap-0.5 h-1.5 mt-0.5">
        {dots.map((e) => (
          <span key={e.key} className={"w-1.5 h-1.5 rounded-full " + (DOT[e.kind === "annual" ? e.category || "手続き" : e.kind] || "bg-gray-400") + (e.done ? " opacity-30" : "")} />
        ))}
      </span>
      <span className="mt-auto mb-1 flex items-center gap-0.5 text-[10px] font-bold leading-none">
        {rec && rec.condition && <span className={CONDITION_STYLE[rec.condition]}>{CONDITION_MARK[rec.condition]}</span>}
        {done > 0 && <span className={done === MED_CHECKS.length ? "text-teal-600" : "text-gray-400"}>💊{done}</span>}
      </span>
    </button>
  );
}
