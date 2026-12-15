import { useState } from "react";
import { IcCalendar, IcShare, IcUpload } from "../icons.jsx";
import { loadCalendarUrl, saveCalendarUrl } from "../lib/storage.js";
import { useReadOnly } from "../readonly.js";
import Modal from "./Modal.jsx";

/* 設定とバックアップの画面です */
export default function SettingsSheet({ data, onExport, onImportFile, onImportCalendar, onReset, onClose }) {
  const readOnly = useReadOnly();
  const handleFile = (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (files.length) onImportFile(files);
  };
  const counts = [
    ["預金・株・不動産", data.accounts.length + data.deposits.length + data.securities.length + data.estates.length],
    ["病院", data.hospitals.length],
    ["通院の記録", data.visits.length],
    ["お薬", data.meds.length],
    ["年間の予定", data.annual.length],
    ["やること", data.todos.length],
  ];

  return (
    <Modal title="設定とバックアップ" onClose={onClose}>
      {onExport ? (
        <p className="text-sm text-gray-600 font-medium leading-relaxed mb-6">
          このアプリで入力した内容は、この端末の中だけに保存され、どこにも送られません。機種を変えたりブラウザの履歴を消したりすると消えてしまうため、内容を書きかえたら「データを書き出す」を押して、Googleドライブの「02_母」の中にある「母のノート（家族共有）」フォルダに保存してください。家族はこのフォルダから新しいデータを読み込みます。パソコンで保存したときは、ファイルがパソコンに保存されるので、ドライブで「母のノート（家族共有）」フォルダを開き、そのファイルをドラッグしてアップロードしてください。保存するときは、出てきたメニューで「ドライブ」を選び、保存先のフォルダを「母のノート（家族共有）」にします。
        </p>
      ) : (
        <p className="text-sm text-gray-600 font-medium leading-relaxed mb-6">
          この端末は見るだけの設定です。内容の書きかえはiPhoneやパソコンで行い、新しいデータはドライブの「母のノート（家族共有）」フォルダに置かれます。新しい内容を見るときは、下のボタンを押して、そのフォルダにある日付がいちばん新しいファイルを選んでください。
          {data.exportedAt
            ? `今表示しているのは、${new Date(data.exportedAt).toLocaleString("ja-JP", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })}に書き出したデータです。`
            : ""}
        </p>
      )}
      <div className="space-y-3">
        {onExport && (
          <button
            onClick={onExport}
            className="w-full bg-gray-900 active:bg-gray-700 text-white font-bold py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2"
          >
            <IcShare size={19} /> データを書き出す
          </button>
        )}
        <label
          className={
            "w-full font-bold py-4 rounded-2xl flex items-center justify-center gap-2 cursor-pointer " +
            (onExport ? "bg-white border border-gray-200 active:bg-gray-100 text-gray-700" : "bg-gray-900 active:bg-gray-700 text-white shadow-lg")
          }
        >
          <IcUpload size={19} /> データファイルを読み込む
          <input type="file" multiple accept={readOnly ? undefined : "application/json,.json"} onChange={handleFile} className="hidden" />
        </label>
      </div>

      {onImportCalendar && <CalendarImport onImport={onImportCalendar} />}

      <div className="mt-8 pt-6 border-t border-gray-200">
        <p className="text-xs font-bold text-gray-400 mb-3">今の登録件数</p>
        <div className="grid grid-cols-3 gap-2">
          {counts.map(([label, n]) => (
            <div key={label} className="bg-white border border-gray-100 rounded-2xl p-3">
              <p className="text-[10px] font-bold text-gray-400 leading-tight">{label}</p>
              <p className="text-xl font-extrabold text-gray-900 mt-1">{n}</p>
            </div>
          ))}
        </div>
      </div>

      <button onClick={onReset} className="w-full mt-8 py-3.5 rounded-2xl border border-red-200 text-red-600 font-bold text-sm active:bg-red-50">
        この端末のデータを消す
      </button>
      <p className="text-[11px] text-gray-400 leading-relaxed mt-8">
        {data.asOf ? `読み込んだデータは、${data.asOf.replace(/-/g, "/")}時点の書類から作ったものです。` : ""}
        相続税の試算は目安です。お薬の飲み方は、必ず医師や薬剤師の指示に従ってください。
      </p>
    </Modal>
  );
}

/* Google カレンダーの「母：」の予定を取り込む欄です。
   取り込み用のアドレス（Apps Script のウェブアプリのURL）は、この端末だけに覚えておきます。 */
function CalendarImport({ onImport }) {
  const [url, setUrl] = useState(loadCalendarUrl);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    saveCalendarUrl(url.trim());
    setBusy(true);
    try {
      await onImport(url.trim());
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-8 pt-6 border-t border-gray-200">
      <p className="text-sm font-bold text-gray-700 mb-2">Googleカレンダーから取り込む</p>
      <p className="text-xs text-gray-500 leading-relaxed mb-3">
        カレンダー「Home」で題名を「母：」で始めた予定を、アプリに取り込みます。通院の予定は「通院の記録」に、それ以外は「やること」に入ります。
      </p>
      <label htmlFor="gcal-url" className="block text-xs font-bold text-gray-400 mb-1.5">
        取り込み用のアドレス（最初の1回だけ貼り付けます）
      </label>
      <input
        id="gcal-url"
        type="url"
        inputMode="url"
        autoComplete="off"
        placeholder="https://script.google.com/macros/s/…/exec"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-3 text-base text-gray-800"
      />
      <button
        onClick={run}
        disabled={busy || !url.trim()}
        className="w-full mt-3 py-4 rounded-2xl border border-blue-200 bg-blue-50 text-blue-700 font-bold active:bg-blue-100 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        <IcCalendar size={19} /> {busy ? "読み込んでいます…" : "カレンダーから取り込む"}
      </button>
    </div>
  );
}
