import { IcImport } from "../icons.jsx";
import { exportedLabel } from "../lib/freshness.js";

/* 見るだけの端末とパソコンでアプリを開いたときに出す案内です。
   パソコンで編集する場合は、iPhone で書きかえた内容を先に読み込まないと、保存したときにその分が消えてしまいます。
   アプリからはドライブに新しいファイルがあるかを確かめられないため、
   今表示しているデータの日付を見せて、新しいファイルがあれば読み込んでもらいます。 */
export default function FreshnessDialog({ exportedAt, today, editor, onImportFile, onClose }) {
  const label = exportedLabel(exportedAt, today);
  const handleFile = (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (files.length) onImportFile(files);
  };
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-6" role="alertdialog" aria-modal="true">
      <div className="w-full max-w-sm bg-white rounded-3xl p-7 shadow-2xl">
        <h3 className="text-lg font-extrabold text-gray-900 mb-2">新しいデータはありませんか？</h3>
        <p className="text-sm text-gray-600 font-medium leading-relaxed">
          {label ? (
            <>
              今表示しているのは、<b className="text-gray-900">{label}</b>に書き出したデータです。
            </>
          ) : (
            "今表示しているデータが、いつ書き出したものかは分かりません。"
          )}
        </p>
        <p className="text-sm text-gray-600 font-medium leading-relaxed mt-2 mb-7">
          ドライブの「母のノート（家族共有）」フォルダを開き、ファイル名の日付がこれより新しいファイルがあれば読み込んでください。同じ日付の写真のファイル（haha-note-photos…）があるときは、2つ一緒に選びます。
        </p>
        {editor && (
          <p className="text-sm text-amber-800 font-bold leading-relaxed -mt-4 mb-7 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
            このパソコンで書きかえる前に、必ずいちばん新しいデータを読み込んでください。古いデータのまま書きかえて保存すると、iPhoneで入力した分が消えてしまいます。
          </p>
        )}
        <label className="w-full bg-gray-900 active:bg-gray-700 text-white font-bold py-3.5 rounded-2xl shadow-lg flex items-center justify-center gap-2 cursor-pointer">
          <IcImport size={19} /> 新しいファイルを読み込む
          <input type="file" multiple onChange={handleFile} className="hidden" />
        </label>
        <button onClick={onClose} className="w-full mt-3 bg-white border border-gray-200 text-gray-600 font-bold py-3.5 rounded-2xl active:bg-gray-100">
          {editor ? "このまま使う" : "このまま見る"}
        </button>
      </div>
    </div>
  );
}
