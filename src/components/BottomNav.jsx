import { IcCalendar, IcHome, IcHospital, IcList, IcPill, IcWallet } from "../icons.jsx";

export const TABS = [
  { key: "home", label: "ホーム", title: "母のノート", Icon: IcHome },
  { key: "calendar", label: "記録", title: "日々の記録", Icon: IcCalendar },
  { key: "assets", label: "資産", title: "資産と相続", Icon: IcWallet },
  { key: "clinic", label: "通院", title: "通院ノート", Icon: IcHospital },
  { key: "meds", label: "お薬", title: "お薬", Icon: IcPill },
  { key: "year", label: "年間", title: "年間の予定", Icon: IcList },
];

/* 画面の下のタブです */
export default function BottomNav({ active, onChange }) {
  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white/95 backdrop-blur-md border-t border-gray-200 flex justify-around pt-3 px-1 shadow-lg z-40 safe-bottom">
      {TABS.map(({ key, label, Icon }) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          aria-current={active === key ? "page" : undefined}
          className={"flex flex-col items-center px-2 py-1.5 rounded-2xl " + (active === key ? "text-teal-700" : "text-gray-400")}
        >
          <Icon size={23} />
          <span className="text-[11px] mt-1 font-bold">{label}</span>
        </button>
      ))}
    </nav>
  );
}
