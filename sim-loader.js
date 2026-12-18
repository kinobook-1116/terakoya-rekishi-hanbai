/* sim.html?id=sim-tenka：ログインを確かめて、相談役シミュの場面を販売用GASから受け取ってから動かす。
   いまは無料の「天下統一の相談役」だけ（ログインすればだれでも。名簿はいらない）。
   場面はこのタブを開いているあいだだけ持つ（sessionStorage） */
(function () {
  var ID = ""; try { ID = new URLSearchParams(location.search).get("id") || ""; } catch (e) {}
  var app = document.getElementById("app");
  function msg(t) { app.innerHTML = '<div class="card center"><div class="big-emoji">⚔️</div><p style="font-weight:700">' + t + '</p><a class="btn sub" href="index.html" style="text-decoration:none;display:block;text-align:center">ホームにもどる</a></div>'; }
  if (!/^sim-[a-z0-9]+$/.test(ID)) return msg("シミュレーションがえらばれていません。");
  if (!HANBAI.ready()) return msg("ただいま準備中です。");
  if (!HANBAI.loggedIn()) { location.replace("index.html"); return; }
  app.innerHTML = '<div class="card center"><div class="big-emoji">⏳</div><p style="font-weight:700">よみこんでいます…</p></div>';
  var CK = "hanbai-" + ID, c = null;
  try { c = JSON.parse(sessionStorage.getItem(CK) || "null"); } catch (x) {}
  (c ? Promise.resolve({ ok: true, sim: c }) : HANBAI.call("sim", { id: ID })).then(function (j) {
    if (!j || !j.ok) {
      var why = { locked: "このシミュレーションはまだ遊べません。", soon: "このシミュレーションは準備中です。", limit: "きょうはたくさん遊びました。また明日！" };
      if (j && j.err === "login") { location.replace("index.html"); return; }
      return msg((j && why[j.err]) || "よみこめませんでした。時間をおいてもう一度ためしてください。");
    }
    try { sessionStorage.setItem(CK, JSON.stringify(j.sim)); } catch (x) {}
    window.SIM_GAME = j.sim.id; window.SIM_TITLE = j.sim.title; document.title = j.sim.title;
    var d = document.createElement("script"); d.textContent = j.sim.js; document.body.appendChild(d);
    var s = document.createElement("script"); s.src = "sim-engine.js"; document.body.appendChild(s);
  }).catch(function () { msg("通信できませんでした。インターネットにつながっているか確かめてください。"); });
})();
