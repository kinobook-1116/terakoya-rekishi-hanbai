/* play.html?era=genshi：ログインを確かめて、その時代の問題を販売用GASから受け取ってから、ドリルを動かす。
   問題はこのタブを開いているあいだだけ持つ（sessionStorage。タブを閉じると消える） */
(function () {
  var ERA = ""; try { ERA = new URLSearchParams(location.search).get("era") || ""; } catch (e) {}
  window.ERA = ERA; window.DRILL_FILE = "drill-" + ERA + ".html";
  var app = document.getElementById("app");
  function msg(t) { app.innerHTML = '<div class="card center"><div class="big">📝</div><p class="lead">' + t + '</p><a class="btn sub" href="index.html" style="text-decoration:none">時代えらびにもどる</a></div>'; }
  if (!/^[a-z0-9]+$/.test(ERA)) return msg("時代がえらばれていません。");
  if (!HANBAI.ready()) return msg("ただいま準備中です。");
  if (!HANBAI.loggedIn()) { location.replace("index.html"); return; }
  app.innerHTML = '<div class="card center"><div class="big">⏳</div><p class="lead">問題をよみこんでいます…</p></div>';
  var CK = "hanbai-era-" + ERA, cached = null;
  try { cached = JSON.parse(sessionStorage.getItem(CK) || "null"); } catch (e) {}
  (cached ? Promise.resolve({ ok: true, app: cached }) : HANBAI.call("era", { era: ERA })).then(function (j) {
    if (!j || !j.ok) {
      var why = { login: "もう一度ログインしてください。", locked: "この時代はまだ購入されていません。", soon: "この時代は準備中です。", limit: "きょうはたくさん遊びました。また明日！" };
      if (j && j.err === "login") { location.replace("index.html"); return; }
      return msg((j && why[j.err]) || "よみこめませんでした。時間をおいてもう一度ためしてください。");
    }
    if (!cached) try { sessionStorage.setItem(CK, JSON.stringify(j.app)); } catch (e) {}
    window.APP_DATA = j.app;
    document.title = j.app.title;
    var s = document.createElement("script"); s.src = "engine.js"; s.onload = function () {
      var t = document.createElement("script"); t.src = "tf.js"; document.body.appendChild(t);
    }; document.body.appendChild(s);
  }).catch(function () { msg("通信できませんでした。インターネットにつながっているか確かめてください。"); });
})();
