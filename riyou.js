/* 管理人の「利用状況」の画面（#riyou）。見えるのは、シート「設定」の「管理人」に書いた人だけ（GAS がそのつど確かめる）。
   出るのは足し合わせた数だけで、だれの記録かはわからない。数えるのは stat.js、足し合わせるのは hanbai.gs の rollStats */
(function () {
  var admin = false, known = false, data = null, who = "free", order = "qs", open10 = false;
  var GAME = { drill: "ドリル", sim: "相談役", game: "ゲーム" };
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pct(a, b) { return b ? Math.round(a / b * 100) + "%" : "–"; }
  function md(d) { var a = d.split("-"); return +a[1] + "/" + +a[2]; }
  var st = document.createElement("style");
  st.textContent = ".ry h3{font-size:17px;margin:24px 0 6px}.ry-t{display:flex;gap:8px;margin:12px 0}.ry-t button{font:inherit;font-weight:700;border:2px solid #1d3557;background:#fff;color:#1d3557;border-radius:99px;padding:4px 14px;cursor:pointer}.ry-t button[aria-pressed=true]{background:#1d3557;color:#fff}" +
    ".ry-n{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}.ry-n.two{grid-template-columns:1fr 1fr}.ry-n div{background:#fff;border:2px solid var(--line);border-radius:14px;padding:8px 12px}.ry-n b{display:block;font-size:26px;line-height:1.3}" +
    ".ry-w{overflow-x:auto}.ry table{border-collapse:collapse;width:100%;font-size:15px}.ry th{text-align:left;font-size:13px;color:var(--sub);font-weight:500;white-space:nowrap}.ry td,.ry th{padding:5px 8px 5px 0;border-bottom:1px solid var(--line);vertical-align:top}.ry .num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}" +
    ".ry .bar{width:34%;min-width:80px;vertical-align:middle}.ry .bar i{display:block;height:10px;min-width:2px;border-radius:0 4px 4px 0;background:#2a78d6}.ry .sub{display:block;font-size:13px;color:var(--sub)}";
  document.head.appendChild(st);

  function page() {
    var el = $("riyouview"); if (!el) return;
    var h = '<p style="margin:0 0 6px"><a href="#home" class="small">← ホーム</a></p><h2>📊 売り上げと利用状況</h2>';
    if (!admin) { el.innerHTML = h + '<p class="small">' + (known || !HANBAI.loggedIn() ? "管理人のアカウントでログインすると見られます。" : "読みこんでいます…") + "</p>"; return; }
    el.innerHTML = h + '<p class="small">集計しています…</p>';
    HANBAI.call("stats").catch(function () { return { err: "net" }; }).then(function (j) {
      if (location.hash !== "#riyou") return;
      if (j && j.ok) { data = j; draw(); return; }
      el.innerHTML = h + '<p class="small">' + (j && (j.err === "nostat" || j.err === "op") ? "集計は、まだ始まっていません（Apps Script の貼り替えと setupStats がいります）。" : j && j.err === "login" ? "ログインが切れています。ホームでログインし直してください。" : "読みこめませんでした。時間をおいて、もう一度開いてください。") + "</p>";
    });
  }
  function mine(r) { return r[1] === who; }
  function bar(n, max) { return '<td class="bar"><i style="width:' + (max ? n / max * 100 : 0) + '%"></i></td>'; }
  function draw() {
    var days = data.days.filter(mine).sort(function (a, b) { return a[0] < b[0] ? 1 : -1; }), t = days.filter(function (r) { return r[0] === data.today; })[0] || ["", "", 0, 0, 0, 0, 0, 0];
    function plays(r) { return r[3] + r[4] + r[5]; }
    var max = Math.max.apply(null, days.map(plays).concat([1]));
    $("riyouview").innerHTML = '<div class="ry"><p style="margin:0 0 6px"><a href="#home" class="small">← ホーム</a></p><h2>📊 売り上げと利用状況</h2>' + sales() + flow() + '<h3>💪 みんなが苦手な問題</h3>' + qs() + inbox() + '<h3 style="margin-top:28px">🎮 遊ばれ方</h3>' +
      '<p class="small" style="margin:0">だれの記録かは残していません。人数は端末の数なので、2台で遊ぶ人は2人に数えます。管理人の分は入りません。</p>' +
      '<div class="ry-t"><button type="button" data-w="free" aria-pressed="' + (who === "free") + '">無料の人</button><button type="button" data-w="paid" aria-pressed="' + (who === "paid") + '">申し込み済みの人</button></div>' +
      '<div class="ry-n"><div>きょうの人数<b>' + t[2] + '人</b></div><div>遊んだ回数<b>' + plays(t) + '回</b></div><div>正答率<b>' + pct(t[7], t[6]) + "</b></div></div>" +
      "<h3>1日ごと（30日分）</h3>" + (days.length ? '<div class="ry-w"><table><tr><th>日</th><th>遊んだ回数</th><th class="num">回</th><th class="num">人数</th><th class="num">正答率</th></tr>' + days.map(function (r) {
        return "<tr title=\"" + Object.keys(GAME).map(function (k, i) { return GAME[k] + r[3 + i] + "回"; }).join("・") + '"><td>' + md(r[0]) + "</td>" + bar(plays(r), max) + '<td class="num">' + plays(r) + '</td><td class="num">' + r[2] + '</td><td class="num">' + pct(r[7], r[6]) + "</td></tr>";
      }).join("") + "</table></div>" : '<p class="small">まだ記録がありません。</p>') +
      "<h3>相談役：どこでやめたか</h3>" + sims() +
      '<p class="small" style="margin-top:16px">全部の数は<a href="' + esc(data.url) + '" target="_blank" rel="noopener">集計のシート</a>にあります。</p></div>';
    $("riyouview").querySelectorAll("[data-o]").forEach(function (b) { b.onclick = function () { order = b.dataset.o; var y = window.scrollY; draw(); window.scrollTo(0, y); }; });
    if ($("rymore")) $("rymore").onclick = function () { open10 = true; var y = window.scrollY; draw(); window.scrollTo(0, y); };
    $("riyouview").querySelectorAll("[data-w]").forEach(function (b) { b.onclick = function () { who = b.dataset.w; draw(); }; });
  }
  function yen(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ",") + "円"; }
  function sales() {
    var s = data.sales || { err: 1 }, h = '<h3 style="margin-top:10px">💰 売り上げ</h3>';
    if (s.err) return h + '<p class="small">' + (s.err === "nokey" ? "Stripe の鍵がまだ入っていません。" : "Stripe から読みこめませんでした。時間をおいて、もう一度開いてください。") + "</p>";
    return h + (s.test ? '<p class="small">いまはテスト用の鍵の数字です。</p>' : "") + '<div class="ry-n two"><div>きょう<b>' + yen(s.day) + "</b></div><div>今月<b>" + yen(s.month) + '</b></div></div><div class="ry-n" style="margin-top:8px"><div>買い切り<b>' + s.life + "人</b></div><div>1時代<b>" + s.one + "件</b></div>" + (s.days ? "<div>40日プラン<b>" + s.days + "人</b></div>" : "") + "<div>月額<b>" + s.sub + "人</b></div><div>月額の解約<b>" + s.stop + "人</b></div></div>" +
      '<p class="small" style="margin:6px 0 0">Stripe の手数料と返金は引いていません。' + (s.renew ? "月額の2回目からの分（今月 " + yen(s.renew) + "）は、割引前の値段で足しています。" : "") + (s.free ? "割引で0円の申し込みが、ほかに" + s.free + "件あります。" : "") + "</p>";
  }
  /* 前の段から何%が進んだか */
  function flow() {
    var f = data.flow; if (!f) return "";
    var a = [["ログインした", f.login], ["無料の相談役を始めた", f.start], ["最後まで遊んだ", f.done], ["買った", f.buy]], max = Math.max.apply(null, a.map(function (x) { return x[1] || 0; }).concat([1]));
    return '<h3>🚶 お客さんの流れ</h3><div class="ry-w"><table><tr><th></th><th></th><th class="num">人数</th><th class="num">前の段から</th></tr>' + a.map(function (x, i) {
      var p = i ? a[i - 1][1] : 0; return "<tr><td>" + x[0] + "</td>" + bar(x[1] || 0, max) + '<td class="num">' + (x[1] == null ? "–" : x[1]) + '</td><td class="num">' + (i && p && x[1] != null && x[1] <= p ? pct(x[1], p) : "–") + "</td></tr>";
    }).join("") + '</table></div><p class="small" style="margin:6px 0 0">集計を始めてからの合計です。「買った」は Stripe の人数、ほかは端末の数です。</p>';
  }
  function inbox() {
    var b = data.inbox; if (!b) return "";
    return '<h3>📮 まだ対応していないもの</h3><div class="ry-n two"><div>問題の報告<b>' + b["報告"] + "件</b></div><div>お問い合わせ<b>" + b["問い合わせ"] + '件</b></div></div><p class="small" style="margin:6px 0 0"><a href="#todoke">問い合わせと報告の一覧を開く</a></p>';
  }
  function sims() {
    var by = {}; data.sims.filter(mine).forEach(function (r) { (by[r[0]] = by[r[0]] || []).push(r); });
    var ids = Object.keys(by); if (!ids.length) return '<p class="small">まだ記録がありません。</p>';
    function sum(a) { return a.reduce(function (n, r) { return n + r[5]; }, 0); }
    return ids.sort(function (a, b) { return sum(by[b]) - sum(by[a]); }).map(function (id, i) {
      var a = by[id], all = sum(a), done = sum(a.filter(function (r) { return r[2] === "done"; })), rest = a.filter(function (r) { return r[2] !== "done"; }).sort(function (x, y) { return x[2] - y[2]; }), max = Math.max.apply(null, rest.map(function (r) { return r[5]; }).concat([1]));
      return "<details" + (i ? "" : " open") + '><summary style="font-weight:700;cursor:pointer;padding:4px 0">' + esc(a[0][3]) + "：" + all + "人が開き、" + done + "人が最後まで（" + pct(done, all) + "）</summary>" +
        (rest.length ? '<div class="ry-w"><table><tr><th>最後に見ていた場面</th><th></th><th class="num">人数</th></tr>' + rest.map(function (r) { return "<tr><td>" + esc(r[4]) + "</td>" + bar(r[5], max) + '<td class="num">' + r[5] + "</td></tr>"; }).join("") + "</table></div>" : "") + "</details>";
    }).join("") + '<p class="small" style="margin:6px 0 0">いま遊んでいるとちゅうの人も、最後に見ていた場面に入ります。</p>';
  }
  function qs() {
    var list = data[order], more = open10 ? list : list.slice(0, 10), hard = order === "hard";
    return '<div class="ry-t"><button type="button" data-o="qs" aria-pressed="' + !hard + '">間違いが多い順</button><button type="button" data-o="hard" aria-pressed="' + hard + '">解きにくそうな順</button></div>' +
      '<p class="small" style="margin:0">' + (hard ? "「わからない」を押した人と、ヒントを見た人の割合が高い順です。" : "正答率の低い順です。") + data.min + "人以上が答えた問題を100問まで。はじめて解いたときの答えだけを数えます。</p>" +
      (!list.length ? '<p class="small">まだ、' + data.min + "人以上が答えた問題" + (hard ? "で、「わからない」やヒントの記録があるもの" : "") + "がありません。</p>" :
      '<div class="ry-w"><table><tr><th>問題</th><th class="num">正答率</th><th class="num">わから<br>ない</th><th class="num">ヒント</th><th class="num">人数</th></tr>' + more.map(function (r) {
        return "<tr><td>" + esc(r[2]) + '<span class="sub">' + esc(name(r[0]) + "・" + r[1] + (r[3] ? "・" + r[3] : "")) + '</span></td><td class="num">' + pct(r[5], r[4]) + '</td><td class="num">' + pct(r[7], r[4]) + '</td><td class="num">' + pct(r[8], r[4]) + '</td><td class="num">' + r[4] + "</td></tr>";
      }).join("") + "</table></div>" + (list.length > more.length ? '<div class="ry-t"><button type="button" id="rymore">あと' + (list.length - 10) + "問を見る</button></div>" : ""));
  }
  /* ゲームの id → 読める名前（ドリルは時代の名前、相談役・ゲームは一覧の題名） */
  function name(id) {
    var e = typeof ERAS !== "undefined" && ERAS.filter(function (x) { return "drill-" + x[0] === id; })[0]; if (e) return e[1] + "のドリル";
    var s = data.sims.filter(function (r) { return r[0] === id; })[0]; return s ? s[3] : id;
  }
  window.RIYOU = {
    set: function (on) { var was = admin; admin = on; known = true; $("statlink").hidden = !on; if (!on) data = null; if (location.hash === "#riyou" && (on !== was || !on)) page(); },
    page: page
  };
})();
