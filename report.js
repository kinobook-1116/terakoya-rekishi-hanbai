/* 問題・解説のミスをその場で知らせる（play.html と sim.html で読む）。
   答えたあと解説が出たら、その下に「🚨 この問題を通報」を出す。送り先は販売用GASの report（シート「問い合わせ」の区分「問題の報告」） */
(function () {
  var last = null;
  function wrap() {
    if (!window.HUB || HUB._rp) return; var lg = HUB.log;
    HUB.log = function (o) { try { last = { sec: String(o.sec || ""), q: String(o.q || ""), step: o.step || "", ans: String(o.ans || ""), correct: String(o.correct || "") }; } catch (e) {} return lg.apply(this, arguments); };
    HUB._rp = 1;
  }
  wrap();
  function txt(h) { var d = document.createElement("div"); d.innerHTML = String(h || ""); [].forEach.call(d.querySelectorAll("rt,rp,.mk"), function (x) { x.remove(); }); return (d.textContent || "").replace(/\s+/g, " ").trim(); }
  var css = document.createElement("style");
  css.textContent = ".rp-btn{display:block;margin:10px 0 0 auto;background:#fff;border:1.5px solid #e2b4ad;border-radius:99px;color:#b0392e;font:700 13px/1.4 inherit;cursor:pointer;padding:4px 12px}" +
    ".rp-ov{position:fixed;inset:0;background:rgba(20,20,30,.45);z-index:9700;display:flex;align-items:center;justify-content:center;padding:16px}" +
    ".rp-box{background:#fffdf7;border-radius:18px;max-width:440px;width:100%;padding:18px;box-shadow:0 10px 30px rgba(0,0,0,.25);font-size:15px;line-height:1.6;max-height:90vh;overflow:auto}" +
    ".rp-box h3{margin:0 0 8px;font-size:18px}.rp-q{background:#f5efe2;border-radius:10px;padding:8px 10px;font-size:13px;color:#5d5246;margin-bottom:10px;max-height:6.5em;overflow:auto}" +
    ".rp-k{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.rp-k label{border:2px solid #e6dccb;border-radius:99px;padding:4px 12px;cursor:pointer;font-weight:700;font-size:14px}.rp-k input{display:none}.rp-k label:has(input:checked){background:#1d3557;color:#fff;border-color:#1d3557}" +
    ".rp-box textarea{width:100%;box-sizing:border-box;min-height:84px;border:2px solid #e6dccb;border-radius:10px;padding:8px;font:inherit}" +
    ".rp-row{display:flex;gap:8px;margin-top:12px}.rp-row button{flex:1;border:0;border-radius:12px;padding:11px;font:800 15px inherit;cursor:pointer}.rp-send{background:#c8463a;color:#fff}.rp-cancel{background:#eee6d8;color:#3b332b}" +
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
  /* 解説が出たら、その下にボタンを足す（ドリル：.fb・.exp、相談役：.result・.ifbox） */
  function place() {
    wrap();
    var app = document.getElementById("app"); if (!app || !last || app.querySelector(".rp-btn")) return;
    var ex = app.querySelectorAll(".exp, .fb, .result, .ifbox"); if (!ex.length) return;
    var el = ex[ex.length - 1], info = last;
    var b = document.createElement("button"); b.type = "button"; b.className = "rp-btn"; b.textContent = "🚨 この問題を通報";
    var opts = [].slice.call(app.querySelectorAll("button")).filter(function (x) { return x !== b && !/rp-|hint|btn main|btn sub/.test(x.className) && x.closest("#app"); }).map(function (x) { return txt(x.innerHTML); }).filter(function (x) { return x && x.length < 120; }).slice(0, 8).join(" ／ ");
    b.onclick = function () {
      var g = "", t = "";
      try { g = window.SIM_GAME || (typeof APP !== "undefined" && APP.stages && APP.stages[S.si] && APP.stages[S.si]._game) || (typeof APP !== "undefined" && APP.id) || ""; t = window.SIM_TITLE || (typeof APP !== "undefined" && APP.title) || ""; } catch (e) {}
      open({ game: g, title: t, sec: info.sec, q: txt(info.q), step: info.step, ans: txt(info.ans), correct: txt(info.correct), exp: txt(el.innerHTML).slice(0, 600), opts: opts });
    };
    el.insertAdjacentElement("afterend", b);
  }
  var mo = new MutationObserver(function () { setTimeout(place, 0); });
  function start() { var app = document.getElementById("app"); if (app) mo.observe(app, { childList: true, subtree: true }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
