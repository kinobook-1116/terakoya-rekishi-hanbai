/* 規約などのページ：<span data-mail> に、config.js の MAIL を入れる。空のあいだは黄色い記入欄のまま */
(function () {
  var m = (window.HANBAI_CFG || {}).MAIL; if (!m) return;
  document.querySelectorAll("[data-mail]").forEach(function (el) { var a = document.createElement("a"); a.href = "mailto:" + m; a.textContent = m; el.replaceWith(a); });
})();
