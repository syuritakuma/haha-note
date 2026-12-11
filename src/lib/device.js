/* 編集できる端末かどうかを見分けます。
   内容を書きかえるのはiPhone（とiPad）だけにして、Androidやパソコンでは見るだけにします。
   iPadOSは「Mac」と名乗るので、画面を指で触れるかどうかでMacと区別します。 */
export function isEditorDevice(nav) {
  if (!nav) return false;
  const ua = String(nav.userAgent || "");
  if (/iPhone|iPad|iPod/.test(ua)) return true;
  return /Macintosh/.test(ua) && Number(nav.maxTouchPoints) > 1;
}
