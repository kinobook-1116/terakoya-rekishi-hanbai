/* 寺子屋クエスト 歴史ドリル 販売版（Apps Script・ゲーム館の記録用・保存用とは別のプロジェクト）
   - Googleログイン（IDトークン）を確かめ、購入者名簿にある時代の問題だけを渡す
   - 問題はDriveの非公開フォルダの <時代>.json（tools/export_era.py で作る）。フォルダにある時代が「公開中」
   - デプロイ：ウェブアプリ／次のユーザーとして実行：自分／アクセスできるユーザー：全員
   - スクリプトプロパティ（プロジェクトの設定 → スクリプト プロパティ）に3つ入れる
       CLIENT_ID … OAuth クライアントID
       SHEET_ID  … 購入者名簿のスプレッドシートのID（シート名「名簿」）
       FOLDER_ID … 問題ファイルを入れるDriveフォルダのID
       STRIPE_KEY … Stripe の制限付きキー（Checkout Sessions の読み取りだけ許可した rk_live_…）。支払いを始めるときに入れる
   名簿の列：A メール（「@school.ed.jp」と書くとそのドメイン全員） / B 時代（all か genshi,azuchi のように。カード集めは cards） / C 期限（空ならなし） / D メモ
   シート「商品」の列：A 支払いリンクのID（plink_…） / B 時代（genshi など。全時代セットは all、カード集めは cards） / C 支払いリンクのURL（https://buy.stripe.com/…） / D 値段のメモ */
var SESSION_DAYS = 180;
var MAX_DEVICES = 2;      // 1アカウントで同時に使える端末
var DAILY_ERA_LOADS = 60; // 1日に問題を受け取れる回数（ふつうに遊ぶ量の数倍。同じタブの中では2回目から受け取らない）

function P() { return PropertiesService.getScriptProperties(); }
function cfg(k) { return P().getProperty(k) || ""; }

function doGet() { return out({ ok: true, app: "terakoya-hanbai" }); }

function doPost(e) {
  var req = {};
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, err: "bad json" }); }
  try {
    if (req.op === "login") return out(login(req.idToken));
    if (req.op === "logout") { endSession(req.token); return out({ ok: true }); }
    var s = session(req.token);
    if (!s) return out({ ok: false, err: "login" });
    if (req.op === "me") return out({ ok: true, email: s.email, owned: owned(s.email), published: published(), sims: simsOpen(), free: FREE_SIMS, buy: buyLinks() });
    if (req.op === "era") return out(era(s, String(req.era || "")));
    if (req.op === "glossary") return out(glossary(s));
    if (req.op === "sim") return out(sim(s, String(req.id || "")));
    if (req.op === "report") return out(feedback(s, "報告", req));
    if (req.op === "contact") return out(feedback(s, "問い合わせ", req));
    return out({ ok: false, err: "op" });
  } catch (x) { return out({ ok: false, err: String(x) }); }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- ログイン ---------- */
function login(idToken) {
  if (!idToken) return { ok: false, err: "token" };
  var r = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { ok: false, err: "token" };
  var t = JSON.parse(r.getContentText());
  if (t.aud !== cfg("CLIENT_ID")) return { ok: false, err: "token" };
  if (String(t.email_verified) !== "true") return { ok: false, err: "token" };
  if (+t.exp * 1000 < Date.now()) return { ok: false, err: "token" };
  var email = String(t.email || "").toLowerCase();
  var user = { sub: t.sub, email: email, exp: Date.now() + SESSION_DAYS * 864e5 };
  var token = Utilities.getUuid() + Utilities.getUuid().slice(0, 8);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    P().setProperty("s:" + token, JSON.stringify(user));
    // 端末は MAX_DEVICES 台まで。あふれたら古い順にログアウト
    var list = JSON.parse(P().getProperty("u:" + t.sub) || "[]");
    list.push(token);
    while (list.length > MAX_DEVICES) P().deleteProperty("s:" + list.shift());
    P().setProperty("u:" + t.sub, JSON.stringify(list));
  } finally { lock.releaseLock(); }
  return { ok: true, token: token, user: { email: email } };
}

function session(token) {
  if (!token) return null;
  var v = P().getProperty("s:" + token);
  if (!v) return null;
  var s = JSON.parse(v);
  if (s.exp < Date.now()) { P().deleteProperty("s:" + token); return null; }
  return s;
}

function endSession(token) {
  var s = session(token); if (!s) return;
  P().deleteProperty("s:" + token);
  var list = JSON.parse(P().getProperty("u:" + s.sub) || "[]").filter(function (x) { return x !== token; });
  P().setProperty("u:" + s.sub, JSON.stringify(list));
}

/* ---------- 購入者名簿 ---------- */
function roster() {
  var c = CacheService.getScriptCache(), v = c.get("roster");
  if (v) return JSON.parse(v);
  var rows = SpreadsheetApp.openById(cfg("SHEET_ID")).getSheetByName("名簿").getDataRange().getValues().slice(1);
  var list = rows.filter(function (r) { return r[0]; }).map(function (r) {
    var exp = r[2] instanceof Date ? r[2].getTime() + 864e5 : (r[2] ? new Date(r[2]).getTime() + 864e5 : 0); // 期限の日の終わりまで
    return { who: String(r[0]).trim().toLowerCase(), eras: String(r[1] || "").toLowerCase().split(/[,\s、]+/).filter(String), exp: exp };
  });
  c.put("roster", JSON.stringify(list), 300); // 5分ごとに読み直す
  return list;
}

function owned(email) {
  var now = Date.now(), set = {};
  roster().forEach(function (r) {
    var hit = r.who.charAt(0) === "@" ? email.slice(-r.who.length) === r.who : email === r.who;
    if (!hit || (r.exp && r.exp < now)) return;
    r.eras.forEach(function (e) { set[e] = 1; });
  });
  if (set.all) return published().concat(set.cards ? ["cards"] : []); // 全時代セットにカード集めはふくまない（cards は別の商品）
  return Object.keys(set);
}

/* ---------- 問題 ---------- */
function files() {
  var c = CacheService.getScriptCache(), v = c.get("files");
  if (v) return JSON.parse(v);
  var m = {}, it = DriveApp.getFolderById(cfg("FOLDER_ID")).getFiles();
  while (it.hasNext()) { var f = it.next(), n = f.getName(); if (/^[a-z0-9-]+\.json$/.test(n)) m[n.replace(".json", "")] = f.getId(); }
  c.put("files", JSON.stringify(m), 300);
  return m;
}
function published() { return Object.keys(files()).filter(function (k) { return /^[a-z0-9]+$/.test(k); }); } // 時代だけ（sim-… は相談役シミュ）
function simsOpen() { return Object.keys(files()).filter(isSim); } // 公開中のシミュ（遊べるかは時代を買ったかで画面が決める）

function era(s, id) {
  var fid = files()[id];
  if (!fid) return { ok: false, err: "soon" };
  if (owned(s.email).indexOf(id) < 0) return { ok: false, err: "locked" };
  if (!countLoad(s)) return { ok: false, err: "limit" };
  var app = JSON.parse(DriveApp.getFileById(fid).getBlob().getDataAsString("UTF-8"));
  return { ok: true, app: app };
}

/* 相談役シミュ：Driveフォルダに <名前>.json（例 sim-asuka.json）を置くと公開。
   遊べるのは、ファイルの era（時代のならび）のどれかを買った人。FREE_SIMS はログインした人みんな（名簿はいらない） */
var FREE_SIMS = ["sim-tenka"];
function isSim(id) { return /^[a-z0-9]+(-[a-z0-9]+)+$/.test(id); } // 相談役（sim-…）と app系ゲーム（app-…）
function sim(s, id) {
  var fid = files()[id];
  if (!isSim(id) || !fid) return { ok: false, err: "soon" };
  var c = CacheService.getScriptCache(), v = c.get("sim:" + id);
  if (!v) { v = DriveApp.getFileById(fid).getBlob().getDataAsString("UTF-8"); try { c.put("sim:" + id, v, 3600); } catch (x) { } }
  var app = JSON.parse(v), mine = owned(s.email);
  var ok = FREE_SIMS.indexOf(id) >= 0 || (app.era || []).some(function (e) { return mine.indexOf(e) >= 0; });
  if (!ok) return { ok: false, err: "locked" };
  if (!countLoad(s)) return { ok: false, err: "limit" };
  return { ok: true, sim: app };
}
/* 1日に受け取れる回数（大量に抜き出そうとする人を止める）。時代とシミュで合わせて数える */
function countLoad(s) {
  var day = Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyyMMdd"), k = "n:" + s.sub;
  var cur = (P().getProperty(k) || "").split("|"), n = cur[0] === day ? +cur[1] : 0;
  if (n >= DAILY_ERA_LOADS) return false;
  P().setProperty(k, day + "|" + (n + 1));
  return true;
}

/* ことばの辞書：買った時代の分だけ（問題ファイルの glossary）。無料のお試しで、FREE_GLOSSARY の時代はログインした人みんなに */
var FREE_GLOSSARY = ["azuchi"];
function glossary(s) {
  var c = CacheService.getScriptCache(), mine = owned(s.email), fs = files(), words = [];
  mine.concat(FREE_GLOSSARY).filter(function (e, i, a) { return fs[e] && a.indexOf(e) === i; }).forEach(function (e) {
    var k = "gl:" + e, v = c.get(k);
    if (!v) { var app = JSON.parse(DriveApp.getFileById(fs[e]).getBlob().getDataAsString("UTF-8")); v = JSON.stringify(app.glossary || []); try { c.put(k, v, 3600); } catch (x) { } }
    words = words.concat(JSON.parse(v));
  });
  return { ok: true, words: words };
}

/* ---------- ミスの報告・お問い合わせ ----------
   名簿と同じスプレッドシートのシート「報告」「問い合わせ」に1行ずつ足す（なければ作る）。
   スクリプトのプロパティ NOTIFY にメールアドレスを入れると、届くたびにメールで知らせる（空なら知らせない）。
   いたずらで大量に来ないよう、1人1日 FEEDBACK_MAX 件まで */
var FEEDBACK_MAX = 30;
var FEEDBACK_COLS = {
  "報告": ["日時", "メール", "ゲーム", "タイトル", "章・ステージ", "問題", "段階", "選んだ答え", "正解", "選択肢", "解説", "どこが", "内容", "ページ", "対応"],
  "問い合わせ": ["日時", "メール", "種類", "内容", "ページ", "画像", "端末", "対応"]
};
/* 問い合わせの画像（「この画面を添付する」・えらんだ画像）を、マイドライブのフォルダ「寺子屋クエスト 問い合わせ画像」に置く（共有はしない）。リンクを改行でつなげて返す */
function saveImages(s, imgs) {
  if (!imgs || !imgs.length) return "";
  var id = cfg("SHOT_FOLDER"), folder = null;
  try { if (id) folder = DriveApp.getFolderById(id); } catch (e) { }
  if (!folder) { folder = DriveApp.createFolder("寺子屋クエスト 問い合わせ画像"); P().setProperty("SHOT_FOLDER", folder.getId()); }
  var stamp = Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyyMMdd-HHmmss"), urls = [];
  imgs.slice(0, 2).forEach(function (d, i) {
    var m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(d || ""));
    if (!m || m[1].length > 4000000) return;
    var f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(m[1]), "image/jpeg", stamp + "-" + s.email.replace(/[^A-Za-z0-9]/g, "_") + "-" + (i + 1) + ".jpg"));
    urls.push(f.getUrl());
  });
  return urls.join("\n");
}
function feedback(s, name, req) {
  var day = Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyyMMdd"), k = "f:" + s.sub;
  var cur = (P().getProperty(k) || "").split("|"), n = cur[0] === day ? +cur[1] : 0;
  if (n >= FEEDBACK_MAX) return { ok: false, err: "limit" };
  P().setProperty(k, day + "|" + (n + 1));
  function t(v, max) { return String(v == null ? "" : v).slice(0, max || 500); }
  var row = name === "報告"
    ? [new Date(), s.email, t(req.game, 80), t(req.title, 80), t(req.sec, 200), t(req.q, 600), t(req.step, 20), t(req.ans, 200), t(req.correct, 200), t(req.opts, 600), t(req.exp, 600), t(req.kind, 20), t(req.text, 1000), t(req.page, 200), ""]
    : [new Date(), s.email, t(req.kind, 40), t(req.text, 2000), t(req.page, 200), saveImages(s, req.imgs), t(req.ua, 200), ""];
  /* 「=」などで始まると式として読まれるので、文字の前に ' を付ける */
  row = row.map(function (v) { return typeof v === "string" && /^[=+\-@]/.test(v) ? "'" + v : v; });
  var ss = SpreadsheetApp.openById(cfg("SHEET_ID")), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(FEEDBACK_COLS[name]); sh.setFrozenRows(1); }
  sh.appendRow(row);
  var to = cfg("NOTIFY");
  if (to) try {
    MailApp.sendEmail(to, "【寺子屋クエスト】" + name + "が届きました",
      FEEDBACK_COLS[name].map(function (h, i) { return h + "：" + (row[i] instanceof Date ? Utilities.formatDate(row[i], "Asia/Tokyo", "yyyy/MM/dd HH:mm") : row[i]); }).filter(function (x) { return !/：$/.test(x); }).join("\n") +
      "\n\nシート：" + ss.getUrl());
  } catch (e) { }
  return { ok: true };
}

/* 名簿や問題を入れかえたあと、すぐ反映したいときに手で実行する */
function clearCache() { var c = CacheService.getScriptCache(); c.removeAll(["roster", "files", "products"]); c.removeAll(Object.keys(files()).map(function (k) { return "sim:" + k; }).concat(published().map(function (e) { return "gl:" + e; }))); }

/* ---------- 支払い（Stripe の支払いリンク・買い切り） ----------
   - 時代ごとと全時代セットの支払いリンクを Stripe で作り、シート「商品」に書く
   - 支払いリンクには「ログインに使うGoogleのメールアドレス」の入力欄（カスタムフィールド、キー googlemail）を付ける
   - syncStripe を「時間主導型・10分ごと」のトリガーで動かす。支払いが済んだ人を名簿に1行ずつ足す（メモに Stripe の番号）
   - 返金したときは、名簿のその行を消す */
function products() {
  var c = CacheService.getScriptCache(), v = c.get("products");
  if (v) return JSON.parse(v);
  var sh = SpreadsheetApp.openById(cfg("SHEET_ID")).getSheetByName("商品");
  var list = sh ? sh.getDataRange().getValues().slice(1).filter(function (r) { return r[0]; }).map(function (r) {
    return { link: String(r[0]).trim(), era: String(r[1] || "").trim().toLowerCase(), url: String(r[2] || "").trim() };
  }) : [];
  c.put("products", JSON.stringify(list), 300);
  return list;
}

/* 画面に出す「買う」ボタンの行き先。公開中の時代と all だけ */
function buyLinks() {
  var pub = published(), m = {};
  products().forEach(function (p) { if (/^https:\/\//.test(p.url) && (p.era === "all" || p.era === "cards" || pub.indexOf(p.era) >= 0)) m[p.era] = p.url; });
  return m;
}

function stripe(path) {
  var r = UrlFetchApp.fetch("https://api.stripe.com/v1/" + path, { headers: { Authorization: "Bearer " + cfg("STRIPE_KEY") }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error("stripe " + r.getResponseCode() + " " + r.getContentText().slice(0, 200));
  return JSON.parse(r.getContentText());
}

function syncStripe() {
  if (!cfg("STRIPE_KEY")) return;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(30000)) return;
  try {
    var byLink = {}; products().forEach(function (p) { byLink[p.link] = p.era; });
    var sh = SpreadsheetApp.openById(cfg("SHEET_ID")).getSheetByName("名簿");
    var done = {}; sh.getDataRange().getValues().forEach(function (r) { var m = String(r[3] || "").match(/cs_[A-Za-z0-9_]+/); if (m) done[m[0]] = 1; });
    var since = +(P().getProperty("stripe_since") || 0), newest = since, after = "", add = [];
    for (var page = 0; page < 20; page++) {
      var j = stripe("checkout/sessions?limit=100&status=complete" + (since ? "&created[gt]=" + (since - 600) : "") + (after ? "&starting_after=" + after : ""));
      j.data.forEach(function (cs) {
        newest = Math.max(newest, cs.created);
        if (done[cs.id] || cs.payment_status !== "paid" || !byLink[cs.payment_link]) return;
        var cf = (cs.custom_fields || []).filter(function (f) { return f.text && f.text.value; });
        var g = cf.filter(function (f) { return f.key === "googlemail"; })[0] || cf[0]; // キーがちがっても、入力欄が1つならそれを使う
        var email = String((g && g.text && g.text.value) || (cs.customer_details && cs.customer_details.email) || "").trim().toLowerCase();
        if (!email) return;
        add.push([email, byLink[cs.payment_link], "", "Stripe " + cs.id + " " + Utilities.formatDate(new Date(cs.created * 1000), "Asia/Tokyo", "yyyy-MM-dd HH:mm")]);
        done[cs.id] = 1;
      });
      if (!j.has_more || !j.data.length) break;
      after = j.data[j.data.length - 1].id;
    }
    if (add.length) { sh.getRange(sh.getLastRow() + 1, 1, add.length, 4).setValues(add); CacheService.getScriptCache().remove("roster"); }
    P().setProperty("stripe_since", String(newest));
  } finally { lock.releaseLock(); }
}

/* はじめに1回だけ手で実行：syncStripe を10分ごとに動かすトリガーを作る */
function setupTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "syncStripe") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("syncStripe").timeBased().everyMinutes(10).create();
}
