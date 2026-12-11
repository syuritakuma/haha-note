/* テスト用の架空のデータです。実在の人や口座の情報は入れません。 */
export const FIXTURE = {
  app: "haha-note",
  asOf: "2026-11-19",
  accounts: [{ id: "acc1", bank: "サンプル銀行", kind: "普通", number: "0000001", purpose: "入金用" }],
  deposits: [
    { id: "dep1", bank: "サンプル銀行", kind: "定期", amount: 1500000, maturity: "2026-12-10", autoRenew: true },
    { id: "dep2", bank: "サンプル銀行", kind: "定期", amount: 3000000, maturity: "2027-06-12", autoRenew: true },
    { id: "dep3", bank: "サンプル銀行", kind: "積立定期", amount: 500000, maturity: "" },
  ],
  securities: [{ id: "sec1", name: "サンプル株", quantity: "100株" }],
  estates: [
    { id: "est1", name: "家の建物", kind: "建物", share: 50, value: 7000000 },
    { id: "est2", name: "家の土地", kind: "土地", share: 100 },
    { id: "est3", name: "貸している土地", kind: "土地" },
  ],
  incomes: [],
  payments: [],
  contracts: [],
  hospitals: [{ id: "hos1", name: "サンプル医院" }],
  visits: [
    { id: "vis1", date: "2026-11-13", hospitalId: "hos1", status: "受診済み", cost: 7000 },
    { id: "vis2", date: "2027-01-14", hospitalId: "hos1", status: "予定" },
  ],
  meds: [
    { id: "med1", name: "薬A", hospitalId: "hos1", prescribedOn: "2026-11-13", days: 30, status: "服用中" },
    { id: "med2", name: "薬B", hospitalId: "hos1", prescribedOn: "2026-09-28", days: 30, status: "服用中" },
    { id: "med3", name: "薬C", hospitalId: "hos1", prescribedOn: "2026-05-27", days: 14, status: "終了" },
  ],
  checkups: [],
  annual: [
    { id: "ann1", title: "年金の入金", months: "2,4,6,8,10,12", day: "15", category: "収入" },
    { id: "ann2", title: "予定納税 第2期", months: "11", day: "30", category: "税金" },
    { id: "ann3", title: "固定資産税 第3期", months: "12", day: "25", category: "税金" },
  ],
  todos: [
    { id: "todo1", title: "期限のあるやること", due: "2026-12-11" },
    { id: "todo2", title: "期限のないやること" },
  ],
  diary: [{ id: "dia1", date: "2026-11-30", condition: "良い", medMorning: true, bpHigh: 128, bpLow: 72, weight: 45.5, memo: "散歩した" }],
  inheritance: { heirs: 1, insurance: 0, debts: 0, funeral: 0 },
  doneAnnual: {},
};
