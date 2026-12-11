/* 資産の合計と、相続税のおおまかな試算です。
   試算はあくまで目安です。実際の申告では、土地の評価や特例の使い方で大きく変わるため、税理士に相談してください。 */

const num = (v) => (v === "" || v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
const sum = (list) => list.reduce((s, v) => s + (v || 0), 0);

/* 資産の内訳を計算します。
   金額が入っていないもの（残高未入力の普通預金、持分や評価額が分からない不動産など）は合計に入れず、
   missing に名前を集めて「まだ入っていないもの」として画面に出します。 */
export function assetSummary(data) {
  const missing = [];

  const deposits = sum(data.deposits.map((d) => num(d.amount)));

  const accounts = sum(
    data.accounts.map((a) => {
      const v = num(a.balance);
      if (v === null) missing.push(`普通預金 ${a.number || a.bank}の残高`);
      return v;
    }),
  );

  const securities = sum(
    data.securities.map((s) => {
      const v = num(s.value);
      if (v === null) missing.push(`${s.name}の評価額`);
      return v;
    }),
  );

  const estates = sum(
    data.estates.map((e) => {
      const value = num(e.value);
      const share = num(e.share);
      if (value === null || share === null) {
        missing.push(`${e.name}の${value === null ? "評価額" : ""}${value === null && share === null ? "と" : ""}${share === null ? "持分" : ""}`);
        return null;
      }
      return Math.round((value * share) / 100);
    }),
  );

  return {
    deposits,
    accounts,
    cash: deposits + accounts,
    securities,
    estates,
    total: deposits + accounts + securities + estates,
    missing,
  };
}

// 相続税の速算表です（法定相続分に応じた取得金額ごとの税率と控除額）
const BRACKETS = [
  { upTo: 10_000_000, rate: 0.1, minus: 0 },
  { upTo: 30_000_000, rate: 0.15, minus: 500_000 },
  { upTo: 50_000_000, rate: 0.2, minus: 2_000_000 },
  { upTo: 100_000_000, rate: 0.3, minus: 7_000_000 },
  { upTo: 200_000_000, rate: 0.4, minus: 17_000_000 },
  { upTo: 300_000_000, rate: 0.45, minus: 27_000_000 },
  { upTo: 600_000_000, rate: 0.5, minus: 42_000_000 },
  { upTo: Infinity, rate: 0.55, minus: 72_000_000 },
];

export const taxOnShare = (amount) => {
  if (amount <= 0) return 0;
  const b = BRACKETS.find((x) => amount <= x.upTo);
  return Math.max(0, Math.floor(amount * b.rate - b.minus));
};

/* 相続税の試算です。相続人は全員が子で、法定相続分どおりに分けると仮定しています。
   ・生命保険金は「500万円×相続人の数」までかかりません。
   ・借入金と葬式費用は差し引けます。
   ・基礎控除は「3,000万円＋600万円×相続人の数」です。 */
export function estimateInheritanceTax(totalAssets, { heirs = 1, insurance = 0, debts = 0, funeral = 0 } = {}) {
  const n = Math.max(1, Math.floor(Number(heirs) || 1));
  const insuranceTaxable = Math.max(0, (Number(insurance) || 0) - 5_000_000 * n);
  const net = Math.max(0, totalAssets + insuranceTaxable - (Number(debts) || 0) - (Number(funeral) || 0));
  const basic = 30_000_000 + 6_000_000 * n;
  const taxable = Math.max(0, net - basic);
  const perHeir = Math.floor(taxable / n);
  const tax = taxOnShare(perHeir) * n;
  return { heirs: n, insuranceTaxable, net, basic, taxable, tax, roomLeft: Math.max(0, basic - net) };
}
