/* 寺子屋クエスト 歴史ドリル 販売版（Apps Script・ゲーム館の記録用・保存用とは別のプロジェクト）
   - Googleログイン（IDトークン）を確かめ、購入者名簿にある時代の問題だけを渡す
   - 問題はDriveの非公開フォルダの <時代>.json（tools/export_era.py で作る）。フォルダにある時代が「公開中」
   - デプロイ：ウェブアプリ／次のユーザーとして実行：自分／アクセスできるユーザー：全員
   - スクリプトプロパティ（プロジェクトの設定 → スクリプト プロパティ）に3つ入れる
       CLIENT_ID … OAuth クライアントID
       SHEET_ID  … 購入者名簿のスプレッドシートのID（シート名「名簿」）
       FOLDER_ID … 問題ファイルを入れるDriveフォルダのID
   名簿の列：A メール（「@school.ed.jp」と書くとそのドメイン全員） / B 時代（all か genshi,azuchi のように） / C 期限（空ならなし） / D メモ */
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
    if (req.op === "me") return out({ ok: true, email: s.email, owned: owned(s.email), published: published() });
    if (req.op === "era") return out(era(s, String(req.era || "")));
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
  if (set.all) return published();
  return Object.keys(set);
}

/* ---------- 問題 ---------- */
function files() {
  var c = CacheService.getScriptCache(), v = c.get("files");
  if (v) return JSON.parse(v);
  var m = {}, it = DriveApp.getFolderById(cfg("FOLDER_ID")).getFiles();
  while (it.hasNext()) { var f = it.next(), n = f.getName(); if (/^[a-z0-9]+\.json$/.test(n)) m[n.replace(".json", "")] = f.getId(); }
  c.put("files", JSON.stringify(m), 300);
  return m;
}
function published() { return Object.keys(files()); }

function era(s, id) {
  var fid = files()[id];
  if (!fid) return { ok: false, err: "soon" };
  if (owned(s.email).indexOf(id) < 0) return { ok: false, err: "locked" };
  // 1日に受け取れる回数（大量に抜き出そうとする人を止める）
  var day = Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyyMMdd"), k = "n:" + s.sub;
  var cur = (P().getProperty(k) || "").split("|"), n = cur[0] === day ? +cur[1] : 0;
  if (n >= DAILY_ERA_LOADS) return { ok: false, err: "limit" };
  P().setProperty(k, day + "|" + (n + 1));
  var app = JSON.parse(DriveApp.getFileById(fid).getBlob().getDataAsString("UTF-8"));
  return { ok: true, app: app };
}

/* 名簿や問題を入れかえたあと、すぐ反映したいときに手で実行する */
function clearCache() { CacheService.getScriptCache().removeAll(["roster", "files"]); }
