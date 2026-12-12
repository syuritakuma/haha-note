/* 端末の種類を見分けます。
   内容を書きかえられるのは、iPhone・iPad と、パソコン（Windows・Mac など）です。
   Android のスマートフォンやタブレットでは、見るだけにします。
   iPadOS は「Mac」と名乗るので、画面を指で触れるかどうかで Mac と区別します。 */
const uaOf = (nav) => String((nav && nav.userAgent) || "");

const isIOS = (nav) => {
  const ua = uaOf(nav);
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && Number(nav.maxTouchPoints) > 1);
};

// パソコンかどうか。Android も名前に「Linux」を含むため、先に Android を外します
export function isDesktop(nav) {
  if (!nav) return false;
  const ua = uaOf(nav);
  if (/Android|Mobile/.test(ua) || isIOS(nav)) return false;
  return /Windows|Macintosh|CrOS|X11|Linux/.test(ua);
}

export function isEditorDevice(nav) {
  if (!nav) return false;
  return isIOS(nav) || isDesktop(nav);
}
