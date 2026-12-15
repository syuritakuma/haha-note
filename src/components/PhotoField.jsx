import { useEffect, useState } from "react";
import { IcClose, IcImage, IcTrash } from "../icons.jsx";
import { getPhotos } from "../lib/photos.js";
import { LABEL_CLS } from "../ui.js";

/* 記録に付けた写真の欄です。
   編集できる端末では「写真を撮る」「写真を選ぶ」のボタンと、写真を外すボタンを出します。
   onAdd が無いときは見るだけです。 */
export default function PhotoField({ ids, onAdd, onRemove, busy }) {
  const [urls, setUrls] = useState({});
  const [open, setOpen] = useState(null);
  const key = ids.join(",");

  useEffect(() => {
    let alive = true;
    getPhotos(ids).then((m) => alive && setUrls(m));
    return () => {
      alive = false;
    };
  }, [key]);

  const pick = (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (files.length) onAdd(files);
  };

  if (!onAdd && !ids.length) return null;
  const missing = ids.filter((id) => !urls[id]).length;

  return (
    <div>
      <p className={LABEL_CLS}>写真{ids.length ? `（${ids.length}枚）` : ""}</p>
      {ids.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-2">
          {ids.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => urls[id] && setOpen(id)}
              className="aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-200 flex items-center justify-center"
              aria-label="写真を大きく見る"
            >
              {urls[id] ? <img src={urls[id]} alt="" className="w-full h-full object-cover" /> : <IcImage size={22} className="text-gray-300" />}
            </button>
          ))}
        </div>
      )}
      {missing > 0 && (
        <p className="text-xs text-amber-700 leading-relaxed mb-2">
          {missing}
          枚の写真が、この端末にありません。ドライブの「母のノート（家族共有）」フォルダにある、写真のファイル（haha-note-photos-日付.json）を読み込んでください。
        </p>
      )}
      {onAdd && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <label className="py-3 rounded-2xl border border-gray-200 bg-white text-gray-700 font-bold text-sm active:bg-gray-100 flex items-center justify-center gap-2 cursor-pointer">
              <IcImage size={17} /> 写真を撮る
              <input type="file" accept="image/*" capture="environment" onChange={pick} className="hidden" />
            </label>
            <label className="py-3 rounded-2xl border border-gray-200 bg-white text-gray-700 font-bold text-sm active:bg-gray-100 flex items-center justify-center gap-2 cursor-pointer">
              <IcImage size={17} /> 写真を選ぶ
              <input type="file" accept="image/*" multiple onChange={pick} className="hidden" />
            </label>
          </div>
          <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">
            {busy ? "写真を取り込んでいます…" : "コピーした写真は、メモ欄に貼り付けても付けられます。最後に下の「保存する」を押してください。"}
          </p>
        </>
      )}

      {open && (
        <div className="fixed inset-0 z-[60] bg-black/90 flex flex-col" onClick={() => setOpen(null)}>
          <div className="flex justify-end gap-2 p-3" style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}>
            {onRemove && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(open);
                  setOpen(null);
                }}
                className="px-4 py-2.5 rounded-full bg-white/15 text-white font-bold text-sm flex items-center gap-1.5"
              >
                <IcTrash size={16} /> この写真を外す
              </button>
            )}
            <button type="button" onClick={() => setOpen(null)} className="p-2.5 rounded-full bg-white/15 text-white" aria-label="閉じる">
              <IcClose size={20} />
            </button>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center p-3" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
            <img src={urls[open]} alt="" className="max-w-full max-h-full object-contain" onClick={(e) => e.stopPropagation()} />
          </div>
        </div>
      )}
    </div>
  );
}
