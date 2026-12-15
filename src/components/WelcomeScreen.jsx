import { IcUpload } from "../icons.jsx";
import { CARD } from "../ui.js";

/* まだデータを読み込んでいないときに出す、最初の画面です。
   ドライブの「母のノート（家族共有）」フォルダにあるデータファイルを選んで読み込みます。 */
export default function WelcomeScreen({ onImportFile, onStartEmpty, readOnly }) {
  const handleFile = (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (files.length) onImportFile(files);
  };

  return (
    <div className="app-min-h flex flex-col justify-center px-5 safe-top safe-bottom">
      <div className={CARD + " p-6"}>
        <img src="./icon-192.png" alt="" className="w-16 h-16 rounded-2xl mb-4" />
        <h1 className="text-2xl font-extrabold text-gray-900">母のノート</h1>
        <p className="text-sm text-gray-600 font-medium leading-relaxed mt-3">
          はじめに、Googleドライブの「母のノート（家族共有）」フォルダにあるデータファイル（haha-note-data…json）を読み込んでください。ファイルがいくつかあるときは、名前の日付がいちばん新しいものを選びます。写真のファイル（haha-note-photos…json）もあるときは、2つ一緒に選んでください。読み込むのはこの端末で1回だけで、そのあとは電波がなくても使えます。
        </p>
        <p className="text-sm text-gray-600 font-medium leading-relaxed mt-3">読み込んだデータは、この端末の中だけに保存され、どこにも送られません。</p>
        {readOnly && (
          <p className="text-sm text-amber-800 font-bold leading-relaxed mt-3 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
            この端末では内容を見ることだけができます。書きかえはiPhoneやパソコンで行います。
          </p>
        )}

        <label className="mt-6 w-full bg-gray-900 active:bg-gray-700 text-white font-bold py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 cursor-pointer">
          <IcUpload size={19} /> データファイルを読み込む
          <input type="file" multiple accept={readOnly ? undefined : "application/json,.json"} onChange={handleFile} className="hidden" />
        </label>

        <div className="mt-6 bg-gray-50 rounded-2xl p-4 text-xs text-gray-500 leading-relaxed space-y-2">
          <p>
            <b className="text-gray-700">iPhoneの場合：</b>
            ボタンを押して「ブラウズ」を開き、「Googleドライブ」の「母のノート（家族共有）」フォルダから選びます。Googleドライブが出てこないときは、先にGoogleドライブのアプリを入れるか、ドライブのアプリでファイルを「ファイル」アプリに保存してから選びます。
          </p>
          <p>
            <b className="text-gray-700">Androidの場合：</b>
            ボタンを押して、左上のメニュー（三本線）から「ドライブ」を選びます。「共有アイテム」の中に「母のノート（家族共有）」フォルダがあります。ドライブが出てこないときは、ドライブのアプリでファイルを「ダウンロード」してから、「ダウンロード」の中から選びます。
          </p>
          <p>
            <b className="text-gray-700">パソコン（Windows・Mac）の場合：</b>
            先にブラウザで drive.google.com
            を開き、「母のノート（家族共有）」フォルダのいちばん新しいファイルを右クリックして「ダウンロード」します。そのあとボタンを押し、「ダウンロード」フォルダから選びます。
          </p>
        </div>

        {onStartEmpty && (
          <button onClick={onStartEmpty} className="mt-5 w-full py-3 text-sm font-bold text-gray-500 active:text-gray-800">
            データを読み込まずに、空のまま始める
          </button>
        )}
      </div>
    </div>
  );
}
