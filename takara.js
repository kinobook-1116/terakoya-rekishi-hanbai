/* はじめての宝箱（2026-12-25 木野さん）：無料の「天下統一の相談役」で第1章「織田信長」をクリアすると、宝箱がひとつもらえる（1人1回）。
   宝箱を開くのは items.js（tools/port_rewards.py が書き足す FIRST_BOX）。ここは sim.html で「もらえること」を知らせるだけ。
   もらったあと・ほかの相談役・復習では何も出さない */
(function () {
  function on() { return window.SIM_GAME === "hanbai-sim-tenka" && window.ITEMS && ITEMS.firstBox && ITEMS.firstBox() === "yet"; }
  function add(where, how, html) {
    if (!where) return;
    var e = document.createElement("div"); e.className = "takara"; e.innerHTML = html;
    e.style.cssText = "margin:12px 0;padding:8px 12px;border:2px solid var(--gold);border-radius:12px;background:#fff6dc;font-weight:700;text-align:center";
    where.insertAdjacentElement(how, e);
  }
  function chap1() { return state.mode !== "title" && state.mode !== "final" && !state.review && state.ci === 0; }
  function pill() {
    if (!on() || !chap1() || state.mode !== "scene") return;
    var n = CHAPTERS[0].scenes.length - state.si, p = document.createElement("span");
    p.className = "pill"; p.textContent = n > 1 ? "🎁 宝箱まで あと" + n + "場面" : "🎁 この場面で宝箱！";
    topEl.appendChild(p);
  }
  function title() { if (on()) add(app.querySelector("h1"), "afterend", "🎁 第1章「織田信長」をクリアすると、<b>はじめての宝箱</b>がもらえるよ<br><span class=\"small\">安土・桃山のカードが1枚入っているよ（1人1回）</span>"); }
  function intro() { if (on() && state.ci === 0) add(app.querySelector(".btn.main"), "beforebegin", "🎁 この章をクリアすると、<b>はじめての宝箱</b>！"); }
  function result() {
    if (!on() || !chap1()) return;
    var n = CHAPTERS[0].scenes.length - state.si - 1;
    if (n >= 1 && n <= 3) add(document.querySelector("#res > .btn.main"), "beforebegin", "🎁 あと少しで宝箱！ のこり" + n + "場面");
  }
  function wrap(name, f) { var g = window[name]; window[name] = function () { var r = g.apply(this, arguments); try { f(); } catch (e) { } return r; }; }
  document.addEventListener("engine-ready", function () {
    try {
      if (window.SIM_GAME !== "hanbai-sim-tenka") return;
      wrap("renderTop", pill); wrap("titleScreen", title); wrap("chapterIntro", intro); wrap("finishScene", result);
      if (state.mode === "title") title(); else pill(); /* 合図の前に、もう最初の画面が出ている */
    } catch (e) { }
  });
})();
