/* 問題・解説のミスをその場で知らせる（play.html と sim.html で読む）。
   答えたあと解説が出たら、画面のいちばん上の青い帯の右はしに「🚨 この問題を通報」を出す
   （解説の下は「次へ」のすぐ上で押しまちがえるのでやめた。2026-12-23 木野さん）。送り先は販売用GASの report（シート「報告」） */
(function () {
  var last = null;
  function wrap() {
    if (!window.HUB || HUB._rp) return; var lg = HUB.log;
    HUB.log = function (o) { try { last = { sec: String(o.sec || ""), q: String(o.q || ""), step: o.step || "", ans: String(o.ans || ""), correct: String(o.correct || "") }; } catch (e) {} return lg.apply(this, arguments); };
    HUB._rp = 1;
  }
  wrap();
  function txt(h) { var d = document.createElement("div"); d.innerHTML = String(h || ""); [].forEach.call(d.querySelectorAll("rt,rp,fu-t,.mk"), function (x) { x.remove(); }); return (d.textContent || "").replace(/\s+/g, " ").trim(); }
  var css = document.createElement("style");
  css.textContent = ".rp-top{position:relative;height:0;z-index:5}.rp-btn{position:absolute;right:0;bottom:0;height:39px;background:none;border:0;color:#fff;opacity:.85;font:400 12px/1 sans-serif;cursor:pointer;padding:0 14px}.rp-btn[hidden]{display:none}" +
    ".rp-ov{position:fixed;inset:0;background:rgba(20,20,30,.45);z-index:9700;display:flex;align-items:center;justify-content:center;padding:16px}" +
    ".rp-box{background:#fffdf7;border-radius:18px;max-width:440px;width:100%;padding:18px;box-shadow:0 10px 30px rgba(0,0,0,.25);font-size:15px;line-height:1.6;max-height:90vh;overflow:auto}" +
    ".rp-box h3{margin:0 0 8px;font-size:18px}.rp-q{background:#f5efe2;border-radius:10px;padding:8px 10px;font-size:13px;color:#5d5246;margin-bottom:10px;max-height:6.5em;overflow:auto}" +
    ".rp-k{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.rp-k label{border:2px solid #e6dccb;border-radius:99px;padding:4px 12px;cursor:pointer;font-weight:700;font-size:14px}.rp-k input{display:none}.rp-k label:has(input:checked){background:#1d3557;color:#fff;border-color:#1d3557}" +
    ".rp-box textarea{width:100%;box-sizing:border-box;min-height:84px;border:2px solid #e6dccb;border-radius:10px;padding:8px;font:inherit}" +
    ".rp-row{display:flex;gap:8px;margin-top:12px}.rp-row button{flex:1;border:0;border-radius:12px;padding:11px;font:800 15px inherit;cursor:pointer}.rp-send{background:#2d4a7a;color:#fff}.rp-cancel{background:#eee6d8;color:#3b332b}" +
    ".rp-msg{margin-top:8px;font-weight:700;color:#2f8f5b}";
  document.head.appendChild(css);
  var KINDS = ["問題文", "選択肢", "正解", "解説", "その他"];
  function open(info) {
    var o = document.createElement("div"); o.className = "rp-ov";
    o.innerHTML = '<div class="rp-box" role="dialog" aria-label="この問題を通報"><h3>🚨 この問題を通報</h3><p style="margin:0 0 8px;font-size:13px;color:#6d6259">この問題のデータといっしょに送ります。どこがおかしいか教えてください。</p><div class="rp-q"></div>' +
      '<div class="rp-k">' + KINDS.map(function (k, i) { return '<label><input type="radio" name="rpk" value="' + k + '"' + (i === 3 ? " checked" : "") + '>' + k + '</label>'; }).join("") + '</div>' +
      '<textarea maxlength="1000" placeholder="どこがおかしいか、わかる範囲で教えてください（なくても送れます）"></textarea>' +
      '<div class="rp-row"><button type="button" class="rp-cancel">やめる</button><button type="button" class="rp-send">送る</button></div><div class="rp-msg" aria-live="polite"></div></div>';
    o.querySelector(".rp-q").textContent = info.q + (info.correct ? "（正解：" + info.correct + "）" : "");
    document.body.appendChild(o);
    function close() { o.remove(); }
    o.addEventListener("click", function (e) { if (e.target === o) close(); });
    o.querySelector(".rp-cancel").onclick = close;
    var send = o.querySelector(".rp-send"), msg = o.querySelector(".rp-msg");
    send.onclick = function () {
      if (!window.HANBAI || !HANBAI.loggedIn()) { msg.textContent = "ログインすると送れます。"; return; }
      send.disabled = true; msg.textContent = "送っています…";
      HANBAI.call("report", { game: info.game, title: info.title, sec: info.sec, q: info.q, step: info.step, ans: info.ans, correct: info.correct, opts: info.opts, exp: info.exp,
        kind: (o.querySelector("input[name=rpk]:checked") || {}).value || "", text: o.querySelector("textarea").value.slice(0, 1000), page: location.pathname.split("/").pop() + location.search })
        .then(function (j) {
          if (j && j.ok) { msg.textContent = "ありがとうございます。確かめて直します。"; setTimeout(close, 1500); }
          else { send.disabled = false; msg.style.color = "#c8463a"; msg.textContent = j && j.err === "limit" ? "きょうはこれ以上送れません。また明日お願いします。" : "送れませんでした。もう一度ためしてください。"; }
        }).catch(function () { send.disabled = false; msg.style.color = "#c8463a"; msg.textContent = "通信できませんでした。"; });
    };
  }
  /* 解説（ドリル：.fb・.exp、相談役：.result・.ifbox）が出ているあいだだけ、青い帯にボタンを見せる */
  var btn = null;
  function shown() { var app = document.getElementById("app"), ex = app ? app.querySelectorAll(".exp, .fb, .result, .ifbox") : []; return ex.length ? ex[ex.length - 1] : null; }
  function place() {
    wrap();
    var on = !!(last && shown());
    if (!btn) {
      var bar = document.getElementById("hub-back"); if (!on || !bar) return;
      var w = document.createElement("div"); w.className = "rp-top";
      btn = document.createElement("button"); btn.type = "button"; btn.className = "rp-btn"; btn.textContent = "🚨 この問題を通報"; btn.onclick = report;
      w.appendChild(btn); bar.insertAdjacentElement("afterend", w);
    }
    btn.hidden = !on;
  }
  function report() {
    var el = shown(), info = last; if (!el || !info) return;
    var opts = [].slice.call(document.querySelectorAll("#app button")).filter(function (x) { return !/hint|btn main|btn sub/.test(x.className); }).map(function (x) { return txt(x.innerHTML); }).filter(function (x) { return x && x.length < 120; }).slice(0, 8).join(" ／ ");
    var g = "", t = "";
    try { g = window.SIM_GAME || (typeof APP !== "undefined" && APP.stages && APP.stages[S.si] && APP.stages[S.si]._game) || (typeof APP !== "undefined" && APP.id) || ""; t = window.SIM_TITLE || (typeof APP !== "undefined" && APP.title) || ""; } catch (e) {}
    open({ game: g, title: t, sec: info.sec, q: txt(info.q), step: info.step, ans: txt(info.ans), correct: txt(info.correct), exp: txt(el.innerHTML).slice(0, 600), opts: opts });
  }
  var mo = new MutationObserver(function () { setTimeout(place, 0); });
  function start() { var app = document.getElementById("app"); if (app) mo.observe(app, { childList: true, subtree: true }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
