/* sim.html?id=sim-tenka：ログインを確かめて、相談役シミュの場面を販売用GASから受け取ってから動かす。
   その時代を買った人が遊べる。「天下統一の相談役」はログインすればだれでも（名簿はいらない）。
   場面はこのタブを開いているあいだだけ持つ（sessionStorage） */
(function () {
  var RV = /[?&]review=1/.test(location.search); /* 復習タブから開いたとき */
  var ID = ""; try { ID = new URLSearchParams(location.search).get("id") || ""; } catch (e) {}
  var app = document.getElementById("app");
  function msg(t) { app.innerHTML = '<div class="card center"><div class="big-emoji">⚔️</div><p style="font-weight:700">' + t + '</p><a class="btn sub" href="index.html" style="text-decoration:none;display:block;text-align:center">ホームにもどる</a></div>'; }
  if (!/^[a-z0-9]+(-[a-z0-9]+)+$/.test(ID)) return msg("ゲームがえらばれていません。");
  if (!HANBAI.ready()) return msg("ただいま準備中です。");
  if (!HANBAI.loggedIn()) { location.replace("index.html"); return; }
  app.innerHTML = '<div class="card center"><div class="big-emoji">⏳</div><p style="font-weight:700">よみこんでいます…</p></div>';
  var CK = "hanbai-" + ID, c = null;
  try { c = JSON.parse(sessionStorage.getItem(CK) || "null"); } catch (x) {}
  (c ? Promise.resolve({ ok: true, sim: c }) : HANBAI.call("sim", { id: ID })).then(function (j) {
    if (!j || !j.ok) {
      var why = { locked: "このゲームを遊ぶには、申し込みがいります。相棒とカードの記録は、消えずに残っています。", soon: "このゲームは準備中です。", limit: j && j.err === "limit" ? HANBAI.limitMsg() : "" };
      if (j && j.err === "login") { location.replace("index.html"); return; }
      return msg((j && why[j.err]) || "よみこめませんでした。時間をおいてもう一度ためしてください。");
    }
    try { sessionStorage.setItem(CK, JSON.stringify(j.sim)); } catch (x) {}
    try { var hb = document.getElementById("hub-back"), e0 = (j.sim.era || [])[0]; if (RV) { hb.href = "play.html?review=1"; hb.textContent = "← 復習にもどる"; } else if (e0) { hb.href = "index.html#era-" + e0; hb.textContent = "← 時代のページにもどる"; } } catch (e) {}
    window.SIM_GAME = j.sim.id; window.SIM_ERAS = j.sim.era || []; window.SIM_TITLE = j.sim.title; document.title = j.sim.title;
    var d = document.createElement("script"); d.textContent = j.sim.js; document.body.appendChild(d);
    if (window.dropPhotos) dropPhotos(APP);
    if (j.sim.main) document.documentElement.style.setProperty("--main", j.sim.main);
    function engine() {
      var s = document.createElement("script"); s.src = window.GAME_ENGINE || "sim-engine.js";
      s.onload = function () { window.ENGINE_OK = true;
        /* ホームの「解き方で選ぶ」から来たとき（app.html?id=…&stage=ステージ名）：そのステージから始める。もどる先は hubkit.js がホームにする */
        try { var sn = new URLSearchParams(location.search).get("stage"), k = sn ? APP.stages.findIndex(function (x) { return x.name === sn; }) : -1; if (k >= 0 && !S) startRun([k]); } catch (e) {}
        document.dispatchEvent(new Event("engine-ready")); };
      document.body.appendChild(s);
    }
    if (window.GAME_ENGINE) return engine();
    /* 相談役の地図（地図で答える場面がない相談役にはファイルがない） */
    var m = document.createElement("script"); m.src = "simmaps/" + ID + ".js"; m.onload = m.onerror = engine; document.body.appendChild(m);
  }).catch(function () { msg("通信できませんでした。インターネットにつながっているか確かめてください。"); });
})();
