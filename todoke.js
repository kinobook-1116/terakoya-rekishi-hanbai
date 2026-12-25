/* 管理人の「問い合わせと報告」の画面（#todoke）。シート「問い合わせ」「報告」の一覧と、「対応済みにする」ボタン（2026-12-25 木野さん）。
   見えるのは、シート「設定」の「管理人」に書いた人だけ（GAS がそのつど確かめる）。読み書きは hanbai.gs の inboxList・inboxSet */
(function () {
  var admin = false, known = false, items = null, url = "", show = "todo", count = null;
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var st = document.createElement("style");
  st.textContent = ".td-t{display:flex;gap:8px;margin:12px 0;flex-wrap:wrap}.td-t button,.td-i button,.td-i a.b{font:inherit;font-weight:700;border:2px solid #1d3557;background:#fff;color:#1d3557;border-radius:99px;padding:6px 14px;cursor:pointer;text-decoration:none}.td-t button[aria-pressed=true],.td-i button.main{background:#1d3557;color:#fff}.td-i button:disabled{opacity:.5}" +
    ".td-i{border:2px solid var(--line);border-left:8px solid #c8463a;border-radius:14px;background:#fff;padding:12px;margin-top:12px;overflow-wrap:anywhere}.td-i.doing{border-left-color:#d9a521}.td-i.done{border-left-color:#2f8f5b}" +
    ".td-i .st{font-weight:800;color:#c8463a}.td-i.doing .st{color:#8a6410}.td-i.done .st{color:#2f8f5b}.td-i p{margin:6px 0 0}.td-i .tx{white-space:pre-wrap;font-size:17px}.td-i .bt{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}";
  document.head.appendChild(st);
  var HEAD = '<p style="margin:0 0 6px"><a href="#home" class="small">← ホーム</a></p><h2>📮 問い合わせと報告</h2>';
  /* 「対応」の列の字から：空＝未対応、「確認中」「対応中」で始まる＝対応中、ほか（対応済み・直した・直さない）＝対応済み。シートの色分けと同じ */
  function state(x) { return !x.state ? "todo" : /^(確認中|対応中)/.test(x.state) ? "doing" : "done"; }
  var NAME = { todo: "未対応", doing: "対応中", done: "対応済み" };
  function badge() { var l = $("todolink"); if (!l) return; l.hidden = !admin; var n = items ? items.filter(function (x) { return state(x) === "todo"; }).length : count; $("todocount").textContent = n == null ? "" : n ? "未対応 " + n + "件" : "未対応はありません"; }

  function page() {
    var el = $("todokeview"); if (!el) return;
    if (!admin) { el.innerHTML = HEAD + '<p class="small">' + (known || !HANBAI.loggedIn() ? "管理人のアカウントでログインすると見られます。" : "読みこんでいます…") + "</p>"; return; }
    if (items) draw(); else el.innerHTML = HEAD + '<p class="small">読みこんでいます…</p>';
    HANBAI.call("inbox").catch(function () { return { err: "net" }; }).then(function (j) {
      if (j && j.ok) { items = j.items; url = j.url; badge(); if (location.hash === "#todoke") draw(); return; }
      if (location.hash !== "#todoke") return;
      el.innerHTML = HEAD + '<p class="small">' + (j && j.err === "op" ? "この画面は、まだ使えません（Apps Script の貼り替えがいります）。" : j && j.err === "login" ? "ログインが切れています。ホームでログインし直してください。" : "読みこめませんでした。時間をおいて、もう一度開いてください。") + "</p>";
    });
  }
  function draw(msg) {
    var n = { todo: 0, doing: 0, done: 0 }; items.forEach(function (x) { n[state(x)]++; });
    var list = items.map(function (x, i) { return [x, i]; }).filter(function (a) { return show === "all" || state(a[0]) === show; });
    $("todokeview").innerHTML = HEAD + '<div class="td-t">' + [["todo", "未対応 " + n.todo], ["doing", "対応中 " + n.doing], ["done", "対応済み " + n.done], ["all", "全部"]].map(function (a) { return '<button type="button" data-s="' + a[0] + '" aria-pressed="' + (show === a[0]) + '">' + a[1] + "</button>"; }).join("") + "</div>" +
      '<p class="small" id="tdmsg" aria-live="polite" style="margin:0;color:#c8463a;font-weight:700">' + (msg || "") + "</p>" +
      (list.length ? list.map(function (a) { return card(a[0], a[1]); }).join("") : '<p class="small">' + (show === "todo" ? "🎉 未対応はありません。" : "ここに入るものは、まだありません。") + "</p>") +
      '<p class="small" style="margin-top:16px"><a href="' + esc(url) + '" target="_blank" rel="noopener">名簿のシート</a>の「問い合わせ」「報告」と同じものです。ThreadsなどのDMは入りません。</p>';
    $("todokeview").querySelectorAll("[data-s]").forEach(function (b) { b.onclick = function () { show = b.dataset.s; draw(); }; });
    $("todokeview").querySelectorAll("[data-to]").forEach(function (b) { b.onclick = function () { put(items[+b.dataset.i], b.dataset.to); }; });
  }
  function card(x, i) {
    var s = state(x), q = x.name === "報告";
    function b(to, label, main) { return '<button type="button" data-i="' + i + '" data-to="' + to + '"' + (main ? ' class="main"' : "") + ">" + label + "</button>"; }
    return '<div class="td-i ' + s + '"><div class="row"><span class="st">' + (s === "done" ? "✓ " : "") + NAME[s] + (x.state && x.state !== NAME[s] ? '<span class="small">（' + esc(x.state) + "）</span>" : "") + '</span><span class="small">' + esc(x.at) + "</span></div>" +
      '<p class="small">' + (q ? "🚨 問題の報告" : "✉️ お問い合わせ") + (x.kind ? "・" + esc(x.kind) : "") + "<br>" + esc(x.mail) + "</p>" + (x.where ? '<p class="small">' + esc(x.where) + "</p>" : "") + '<p class="tx">' + esc(x.text || "（文はありません）") + "</p>" +
      (x.imgs || []).map(function (u, k) { return '<p class="small"><a href="' + esc(u) + '" target="_blank" rel="noopener">添付の画像' + (k + 1) + "を開く</a></p>"; }).join("") +
      '<div class="bt">' + (s === "done" ? b("", "未対応にもどす") : b("対応済み", "対応済みにする", true) + (s === "todo" ? b("対応中", "対応中にする") : b("", "未対応にもどす"))) +
      (/^[^\s@?&]+@[^\s@?&]+$/.test(x.mail) ? '<a class="b" href="mailto:' + esc(encodeURIComponent(x.mail).replace(/%40/g, "@")) + "?subject=" + encodeURIComponent("寺子屋クエスト お問い合わせの件") + '">メールを書く</a>' : "") + "</div></div>";
  }
  function put(x, to) {
    $("todokeview").querySelectorAll("button").forEach(function (b) { b.disabled = true; }); $("tdmsg").textContent = "書きこんでいます…";
    HANBAI.call("inboxset", { name: x.name, row: x.row, id: x.id, to: to }).catch(function () { return { err: "net" }; }).then(function (j) {
      if (j && j.ok) { x.state = to; badge(); if (location.hash === "#todoke") draw(); return; }
      if (j && j.err === "moved") { items = null; page(); setTimeout(function () { if ($("tdmsg")) $("tdmsg").textContent = "シートの行がかわっていたので、読み直しました。もう一度おしてください。"; }, 0); return; }
      if (location.hash === "#todoke") draw(j && j.err === "login" ? "ログインが切れています。ホームでログインし直してください。" : "書きこめませんでした。時間をおいて、もう一度おしてください。");
    });
  }
  window.TODOKE = {
    set: function (on, n) { var was = admin; admin = on; known = true; if (!on) items = null; count = n; badge(); if (location.hash === "#todoke" && on !== was) page(); else if (location.hash === "#todoke" && !on) page(); },
    page: page
  };
})();
