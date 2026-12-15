/* 母のノートの本体です。
   データをここで持ち、各タブの画面と、下から出てくる入力画面に渡します。 */
import { useEffect, useRef, useState } from "react";
import BottomNav, { TABS } from "./components/BottomNav.jsx";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import DaySheet from "./components/DaySheet.jsx";
import FreshnessDialog from "./components/FreshnessDialog.jsx";
import ItemSheet from "./components/ItemSheet.jsx";
import SettingsSheet from "./components/SettingsSheet.jsx";
import Toast from "./components/Toast.jsx";
import WelcomeScreen from "./components/WelcomeScreen.jsx";
import { useToast, useToday } from "./hooks.js";
import { IcGear, IcImport, IcShare } from "./icons.jsx";
import { formatDay } from "./lib/date.js";
import { exportedLabel } from "./lib/freshness.js";
import { isDesktop, isEditorDevice } from "./lib/device.js";
import { updateDiary } from "./lib/diary.js";
import { isScriptUrl, mergeCalendar } from "./lib/gcalImport.js";
import { clearPhotos, getPhotos, parsePhotosFile, photosFile, putPhotos, referencedPhotoIds } from "./lib/photos.js";
import { COLLECTIONS } from "./lib/schema.js";
import { backupFile, clearData, emptyData, loadData, parseBackup, removeItem, saveData, upsertItem } from "./lib/storage.js";
import AssetsScreen from "./screens/AssetsScreen.jsx";
import CalendarScreen from "./screens/CalendarScreen.jsx";
import ClinicScreen from "./screens/ClinicScreen.jsx";
import HomeScreen from "./screens/HomeScreen.jsx";
import MedsScreen from "./screens/MedsScreen.jsx";
import YearScreen from "./screens/YearScreen.jsx";
import { ReadOnlyContext } from "./readonly.js";

const NAV = typeof navigator === "undefined" ? null : navigator;
// Android では見るだけにします（書きかえは iPhone とパソコンで行います）
const READ_ONLY = !isEditorDevice(NAV);
// パソコンで編集するときは、iPhone で書きかえた新しいデータを先に読み込んでもらうため、開いたときに案内を出します
const DESKTOP = isDesktop(NAV);
const ASK_ON_OPEN = READ_ONLY || DESKTOP;
// 見るだけの端末で、これより長く別のアプリを使っていたら、戻ったときに新しいデータの案内を出します
const ASK_AGAIN_MS = 10 * 60 * 1000;
const HEADER_BTN =
  "flex flex-col items-center justify-center min-w-[52px] px-2 py-1.5 rounded-2xl bg-white border border-gray-200 text-teal-700 active:bg-teal-50";

export default function App() {
  const [tab, setTab] = useState("home");
  // まだデータファイルを読み込んでいないときは null です（最初の画面を出します）
  const [data, setData] = useState(loadData);
  const [toast, notify] = useToast();
  const today = useToday();

  // 開いている入力画面（{ collection, item }）と確認画面です
  const [sheet, setSheet] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  // カレンダーで開いている日（日付キー）です
  const [openedDay, setOpenedDay] = useState(null);
  // 見るだけの端末で、開いたときに「新しいデータはありませんか？」と聞くかどうかです
  const [askFresh, setAskFresh] = useState(ASK_ON_OPEN);

  // 見るだけの端末で、しばらく別のアプリを使ってから戻ってきたときにも、もう一度聞きます
  useEffect(() => {
    if (!ASK_ON_OPEN) return;
    let hiddenAt = null;
    const onChange = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > ASK_AGAIN_MS) setAskFresh(true);
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  useEffect(() => {
    if (data && !saveData(data)) notify("保存できませんでした。端末の空き容量を確認してください。");
  }, [data]);

  const goTab = (key) => {
    setTab(key);
    window.scrollTo(0, 0);
  };

  const edit = (collection, item) => setSheet({ collection, item });
  const add = (collection, defaults = {}) => {
    if (!READ_ONLY) setSheet({ collection, item: { ...defaults } });
  };

  const save = (item) => {
    if (READ_ONLY) return;
    const { collection } = sheet;
    setData((d) => upsertItem(d, collection, item));
    setSheet(null);
    notify(`${COLLECTIONS[collection].title}を${item.id ? "更新" : "追加"}しました。`);
  };

  const askDelete = (item) => {
    if (READ_ONLY) return;
    const { collection } = sheet;
    const name = item.name || item.title || item.bank || "この項目";
    setConfirm({
      title: "削除しますか？",
      message: `「${name}」を${COLLECTIONS[collection].title}から削除します。元に戻せません。`,
      okLabel: "削除する",
      onOk: () => {
        setData((d) => removeItem(d, collection, item.id));
        setSheet(null);
        notify("削除しました。");
      },
    });
  };

  const toggleAnnual = (key) =>
    !READ_ONLY &&
    setData((d) => {
      const next = { ...d.doneAnnual };
      if (next[key]) delete next[key];
      else next[key] = true;
      return { ...d, doneAnnual: next };
    });

  // 日ごとの画面で、体調やお薬のチェックを押したときに、その日の記録を書きかえます
  const changeDiary = (changes) => !READ_ONLY && setData((d) => updateDiary(d, openedDay, changes));

  const toggleTodo = (id) => !READ_ONLY && setData((d) => ({ ...d, todos: d.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }));

  const setInheritance = (v) => {
    if (READ_ONLY) return;
    setData((d) => ({ ...d, inheritance: v }));
    notify("試算の条件を保存しました。");
  };

  /* ---------- バックアップ ---------- */
  // 書き出しに使う写真を、先に読み出しておきます（iPhone の共有メニューは、ボタンを押してすぐに開く必要があるためです）
  const photoCache = useRef({});
  const [photosVersion, setPhotosVersion] = useState(0);
  const photoKey = data ? referencedPhotoIds(data).join(",") : "";
  useEffect(() => {
    let alive = true;
    getPhotos(photoKey ? photoKey.split(",") : []).then((m) => {
      if (alive) photoCache.current = m;
    });
    return () => {
      alive = false;
    };
  }, [photoKey, photosVersion]);

  const exportBackup = async () => {
    const now = new Date();
    const { text, fileName } = backupFile(data, today, now);
    const outs = [{ text, fileName }];
    // 写真があるときは、写真のファイルも一緒に書き出します
    const photos = photoCache.current;
    if (Object.keys(photos).length) outs.push(photosFile(photos, today, now));
    const files = outs.map((o) => new File([o.text], o.fileName, { type: "application/json" }));
    const what = files.length > 1 ? "データファイルと写真のファイル" : "データファイル";
    // 書き出せたら、この端末のデータにも書き出した日時を残します（開いたときの案内に使います）
    const done = () => setData((d) => ({ ...d, exportedAt: now.toISOString() }));

    if (DESKTOP) {
      // パソコンの Chrome・Edge では、保存先のフォルダを選べます（Googleドライブのパソコン版のフォルダも選べます）
      try {
        if (outs.length > 1 && window.showDirectoryPicker) {
          const dir = await window.showDirectoryPicker({ id: "haha-note", mode: "readwrite" });
          for (const o of outs) {
            const w = await (await dir.getFileHandle(o.fileName, { create: true })).createWritable();
            await w.write(o.text);
            await w.close();
          }
          done();
          notify(`${what}を、選んだフォルダに保存しました。`);
          return;
        }
        if (outs.length === 1 && window.showSaveFilePicker) {
          const handle = await window.showSaveFilePicker({
            suggestedName: fileName,
            types: [{ description: "母のノートのデータファイル", accept: { "application/json": [".json"] } }],
          });
          const w = await handle.createWritable();
          await w.write(text);
          await w.close();
          done();
          notify("データファイルを保存しました。");
          return;
        }
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    } else if (navigator.canShare && navigator.canShare({ files })) {
      // iPhone では共有メニューから「ドライブ」や「ファイルに保存」を選べます
      try {
        // 題名を付けるとドライブに別のテキストファイルができてしまうため、ファイルだけを渡します
        await navigator.share({ files });
        done();
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    // それ以外（Mac の Safari など）は「ダウンロード」フォルダに保存します
    files.forEach((file, i) =>
      setTimeout(() => {
        const url = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, i * 400),
    );
    done();
    notify(`${what}を「ダウンロード」フォルダに保存しました。`);
  };

  // fromPrompt は、開いたときの案内から読み込んだときです（自分で選んだので確認を省きます）
  /* Google カレンダーから「母：」の予定を取り込みます（Apps Script から受け取ります） */
  const importCalendar = async (url) => {
    if (!isScriptUrl(url)) {
      notify("取り込み用のアドレスが正しくないようです。Apps Script の「ウェブアプリのURL」を貼り付けてください。");
      return;
    }
    let body;
    try {
      const res = await fetch(url.trim(), { cache: "no-store" });
      body = await res.json();
    } catch {
      notify("カレンダーを読めませんでした。電波の状態と、Apps Script の公開の設定を確かめてください。");
      return;
    }
    if (!body || body.app !== "haha-note-calendar" || !Array.isArray(body.events)) {
      notify(body && body.error ? body.error : "カレンダーを読めませんでした。Apps Script の中身を確かめてください。");
      return;
    }
    const result = mergeCalendar(data, body.events, today);
    if (!result.added.length && !result.updated.length) {
      notify(`カレンダーの「母：」の予定${body.events.length}件は、すべてアプリに入っています。`);
      return;
    }
    setData(result.data);
    const parts = [];
    if (result.added.length) parts.push(`${result.added.length}件を追加し`);
    if (result.updated.length) parts.push(`${result.updated.length}件の日時や題名を直し`);
    notify(`カレンダーから${parts.join("、")}ました。家族に見せるには「保存」でドライブに保存してください。`);
  };

  /* データファイルと写真のファイルを読み込みます。両方を一度に選ぶこともできます。
     fromPrompt は、開いたときの案内から読み込んだときです（自分で選んだので確認を省きます） */
  const importBackup = async (fileList, fromPrompt = false) => {
    const files = [...(fileList && fileList.length !== undefined ? fileList : [fileList])].filter(Boolean);
    const texts = await Promise.all(files.map((f) => f.text().catch(() => "")));
    let parsed = null;
    let photoCount = 0;
    for (const text of texts) {
      const photos = parsePhotosFile(text);
      if (photos) {
        try {
          await putPhotos(photos);
          photoCount += Object.keys(photos).length;
        } catch {
          notify("写真を端末に保存できませんでした。端末の空き容量を確かめてください。");
        }
        continue;
      }
      const d = parseBackup(text);
      // データファイルを2つ以上選んだときは、新しく書き出したほうを使います
      if (d && (!parsed || String(d.exportedAt || "") > String(parsed.exportedAt || ""))) parsed = d;
    }
    if (photoCount) setPhotosVersion((v) => v + 1);
    const photoNote = photoCount ? `写真${photoCount}枚も読み込みました。` : "";
    if (!parsed) {
      if (photoCount) {
        setAskFresh(false);
        notify(`写真${photoCount}枚を読み込みました。`);
      } else notify("このファイルは母のノートのデータファイルではないようです。");
      return;
    }
    // 最初の画面から読み込むときと、見るだけの端末では、消える内容が無いので確認しません
    if (!data || READ_ONLY || fromPrompt) {
      setData(parsed);
      setAskFresh(false);
      setShowSettings(false);
      const label = exportedLabel(parsed.exportedAt, today);
      notify((label ? `${label}に書き出したデータを読み込みました。` : "データを読み込みました。") + photoNote);
      return;
    }
    setConfirm({
      title: "データファイルを読み込みますか？",
      message: "今入っているデータは、ファイルの内容に置き換わります。",
      okLabel: "読み込む",
      onOk: () => {
        setData(parsed);
        setShowSettings(false);
        notify("データを読み込みました。" + photoNote);
      },
    });
  };

  // 上の「読み込み」ボタンでファイルを選んだとき
  const pickFile = (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (files.length) importBackup(files);
  };

  const resetData = () =>
    setConfirm({
      title: "この端末のデータを消しますか？",
      message: READ_ONLY
        ? "この端末に読み込んだ内容を消して、最初の画面に戻ります。iPhoneやパソコン、ドライブにあるデータは消えません。"
        : "この端末に保存した内容をすべて消して、最初の画面に戻ります。元に戻せないため、先に「データを書き出す」でドライブに保存してください。",
      okLabel: "消す",
      onOk: () => {
        clearData();
        clearPhotos();
        setData(null);
        setShowSettings(false);
        setTab("home");
      },
    });

  const startEmpty = () => setData(emptyData());

  if (!data) {
    return (
      <>
        <WelcomeScreen onImportFile={importBackup} onStartEmpty={READ_ONLY ? null : startEmpty} readOnly={READ_ONLY} />
        <Toast toast={toast} />
      </>
    );
  }

  const props = { data, today, edit, add, toggleAnnual, toggleTodo, goTab, setInheritance, openDay: setOpenedDay };
  const current = TABS.find((t) => t.key === tab);

  return (
    <ReadOnlyContext.Provider value={READ_ONLY}>
      <div className="app-min-h flex flex-col">
        <header className="sticky top-0 z-30 bg-gray-50/95 backdrop-blur safe-top px-5 pb-3 flex items-end justify-between border-b border-gray-100">
          <div>
            <p className="text-[11px] font-bold text-gray-400">{formatDay(today)}</p>
            <h1 className="text-2xl font-extrabold text-gray-900">{current.title}</h1>
          </div>
          <div className="flex items-center gap-1.5 -mr-2">
            {/* 保存（編集できる端末だけ）と読み込みを、いつでも押せるように上に置きます */}
            {!READ_ONLY && (
              <button onClick={exportBackup} className={HEADER_BTN} aria-label="データを保存する">
                <IcShare size={20} />
                <span className="text-[10px] font-bold mt-0.5">保存</span>
              </button>
            )}
            <label className={HEADER_BTN + " cursor-pointer"} aria-label="データを読み込む">
              <IcImport size={20} />
              <span className="text-[10px] font-bold mt-0.5">読み込み</span>
              <input type="file" multiple accept={READ_ONLY ? undefined : "application/json,.json"} onChange={pickFile} className="hidden" />
            </label>
            <button onClick={() => setShowSettings(true)} className="p-2.5 text-gray-400 active:text-gray-700 rounded-full" aria-label="設定とバックアップ">
              <IcGear size={23} />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 pt-5 main-pad">
          {READ_ONLY && <ViewerBanner data={data} today={today} onOpenSettings={() => setShowSettings(true)} />}
          {tab === "home" && <HomeScreen {...props} />}
          {tab === "calendar" && <CalendarScreen {...props} />}
          {tab === "assets" && <AssetsScreen {...props} />}
          {tab === "clinic" && <ClinicScreen {...props} />}
          {tab === "meds" && <MedsScreen {...props} />}
          {tab === "year" && <YearScreen {...props} />}
        </main>

        <BottomNav active={tab} onChange={goTab} />

        {openedDay && (
          <DaySheet data={data} date={openedDay} today={today} onChange={changeDiary} onEdit={edit} onAdd={add} onClose={() => setOpenedDay(null)} />
        )}
        {sheet && (
          <ItemSheet
            key={sheet.item.id || "new"}
            collection={sheet.collection}
            item={sheet.item}
            hospitals={data.hospitals}
            today={today}
            onSave={READ_ONLY ? null : save}
            onDelete={READ_ONLY ? null : askDelete}
            onClose={() => setSheet(null)}
          />
        )}
        {showSettings && (
          <SettingsSheet
            data={data}
            onExport={READ_ONLY ? null : exportBackup}
            onImportFile={importBackup}
            onImportCalendar={READ_ONLY ? null : importCalendar}
            onReset={resetData}
            onClose={() => setShowSettings(false)}
          />
        )}
        {confirm && (
          <ConfirmDialog
            {...confirm}
            onOk={() => {
              confirm.onOk();
              setConfirm(null);
            }}
            onCancel={() => setConfirm(null)}
          />
        )}
        {askFresh && (
          <FreshnessDialog
            exportedAt={data.exportedAt}
            today={today}
            editor={!READ_ONLY}
            onImportFile={(f) => importBackup(f, true)}
            onClose={() => setAskFresh(false)}
          />
        )}
        <Toast toast={toast} />
      </div>
    </ReadOnlyContext.Provider>
  );
}

// 見るだけの端末で、いちばん上に出す案内です。いつ書き出したデータかも表示します
function ViewerBanner({ data, today, onOpenSettings }) {
  const label = exportedLabel(data.exportedAt, today);
  const whenText = label ? `${label}に書き出したデータを表示しています。` : "";
  return (
    <button onClick={onOpenSettings} className="w-full text-left mb-5 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 active:bg-amber-100">
      <p className="text-sm font-extrabold text-amber-800">見るだけの画面です（編集はiPhoneとパソコンで行います）</p>
      <p className="text-xs text-amber-700 font-medium leading-relaxed mt-1">
        {whenText}
        新しい内容を見るときは、ここを押して、ドライブの「母のノート（家族共有）」フォルダにある日付がいちばん新しいデータファイルを読み込んでください。
      </p>
    </button>
  );
}
