/* 一覧ごとに「どんな項目を持つか」を決めた表です。
   入力画面（ItemSheet）はこの表を見て、自動で入力欄を並べます。
   項目を増やしたいときは、ここに1行足すだけで入力画面にも反映されます。

   type の種類
     text     … 1行の文字
     textarea … 複数行の文字
     yen      … 金額（円）
     number   … 数
     date     … 日付
     select   … 選択肢から選ぶ（options に選択肢を書きます）
     bool     … はい／いいえ
     hospital … 登録した病院から選ぶ */

export const COLLECTIONS = {
  accounts: {
    title: "普通預金",
    fields: [
      { key: "bank", label: "銀行", type: "text", required: true },
      { key: "branch", label: "支店", type: "text" },
      { key: "kind", label: "種類", type: "select", options: ["普通", "総合", "貯蓄", "その他"] },
      { key: "number", label: "口座番号", type: "text" },
      { key: "purpose", label: "主な使いみち", type: "text" },
      { key: "balance", label: "残高（任意）", type: "yen", hint: "入れた分だけ資産の合計に入ります" },
      { key: "memo", label: "メモ", type: "textarea" },
    ],
  },
  deposits: {
    title: "定期預金・積立",
    fields: [
      { key: "bank", label: "銀行", type: "text", required: true },
      { key: "kind", label: "種類", type: "select", options: ["定期", "積立定期", "その他"] },
      { key: "amount", label: "金額", type: "yen", required: true },
      { key: "maturity", label: "満期日", type: "date" },
      { key: "autoRenew", label: "自動継続", type: "bool" },
      { key: "memo", label: "メモ", type: "textarea" },
    ],
  },
  securities: {
    title: "株式・投資",
    fields: [
      { key: "name", label: "銘柄・商品", type: "text", required: true },
      { key: "quantity", label: "数量", type: "text" },
      { key: "value", label: "評価額（任意）", type: "yen" },
      { key: "memo", label: "メモ", type: "textarea" },
    ],
  },
  estates: {
    title: "不動産",
    fields: [
      { key: "name", label: "名前", type: "text", required: true },
      { key: "kind", label: "種類", type: "select", options: ["土地", "建物", "土地・建物"] },
      { key: "location", label: "所在", type: "text" },
      { key: "area", label: "面積", type: "text" },
      { key: "owners", label: "名義", type: "text" },
      { key: "share", label: "母の持分（%）", type: "number", hint: "分からないときは空のままにします（合計に入りません）" },
      { key: "value", label: "評価額（全体）", type: "yen", hint: "建物は固定資産税評価額、土地は路線価×面積が目安です" },
      { key: "tax", label: "固定資産税（年額）", type: "yen" },
      { key: "memo", label: "メモ", type: "textarea" },
    ],
  },
  incomes: {
    title: "収入",
    fields: [
      { key: "name", label: "名前", type: "text", required: true },
      { key: "amount", label: "金額（1回分）", type: "yen" },
      { key: "cycle", label: "いつ入るか", type: "text" },
      { key: "account", label: "入金口座", type: "text" },
      { key: "memo", label: "メモ", type: "textarea" },
    ],
  },
  payments: {
    title: "引き落とし・支払い",
    fields: [
      { key: "name", label: "名前", type: "text", required: true },
      { key: "amount", label: "金額（目安）", type: "yen" },
      { key: "cycle", label: "いつ払うか", type: "text" },
      { key: "account", label: "引落口座・払い方", type: "text" },
      { key: "memo", label: "メモ", type: "textarea" },
    ],
  },
  contracts: {
    title: "契約・保険・書類",
    fields: [
      { key: "name", label: "名前", type: "text", required: true },
      { key: "partner", label: "相手先", type: "text" },
      { key: "detail", label: "内容", type: "textarea" },
      { key: "memo", label: "メモ", type: "textarea" },
    ],
  },
  hospitals: {
    title: "病院",
    fields: [
      { key: "name", label: "病院名", type: "text", required: true },
      { key: "dept", label: "診療科", type: "text" },
      { key: "doctor", label: "先生", type: "text" },
      { key: "phone", label: "電話", type: "text" },
      { key: "address", label: "住所", type: "text" },
      { key: "hours", label: "診療時間・休み", type: "textarea" },
      { key: "patientNo", label: "診察券番号", type: "text" },
      { key: "pharmacy", label: "薬局", type: "text" },
      { key: "pharmacyPhone", label: "薬局の電話", type: "text" },
      { key: "memo", label: "メモ", type: "textarea" },
    ],
  },
  visits: {
    title: "通院の記録",
    fields: [
      { key: "date", label: "日付", type: "date", required: true },
      { key: "time", label: "時刻", type: "text", hint: "例: 9:30" },
      { key: "hospitalId", label: "病院", type: "hospital" },
      { key: "status", label: "状態", type: "select", options: ["予定", "受診済み"] },
      { key: "title", label: "内容", type: "text" },
      { key: "note", label: "先生の話・メモ", type: "textarea" },
      { key: "cost", label: "支払った金額（病院＋薬局）", type: "yen", hint: "医療費控除の集計に使います" },
    ],
  },
  meds: {
    title: "お薬",
    fields: [
      { key: "name", label: "お薬の名前", type: "text", required: true },
      { key: "purpose", label: "何のお薬か", type: "text" },
      { key: "howto", label: "飲み方・使い方", type: "text" },
      { key: "hospitalId", label: "処方した病院", type: "hospital" },
      { key: "prescribedOn", label: "処方日", type: "date" },
      { key: "days", label: "処方日数", type: "number", hint: "処方日と日数から、なくなる日の目安を計算します" },
      { key: "status", label: "状態", type: "select", options: ["服用中", "終了"] },
      { key: "memo", label: "メモ", type: "textarea" },
    ],
  },
  checkups: {
    title: "健診・検査",
    fields: [
      { key: "date", label: "日付", type: "date", required: true },
      { key: "place", label: "受けた場所", type: "text" },
      { key: "summary", label: "結果（ひとこと）", type: "text" },
      { key: "detail", label: "くわしい内容", type: "textarea" },
    ],
  },
  annual: {
    title: "年間の予定",
    fields: [
      { key: "title", label: "名前", type: "text", required: true },
      { key: "months", label: "月", type: "text", required: true, hint: "複数あるときは「2,4,6」のように書きます" },
      { key: "day", label: "日", type: "text", required: true, hint: "月末のときは「末」と書きます" },
      { key: "category", label: "分類", type: "select", options: ["税金", "収入", "不動産", "健康", "手続き"] },
      { key: "note", label: "メモ", type: "textarea" },
    ],
  },
  todos: {
    title: "やること",
    fields: [
      { key: "title", label: "やること", type: "text", required: true },
      { key: "due", label: "期限", type: "date" },
      { key: "done", label: "済んだ", type: "bool" },
      { key: "note", label: "メモ", type: "textarea" },
    ],
  },
  diary: {
    title: "日々の記録",
    fields: [
      { key: "date", label: "日付", type: "date", required: true },
      { key: "condition", label: "体調", type: "select", options: ["良い", "ふつう", "悪い"] },
      { key: "medMorning", label: "朝のお薬を飲んだ", type: "bool" },
      { key: "medNight", label: "寝る前のお薬を飲んだ", type: "bool" },
      { key: "eyeAm", label: "目薬（朝）をさした", type: "bool" },
      { key: "eyePm", label: "目薬（夜）をさした", type: "bool" },
      { key: "bpHigh", label: "血圧（上）", type: "number" },
      { key: "bpLow", label: "血圧（下）", type: "number" },
      { key: "weight", label: "体重（kg）", type: "number" },
      { key: "memo", label: "できごと・メモ", type: "textarea", hint: "食事、出かけた先、気になったことなど" },
    ],
  },
};

export const COLLECTION_KEYS = Object.keys(COLLECTIONS);
