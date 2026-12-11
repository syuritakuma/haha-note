import { IcPhone } from "../icons.jsx";
import { Empty, Row, Section, Stat } from "../components/parts.jsx";
import { formatDay, relativeLabel } from "../lib/date.js";
import { yen } from "../lib/plan.js";

/* 通院ノート：病院の連絡先、通院の予定と記録、健診の結果をまとめる画面です */
export default function ClinicScreen({ data, today, edit, add }) {
  const hospitalName = (id) => (data.hospitals.find((h) => h.id === id) || {}).name || "病院未選択";
  const planned = data.visits.filter((v) => v.status === "予定" && v.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const history = data.visits.filter((v) => !(v.status === "予定" && v.date >= today)).sort((a, b) => b.date.localeCompare(a.date));
  const year = today.slice(0, 4);
  const costThisYear = data.visits.filter((v) => v.date && v.date.startsWith(year)).reduce((s, v) => s + (Number(v.cost) || 0), 0);
  const visitsThisYear = data.visits.filter((v) => v.date && v.date.startsWith(year) && v.status !== "予定").length;

  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5 mb-6">
        <Stat label={`${year}年の通院`} value={`${visitsThisYear}回`} />
        <Stat label={`${year}年の医療費（記録分）`} value={yen(costThisYear)} sub="確定申告の医療費控除の目安" />
      </div>

      <Section title="通院の予定" count={planned.length} onAdd={() => add("visits", { status: "予定" })}>
        {planned.length === 0 ? (
          <Empty>予定はまだありません。「追加」から登録できます。</Empty>
        ) : (
          planned.map((v) => (
            <Row key={v.id} title={`${formatDay(v.date, today)} ${v.time || ""}`} sub={[hospitalName(v.hospitalId), v.title].filter(Boolean).join("・")} right={relativeLabel(v.date, today)} onClick={() => edit("visits", v)} />
          ))
        )}
      </Section>

      <Section title="病院と薬局" count={data.hospitals.length} onAdd={() => add("hospitals", {})}>
        {data.hospitals.map((h) => (
          <div key={h.id} className="px-4 py-4">
            <button onClick={() => edit("hospitals", h)} className="w-full text-left">
              <p className="font-extrabold text-gray-900">
                {h.name}
                {h.dept && <span className="ml-2 text-xs font-bold text-gray-400">{h.dept}</span>}
              </p>
              {h.doctor && <p className="text-sm text-gray-600 mt-0.5">{h.doctor}</p>}
              {h.address && <p className="text-xs text-gray-500 mt-1">{h.address}</p>}
              {h.hours && <p className="text-xs text-gray-500 mt-1 whitespace-pre-line leading-relaxed">{h.hours}</p>}
              {h.memo && <p className="text-xs text-gray-500 mt-1 leading-relaxed">{h.memo}</p>}
            </button>
            <div className="flex flex-wrap gap-2 mt-3">
              {h.phone && <Tel label="病院" number={h.phone} />}
              {h.pharmacyPhone && <Tel label={h.pharmacy || "薬局"} number={h.pharmacyPhone} />}
            </div>
          </div>
        ))}
      </Section>

      <Section title="健診・検査" count={data.checkups.length} onAdd={() => add("checkups", {})}>
        {data.checkups.length === 0 ? (
          <Empty>登録がありません。</Empty>
        ) : (
          [...data.checkups]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((c) => <Row key={c.id} title={c.summary || "結果未入力"} sub={`${formatDay(c.date, today)}・${c.place || ""}\n${c.detail || ""}`} onClick={() => edit("checkups", c)} />)
        )}
      </Section>

      <Section title="通院の記録" count={history.length} onAdd={() => add("visits", { status: "受診済み", date: today })}>
        {history.length === 0 ? (
          <Empty>記録がありません。</Empty>
        ) : (
          history.map((v) => (
            <Row
              key={v.id}
              title={`${formatDay(v.date, today)}　${hospitalName(v.hospitalId)}`}
              sub={[v.title, v.note].filter(Boolean).join("\n")}
              right={v.cost ? yen(v.cost) : ""}
              tone={v.status === "予定" ? "muted" : undefined}
              onClick={() => edit("visits", v)}
            />
          ))
        )}
      </Section>
    </div>
  );
}

function Tel({ label, number }) {
  return (
    <a href={`tel:${number.replace(/[^\d]/g, "")}`} className="inline-flex items-center gap-1.5 bg-sky-50 text-sky-700 border border-sky-100 rounded-xl px-3 py-2 text-xs font-bold active:bg-sky-100">
      <IcPhone size={14} />
      {label} {number}
    </a>
  );
}

