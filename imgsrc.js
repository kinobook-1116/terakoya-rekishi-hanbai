/* tools/build_photos.py が作る（もとはゲーム館の imgsrc.js）。直接直さない */
/* 作品・史料の画像の出典（写真の右下に小さく出す）。画像名 → 短い出典。
   くわしいライセンスは各ゲームのメニュー「🖼 画像の出典」(APP.credits) に書く。 */
window.IMGSRC = {};
(function () {
  try {
    var st = document.createElement("style");
    /* 出典は写真の上に重ねず、写真のすぐ下に小さく書く（小さい写真だと絵や問題文にかぶった。2026-12-21 Museの報告） */
    st.textContent = ".pw{position:relative;display:inline-flex;flex-direction:column;max-width:100%;vertical-align:top}.pw img{max-width:100%;display:block;margin:0 auto}" +
      ".pws{display:block;width:0;min-width:100%;box-sizing:border-box;font:10px/1.3 sans-serif;color:#777;padding:2px 2px 0;text-align:right;white-space:normal;word-break:break-all;pointer-events:none}";
    document.head.appendChild(st);
  } catch (e) {}
})();
/* 画像タグを出典つきのわくで包む（出典がわからない画像はそのまま） */
window.PW = function (n, tag, block) {
  var s = window.IMGSRC && window.IMGSRC[n];
  if (!s) return tag;
  return '<span class="pw"' + (block ? ' style="display:block;width:fit-content;margin:0 auto 4px"' : '') + '>' + tag + '<span class="pws">' + s + '</span></span>';
};
/* img/q/ にある写真。photos.js が、ここにない写真の問題を外す */
window.PHOTOS = ["genji2000.jpg"];
