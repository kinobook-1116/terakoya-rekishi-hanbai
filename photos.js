/* 販売版に入れていない写真（imgsrc.js の PHOTOS にないもの）の問題を外す。エンジンが動く前に、読みこみ役が呼ぶ。
   写真で問う問題（qs の img、仕分けカードの5つめ）は問題ごと外し、ペアの絵（4つめ）は言葉でも解けるので絵だけ外す */
window.dropPhotos = function (app) {
  var ok = window.PHOTOS || [];
  function no(n) { return !!n && ok.indexOf(n) < 0; }
  /* 問題を外すと、話の流れ（flow）の番号がずれる。外すものがあるときは、前のステージ一覧で出す */
  if (app.flow && app.stages.some(function (st) { return (st.qs || []).some(function (q) { return no(q.img); }); })) delete app.flow;
  app.stages = app.stages.filter(function (st) {
    if (st.qs) { st.qs = st.qs.filter(function (q) { return !no(q.img); }); return st.qs.length > 0; }
    if (st.type === "sort") { st.items = st.items.filter(function (x) { return !no(x[4]); }); return st.items.length > 0; }
    if (st.type === "match") st.pairs.forEach(function (p) { if (no(p[3])) p.length = 3; });
    return true;
  });
  return app;
};
