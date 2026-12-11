import { useState } from "react";
import { Empty, Row, Section } from "../components/parts.jsx";
import { daysBetween, formatDay } from "../lib/date.js";
import { medRunOut } from "../lib/plan.js";
import { useReadOnly } from "../readonly.js";

/* お薬：今飲んでいるお薬を病院ごとに並べ、なくなる日の目安を出す画面です */
export default function MedsScreen({ data, today, edit, add }) {
  const readOnly = useReadOnly();
  const [showEnded, setShowEnded] = useState(false);
  const active = data.meds.filter((m) => m.status !== "終了");
  const ended = data.meds.filter((m) => m.status === "終了");

  // 病院ごとにまとめます（病院が選ばれていないものは最後）
  const groups = [...data.hospitals.map((h) => ({ id: h.id, name: h.name })), { id: "", name: "病院未選択" }]
    .map((g) => ({ ...g, meds: active.filter((m) => (m.hospitalId || "") === g.id) }))
    .filter((g) => g.meds.length > 0);

  const status = (m) => {
    const out = medRunOut(m);
    if (!out) return { right: "", rightSub: "" };
    const left = daysBetween(today, out);
    if (left < 0) return { right: "切れています", rightSub: `${formatDay(out, today)}まで`, tone: "alert" };
    return { right: `あと${left + 1}日分`, rightSub: `${formatDay(out, today)}まで`, tone: left < 7 ? "alert" : undefined };
  };

  return (
    <div>
      <p className="text-xs text-gray-500 leading-relaxed mb-5 px-1">
        処方日と日数から、お薬がなくなる日の目安を計算しています。処方日を1日目として数えます。新しくお薬をもらったら、処方日を書きかえてください。
      </p>

      {groups.length === 0 && (
        <Section title="服用中のお薬">
          <Empty>登録がありません。</Empty>
        </Section>
      )}
      {groups.map((g) => (
        <Section
          key={g.id || "none"}
          title={g.name}
          count={g.meds.length}
          onAdd={() => add("meds", { hospitalId: g.id, status: "服用中", prescribedOn: today })}
        >
          {g.meds.map((m) => {
            const st = status(m);
            return (
              <Row
                key={m.id}
                title={m.name}
                sub={[m.purpose, m.howto].filter(Boolean).join("\n")}
                right={st.right}
                rightSub={st.rightSub}
                tone={st.tone}
                onClick={() => edit("meds", m)}
              />
            );
          })}
        </Section>
      ))}

      {!readOnly && (
        <button
          onClick={() => add("meds", { status: "服用中", prescribedOn: today })}
          className="w-full mb-7 py-3.5 rounded-2xl border border-dashed border-teal-300 text-teal-700 font-bold text-sm active:bg-teal-50"
        >
          ＋ お薬を追加する
        </button>
      )}

      {ended.length > 0 && (
        <div>
          <button onClick={() => setShowEnded((v) => !v)} className="text-sm font-bold text-gray-500 mb-2.5 px-1">
            {showEnded ? "▼" : "▶"} 終わったお薬（{ended.length}件）
          </button>
          {showEnded && (
            <Section title="">
              {ended.map((m) => (
                <Row
                  key={m.id}
                  title={m.name}
                  sub={[m.purpose, m.prescribedOn ? `${formatDay(m.prescribedOn, today)}処方` : ""].filter(Boolean).join("\n")}
                  tone="muted"
                  onClick={() => edit("meds", m)}
                />
              ))}
            </Section>
          )}
        </div>
      )}
    </div>
  );
}
