/* 画面の見た目に関する共通の設定です */
export const INPUT_CLS =
  "w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium text-base";
export const LABEL_CLS = "block text-sm font-bold text-gray-700 mb-2";
export const BTN_PRIMARY = "flex-[2] bg-gray-900 active:bg-gray-700 text-white font-bold py-4 rounded-2xl shadow-lg";
export const BTN_CANCEL = "flex-1 bg-white border border-gray-200 text-gray-600 font-bold py-4 rounded-2xl active:bg-gray-100";
export const CARD = "bg-white rounded-3xl shadow-sm border border-gray-100";

// 予定の種類・分類ごとの色です
export const KIND_STYLE = {
  税金: "bg-red-50 text-red-700 border-red-200",
  収入: "bg-emerald-50 text-emerald-700 border-emerald-200",
  不動産: "bg-amber-50 text-amber-700 border-amber-200",
  健康: "bg-sky-50 text-sky-700 border-sky-200",
  手続き: "bg-gray-100 text-gray-700 border-gray-200",
  deposit: "bg-violet-50 text-violet-700 border-violet-200",
  visit: "bg-sky-50 text-sky-700 border-sky-200",
  med: "bg-orange-50 text-orange-700 border-orange-200",
  todo: "bg-teal-50 text-teal-700 border-teal-200",
};
export const KIND_LABEL = { deposit: "満期", visit: "通院", med: "お薬", todo: "やること" };
