/* 利用状況の集計を送る（play.html・sim.html・app.html で読む。2026-12-25 木野さん）。
   送るのは数だけ：その日はじめての端末か、遊んだ回数、はじめて解いたときの問題ごとの○×・「わからない」・ヒント、相談役でいまいる場面。
   答えの文・メールアドレス・名前は送らない。GAS（hanbai.gs の stat）も、だれの分かを書かずに足し合わせる。
   うまく送れなくても何もしない（遊ぶこと・クラウド保存のじゃまをしない）。古い GAS のあいだは、捨てるだけ。
   端末に残す印 hanbai-stat:<メール> は、同じ人を二重に数えないため（day 最後に数えた日、k 無料か、s 相談役ごとの場面） */
(function () {
  if (!window.HANBAI) return;
  /* ホーム（index.html）が、ログインを確かめたあとに呼ぶ。端末ごとに1回だけ「ログインした」と数える */
  window.STAT = { login: function (paid) {
    try {
      var k = "hanbai-stat:" + ((HANBAI.user() || {}).email || ""), m = JSON.parse(localStorage.getItem(k) || "{}") || {};
      if (m.l) return; m.l = 1; localStorage.setItem(k, JSON.stringify(m));
      HANBAI.raw("stat", { k: paid ? "paid" : "free", d: { l: 1 } }).catch(function () { });
    } catch (e) { }
  } };
  if (document.getElementById("eras") || /(^|\/)(index\.html)?$/.test(location.pathname)) return;
  if (!window.HUB || !HANBAI.loggedIn()) return;
  var EACH = 20;      // これだけたまったら送る
  var path = location.pathname.split("/").pop(), type = /^sim/.test(path) ? "sim" : /^app/.test(path) ? "game" : "drill";
  var wait = { n: 0, p: {}, q: [], s: [] }, played = false;
  function email() { return (HANBAI.user() || {}).email || ""; }
  function mark() { try { return JSON.parse(localStorage.getItem("hanbai-stat:" + email()) || "{}") || {}; } catch (e) { return {}; } }
  function save(m) { try { localStorage.setItem("hanbai-stat:" + email(), JSON.stringify(m)); return true; } catch (e) { return false; } }
  function jst() { return new Date(Date.now() + 324e5).toISOString().slice(0, 10); }
  function cut(t, n) { t = String(t || "").replace(/\s+/g, " ").trim(); if (t.length <= n) return t; for (var h = 0, i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return t.slice(0, n) + "…" + h.toString(36).slice(0, 5); } // 長い問題は頭だけ。後ろがちがう問題とまざらない印を付ける
  function plain(h) { var d = document.createElement("div"); d.innerHTML = String(h || ""); [].forEach.call(d.querySelectorAll("rt,rp,fu-t"), function (x) { x.remove(); }); return d.textContent || ""; }
  /* 無料の人か、申し込み済み（名簿で配った人も）か。ホームが GAS から受け取った返事を見る */
  function kind(m) {
    try { var i = JSON.parse(sessionStorage.getItem("hanbai-info") || "null"); if (i && i.email === email() && i.plan) m.k = /^(life|month|pass|some)$/.test(i.plan.kind) ? "paid" : "free"; } catch (e) { }
    return m.k || "free";
  }
  function send(keep) {
    if (!wait.n && !wait.q.length && !wait.s.length && !Object.keys(wait.p).length) return;
    var m = mark(), d = wait, k = kind(m); wait = { n: 0, p: {}, q: [], s: [] }; save(m);
    try { HANBAI.raw("stat", { k: k, d: d }, keep).catch(function () { }); } catch (e) { }
  }

  function answered(o, r) {
    var m = mark();
    if (m.day !== jst()) { m.day = jst(); if (save(m)) wait.n = 1; } // 印を残せない端末は、毎回「はじめて」になるので数えない
    if (!played) { played = true; if (!reloaded()) wait.p[type] = (wait.p[type] || 0) + 1; }
    /* 正答率は、その人がはじめて解いたときの1回だけ（くり返し解くと高くなるため）。復習と苦手だけは、まちがえた問題ばかりなので入れない */
    if (r.first && !r.review && o.step !== "4択で再挑戦" && r.game && (o.ok === true || o.ok === false)) wait.q.push([r.game.replace(/^hanbai-/, ""), cut(plain(o.sec), 70), cut(plain(o.q), 160), o.step || "", o.ok ? 1 : 0, /^（わからない）$/.test(o.ans || "") ? 1 : 0, hinted(o.note) ? 1 : 0]);
    if (wait.q.length >= EACH) send(false);
  }
  /* ヒントを開いたか。ドリルの記述は、1個目のヒントがはじめから出ているので、2個目から数える */
  function hinted(n) { n = String(n || ""); return /ヒントを見た|ヒント[1-9]まで見た|ヒント([2-9]|\d\d)個目/.test(n); }
  /* はじめて解いた問題か：復習の記録（hubkit.js。別の端末の分もクラウドから入る）が、いまの1回だけなら、はじめて */
  function strip(s) { var d = document.createElement("div"); d.innerHTML = String(s == null ? "" : s); return (d.textContent || "").replace(/\s+/g, " ").trim().slice(0, 400); }
  function firstEver(g, o) { var x = null; try { x = JSON.parse(localStorage.getItem("hanbai-review:" + email()) || "{}")[[g, strip(o.sec), strip(o.q), o.step || ""].join("|")]; } catch (e) { } return !x || !(x.n > 1); }
  /* 読みこみ直しただけのときは、遊んだ回数に入れない */
  function reloaded() { try { return performance.getEntriesByType("navigation")[0].type === "reload"; } catch (e) { return false; } }

  /* HUB.log を包む（report.js と同じやり方）。1回目かどうかは、相棒にわたす記録と同じく「ゲーム・ステージ・問題・段階」で見る */
  var log = HUB.log, seen = {};
  HUB.log = function (o) {
    var out = log.apply(this, arguments);
    try {
      o = o || {}; var g = window.SIM_GAME || "", rv = /[?&](review=1|mix=nigate)/.test(location.search) || o.mode === "復習";
      if (type === "drill") { var st = typeof S !== "undefined" && S && APP.stages[S.si]; g = (st && st._game) || (window.APP_DATA && APP_DATA.id) || ""; if (st && st._sec && o.sec === st.name) o = Object.assign({}, o, { sec: st._sec }); }
      var key = [g, o.sec, o.q, o.step || ""].join("|"), first = !seen[key]; seen[key] = 1;
      answered(o, { game: g, first: first && firstEver(g, o), review: rv });
      if (type === "sim" && !rv) simDone();
    } catch (e) { }
    return out;
  };

  /* ---------- 相談役：いまいる場面 ----------
     pos は 0（はじめの画面だけ見た）・1〜（通しの場面の番号）・"done"（全部の場面に答えた）。
     動いたら「前の場面 → いまの場面」を送る。やめた人は、最後に見ていた場面に数えられる */
  function sceneNo() { var n = state.si + 1; for (var i = 0; i < state.ci; i++) n += CHAPTERS[i].scenes.length; return n; }
  function sceneName() { var c = CHAPTERS[state.ci]; return cut(plain(c.no + " " + c.title + "・場面" + (state.si + 1)), 80); }
  function moveTo(pos, name, change) {
    var m = mark(), id = window.SIM_GAME.replace(/^hanbai-/, ""), all = m.s = m.s || {}, x = all[id] || { a: {} };
    if (x.pos === "done") return;
    if (change) { change(x); if (Object.keys(x.a).length >= TOTAL) { pos = "done"; name = "最後まで"; } }
    var moved = pos !== undefined && pos !== x.pos && !(pos === 0 && x.pos !== undefined); // タイトルにもどっただけなら、動かさない
    var from = x.pos === undefined ? "" : x.pos, was = x.name || "", fk = x.k || "", k = kind(m); // fk：前の場面に数えたときの、無料か申し込み済みか
    if (moved) { x.pos = pos; x.name = name; x.k = k; }
    if (pos === "done") x = { pos: "done", name: name, a: {}, k: x.k };
    all[id] = x; if (!save(m) || !moved) return;
    var w = wait.s[wait.s.length - 1]; // まだ送っていない分は1つにまとめる
    if (w && w[0] === id) { w[4] = pos; w[5] = name; if (w[2] === pos) wait.s.pop(); }
    else wait.s.push([id, cut(plain(META.title), 50), from, was, pos, name, fk]);
  }
  function simDone() {
    var c = CHAPTERS[state.ci], s = c.scenes[state.si], n = sceneNo();
    moveTo(undefined, "", function (x) { x.a[n] = 1; });
  }
  function simStart() {
    if (typeof CHAPTERS === "undefined" || /[?&]review=1/.test(location.search)) return;
    var f = window.scene;
    window.scene = function () { var r = f.apply(this, arguments); try { if (!state.review) moveTo(sceneNo(), sceneName()); } catch (e) { } return r; };
    if (state.mode === "chap" && !state.review) moveTo(sceneNo(), sceneName()); else moveTo(0, "はじめの画面");
  }
  if (type === "sim") document.addEventListener("engine-ready", function () { try { simStart(); } catch (e) { } });

  /* cloud.js の保存が先（読みこみ順）。こちらは小さいので、あとから送っても、閉じるときに送れる量を超えない */
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") send(true); });
  window.addEventListener("pagehide", function () { send(true); });
})();
