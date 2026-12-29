/* 申し込みの画面（ホームの帯、#plan、支払いのあとの #thanks）。
   値段・日付・支払いページのURLは、すべて GAS（スプレッドシートの「商品」「設定」）から来る。ここには書かない。
   売り出す前（shop が来ないとき）と、古い GAS のときは、何も出さない。
   無料お試しは 2026-12-24 にやめた（「設定」の「無料の日数」が0）。日数を入れれば、お試しの案内ももどる */
(function () {
  var info = null, asked = false;
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function yen(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ",") + "円"; }
  function day(d) { var a = d.split("-"); return +a[1] + "月\u2060" + +a[2] + "日"; } // 間の見えない字は、月と日のあいだで行が分かれないように
  function fullDay(d) { return +d.split("-")[0] + "年" + day(d); }
  var css = ".sp-bar{border-radius:14px;padding:12px 14px;background:#e1f3e8;border:2px solid #bfe3cc}.sp-bar.soon{background:#fff8e1;border-color:#f0d58a}.sp-bar b{font-weight:800}" +
    ".sp-bar p{margin:0}.sp-bar .small{margin-top:4px}" +
    ".sp-camp{margin-top:10px;padding:10px 12px;border-radius:10px;background:#fff;border:2px solid #e58aa0}.sp-plan.camp{border:3px solid #d4607c;background:#fff7f9}.sp-tag.camp{background:#c23f60}" +
    ".sp-end{display:flex;gap:14px;align-items:center}.sp-end img{width:92px;height:auto;flex:none}" +
    ".sp-btn{display:inline-block;margin-top:10px;background:#1d3557;color:#fff;border:0;border-radius:12px;padding:12px 20px;font-size:16px;font-weight:800;line-height:1.4;text-decoration:none;cursor:pointer}" +
    ".sp-btn.sub{background:#fff;color:#1d3557;border:2px solid #1d3557}.sp-btn[aria-disabled=true]{opacity:.4;cursor:default}" +
    ".sp-plan{border:2px solid var(--line);border-radius:16px;padding:16px;background:#fff;margin-top:14px}.sp-plan.best{border:3px solid #b8862b;background:#fffaf0}" +
    ".sp-plan h3{margin:0;font-size:18px;font-weight:800;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.sp-tag{font-size:13px;font-weight:800;background:#b8862b;color:#fff;border-radius:99px;padding:2px 10px}.sp-tag.kinen{background:#c8463a}" +
    ".sp-price{font-weight:800;font-size:34px;line-height:1.3;margin:4px 0}.sp-price small{font-size:15px;font-weight:700;color:var(--sub)}.sp-plan.sub .sp-price{font-size:25px}" +
    ".sp-plan ul{margin:8px 0 0;padding-left:1.3em}.sp-plan li{margin:3px 0}" +
    ".sp-ones summary{cursor:pointer;font-weight:800;padding:4px 0}.sp-one{display:flex;align-items:center;gap:10px;border-top:1px solid var(--line);padding:8px 0;flex-wrap:wrap}.sp-one.on{background:#fff8e1}.sp-one b{flex:1;min-width:110px}.sp-one .sp-btn{margin:0;padding:8px 12px;font-size:15px;white-space:nowrap}" +
    ".sp-ok{display:flex;gap:10px;align-items:flex-start;margin-top:16px;padding:12px;border-radius:12px;background:#f3ead9;font-weight:700}.sp-ok input{width:22px;height:22px;flex:none;margin:2px 0 0}" +
    ".sp-law{margin:18px 0 0;font-size:15px}.sp-law div{border-top:1px solid var(--line);padding:10px 0}.sp-law dt{font-weight:800}.sp-law dd{margin:2px 0 0}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function plans() { return info && info.shop && info.shop.plans || {}; }
  /* 受験応援プラン（40日・1回払い）。GAS が、申し込める日だけ値段をよこす。もう使っている人・月額の人には出さない */
  function camp() { var D = plans().days, p = state(); return D && ["none", "ended", "trial", "some"].indexOf(HANBAI.loggedIn() ? p.kind : "none") >= 0 ? D : null; }
  function campBar() { var D = camp(); return D ? '<div class="sp-camp"><p><b>🌸 受験応援プラン：全時代が' + D.days + "日間 " + yen(D.price) + '</b></p><p class="small">1回払いで、自動更新はありません。' + (D.until ? "お申し込みは" + day(D.until) + "まで。" : "") + '<a href="#plan">くわしく（おうちの人へ）</a></p></div>' : ""; }
  function state() { return info && info.plan || { kind: "none" }; }
  /* ばら売りで買える時代（もう持っている時代は出さない）。[[id, 名前, {price,count,url}]…] */
  function ones() { var o = info && info.shop && info.shop.one || {}, mine = state().eras || []; return (typeof ERAS === "undefined" ? [] : ERAS).filter(function (e) { return o[e[0]] && mine.indexOf(e[0]) < 0; }).map(function (e) { return [e[0], e[1], o[e[0]]]; }); }
  function portal(label, cls) { var u = info && info.shop && info.shop.portal; return u ? '<a class="' + (cls || "") + '" href="' + esc(u) + '" target="_blank" rel="noopener">' + label + "</a>" : ""; }

  /* 相棒とカード（この端末の記録。クラウドから読みこんだあとに描き直す） */
  function mine() {
    var o = { name: "", img: "", cards: 0 };
    try {
      var u = (HANBAI.user() || {}).email || "", b = JSON.parse(localStorage.getItem("hanbai-buddy:" + u) || "null"), it = JSON.parse(localStorage.getItem("hanbai-items:" + u) || "null");
      if (b && b.cur && b.pets[b.cur] && /^[a-z]+$/.test(b.cur)) {
        var p = b.pets[b.cur], lv = [0, 10, 30, 70, 150].filter(function (x) { return (p.xp || 0) >= x; }).length; // 位は buddy.js の TH と同じ
        o.name = p.name || ""; o.img = "img/buddy/" + b.cur + "_" + lv + ".webp";
      }
      if (it && it.own) o.cards = Object.keys(it.own).filter(function (k) { return it.own[k]; }).length;
    } catch (e) { }
    return o;
  }

  /* ホームの帯 */
  function bar() {
    var el = $("planbar"); if (!el) return;
    var p = state(), h = "", soon = false, more = '<a class="sp-btn sub" href="#plan">おうちの人へ：申し込みのご案内</a>';
    if (!info || !info.shop) { el.hidden = true; return; }
    if (!HANBAI.loggedIn() && weeks()) {
      h = "<p><b>🎁 はじめの" + weeks() + "は、全時代が無料</b></p><p class=\"small\">Googleでログインした日から使えます。カードの登録はいりません。期限が来ると自動で止まり、料金はかかりません。</p><p class=\"small\"><a href=\"#plan\">そのあとの料金（おうちの人へ）</a></p>";
    } else if (!HANBAI.loggedIn() || p.kind === "none") {
      h = '<p><b>全時代で遊ぶには</b></p><p class="small">まずは、無料の「天下統一の相談役」でためしてみてください。</p><p class="small"><a href="#plan">申し込みのご案内（おうちの人へ）</a></p>';
    } else if (p.kind === "trial") {
      soon = p.left <= 3;
      h = "<p><b>🎁 無料でお試し中：" + (p.left ? "あと" + p.left + "日" : "きょうまで") + "</b>（" + day(p.until) + "まで）</p><p class=\"small\">全時代で遊べます。期限が来ると自動で止まり、料金はかかりません。" + (soon ? "相棒とカードの記録は、そのあとも残ります。" : "") + "</p>" + (soon ? more : "<p class=\"small\"><a href=\"#plan\">続けて使うには（おうちの人へ）</a></p>");
    } else if (p.kind === "ended") {
      var m = mine(), who = m.name ? "相棒の「" + esc(m.name) + "」" : m.img ? "相棒" : "", keep = [who, m.cards ? "お宝カード" + m.cards + "種類" : ""].filter(String).join("と、");
      soon = true;
      h = '<div class="sp-end">' + (m.img ? '<img src="' + esc(m.img) + '" alt="">' : "") + "<div><p><b>" + (p.was === "trial" ? "無料のお試しは" + day(p.until) + "で終わりました" : p.was === "days" ? "受験応援プランは" + day(p.until) + "で終わりました" : "月額のご利用は" + day(p.until) + "で終わりました") + "</b></p><p class=\"small\">" +
        (keep ? keep + "は、消えずに待っています。申し込むと、続きから遊べます。" : "これまでの記録は残っています。申し込むと、続きから遊べます。") + (p.state === "failed" ? "引き落としができなかったため止まっています。" + portal("カードを変更する") : "") + "</p>" + more + "</div></div>";
    } else if (p.kind === "month") {
      soon = p.state === "failed";
      h = p.state === "failed" ? "<p><b>⚠️ 月額の引き落としができませんでした</b></p><p class=\"small\">" + day(p.until) + "までは、このまま使えます。おうちの人に、カードを確かめてもらってください。</p>" + portal("月額の解約・カードの変更", "sp-btn")
        : "<p><b>月額で利用中</b>（" + (p.state === "canceled" ? "解約済み。" + day(p.until) + "まで使えます" : "次の更新日 " + day(p.until)) + "）</p><p class=\"small\">" + portal("月額の解約・カードの変更") + (plans().life ? '　<a href="#plan">買い切りにかえる</a>' : "") + "</p>";
    } else if (p.kind === "pass" && p.until) h = "<p><b>" + (p.days ? "🌸 受験応援プラン：" : "") + fullDay(p.until) + "まで使えます</b></p><p class=\"small\"><a href=\"#plan\">そのあとも使うには（おうちの人へ）</a></p>";
    else if (p.kind === "some") h = '<p class="small" style="margin:0">他の時代も遊ぶには　<a href="#plan">申し込みのご案内（おうちの人へ）</a></p>';
    else { el.hidden = true; return; } // 買い切り・期限なし
    el.hidden = false; el.innerHTML = '<div class="sp-bar' + (soon ? " soon" : "") + '">' + h + campBar() + "</div>";
  }
  /* 無料お試しの長さ。お試しがないときは空 */
  function weeks() { var n = info.shop.trialDays; return !n ? "" : n % 7 ? n + "日間" : n / 7 + "週間"; }

  /* 申し込みの画面 */
  function page() {
    var el = $("planview"); if (!el) return;
    var ps = plans(), L = ps.life, M = ps.month, D = camp(), p = state(), login = HANBAI.loggedIn();
    var h = '<p style="margin:0 0 6px"><a href="#home" class="small">← ホーム</a></p><h2>おうちの人へ：申し込みのご案内</h2>';
    if (!info) { el.innerHTML = h + (asked ? '<p class="small">読みこめませんでした。時間をおいて、開き直してください。</p>' : '<p class="small">読みこんでいます…</p>'); return; }
    var O = p.kind === "month" ? [] : ones(), pick = (location.hash.match(/^#plan-([a-z0-9]+)$/) || [])[1];
    if (!L && !M && !D && !O.length) { el.innerHTML = h + '<p class="small">ただいま準備中です。</p>'; return; }
    if (p.kind === "life" || (p.kind === "pass" && !p.until)) { el.innerHTML = h + "<p>全時代を使えるようになっています。申し込みはいりません。</p>"; return; }
    if (p.kind === "month") M = null; // 二重に申し込まない
    if (p.kind === "trial") h += '<p class="small">無料のお試しは' + fullDay(p.until) + "までです。申し込まなければ自動で止まり、料金はかかりません。いま申し込むと、お試しの残りを待たずに、有料の利用が始まります。</p>";
    else if (!login) h += '<p class="small">' + (weeks() ? "はじめの" + weeks() + "は、カードの登録なしで全時代を無料で使えます。まずはお試しください。" : "") + "申し込みは、お子さんが使うGoogleアカウントでログインしてからできます。</p>";
    else if (p.kind === "ended") h += '<p class="small">相棒・コイン・お宝カード・復習の記録は、そのまま残っています。申し込むと、続きから使えます。</p>';
    if (p.kind === "month") h += '<p class="small">いまは月額で利用中です。買い切りにすると、月額は自動で解約され、次の引き落としはありません（すでにお支払い済みの分は、返金がありません）。</p>';
    if (p.kind === "pass" && p.days) h += '<p class="small">いまは受験応援プランで、' + fullDay(p.until) + "まで全時代を使えます。自動更新はありません。続けて使いたいときは、終わるころに申し込むと、期間が重なりません。</p>";
    if (D) h += '<div class="sp-plan camp"><h3>🌸 受験応援プラン（全時代・' + D.days + "日間）" + (D.until ? '<span class="sp-tag camp">' + day(D.until) + "まで受付</span>" : "") + '</h3><p class="sp-price">' + yen(D.price) + "<small>（税込・1回だけ）</small></p>" +
      "<ul>" + (ps.month && ps.month.price === D.price ? "<li>通常は1か月" + yen(D.price) + "のところ、今だけ" + D.days + "日間使えます</li>" : "") + "<li>きょう申し込むと、<b>" + fullDay(D.end) + "まで</b>使えます</li><li>期間が終わると自動で止まります。自動更新も、解約の手続きもありません</li><li>育てた相棒と集めたカードの記録は、終わったあとも残ります</li>" + (L ? "<li>受験のあとも使うなら、期限のない買い切り（" + yen(L.price) + "）をどうぞ。あとから買い切りにしても、このプランの分は引かれません</li>" : "") + "</ul>" + btn("days", D, "受験応援プラン " + yen(D.price) + "の支払い画面へ") + "</div>";
    var kinen = L && L.next && L.next.price > L.price;
    if (L) h += '<div class="sp-plan best"><h3>全時代の買い切り ' + (M ? '<span class="sp-tag">おすすめ</span>' : "") + (kinen ? '<span class="sp-tag kinen">公開記念</span>' : "") + '</h3><p class="sp-price">' + yen(L.price) + "<small>（税込・1回だけ）</small></p>" +
      (kinen ? '<p style="margin:0;font-weight:700">' + fullDay(L.until) + "まで。" + day(L.next.from) + "からは" + yen(L.next.price) + "になります。</p>" : "") +
      "<ul><li>" + (info.shop.eras >= 14 ? "原始から昭和まで、全14時代" : "いま公開中の時代と、これから増える時代の全部") + "を、期限なしで使えます</li><li>自動の引き落としはありません</li>" + (M ? "<li>月額を1年続けると" + yen(M.price * 12) + "。" + (Math.floor(L.price / M.price) + 1) + "か月以上使うなら、買い切りの方が安くなります</li>" : "") + "<li>育てた相棒と集めたカードも、そのまま続きから</li></ul>" + btn("life", L, "買い切り " + yen(L.price) + "の支払い画面へ") + "</div>";
    if (M) h += '<div class="sp-plan sub"><h3>月額（全時代）</h3><p class="sp-price">' + yen(M.price) + "<small>（税込・1か月ごと）</small></p><ul><li>入試やテストの前など、短い間だけ使いたい方に</li><li>月初からではなく、申し込んだ日から1か月ごとです（1月15日に申し込むと、次は2月15日）</li><li>解約するまで、自動で更新されます</li><li>解約は、ホームの「月額の解約・カードの変更」から、いつでもできます</li></ul>" + btn("month", M, "月額 " + yen(M.price) + "の支払い画面へ") + "</div>";
    if (O.length) h += '<details class="sp-plan sub sp-ones"' + (pick ? " open" : "") + "><summary>1つの時代だけ買う（" + range(O) + "・買い切り）</summary><p class=\"small\" style=\"margin:4px 0 8px\">苦手な時代だけを、期限なしで使えます。値段は、時代ごとの問題数でちがいます。" +
      (L ? many(L.price) + "あとから全時代を申し込んでも、ばら売りで払った分は引かれません。" : "") + "</p>" + O.map(function (x) {
        return '<div class="sp-one' + (x[0] === pick ? " on" : "") + '" id="one-' + x[0] + '"><b>' + esc(x[1]) + (x[2].count ? '<br><span class="small" style="font-weight:500">問題 約' + Math.floor(x[2].count / 10) * 10 + "問</span>" : "") + "</b>" +
          (login ? x[2].url ? '<a class="sp-btn sub" data-checkout="' + x[0] + '" href="' + esc(x[2].url) + '">' + yen(x[2].price) + "で買う</a>" : '<span class="small">' + yen(x[2].price) + "（準備中）</span>" : "<span>" + yen(x[2].price) + "</span>") + "</div>";
      }).join("") + "</details>";
    if (login) h += '<p class="small" style="margin:14px 0 0">割引コードをお持ちの方は、次の支払い画面の「プロモーションコードを追加」に入れてください。</p><label class="sp-ok"><input type="checkbox" id="spok"><span>保護者（または18歳以上）です。下の「お申し込みの前に」を読みました</span></label><p class="small" id="spmsg" aria-live="polite" style="margin:6px 0 0;color:#c8463a;font-weight:700"></p>';
    h += '<h2 style="margin-top:22px">お申し込みの前に</h2><dl class="sp-law">' +
      row("使えるもの", "公開中の全時代の問題・相談役・ゲームと、単語帳。" + (O.length ? "1つの時代だけ買う場合は、その時代の分。" : "") + "1つのGoogleアカウントで、同時に2台の端末まで。") +
      row("使えるようになる時期", "お支払いの確認後すぐ（長くて10分ほど）。" + (login ? "いまログインしている " + esc((HANBAI.user() || {}).email || "") + " で使えるようになります。" : "")) +
      row("お支払いの時期", [D ? "受験応援プラン：お申し込みのとき1回だけ。" : "", L || O.length ? "買い切り：お申し込みのとき1回だけ。" : "", M ? "月額：1回目はお申し込みのとき、2回目からは、申し込んだ日から1か月ごとに自動で（1月15日に申し込むと、次は2月15日。31日など、その日がない月は月末）。" : ""].filter(String).join("<br>")) +
      (D ? row("受験応援プランの期間", "お申し込みの日のあと" + D.days + "日間（きょうなら" + fullDay(D.end) + "まで）。期間が終わると自動で止まるので、解約の手続きはいりません。途中でやめても、日割りの返金はありません。" + (D.until ? "お申し込みの受付は" + fullDay(D.until) + "までです。" : "")) : "") +
      (M ? row("月額の期間と解約", "解約するまで続きます（12か月続けた場合の目安は" + yen(M.price * 12) + "）。次の更新日の前に解約すれば、次のお支払いはありません。解約のあとも、お支払い済みの期間の終わりまで使えます。日割りの返金はありません。") : "") +
      (L || O.length ? row("買い切りの期限", "サービスを提供しているあいだは、ずっと使えます。") : "") +
      row("返金", (!weeks() ? "無料の「天下統一の相談役」で、お使いの端末で動くことを確かめてから、お申し込みください。" : login && p.kind !== "trial" && p.kind !== "ended" ? "" : weeks() + "の無料期間で十分にお試しの上、お申し込みください。") + "お客様のご都合による返金は、理由にかかわらずお受けしません。アプリに不具合があって使えないときは、まず修正します。こちらの原因で使えず、直すこともできないときに限り、法律にしたがって返金などの対応をします。") +
      row("未成年の方", "保護者の方がお申し込みください。") + "</dl>" + '<p class="small"><a href="tokushoho.html">特定商取引法に基づく表記</a></p>';
    el.innerHTML = h;
    el.querySelectorAll("[data-checkout]").forEach(function (a) { a.onclick = function (e) {
      if (a.getAttribute("aria-disabled") !== "true" && $("spok") && $("spok").checked) return;
      e.preventDefault(); if ($("spmsg")) { $("spmsg").textContent = "読んだら、上の□にチェックを入れてください。"; $("spok").focus(); $("spok").scrollIntoView({ block: "center" }); }
    }; });
    if (pick && $("one-" + pick)) setTimeout(function () { var x = $("one-" + pick); if (x) x.scrollIntoView({ block: "center" }); }, 50);
    if ($("spok")) $("spok").onchange = function () { if ($("spmsg")) $("spmsg").textContent = ""; };
  }
  function range(O) { var a = O.map(function (x) { return x[2].price; }), lo = Math.min.apply(null, a), hi = Math.max.apply(null, a); return lo === hi ? yen(lo) : yen(lo) + "〜" + yen(hi); }
  /* 何時代から、どの組み合わせでも全時代の方が安くなるか */
  function many(life) {
    var sum = 0, a = ones().map(function (x) { return x[2].price; }).sort(function (x, y) { return x - y; });
    for (var i = 0; i < a.length; i++) { sum += a[i]; if (sum > life) return (i + 1) + "時代以上なら、全時代の買い切り（" + yen(life) + "）の方が安くなります。"; }
    return "";
  }
  function btn(k, x, label) {
    if (!HANBAI.loggedIn()) return '<a class="sp-btn sub" href="#home">' + (weeks() ? "ログインして" + weeks() + "ためす" : "ログインへ") + "</a>";
    return x.url ? '<a class="sp-btn' + (k === "month" ? " sub" : "") + '" data-checkout="' + k + '" href="' + esc(x.url) + '">' + label + "</a>" : '<p class="small">申し込みは、ただいま準備中です。</p>';
  }
  function row(t, d) { return "<div><dt>" + t + "</dt><dd>" + d + "</dd></div>"; }

  /* 支払いのあと：名簿に入るまで、少しずつ間をあけて聞く */
  var waiting = false;
  function thanks() {
    var el = $("planview"); if (!el || waiting) return;
    function show(t, d) { el.innerHTML = "<h2>" + t + "</h2><p>" + d + '</p><a class="sp-btn" href="#home">ホームへ</a>'; }
    if (!HANBAI.loggedIn()) return show("お申し込みありがとうございます", "ホームで、お申し込みのときのGoogleアカウントでログインすると使えます。");
    var one = (location.hash.match(/^#thanks-([a-z0-9]+)$/) || [])[1], here = location.hash;
    waiting = true; show("お申し込みありがとうございます", "お支払いを確かめています。少しだけお待ちください…");
    var gaps = [0, 5, 10, 16, 20, 30, 40], n = 0;
    (function ask() {
      setTimeout(function () {
        HANBAI.call("paid").catch(function () { return null; }).then(function (j) {
          var p = j && j.ok && j.plan, days = one === "days", ok = p && info && (days ? p.kind === "pass" && p.days : one ? p.kind === "life" || (p.eras || []).indexOf(one) >= 0 : p.kind === "life" || p.kind === "month" && !(info && info.plan && info.plan.kind === "month"));
          if (ok) { waiting = false; if (window.refresh) window.refresh(); if (location.hash === here) show("🎉 使えるようになりました", days ? "全時代を、" + fullDay(p.until) + "まで使えます。自動更新はありません。相棒とカードも、そのまま続きからです。" : one ? "「" + esc((ERAS.filter(function (e) { return e[0] === one; })[0] || ["", ""])[1]) + "」を、期限なしで使えます。相棒とカードも、そのまま続きからです。" : p.kind === "life" ? "全時代を、期限なしで使えます。相棒とカードも、そのまま続きからです。" : "全時代を使えます。次の更新日は" + day(p.until) + "です。解約は、ホームの「月額の解約・カードの変更」から、いつでもできます。"); return; }
          if (++n < gaps.length) return ask();
          waiting = false; if (location.hash === here) show("お申し込みありがとうございます", "お支払いの確認ができると、自動で使えるようになります（長くて10分ほど）。コンビニ払いなどは、お支払いがすんでからになります。ホームを開き直してみてください。");
        });
      }, gaps[n] * 1000);
    })();
  }

  function render() { bar(); if (/^#plan/.test(location.hash)) page(); }
  window.SHOP = {
    /* me の返事（ログイン前は null）。ログイン前の値段は、だれでも読める GET で受け取る */
    set: function (j) {
      if (j) { info = j; asked = true; return render(); }
      info = null; asked = false; render();
      if (!HANBAI.ready()) { asked = true; return render(); }
      fetch(HANBAI_CFG.EXEC, { credentials: "omit" }).then(function (r) { return r.json(); }).catch(function () { return null; }).then(function (g) {
        if (info) return; // 待っているあいだにログインした
        window.GUEST_OK = !!(g && g.guest); if (typeof contactMode === "function") contactMode(); // 新しい hanbai.gs なら、ログインなしでもお問い合わせを送れる
        asked = true; if (g && g.ok) info = { shop: g.shop || null }; render(); if (typeof draw === "function") draw(null); // 時代の表示も、売り出し中かどうかに合わせる
      });
    },
    render: render, page: page, thanks: thanks, one: function (e) { return ones().filter(function (x) { return x[0] === e; })[0]; }, open: function () { return !!(info && info.shop); }
  };
})();
