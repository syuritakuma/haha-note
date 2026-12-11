import { useState } from "react";
import { Empty, Row, Section, Stat } from "../components/parts.jsx";
import Modal from "../components/Modal.jsx";
import { formatDay, relativeLabel } from "../lib/date.js";
import { assetSummary, estimateInheritanceTax } from "../lib/money.js";
import { yen } from "../lib/plan.js";
import { useReadOnly } from "../readonly.js";
import { BTN_CANCEL, BTN_PRIMARY, CARD, INPUT_CLS, LABEL_CLS } from "../ui.js";

const man = (n) => `${Math.round(n / 10000).toLocaleString("ja-JP")}万円`;

/* 資産：預金・株・不動産・収入・支払い・契約の一覧と、相続税の試算の画面です */
export default function AssetsScreen({ data, today, edit, add, setInheritance }) {
  const readOnly = useReadOnly();
  const [editingTax, setEditingTax] = useState(false);
  const s = assetSummary(data);
  const est = estimateInheritanceTax(s.total, data.inheritance);
  const deposits = [...data.deposits].sort((a, b) => (a.maturity || "9999").localeCompare(b.maturity || "9999"));

  return (
    <div>
      <div className={CARD + " p-5 mb-4"}>
        <p className="text-xs font-bold text-gray-400">分かっている資産の合計（母の分）</p>
        <p className="text-3xl font-extrabold text-gray-900 mt-1">{yen(s.total)}</p>
        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <Stat label="定期預金・積立" value={man(s.deposits)} />
          <Stat label="普通預金（入力分）" value={man(s.accounts)} />
          <Stat label="株式・投資" value={man(s.securities)} />
          <Stat label="不動産（持分）" value={man(s.estates)} />
        </div>
        {s.missing.length > 0 && (
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-2xl p-3.5">
            <p className="text-xs font-bold text-amber-800 mb-1">まだ金額が入っていないもの（合計に入っていません）</p>
            <ul className="text-xs text-amber-800 leading-relaxed list-disc pl-4">
              {s.missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <button onClick={() => setEditingTax(true)} className={CARD + " w-full text-left p-5 mb-7 active:bg-gray-50"}>
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-gray-400">相続税の試算（相続人{est.heirs}人）</p>
          <span className="text-xs font-bold text-teal-700">{readOnly ? "条件を見る" : "条件を変える"}</span>
        </div>
        <p className={"text-2xl font-extrabold mt-1 " + (est.tax > 0 ? "text-red-600" : "text-emerald-700")}>
          {est.tax > 0 ? `約${man(est.tax)}` : "かからない見込み"}
        </p>
        <p className="text-sm text-gray-600 font-medium leading-relaxed mt-2">
          基礎控除（3,000万円＋600万円×{est.heirs}人）は{man(est.basic)}です。
          {est.taxable > 0 ? `課税される額は約${man(est.taxable)}です。` : `今の入力では、あと約${man(est.roomLeft)}の余裕があります。`}
        </p>
        <p className="text-[11px] text-gray-400 leading-relaxed mt-2">
          金額が入っていない資産（駐車場用地など）は計算に入っていません。土地は特例で評価が下がる場合もあるため、実際の額は税理士に確認してください。
        </p>
      </button>

      <Section title="定期預金・積立" count={data.deposits.length} onAdd={() => add("deposits", { bank: "沖縄銀行", kind: "定期", autoRenew: true })}>
        {deposits.length === 0 ? (
          <Empty>登録がありません。</Empty>
        ) : (
          deposits.map((d) => (
            <Row
              key={d.id}
              title={yen(d.amount)}
              sub={[d.bank, d.kind, d.autoRenew ? "自動継続" : "", d.memo].filter(Boolean).join("・")}
              right={d.maturity ? formatDay(d.maturity, today) : "満期なし"}
              rightSub={d.maturity ? relativeLabel(d.maturity, today) : ""}
              tone={d.maturity && d.maturity <= addMonth(today) ? "alert" : undefined}
              onClick={() => edit("deposits", d)}
            />
          ))
        )}
      </Section>

      <Section title="普通預金" count={data.accounts.length} onAdd={() => add("accounts", { bank: "沖縄銀行", kind: "普通" })}>
        {data.accounts.map((a) => (
          <Row
            key={a.id}
            title={`${a.bank} ${a.branch || ""} ${a.kind || ""} ${a.number || ""}`}
            sub={a.purpose}
            right={a.balance !== undefined && a.balance !== "" ? yen(a.balance) : "残高未入力"}
            onClick={() => edit("accounts", a)}
          />
        ))}
      </Section>

      <Section title="株式・投資" count={data.securities.length} onAdd={() => add("securities", {})}>
        {data.securities.length === 0 ? (
          <Empty>登録がありません。</Empty>
        ) : (
          data.securities.map((x) => (
            <Row key={x.id} title={x.name} sub={x.quantity} right={x.value ? yen(x.value) : "評価額未入力"} onClick={() => edit("securities", x)} />
          ))
        )}
      </Section>

      <Section title="不動産" count={data.estates.length} onAdd={() => add("estates", {})}>
        {data.estates.map((e) => (
          <Row
            key={e.id}
            title={e.name}
            sub={[e.location, e.area, e.owners].filter(Boolean).join("\n")}
            right={e.value ? yen(e.value) : "評価額未入力"}
            rightSub={e.share !== undefined && e.share !== "" ? `母の持分 ${e.share}%` : "持分未入力"}
            onClick={() => edit("estates", e)}
          />
        ))}
      </Section>

      <Section title="収入" count={data.incomes.length} onAdd={() => add("incomes", {})}>
        {data.incomes.map((x) => (
          <Row
            key={x.id}
            title={x.name}
            sub={[x.cycle, x.account].filter(Boolean).join("・")}
            right={x.amount ? yen(x.amount) : ""}
            onClick={() => edit("incomes", x)}
          />
        ))}
      </Section>

      <Section title="引き落とし・支払い" count={data.payments.length} onAdd={() => add("payments", {})}>
        {data.payments.map((x) => (
          <Row
            key={x.id}
            title={x.name}
            sub={[x.cycle, x.account].filter(Boolean).join("・")}
            right={x.amount ? yen(x.amount) : ""}
            onClick={() => edit("payments", x)}
          />
        ))}
      </Section>

      <Section title="契約・保険・書類" count={data.contracts.length} onAdd={() => add("contracts", {})}>
        {data.contracts.map((x) => (
          <Row key={x.id} title={x.name} sub={[x.partner, x.detail].filter(Boolean).join("\n")} onClick={() => edit("contracts", x)} />
        ))}
      </Section>

      {editingTax && (
        <InheritanceSheet
          value={data.inheritance}
          readOnly={readOnly}
          onSave={(v) => {
            setInheritance(v);
            setEditingTax(false);
          }}
          onClose={() => setEditingTax(false)}
        />
      )}
    </div>
  );
}

// 1か月以内に満期が来るものを目立たせるための境目です
const addMonth = (today) => {
  const [y, m, d] = today.split("-").map(Number);
  const x = new Date(y, m, d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

function InheritanceSheet({ value, readOnly, onSave, onClose }) {
  const [form, setForm] = useState({ ...value });
  const fields = [
    { key: "heirs", label: "法定相続人の数", hint: "基礎控除は「3,000万円＋600万円×人数」です" },
    { key: "insurance", label: "生命保険金（円）", hint: "「500万円×人数」までは税金がかかりません" },
    { key: "debts", label: "借入金など（円）" },
    { key: "funeral", label: "葬式費用の見込み（円）" },
  ];
  const submit = (e) => {
    e.preventDefault();
    const out = {};
    for (const f of fields) out[f.key] = Number(String(form[f.key] ?? "").replace(/[,，円\s]/g, "")) || 0;
    out.heirs = Math.max(1, out.heirs);
    onSave(out);
  };
  return (
    <Modal title="相続の試算の条件" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <fieldset disabled={readOnly} className="space-y-5">
          {fields.map((f) => (
            <div key={f.key}>
              <label className={LABEL_CLS}>{f.label}</label>
              <input inputMode="numeric" value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} className={INPUT_CLS} />
              {f.hint && <p className="text-xs text-gray-400 mt-1.5">{f.hint}</p>}
            </div>
          ))}
        </fieldset>
        <p className="text-xs text-gray-500 leading-relaxed">
          相続人は全員が子で、法定相続分どおりに分けると仮定して計算しています。配偶者の税額軽減や小規模宅地等の特例は計算に入れていません。
        </p>
        {readOnly ? (
          <button type="button" onClick={onClose} className={BTN_PRIMARY + " w-full"}>
            閉じる
          </button>
        ) : (
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className={BTN_CANCEL}>
              やめる
            </button>
            <button type="submit" className={BTN_PRIMARY}>
              保存する
            </button>
          </div>
        )}
      </form>
    </Modal>
  );
}
