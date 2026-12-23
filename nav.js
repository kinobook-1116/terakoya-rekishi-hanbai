/* 販売版の下のメニュー（ホーム・復習・単語帳・相棒・お宝カード）。index.html と play.html で読む。
   Android の戻る・ホームのボタン（ナビゲーションバー）や iPhone の下のバーとかさならないように、
   viewport-fit=cover ＋ env(safe-area-inset-bottom) で下にすき間をとる */
(function () {
  var IS_HOME = /(^|\/)(index\.html)?$/.test(location.pathname);
  var TABS = [["home", "🏠", "ホーム"], ["review", "🔁", "復習"], ["bm", "📖", "単語帳"], ["buddy", "🐾", "相棒"], ["item", "🎴", "お宝カード"]];
  var IS_REVIEW = /(play|sim)\.html$/.test(location.pathname) && /[?&]review=1/.test(location.search);
  var css = ".nv-bar{position:fixed;left:0;right:0;bottom:0;z-index:9100;display:flex;justify-content:space-around;background:#fffdf7;border-top:2px solid #e6d9bf;" +
    "padding:6px max(6px,env(safe-area-inset-left)) max(10px,calc(6px + env(safe-area-inset-bottom))) max(6px,env(safe-area-inset-right));box-shadow:0 -4px 14px rgba(0,0,0,.08)}" +
    ".nv-bar button{flex:1;max-width:150px;display:flex;flex-direction:column;align-items:center;gap:2px;background:none;border:0;border-radius:12px;padding:4px 2px;font:800 12px/1.2 'M PLUS 1p',sans-serif;color:#6f6151;cursor:pointer;min-height:48px}" +
    ".nv-bar button .i{font-size:24px;line-height:28px;height:28px;display:block}.nv-bar button .i img{height:30px;width:auto;margin-top:-2px}" +
    ".nv-bar button.on{background:#fbefd6;color:#2b2622}" +
    "body.nv-has-bar{padding-bottom:calc(84px + env(safe-area-inset-bottom))}body.nv-has-bar.it-stat-on{padding-bottom:calc(120px + env(safe-area-inset-bottom))}" +
    "body.nv-has-bar .bd-float.bd-corner:not(.bd-free){bottom:calc(90px + env(safe-area-inset-bottom))!important}body.nv-has-bar.it-stat-on .bd-float.bd-corner:not(.bd-free){bottom:calc(126px + env(safe-area-inset-bottom))!important}";
  function viewportFit() {
    var m = document.querySelector('meta[name="viewport"]');
    if (m && m.content.indexOf("viewport-fit") < 0) m.content += ",viewport-fit=cover";
  }
  function petIcon() {
    try {
      var u = (JSON.parse(localStorage.getItem("hanbai-user") || "null") || {}).email || "";
      var s = JSON.parse(localStorage.getItem("hanbai-buddy:" + u) || "null");
      if (s && s.cur) return '<img src="img/buddy/' + s.cur + '_1.webp" alt="">';
    } catch (e) { }
    return "🐾";
  }
  var bar = null;
  function active(v) { if (bar) bar.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.k === v); }); }
  function mount() {
    viewportFit();
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    bar = document.createElement("nav"); bar.className = "nv-bar hk-bar"; /* hk-bar：items.js がコインの帯をここに入れる */ bar.setAttribute("aria-label", "メニュー");
    bar.innerHTML = TABS.map(function (t) { return '<button type="button" data-k="' + t[0] + '"><span class="i">' + (t[0] === "buddy" ? petIcon() : t[1]) + '</span>' + t[2] + '</button>'; }).join("");
    bar.onclick = function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var k = b.dataset.k;
      if (k === "bm") { if (window.HUBKIT && HUBKIT.open) HUBKIT.open("bm"); return; }
      if (k === "review") { location.href = "play.html?review=1"; return; }
      if (IS_HOME) { location.hash = k; } else location.href = "index.html#" + k;
    };
    document.body.appendChild(bar); document.body.classList.add("nv-has-bar", "hk-has-bar");
    if (IS_HOME) active((location.hash || "#home").slice(1)); else if (IS_REVIEW) active("review");
  }
  window.NAV = { active: active, refreshPet: function () { if (bar) bar.querySelector('[data-k="buddy"] .i').innerHTML = petIcon(); } };
  viewportFit();
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
