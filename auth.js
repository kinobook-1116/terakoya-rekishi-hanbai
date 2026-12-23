/* 🪙 をどの機械でも金貨に（2026-12-18 木野さん）：絵文字はOSごとにデザインがちがい、Appleは銀貨になる。
   Google（Noto Color Emoji）の🪙1文字だけのフォントを、ページで使っている字体に「🪙だけ」足す。
   COLRv1（Chrome・Edge・Firefox）と SVG（Safari）の2つ。fonts/ に置いてある */
(function () {
  try {
    var b = (document.currentScript && document.currentScript.src || "").replace(/[^\/]*$/, "") + "fonts/";
    var src = 'url(' + b + 'coin-colr.woff2) format("woff2") tech(color-COLRv1),url(' + b + 'coin-svg.woff2) format("woff2") tech(color-SVG),url(' + b + 'coin-svg.woff2) format("woff2")';
    var css = ["M PLUS 1p", "Zen Maru Gothic", "Zen Kaku Gothic New", "Shippori Mincho B1", "DotGothic16"].map(function (f) {
      return '@font-face{font-family:"' + f + '";src:' + src + ';unicode-range:U+1FA99;font-display:block}';
    }).join("");
    var st = document.createElement("style"); st.id = "coin-font"; st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) { }
})();
/* 販売版のログインと、販売用GASとのやりとり。
   - Googleでログイン → GAS がIDトークンを確かめて、この端末用の鍵（token）をくれる
   - 鍵は localStorage に入れる。同じアカウントで使える端末は2台まで（3台目でいちばん古い端末がログアウト） */
(function () {
  var KEY = "hanbai-token", USER = "hanbai-user";
  function cfg() { return window.HANBAI_CFG || {}; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  /* keep：ページを閉じたあとも送りつづける（64KBまで） */
  function raw(op, data, keep) {
    var body = Object.assign({ op: op, token: ls(KEY) || "" }, data || {});
    return fetch(cfg().EXEC, { method: "POST", credentials: "omit", keepalive: !!keep, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  function call(op, data) {
    return raw(op, data)
      .then(function (j) { if (j && j.err === "login") { ls(KEY, null); ls(USER, null); } return j; });
  }
  function loadGis(cb) {
    if (window.google && google.accounts && google.accounts.id) return cb();
    var s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = cb; document.head.appendChild(s);
  }
  /* el にGoogleのログインボタンを出す。ログインできたら done(結果) */
  function button(el, done) {
    loadGis(function () {
      google.accounts.id.initialize({ client_id: cfg().CLIENT_ID, ux_mode: "popup", auto_select: false, callback: function (res) {
        call("login", { idToken: res.credential }).then(function (j) {
          if (j && j.ok) { ls(KEY, j.token); ls(USER, JSON.stringify(j.user)); }
          done(j);
        }).catch(function () { done({ ok: false, err: "net" }); });
      } });
      google.accounts.id.renderButton(el, { type: "standard", size: "large", text: "signin_with", shape: "pill", locale: "ja" });
    });
  }
  /* 1日の上限（hanbai.gs の DAILY_ERA_LOADS）に来たときのお知らせ。理由と、夜の0時（日本時間）までの残り時間を出す。
     数字を変えたら、規約（kiyaku.html）と特商法のページ（tokushoho.html）も直す */
  var LIMIT = 60, limitTimer = 0;
  function limitLeft() { var d = 864e5, m = Math.ceil((d - (Date.now() + 324e5) % d) / 6e4); return (m >= 60 ? Math.floor(m / 60) + "時間" : "") + (m % 60 ? m % 60 + "分" : ""); }
  function limitMsg() {
    var day = Math.floor((Date.now() + 324e5) / 864e5); clearInterval(limitTimer);
    limitTimer = setInterval(function () {
      var el = document.getElementById("limit-left"); if (!el) return clearInterval(limitTimer);
      if (Math.floor((Date.now() + 324e5) / 864e5) === day) { el.textContent = "あと " + limitLeft(); return; }
      clearInterval(limitTimer); el.innerHTML = '<a href="">また開けるようになりました。ここをおしてください</a>';
    }, 5000);
    return 'きょう新しく開ける回数（' + LIMIT + '回）を使い切りました。<br><span id="limit-left" style="display:inline-block;margin:10px 0;font-size:1.3em;font-weight:800">あと ' + limitLeft() + '</span><br>夜の0時になると、また開けます。' +
      '<span style="display:block;margin-top:14px;text-align:left;font-size:15px;font-weight:500;line-height:1.7">こわれたのではありません。問題をまとめて持ち出されるのを防ぐために、ドリル・相談役・ゲームを新しく開ける回数を、1日' + LIMIT + '回までにしています。<br>相棒・コイン・お宝カードの記録は、消えていません。' +
      '<br><a href="kiyaku.html">利用規約</a>にも書いてあります。たくさん開いた覚えがないときは、ホームの「お問い合わせ」から教えてください。</span>';
  }
  window.HANBAI = {
    limitMsg: limitMsg,
    ready: function () { return !!(cfg().EXEC && cfg().CLIENT_ID); },
    loggedIn: function () { return !!ls(KEY); },
    user: function () { try { return JSON.parse(ls(USER) || "null"); } catch (e) { return null; } },
    call: call, raw: raw, button: button, /* raw はログインが切れていても消さない（遊んでいるとちゅうのクラウド保存用） */
    /* ステージのベストのキー。ゲーム館（best_…）と同じサイトなので、名前を分けて、人ごとにする */
    bestKey: function (id) { var u = null; try { u = JSON.parse(ls(USER) || "null"); } catch (e) { } return "hanbai-best:" + ((u && u.email) || "") + ":" + id; },
    logout: function () { var t = ls(KEY); ls(KEY, null); ls(USER, null); if (t) return call("logout", { token: t }).catch(function () {}); return Promise.resolve(); }
  };
})();
