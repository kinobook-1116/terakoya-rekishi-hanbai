/* 販売版のログインと、販売用GASとのやりとり。
   - Googleでログイン → GAS がIDトークンを確かめて、この端末用の鍵（token）をくれる
   - 鍵は localStorage に入れる。同じアカウントで使える端末は2台まで（3台目でいちばん古い端末がログアウト） */
(function () {
  var KEY = "hanbai-token", USER = "hanbai-user";
  function cfg() { return window.HANBAI_CFG || {}; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function call(op, data) {
    var body = Object.assign({ op: op, token: ls(KEY) || "" }, data || {});
    return fetch(cfg().EXEC, { method: "POST", credentials: "omit", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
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
  window.HANBAI = {
    ready: function () { return !!(cfg().EXEC && cfg().CLIENT_ID); },
    loggedIn: function () { return !!ls(KEY); },
    user: function () { try { return JSON.parse(ls(USER) || "null"); } catch (e) { return null; } },
    call: call, button: button,
    logout: function () { var t = ls(KEY); ls(KEY, null); ls(USER, null); if (t) return call("logout", { token: t }).catch(function () {}); return Promise.resolve(); }
  };
})();
