/* 管理人の「割引コード」の画面（#waribiki）。見えるのは、名簿のスプレッドシートのシート「設定」の「管理人」に書いた人だけ。
   管理人かどうかは GAS がそのつど確かめるので、ここの表示を書きかえても、ほかの人はコードを作れない。コードの正本は Stripe */
(function () {
  var admin = false, known = false, data = null, busy = false;
  var KIND = { life: "全時代の買い切り", month: "月額", one: "1時代の買い切り" };
  var ERR = {
    admin: "管理人のアカウントではありません。", login: "ログインが切れています。ホームでログインし直してください。", nokey: "Stripe の鍵がまだ入っていません。",
    perm: "Stripe の鍵に、クーポンとプロモーションコードの権限がありません。", code: "コードは、英字・数字・- で4〜20文字にしてください。", n: "割引の大きさを確かめてください（%は1〜100）。",
    until: "期限は、きょうからあとの日にしてください。", low: "割引後が1〜49円になる値段があります。Stripe は、0円か50円以上でないと受け付けません。", same: "同じコードが、いま使えるコードの中にあります。",
    nolink: "支払いリンクがまだありません。先に makeStripe を実行してください。", input: "入力を確かめてください。"
  };
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function yen(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ",") + "円"; }
  function day(d) { var a = d.split("-"); return +a[0] + "年" + +a[1] + "月" + +a[2] + "日"; }
  var css = ".wr label{display:block;font-weight:700;margin-top:12px}.wr input,.wr select{font:inherit;padding:8px;border:2px solid var(--line);border-radius:10px;background:#fff;max-width:100%}.wr .r{display:flex;gap:8px;align-items:center;flex-wrap:wrap}" +
    ".wr-pre{margin:14px 0 0;padding:10px 12px;border-radius:12px;background:#f3ead9;font-weight:700}.wr-pre.free{background:#fbe3df}.wr-msg{margin:8px 0 0;color:#c8463a;font-weight:700}" +
    ".wr-b{background:#1d3557;color:#fff;border:0;border-radius:12px;padding:12px 20px;font:inherit;font-weight:800;margin-top:12px;cursor:pointer}.wr-b.sub{background:#fff;color:#1d3557;border:2px solid #1d3557;padding:6px 12px;margin:0;font-size:15px}.wr-b:disabled{opacity:.4}" +
    ".wr-c{border-top:1px solid var(--line);padding:12px 0}.wr-c.off{opacity:.55}.wr-c b{font-size:19px;letter-spacing:.04em;word-break:break-all}.wr-c p{margin:2px 0 0}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function months(m) { return m === 0 ? "ずっと" : m === 1 ? "最初の1か月だけ" : "最初の" + m + "か月"; }
  function what(c) { return !c.kind ? "Stripe の画面で作ったコード" : KIND[c.kind] + "を" + (c.off === "pct" ? c.n + "%引き" : yen(c.n) + "引き") + (c.kind === "month" ? "（" + months(c.months) + "）" : ""); }
  function call(op, d, msg) {
    if (busy) return Promise.resolve(false); busy = true;
    return HANBAI.call(op, d).catch(function () { return { err: "net" }; }).then(function (j) {
      busy = false;
      if (j && j.ok) { data = j; return true; }
      msg(j && j.err === "net" ? "通信できませんでした。できたかどうかは、画面を開き直して一覧で確かめてください。" : (ERR[j && j.err] || "うまくいきませんでした。") + (j && j.detail ? "（" + j.detail + "）" : "")); return false;
    });
  }
  function page() {
    var el = $("wariview"); if (!el) return;
    var h = '<p style="margin:0 0 6px"><a href="#home" class="small">← ホーム</a></p><h2>🔑 割引コード</h2>';
    if (!admin) { el.innerHTML = h + '<p class="small">' + (known || !HANBAI.loggedIn() ? "管理人のアカウントでログインすると使えます。" : "読みこんでいます…") + "</p>"; return; }
    el.innerHTML = h + '<p class="small" id="wrload">読みこんでいます…</p>';
    call("codes", {}, function (t) { if ($("wrload")) $("wrload").textContent = t; }).then(function (ok) { if (ok && location.hash === "#waribiki") draw(); });
  }
  function draw(done) {
    var el = $("wariview");
    el.innerHTML = '<div class="wr"><p style="margin:0 0 6px"><a href="#home" class="small">← ホーム</a></p><h2>🔑 割引コード</h2>' +
      (data.test ? '<p class="wr-pre" style="margin:0 0 10px">いまはテスト用です。ここで作ったコードは、本番の支払いでは使えません。</p>' : "") +
      '<p class="small" style="margin:0">作ったコードをお客さんに伝えると、支払い画面で入れて安くできます。</p>' + (done ? '<p class="wr-pre" style="background:#e1f3e8" role="status">' + esc(done) + "</p>" : "") +
      '<label for="wrcode">コード（英字・数字・-）</label><div class="r"><input id="wrcode" maxlength="20" autocomplete="off" autocapitalize="characters" placeholder="HARU2027" style="width:12em"><button type="button" class="wr-b sub" id="wrauto">おまかせ</button></div>' +
      '<label for="wrkind">どれを安くする</label><select id="wrkind"><option value="life">全時代の買い切り</option><option value="month">月額</option><option value="one">1時代の買い切り（どの時代でも）</option></select>' +
      '<label for="wrn">いくら安くする</label><div class="r"><input id="wrn" type="number" inputmode="numeric" min="1" style="width:7em"><select id="wroff" aria-label="単位"><option value="yen">円引き</option><option value="pct">%引き</option></select></div>' +
      '<div id="wrmbox" hidden><label for="wrmonths">割引が続く期間</label><select id="wrmonths"><option value="1">最初の1か月だけ</option><option value="3">最初の3か月</option><option value="6">最初の6か月</option><option value="12">最初の12か月</option><option value="0">ずっと</option></select></div>' +
      '<label for="wruntil">使える期限（空なら、なし）</label><input id="wruntil" type="date"><label for="wrmax">使える回数・みんなで合わせて（空なら、制限なし）</label><input id="wrmax" type="number" inputmode="numeric" min="1" style="width:7em">' +
      '<label for="wrmemo">メモ（自分用）</label><input id="wrmemo" maxlength="100" placeholder="noteの読者用" style="width:100%">' +
      '<div class="wr-pre" id="wrpre" hidden></div><p class="wr-msg" id="wrmsg" aria-live="polite"></p><button type="button" class="wr-b" id="wradd">このコードを作る</button>' +
      '<h2 style="margin-top:26px">作ったコード</h2><p class="wr-msg" id="wrmsg2" aria-live="polite"></p>' + (data.codes.length ? data.codes.map(function (c) {
        return '<div class="wr-c' + (c.state === "使える" ? "" : " off") + '"><div class="row"><b>' + esc(c.code) + "</b><span>" + esc(c.state) + "</span></div><p>" + esc(what(c)) + '</p><p class="small">' + c.used + "回使われた" + (c.max ? "（" + c.max + "回まで）" : "") + "・" + (c.until ? day(c.until) + "まで" : "期限なし") + (c.memo ? "・" + esc(c.memo) : "") + "</p>" +
          (c.state === "使える" ? '<button type="button" class="wr-b sub" style="margin-top:6px" data-stop="' + esc(c.id) + '">止める</button>' : "") + "</div>";
      }).join("") : '<p class="small">まだありません。</p>') + "</div>";
    ["wrkind", "wrn", "wroff", "wrmonths"].forEach(function (k) { $(k).oninput = $(k).onchange = preview; });
    $("wrauto").onclick = function () { var a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", r = crypto.getRandomValues(new Uint32Array(8)), t = ""; r.forEach(function (x) { t += a[x % a.length]; }); $("wrcode").value = t; };
    $("wradd").onclick = add;
    el.querySelectorAll("[data-stop]").forEach(function (b) { b.onclick = function () { stop(b); }; });
  }
  /* 作る前に、割引後の値段を見せる */
  function preview() {
    var kind = $("wrkind").value, n = +$("wrn").value, pct = $("wroff").value === "pct", el = $("wrpre"), seen = {};
    $("wrmbox").hidden = kind !== "month"; $("wrmsg").textContent = "";
    if (!(n >= 1) || n % 1 || (pct && n > 100)) { el.hidden = true; return; }
    var free = false, rows = data.items.filter(function (p) { return p.kind === kind && !seen[p.price] && (seen[p.price] = 1); }).sort(function (a, b) { return a.price - b.price; }).map(function (p) {
      var x = pct ? Math.round(p.price * (100 - n) / 100) : Math.max(0, p.price - n); if (!x) free = true; return yen(p.price) + " → " + (x ? yen(x) : "0円（無料）");
    });
    el.hidden = !rows.length; el.className = "wr-pre" + (free ? " free" : ""); el.innerHTML = rows.map(esc).join("<br>") + (kind === "month" ? "<br>" + months(+$("wrmonths").value) : "") + (free ? "<br>無料になる値段があります。" : "");
  }
  function add() {
    var b = $("wradd"), m = $("wrmsg"), code = $("wrcode").value.trim().toUpperCase(); m.textContent = ""; b.disabled = true; b.textContent = "作っています…";
    call("codeadd", { code: code, kind: $("wrkind").value, off: $("wroff").value, n: $("wrn").value, months: $("wrmonths").value, until: $("wruntil").value, max: $("wrmax").value, memo: $("wrmemo").value }, function (t) { m.textContent = t; }).then(function (ok) {
      b.disabled = false; b.textContent = "このコードを作る"; if (ok) { draw("「" + code + "」を作りました。"); $("wariview").scrollIntoView(); }
    });
  }
  /* 止めると元にもどせないので、2回おしてもらう */
  function stop(b) {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "本当に止める（元にもどせません）"; return; }
    b.disabled = true; call("codestop", { id: b.dataset.stop }, function (t) { $("wrmsg2").textContent = t; }).then(function (ok) { if (ok) draw("コードを止めました。もう使った人の割引は変わりません。"); else b.disabled = false; });
  }
  window.WARIBIKI = {
    set: function (on) { var was = admin; admin = on; known = true; $("adminlink").hidden = !on; if (!on) data = null; if (location.hash === "#waribiki" && (on !== was || !on)) page(); },
    page: page
  };
})();
