/* 寺子屋クエスト 歴史ドリル 販売版（Apps Script・ゲーム館の記録用・保存用とは別のプロジェクト）
   - Googleログイン（IDトークン）を確かめ、購入者名簿にある時代の問題だけを渡す
   - 問題はDriveの非公開フォルダの <時代>.json（tools/export_era.py で作る）。フォルダにある時代が「公開中」
   - デプロイ：ウェブアプリ／次のユーザーとして実行：自分／アクセスできるユーザー：全員
   - スクリプトプロパティ（プロジェクトの設定 → スクリプト プロパティ）に3つ入れる
       CLIENT_ID … OAuth クライアントID
       SHEET_ID  … 購入者名簿のスプレッドシートのID（シート名「名簿」）
       FOLDER_ID … 問題ファイルを入れるDriveフォルダのID
       STRIPE_KEY … Stripe の制限付きキー（rk_…。許可するものは README）。支払いを始めるときに入れる
   名簿の列：A メール（「@school.ed.jp」と書くとそのドメイン全員） / B 時代（all か genshi,azuchi のように） / C 期限（空ならなし） / D メモ / E 状態（月額の人だけ。自動で書く）
   値段は「商品」、売り出す日・無料の日数は「設定」、無料でためした人は「お試し」のシート（どれも setup が作る） */
var SESSION_DAYS = 180;
var MAX_DEVICES = 2;      // 1アカウントで同時に使える端末
var DAILY_ERA_LOADS = 60; // 1日に問題を受け取れる回数（ふつうに遊ぶ量の数倍。同じタブの中では2回目から受け取らない）

function P() { return PropertiesService.getScriptProperties(); }
function cfg(k) { return P().getProperty(k) || ""; }

/* ログインする前の画面に、値段を出すため（支払いページのURLは入れない） */
function doGet() { var sh = null; try { sh = shopInfo({ email: "" }); } catch (x) { } return out({ ok: true, app: "terakoya-hanbai", shop: sh }); }

function doPost(e) {
  var req = {};
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, err: "bad json" }); }
  try {
    if (req.op === "login") return out(login(req.idToken));
    if (req.op === "logout") { endSession(req.token); return out({ ok: true }); }
    var s = session(req.token);
    if (!s) return out({ ok: false, err: "login" });
    if (req.op === "me") return out({ ok: true, email: s.email, owned: owned(s), published: published(), sims: simsOpen(), free: FREE_SIMS, plan: plan(s), shop: shopInfo(s) });
    if (req.op === "paid") return out(paid(s));
    if (req.op === "era") return out(era(s, String(req.era || "")));
    if (req.op === "glossary") return out(glossary(s));
    if (req.op === "sim") return out(sim(s, String(req.id || "")));
    if (req.op === "cload") return out(cloudLoad(s, req));
    if (req.op === "csave") return out(cloudSave(s, req));
    if (req.op === "cwipe") return out(cloudWipe(s, req));
    if (req.op === "report") return out(feedback(s, "問題の報告", req));
    if (req.op === "contact") return out(feedback(s, "お問い合わせ", req));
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

/* ---------- 日付（すべて日本時間の "yyyy-MM-dd" で比べる。「その日の終わりまで」使える） ---------- */
function dayOf(ms) { return Utilities.formatDate(new Date(ms), "Asia/Tokyo", "yyyy-MM-dd"); }
function today() { return dayOf(Date.now()); }
function addDays(day, n) { return new Date(Date.parse(day + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10); }
/* シートのセル → "yyyy-MM-dd"。空なら ""、日付として読めなければ null */
function cellDay(v, tz) {
  if (v === "" || v == null) return "";
  if (v instanceof Date) return Utilities.formatDate(v, tz, "yyyy-MM-dd");
  var m = /^\s*(\d{4})\s*[-\/.年]\s*(\d{1,2})\s*[-\/.月]\s*(\d{1,2})/.exec(String(v));
  return m ? m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2) : null;
}
function book() { return SpreadsheetApp.openById(cfg("SHEET_ID")); }
/* シートの行（見出しを除く）。シートがなければ空 */
function rowsOf(name) {
  var ss = book(), sh = ss.getSheetByName(name);
  return { tz: ss.getSpreadsheetTimeZone(), sh: sh, rows: sh ? sh.getDataRange().getValues().slice(1) : [] };
}

/* ---------- 購入者名簿 ---------- */
function roster() {
  var c = CacheService.getScriptCache(), v = c.get("roster");
  if (v) return JSON.parse(v);
  var t = rowsOf("名簿");
  var list = t.rows.filter(function (r) { return r[0]; }).map(function (r) {
    var day = cellDay(r[2], t.tz), memo = String(r[3] || "");
    return { who: String(r[0]).trim().toLowerCase(), eras: String(r[1] || "").toLowerCase().split(/[,\s、]+/).filter(String),
      until: day === null ? "0000-00-00" : day, // 期限が日付として読めない行は、使えないことにする（空にすると期限なしになってしまう）
      paid: /cs_/.test(memo), sub: (memo.match(/sub_[A-Za-z0-9]+/) || [""])[0], state: String(r[4] || "") };
  });
  try { c.put("roster", JSON.stringify(list), 300); } catch (x) { } // 5分ごとに読み直す（大きくて入らないときは毎回読む）
  return list;
}
function rowsFor(email) {
  return roster().filter(function (r) { return r.who.charAt(0) === "@" ? email.slice(-r.who.length) === r.who : email === r.who; });
}
function alive(r) { return !r.until || r.until >= today(); }
function isAll(r) { return r.eras.indexOf("all") >= 0; }

/* 遊べる時代：名簿（買った人・配った人）と、2週間の無料お試し */
function owned(s) {
  var set = {};
  rowsFor(s.email).filter(alive).forEach(function (r) { r.eras.forEach(function (e) { set[e] = 1; }); });
  if (!set.all) { var t = trialOf(s); if (t && t.until >= today()) set.all = 1; }
  if (set.all) return published();
  return Object.keys(set);
}

/* ---------- 値段と売り出し ----------
   シート「商品」：A 種類（買い切り／月額／1時代） / B 値段（税込・円） / C この日から / D この日まで / E 支払いリンクのID / F 支払いリンクのURL / G 時代（1時代のときだけ） / H ドリルの問題数（E・F・H は makeStripe が書く）
   シート「設定」：A 項目 / B 値 / C 説明 */
var SETTINGS = [
  ["売り出す日", "", "この日から、2週間無料と申し込みの画面が始まる。空のあいだは何も売らず、お試しの日数もへらない"],
  ["無料の日数", 14, "はじめて開いた日のあと、何日無料で使えるか"],
  ["支払い失敗の猶予", 7, "月額の引き落としに失敗したあと、何日は使えるままにするか（そのあいだに Stripe が引き落としをやり直す）"],
  ["解約ページのURL", "", "makeStripe が書く"]
];
var PRODUCT_COLS = ["種類", "値段（税込・円）", "この日から", "この日まで", "支払いリンクのID", "支払いリンクのURL", "時代", "ドリルの問題数"];
/* 1時代のばら売りは、ドリルの問題数で3段階（2026-12-22 木野さん）：100問より少ない 280円／130問より少ない 380円／それより多い 480円 */
var ERA_PRICE = { asuka: 280, showa1: 280, taisho: 280, nara: 380, azuchi: 380, kamakura: 380, showa2: 380, genshi: 380, edo2: 380, heian: 380, muromachi: 380, bakumatsu: 480, edo1: 480, meiji: 480 };
var ERA_NAME = { genshi: "原始・古墳", asuka: "飛鳥", nara: "奈良", heian: "平安", kamakura: "鎌倉", muromachi: "室町", azuchi: "安土・桃山", edo1: "江戸前期", edo2: "江戸中期", bakumatsu: "江戸後期（幕末）", meiji: "明治", taisho: "大正", showa1: "昭和（戦前・戦中）", showa2: "昭和（戦後）" };
var PRODUCTS = [["買い切り", 2000, "", "2027/03/31", "", "", "", ""], ["買い切り", 3000, "2027/04/01", "", "", "", "", ""], ["月額", 500, "", "", "", "", "", ""]]
  .concat(Object.keys(ERA_NAME).map(function (e) { return ["1時代", ERA_PRICE[e], "", "", "", "", e, ""]; }));
var KIND = { "買い切り": "life", "月額": "month", "1時代": "one" };

function shop() {
  var c = CacheService.getScriptCache(), v = c.get("shop");
  if (v) return JSON.parse(v);
  var st = rowsOf("設定"), m = {}; st.rows.forEach(function (r) { m[String(r[0]).trim()] = r[1]; });
  var pr = rowsOf("商品");
  function num(k, d) { var n = m[k] === "" || m[k] == null ? NaN : Number(m[k]); return isNaN(n) ? d : n; }
  var o = {
    from: cellDay(m["売り出す日"], st.tz) || "", trialDays: num("無料の日数", 14), grace: num("支払い失敗の猶予", 7), portal: String(m["解約ページのURL"] || "").trim(),
    items: pr.rows.map(function (r, i) {
      return { row: i + 2, kind: KIND[String(r[0]).trim()] || "", price: Number(r[1]) || 0, from: cellDay(r[2], pr.tz), to: cellDay(r[3], pr.tz), link: String(r[4] || "").trim(), url: String(r[5] || "").trim(), era: String(r[6] || "").trim().toLowerCase(), count: Number(r[7]) || 0 };
    }).filter(function (p) { return p.kind && (p.kind !== "one" || ERA_NAME[p.era]) && p.price > 0 && p.from !== null && p.to !== null; }) // 日付が読めない行は売らない
  };
  c.put("shop", JSON.stringify(o), 300);
  return o;
}
function selling() { var f = shop().from; return !!f && f <= today() && published().length > 0; }

/* 画面に出す値段。日付で自動で切りかわる。next は、期間が終わったあとの値段 */
function shopInfo(s) {
  if (!selling()) return null;
  var sh = shop(), d = today(), plans = {}, eras = {};
  [["life"], ["month"]].concat(published().map(function (e) { return ["one", e]; })).forEach(function (x) {
    var ps = sh.items.filter(function (p) { return p.kind === x[0] && (!x[1] || p.era === x[1]); });
    var now = ps.filter(function (p) { return (!p.from || p.from <= d) && (!p.to || p.to >= d); })[0]; if (!now) return;
    var nx = now.to ? ps.filter(function (p) { return p.from && p.from > now.to; }).sort(function (a, b) { return a.from < b.from ? -1 : 1; })[0] : null;
    var o = { price: now.price, until: now.to, next: nx ? { price: nx.price, from: nx.from } : null, url: s.email && /^https:\/\//.test(now.url) ? payUrl(now.url, s.email) : "" };
    if (x[1]) { o.count = now.count; eras[x[1]] = o; } else plans[x[0]] = o;
  });
  return { plans: plans, one: eras, trialDays: sh.trialDays, portal: /^https:\/\//.test(sh.portal) ? sh.portal : "", eras: published().length };
}
/* 支払いページに、だれの支払いかの印（client_reference_id。英数字と - _ だけ使える）を付ける。
   支払いページのメールは保護者のアドレスに変えてもよく、変えてもログイン中のアカウントに付く */
function payUrl(url, email) {
  var ref = Utilities.base64EncodeWebSafe(email).replace(/=+$/, "");
  return url + (url.indexOf("?") < 0 ? "?" : "&") + (ref.length <= 190 ? "client_reference_id=g_" + ref + "&" : "") + "prefilled_email=" + encodeURIComponent(email) + "&locale=ja";
}
function refEmail(ref) {
  var m = /^g_([A-Za-z0-9_-]+)$/.exec(String(ref || "")); if (!m) return "";
  try {
    var b = m[1]; while (b.length % 4) b += "=";
    var e = Utilities.newBlob(Utilities.base64DecodeWebSafe(b)).getDataAsString("UTF-8");
    return /^[^\s@]+@[^\s@]+$/.test(e) ? e.toLowerCase() : "";
  } catch (x) { return ""; }
}

/* ---------- 2週間の無料お試し ----------
   売り出す日からあとに、はじめて開いたときに始まる。シート「お試し」に1人1行（A メール / B 始めた日 / C 終わる日 / D GoogleのID番号）。
   C を書きかえれば、その人だけ延ばせる。カードの登録はなく、期限が来れば自動で止まる。
   ID番号で見分けるので、ブラウザの記録を消しても、メールアドレスの書き方を変えても、始めからにはならない */
var TRIAL_COLS = ["メール", "始めた日", "終わる日", "GoogleのID番号"];
function trialOf(s) {
  var c = CacheService.getScriptCache(), k = "tr:" + s.sub, v = c.get(k);
  if (v) return JSON.parse(v);
  function find() {
    var t = rowsOf("お試し"), hit = t.rows.filter(function (r) { return String(r[3]) === "id" + s.sub; })[0];
    return hit ? { until: cellDay(hit[2], t.tz) || "0000-00-00" } : null;
  }
  var got = find();
  if (!got) {
    if (!selling()) return null;
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      got = find(); // 待っているあいだに、もう1つの画面が作ったかもしれない
      if (!got) {
        var sh = sheetOf("お試し", TRIAL_COLS), d = today(); got = { until: addDays(d, shop().trialDays) };
        sh.appendRow([safe(s.email), d.replace(/-/g, "/"), got.until.replace(/-/g, "/"), "id" + s.sub]);
        SpreadsheetApp.flush();
      }
    } finally { lock.releaseLock(); }
  }
  c.put(k, JSON.stringify(got), 300);
  return got;
}
function sheetOf(name, cols) {
  var ss = book(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(cols); sh.setFrozenRows(1); }
  return sh;
}
/* 「=」などで始まると式として読まれるので、文字の前に ' を付ける */
function safe(v) { return typeof v === "string" && /^[=+\-@]/.test(v) ? "'" + v : v; }

/* いまの使い方（画面の「あと◯日」「解約ずみ」などに使う）
   どれにも eras（ばら売りで買った時代）を付ける。some は、ばら売りの時代だけ持っている人
   life 買い切り / month 月額 / pass 名簿で配った期限つき・期限なし / trial 無料お試し中 / ended 終わった / none 何もない（売り出す前） */
function plan(s) {
  var eras = {}; rowsFor(s.email).filter(alive).forEach(function (r) { if (!isAll(r)) r.eras.forEach(function (e) { eras[e] = 1; }); });
  return Object.assign(planAll(s, Object.keys(eras).length > 0), { eras: Object.keys(eras) });
}
function planAll(s, some) {
  var rs = rowsFor(s.email).filter(isAll), live = rs.filter(alive), sub = rs.filter(function (r) { return r.sub; });
  function last(a) { return a.sort(function (x, y) { return x.until < y.until ? 1 : -1; })[0]; }
  if (live.some(function (r) { return !r.until && r.paid; })) return { kind: "life" };
  var m = last(live.filter(function (r) { return r.sub; }));
  if (m) return { kind: "month", until: m.until, state: m.state === "解約ずみ" ? "canceled" : m.state === "支払い失敗" ? "failed" : m.state === "終わり" ? "canceled" : "ok" };
  if (live.some(function (r) { return !r.until; })) return { kind: "pass", until: "" };
  var p = last(live); if (p) return { kind: "pass", until: p.until };
  var t = trialOf(s);
  if (t && t.until >= today()) return { kind: "trial", until: t.until, left: Math.round((Date.parse(t.until) - Date.parse(today())) / 864e5) };
  if (some) return { kind: "some" };
  if (sub.length) { var e = last(sub); return { kind: "ended", was: "month", until: e.until, state: e.state === "支払い失敗" || e.state === "止まっている" ? "failed" : "" }; }
  if (t) return { kind: "ended", was: "trial", until: t.until };
  return { kind: "none" };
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
  if (owned(s).indexOf(id) < 0) return { ok: false, err: "locked" };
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
  var app = JSON.parse(v), mine = owned(s);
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
  var c = CacheService.getScriptCache(), mine = owned(s), fs = files(), words = [];
  mine.concat(FREE_GLOSSARY).filter(function (e, i, a) { return fs[e] && a.indexOf(e) === i; }).forEach(function (e) {
    var k = "gl:" + e, v = c.get(k);
    if (!v) { var app = JSON.parse(DriveApp.getFileById(fs[e]).getBlob().getDataAsString("UTF-8")); v = JSON.stringify(app.glossary || []); try { c.put(k, v, 3600); } catch (x) { } }
    words = words.concat(JSON.parse(v));
  });
  return { ok: true, words: words };
}

/* ---------- ミスの報告・お問い合わせ ----------
   どちらも、名簿と同じスプレッドシートのシート「問い合わせ」に1行ずつ足す（なければ作る）。「区分」の列で見分ける。
   スクリプトのプロパティ NOTIFY にメールアドレスを入れると、届くたびにメールで知らせる（空なら知らせない）。
   いたずらで大量に来ないよう、1人1日 FEEDBACK_MAX 件まで */
var FEEDBACK_MAX = 30;
var FEEDBACK_SHEET = "問い合わせ";
var FEEDBACK_COLS = ["日時", "メール", "区分", "種類", "内容", "対応", "タイトル", "章・ステージ", "問題", "段階", "選んだ答え", "正解", "選択肢", "解説", "ゲーム", "ページ", "画像", "端末"];
/* シート「問い合わせ」を返す。前の形（「報告」と「問い合わせ」の2枚）が残っていたら、名前に「（前の形）」を付けて残し、行を新しいシートに写す（消さない） */
function feedbackSheet() {
  var ss = book(), sh = ss.getSheetByName(FEEDBACK_SHEET);
  function isNew(x) { return x && String(x.getRange(1, 3).getValue()).trim() === FEEDBACK_COLS[2]; }
  if (isNew(sh) && !ss.getSheetByName("報告")) return sh;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var moved = [], stamp = Utilities.formatDate(new Date(), "Asia/Tokyo", "MMdd-HHmmss");
    ["報告", FEEDBACK_SHEET].forEach(function (name) {
      var old = ss.getSheetByName(name); if (!old || isNew(old)) return;
      var v = old.getDataRange().getValues(), head = v.shift().map(function (h) { return String(h).trim(); });
      v.forEach(function (row) {
        if (row.join("") === "") return;
        var o = { "区分": name === "報告" ? "問題の報告" : "お問い合わせ" };
        head.forEach(function (h, i) { o[h === "どこが" ? "種類" : h] = row[i]; });
        moved.push(feedbackRow(o));
      });
      old.setName(name + "（前の形）" + stamp);
    });
    sh = sheetOf(FEEDBACK_SHEET, FEEDBACK_COLS);
    moved.sort(function (a, b) { return new Date(a[0]) - new Date(b[0]); });
    if (moved.length) sh.getRange(sh.getLastRow() + 1, 1, moved.length, FEEDBACK_COLS.length).setValues(moved);
    return sh;
  } finally { lock.releaseLock(); }
}
function feedbackRow(o) { return FEEDBACK_COLS.map(function (h) { return safe(o[h] == null ? "" : o[h]); }); }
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
  var o = { "日時": new Date(), "メール": s.email, "区分": name, "ページ": t(req.page, 200) };
  if (name === "問題の報告") {
    o["種類"] = t(req.kind, 20); o["内容"] = t(req.text, 1000); o["ゲーム"] = t(req.game, 80); o["タイトル"] = t(req.title, 80); o["章・ステージ"] = t(req.sec, 200);
    o["問題"] = t(req.q, 600); o["段階"] = t(req.step, 20); o["選んだ答え"] = t(req.ans, 200); o["正解"] = t(req.correct, 200); o["選択肢"] = t(req.opts, 600); o["解説"] = t(req.exp, 600);
  } else { o["種類"] = t(req.kind, 40); o["内容"] = t(req.text, 2000); o["画像"] = saveImages(s, req.imgs); o["端末"] = t(req.ua, 200); }
  var row = feedbackRow(o);
  feedbackSheet().appendRow(row);
  var to = cfg("NOTIFY");
  if (to) try {
    MailApp.sendEmail(to, "【寺子屋クエスト】" + name + "が届きました",
      FEEDBACK_COLS.map(function (h, i) { return h + "：" + (row[i] instanceof Date ? Utilities.formatDate(row[i], "Asia/Tokyo", "yyyy/MM/dd HH:mm") : row[i]); }).filter(function (x) { return !/：$/.test(x); }).join("\n") +
      "\n\nシート：" + book().getUrl());
  } catch (e) { }
  return { ok: true };
}

/* 名簿や問題を入れかえたあと、すぐ反映したいときに手で実行する */
function clearCache() { var c = CacheService.getScriptCache(); c.removeAll(["roster", "files", "shop"]); c.removeAll(Object.keys(files()).map(function (k) { return "sim:" + k; }).concat(published().map(function (e) { return "gl:" + e; }))); }

/* ---------- 進み具合のクラウド保存（画面は cloud.js） ----------
   マイドライブのフォルダ「寺子屋クエスト 販売版の保存」（共有しない）に、1人1ファイル <GoogleのID番号>.json。
   入るのは相棒・コイン・カード・復習・単語帳・ベストだけ。メールアドレスや名前は入れない。中身（data）は画面側がまとめた文字列で、ここでは読まない。
   - rev：保存するたびに変わる番号。画面が知っている rev とちがえば、上書きせずに今の中身を返す（画面が合わせてから送り直す）
   - last：端末ごとの、最後に受け付けた保存の番号（返事がとどかなかったときに、二重に足さないため）
   - wipe：「記録を消す」の番号。変わっていたら、ほかの端末も自分の記録を消す */
var CLOUD_MAX = 2000000; // 1人の保存の大きさの上限（文字）
function cloudFolder() {
  var id = cfg("CLOUD_FOLDER");
  if (id) return DriveApp.getFolderById(id); // 開けないときは、別のフォルダを作らずに失敗にする
  var f = DriveApp.createFolder("寺子屋クエスト 販売版の保存"); P().setProperty("CLOUD_FOLDER", f.getId()); return f;
}
function cloudFile(s) {
  var k = "c:" + s.sub, id = P().getProperty(k), f = null;
  if (id) try { f = DriveApp.getFileById(id); if (f.isTrashed()) f = null; } catch (e) { f = null; }
  if (!f) {
    var it = cloudFolder().getFilesByName(s.sub + ".json");
    while (it.hasNext()) { var x = it.next(); if (!x.isTrashed() && (!f || x.getLastUpdated() > f.getLastUpdated())) f = x; }
    if (f) P().setProperty(k, f.getId());
  }
  return f;
}
function cloudRead(f) {
  if (!f) return { rev: "", last: {}, data: "" };
  var t = f.getBlob().getDataAsString("UTF-8"), d = null;
  try { d = JSON.parse(t); } catch (e) { }
  if (!d || !d.rev) { // こわれたファイルは控えに残して、画面から送り直してもらう
    f.makeCopy(f.getName().replace(".json", "") + "-broken-" + Date.now() + ".txt", cloudFolder()); return { rev: "", last: {}, data: "" };
  }
  d.last = d.last || {}; return d;
}
function cloudOut(d, req) {
  var z = d.data || "", l = d.last[String(req.dev || "")];
  if (req.raw && z.slice(0, 3) === "gz:") z = Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(z.slice(3)), "application/x-gzip")).getDataAsString("UTF-8");
  return { rev: d.rev, last: l ? l[0] : "", wipe: d.wipe || "", data: z };
}
/* 同じ人の保存が重ならないようにする。スクリプト全体のロックは一瞬だけ使い、ほかの人の保存やログインを待たせない */
function cloudAlone(s, fn) {
  var c = CacheService.getScriptCache(), k = "cw:" + s.sub, me = Utilities.getUuid(), got = false;
  for (var i = 0; i < 8 && !got; i++) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(3000)) { try { if (!c.get(k)) { c.put(k, me, 60); got = true; } } finally { lock.releaseLock(); } }
    if (!got) Utilities.sleep(700);
  }
  if (!got) return { ok: false, err: "busy" };
  try { return fn(); } finally { if (c.get(k) === me) c.remove(k); }
}
function cloudLoad(s, req) {
  var d = cloudRead(cloudFile(s));
  if (d.rev === String(req.rev || "")) return { ok: true, same: 1, rev: d.rev };
  return Object.assign({ ok: true }, cloudOut(d, req));
}
function cloudWrite(s, f, d) {
  d.rev = Utilities.getUuid(); d.updated = new Date().toISOString();
  var t = JSON.stringify(d);
  if (f) f.setContent(t);
  else { f = cloudFolder().createFile(s.sub + ".json", t, "application/json"); P().setProperty("c:" + s.sub, f.getId()); }
}
function cloudSave(s, req) {
  var z = String(req.data || ""), dev = String(req.dev || "").slice(0, 40), id = String(req.id || "").slice(0, 40);
  if (z.length > CLOUD_MAX) return { ok: false, err: "big" };
  if (!dev || !id || !/^(gz:[A-Za-z0-9+\/=]+$|\{)/.test(z)) return { ok: false, err: "data" };
  return cloudAlone(s, function () {
    var f = cloudFile(s), d = cloudRead(f);
    if (d.rev !== String(req.rev || "")) return Object.assign({ ok: false, err: "conflict" }, cloudOut(d, req));
    d.last[dev] = [id, Date.now()];
    Object.keys(d.last).sort(function (a, b) { return d.last[b][1] - d.last[a][1]; }).slice(10).forEach(function (k) { delete d.last[k]; });
    d.data = z; cloudWrite(s, f, d);
    return { ok: true, rev: d.rev, wipe: d.wipe || "" };
  });
}
function cloudWipe(s, req) {
  return cloudAlone(s, function () {
    var f = cloudFile(s), d = { last: {}, data: "", wipe: Utilities.getUuid() };
    cloudWrite(s, f, d);
    return { ok: true, rev: d.rev, wipe: d.wipe };
  });
}

/* 貼り替えたあとに1回だけ手で実行する：要る許可（Drive・スプレッドシート・メール）をまとめて出し、設定がそろっているかをログに出す */
function setup() {
  var ng = ["CLIENT_ID", "SHEET_ID", "FOLDER_ID"].filter(function (k) { return !cfg(k); });
  if (ng.length) throw new Error("スクリプト プロパティが足りません：" + ng.join("、"));
  var ss = SpreadsheetApp.openById(cfg("SHEET_ID"));
  if (!ss.getSheetByName("名簿")) throw new Error("スプレッドシートに「名簿」のシートがありません");
  UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo", { muteHttpExceptions: true });
  setupSheets(ss);
  feedbackSheet();
  setupTrigger();
  clearCache();
  Logger.log("準備OK");
  Logger.log("売り出す日：" + (shop().from || "まだ決めていません（「設定」のシートに入れるまで、2週間無料も申し込みも始まりません）"));
  Logger.log("公開中のファイル：" + (Object.keys(files()).join("、") || "まだありません"));
  Logger.log("保存のフォルダ：" + cloudFolder().getUrl());
  Logger.log("お知らせメール（NOTIFY）：" + (cfg("NOTIFY") || "なし（メールは送りません）") + "／きょう送れる数 " + MailApp.getRemainingDailyQuota());
}

/* 値段・設定・お試しのシートを用意する。もうあるシートの中身は変えない */
function setupSheets(ss) {
  var old = ss.getSheetByName("商品");
  if (old && String(old.getRange(1, 1).getValue()).trim() !== PRODUCT_COLS[0]) old.setName("商品（前の形）" + Utilities.formatDate(new Date(), "Asia/Tokyo", "MMdd-HHmmss")); // 時代ごとに売る形だったころのシート
  if (!ss.getSheetByName("商品")) { var p = sheetOf("商品", PRODUCT_COLS); p.getRange(2, 1, PRODUCTS.length, PRODUCT_COLS.length).setValues(PRODUCTS); }
  if (!ss.getSheetByName("設定")) { var c = sheetOf("設定", ["項目", "値", "説明"]); c.getRange(2, 1, SETTINGS.length, 3).setValues(SETTINGS); }
  sheetOf("お試し", TRIAL_COLS);
  var r = ss.getSheetByName("名簿"); if (!r.getRange(1, 5).getValue()) r.getRange(1, 5).setValue("状態");
}

/* ---------- 支払い（Stripe） ----------
   はじめに makeStripe を1回：支払いリンク（買い切り・月額）と解約ページを Stripe に作り、「商品」「設定」に書く。値段を変えたときも、シートを直してから makeStripe。
   あとは syncStripe が10分ごとに動く（申し込みのすぐあとにも動く）：
   - 支払いが済んだ人を名簿に足す（買い切りは期限なし、月額は次の更新日まで）
   - 月額の更新・解約・支払い失敗を、名簿の期限と状態に写す
   - 買い切りにした人の月額を、期間の終わりで自動で解約する
   - 期間が過ぎた値段の支払いリンクを止める
   Stripe からの知らせ（webhook）は使わない：Apps Script では、本物の Stripe からかを確かめる印（ヘッダー）が読めないため */
var SITE = "https://terakoya-quest.com/";
var RETURN_TEXT = "お客様のご都合による返金はお受けしておりません。サービスに不具合があり、ご利用いただけない場合は、個別に対応いたします。未成年の方は、保護者の方がお申し込みください。";

function form(o, pre) { // {a:{b:1}} → a[b]=1
  return Object.keys(o).map(function (k) {
    var key = pre ? pre + "[" + k + "]" : k, v = o[k];
    return v !== null && typeof v === "object" ? form(v, key) : encodeURIComponent(key) + "=" + encodeURIComponent(v);
  }).join("&");
}
function stripe(path, data, method) {
  var opt = { method: method || (data ? "post" : "get"), headers: { Authorization: "Bearer " + cfg("STRIPE_KEY") }, muteHttpExceptions: true };
  if (data) { opt.payload = form(data); opt.contentType = "application/x-www-form-urlencoded"; }
  var r = UrlFetchApp.fetch("https://api.stripe.com/v1/" + path, opt);
  if (r.getResponseCode() !== 200) { var e = new Error("stripe " + r.getResponseCode() + " " + path.split("?")[0] + " " + r.getContentText().slice(0, 300)); e.code = r.getResponseCode(); throw e; }
  return JSON.parse(r.getContentText());
}
function stripeAll(path) {
  var all = [], after = "";
  for (var page = 0; page < 50; page++) {
    var j = stripe(path + (after ? "&starting_after=" + after : "")); all = all.concat(j.data);
    if (!j.has_more || !j.data.length) return all;
    after = j.data[j.data.length - 1].id;
  }
  throw new Error("stripe の一覧が長すぎます：" + path);
}
function yen(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ",") + "円"; }
function jday(d) { var a = d.split("-"); return +a[0] + "年" + +a[1] + "月" + +a[2] + "日"; }

/* 支払いページ（最終確認画面）に出す文。特定商取引法で要る、期間・値段・支払いの時期・提供の時期・申込みの期限・解約のことを書く */
function payText(p) {
  if (p.kind === "one") return "【1時代の買い切り】「" + ERA_NAME[p.era] + "」のドリル・相談役・ゲームを、" + yen(p.price) + "（税込）の1回払いで使えます。他の時代は含みません。自動の引き落としはありません。" +
    (p.to ? "この値段でのお申し込みは" + jday(p.to) + "までです。" : "") +
    "お支払いの確認後すぐ（長くて10分ほど）に使え、サービスを提供しているあいだは期限がありません。あとから全時代を申し込む場合も、このお支払い分は差し引かれません。" + RETURN_TEXT;
  if (p.kind === "life") return "【買い切り】全時代を、" + yen(p.price) + "（税込）の1回払いで使えます。自動の引き落としはありません。" +
    (p.to ? "この値段でのお申し込みは" + jday(p.to) + "までです。" : "") +
    "お支払いの確認後すぐ（長くて10分ほど）に使え、サービスを提供しているあいだは期限がありません。" + RETURN_TEXT;
  return "【月額】" + yen(p.price) + "（税込）で、1か月ごとに自動で更新されます。解約するまで続く、期間の定めのない契約です（12か月続けた場合の目安は" + yen(p.price * 12) + "）。" +
    "1回目のお支払いはお申し込みのとき、2回目からは1か月ごとの更新日です。お支払いの確認後すぐ（長くて10分ほど）に使えます。" +
    "解約は、アプリのホームにある「月額の解約・カードの変更」から、いつでもできます。次の更新日の前に解約すれば、次のお支払いはありません。解約のあとも、お支払いずみの期間の終わりまで使えます。日割りの返金はありません。" + RETURN_TEXT;
}
/* 値段のシートのとおりに、支払いリンクと解約ページを作る。何回実行してもよい（シートと同じものがあれば、何もしない） */
function makeStripe() {
  if (!cfg("STRIPE_KEY")) throw new Error("スクリプト プロパティに STRIPE_KEY がありません");
  setupSheets(book()); clearCache();
  var live = /_live_/.test(cfg("STRIPE_KEY")), sh = book().getSheetByName("商品"), sp = shop();
  sp.items.forEach(function (p) {
    if (p.kind === "one" && files()[p.era]) { // 画面に「約◯問」と出す
      var n = 0; JSON.parse(DriveApp.getFileById(files()[p.era]).getBlob().getDataAsString("UTF-8")).stages.forEach(function (st) { n += (st.qs || []).length; });
      if (n !== p.count) sh.getRange(p.row, 8).setValue(n);
    }
    if (p.to && p.to < today()) return;
    var old = null;
    if (p.link) try {
      old = stripe("payment_links/" + p.link + "?expand[]=line_items");
      var pr = old.line_items.data[0].price;
      if (old.active && old.livemode === live && pr.currency === "jpy" && pr.unit_amount === p.price && !!pr.recurring === (p.kind === "month") && old.custom_text.submit && old.custom_text.submit.message === payText(p)) return;
    } catch (x) { if (x.code !== 404) throw x; } // 404：テスト用と本番用のキーを替えたとき
    var name = p.kind === "life" ? "寺子屋クエスト 全時代（買い切り）" : p.kind === "one" ? "寺子屋クエスト " + ERA_NAME[p.era] + "（1時代の買い切り）" : "寺子屋クエスト 全時代（月額）", meta = p.kind === "one" ? { terakoya: "one", era: p.era } : { terakoya: p.kind };
    var prod = stripe("products", { name: name, metadata: meta });
    var price = stripe("prices", Object.assign({ product: prod.id, currency: "jpy", unit_amount: p.price, tax_behavior: "inclusive" }, p.kind === "month" ? { recurring: { interval: "month" } } : {}));
    var link = stripe("payment_links", Object.assign({
      line_items: { 0: { price: price.id, quantity: 1 } }, metadata: meta, custom_text: { submit: { message: payText(p) } },
      after_completion: { type: "redirect", redirect: { url: SITE + "index.html#thanks" + (p.kind === "one" ? "-" + p.era : "") } },
      inactive_message: "この値段でのお申し込みは終わりました。アプリのホームから、いまの値段をごらんください。"
    }, p.kind === "month" ? { subscription_data: { metadata: meta } } : {}));
    sh.getRange(p.row, 5, 1, 2).setValues([[link.id, link.url]]);
    if (old && old.active) stripe("payment_links/" + old.id, { active: false });
    Logger.log("作りました：" + name + " " + yen(p.price) + " " + link.url);
  });
  if (!sp.portal || /\/test_/.test(sp.portal) === live) {
    var pc = stripe("billing_portal/configurations", {
      business_profile: { headline: "寺子屋クエスト 月額の解約・カードの変更" }, default_return_url: SITE + "index.html", login_page: { enabled: true },
      features: { subscription_cancel: { enabled: true, mode: "at_period_end" }, payment_method_update: { enabled: true }, invoice_history: { enabled: true }, customer_update: { enabled: false } }
    });
    setSetting("解約ページのURL", pc.login_page.url);
    Logger.log("解約ページ：" + pc.login_page.url);
  }
  clearCache();
  Logger.log(live ? "本番用のキーです。実際に支払いができます" : "テスト用のキーです。本物の支払いは起きません");
}
function setSetting(k, v) {
  var t = rowsOf("設定"), i = -1; t.rows.forEach(function (r, n) { if (String(r[0]).trim() === k) i = n; });
  if (i < 0) t.sh.appendRow([k, v, ""]); else t.sh.getRange(i + 2, 2).setValue(v);
}

/* 月額の契約 → 名簿の期限と状態。cur は、いまの名簿の期限 */
function subState(b, cur) {
  var it = (b.items && b.items.data && b.items.data[0]) || {}, end = it.current_period_end || b.current_period_end, start = it.current_period_start || b.current_period_start;
  function min(a, x) { return a && a < x ? a : x; }
  if (b.status === "active" || b.status === "trialing") {
    var stop = b.cancel_at || (b.cancel_at_period_end ? end : 0);
    return { until: dayOf((stop ? Math.min(stop, end) : end) * 1000), state: stop && stop <= end ? "解約ずみ" : "有効" };
  }
  if (b.status === "past_due") return { until: addDays(dayOf(start * 1000), shop().grace), state: "支払い失敗" };
  if (b.status === "canceled" || b.status === "incomplete_expired") return { until: min(cur, dayOf((b.ended_at || b.canceled_at || b.created) * 1000)), state: "終わり" };
  return { until: min(cur, addDays(today(), -1)), state: "止まっている" }; // unpaid・paused・incomplete
}

function syncStripe() {
  if (!cfg("STRIPE_KEY")) return;
  /* 2つ同時に動かない。ロックは一瞬だけ使い、Stripe を待つあいだ、ほかの人のログインを止めない */
  var c = CacheService.getScriptCache(), lock = LockService.getScriptLock(), me = Utilities.getUuid();
  if (!lock.tryLock(10000)) return;
  try { if (c.get("syncing")) return; c.put("syncing", me, 300); } finally { lock.releaseLock(); }
  try { syncRoster(); closeOldLinks(); } finally { if (c.get("syncing") === me) c.remove("syncing"); }
}
function syncRoster() {
  var links = {}; shop().items.forEach(function (p) { if (p.link) links[p.link] = p; });
  /* コンビニ払いなどは、申し込みから支払いまで何日もかかるので、15日前までさかのぼって見る */
  var since = +(P().getProperty("stripe_since") || 0), newest = since;
  var css = stripeAll("checkout/sessions?limit=100&status=complete" + (since ? "&created[gt]=" + (since - 15 * 86400) : ""));
  var subs = {}; stripeAll("subscriptions?limit=100").forEach(function (b) { subs[b.id] = b; });
  function subOf(id) { if (!subs[id]) try { subs[id] = stripe("subscriptions/" + id); } catch (x) { if (x.code !== 404) throw x; } return subs[id] || null; } // 404：テストのときの行が残っている
  /* 名簿にあって一覧にない契約（終わったもの）は、1つずつ聞く。名簿を書きかえるロックの前にすませる */
  var known = {};
  rowsOf("名簿").rows.forEach(function (r) {
    var memo = String(r[3] || ""), a = memo.match(/cs_[A-Za-z0-9_]+/), m = memo.match(/sub_[A-Za-z0-9]+/);
    if (a) known[a[0]] = 1; if (m && String(r[4]) !== "終わり") subOf(m[0]);
  });
  var found = [];
  css.forEach(function (cs) {
    newest = Math.max(newest, cs.created);
    var md = cs.metadata || {}, l = links[cs.payment_link] || {}, kind = md.terakoya || l.kind, era = kind === "one" ? md.era || l.era : "all"; if (!kind || known[cs.id] || cs.payment_status !== "paid") return;
    var pay = String((cs.customer_details && cs.customer_details.email) || "").trim().toLowerCase(), email = refEmail(cs.client_reference_id) || pay; if (!email) return;
    var sid = cs.subscription ? (cs.subscription.id || cs.subscription) : ""; if (kind === "month" && !(sid && subOf(sid))) return;
    found.push({ id: cs.id, sid: sid, row: [safe(email), era, "", "Stripe " + cs.id + (sid ? " " + sid : "") + " " + Utilities.formatDate(new Date(cs.created * 1000), "Asia/Tokyo", "yyyy-MM-dd HH:mm") + (pay && pay !== email ? " 支払った人 " + pay : ""), ""], b: sid ? subOf(sid) : null });
  });
  var lock = LockService.getScriptLock(), stop = []; lock.waitLock(30000);
  try {
    var t = rowsOf("名簿"), sh = t.sh, done = {}, changed = false;
    t.rows.forEach(function (r, i) {
      var memo = String(r[3] || ""), a = memo.match(/cs_[A-Za-z0-9_]+/), m = memo.match(/sub_[A-Za-z0-9]+/); if (a) done[a[0]] = 1;
      if (!m || !subs[m[0]]) return;
      var cur = cellDay(r[2], t.tz) || "", n = subState(subs[m[0]], cur);
      if (n.until !== cur) { sh.getRange(i + 2, 3).setValue(n.until.replace(/-/g, "/")); changed = true; }
      if (n.state !== String(r[4] || "")) { sh.getRange(i + 2, 5).setValue(n.state); changed = true; }
    });
    var add = found.filter(function (f) { return !done[f.id]; }).map(function (f) {
      if (f.b) { var n = subState(f.b, ""); f.row[2] = n.until.replace(/-/g, "/"); f.row[4] = n.state; }
      return f.row;
    });
    if (add.length) { sh.getRange(sh.getLastRow() + 1, 1, add.length, 5).setValues(add); changed = true; }
    if (changed) { SpreadsheetApp.flush(); CacheService.getScriptCache().remove("roster"); }
    P().setProperty("stripe_since", String(newest));
    /* 買い切りにした人の月額 */
    var life = {}, all = rowsOf("名簿").rows; // 期限つきの行（返金して止めた人など）は数えない
    all.forEach(function (r) { var memo = String(r[3] || ""); if (/cs_/.test(memo) && !/sub_/.test(memo) && r[2] === "" && String(r[1]).trim() === "all") life[String(r[0]).trim().toLowerCase()] = 1; });
    all.forEach(function (r) { var m = String(r[3] || "").match(/sub_[A-Za-z0-9]+/); if (m && life[String(r[0]).trim().toLowerCase()] && subs[m[0]]) stop.push(subs[m[0]]); });
  } finally { lock.releaseLock(); }
  stop.forEach(function (b) {
    try {
      if (b.status === "active" && !b.cancel_at_period_end && !b.cancel_at) stripe("subscriptions/" + b.id, { cancel_at_period_end: true });
      else if (b.status === "past_due" || b.status === "unpaid") stripe("subscriptions/" + b.id, null, "delete"); // 失敗した引き落としのやり直しも止める
    } catch (x) { tell("月額を自動で解約できませんでした", "買い切りにした人の月額 " + b.id + " が残っています。Stripe の画面で解約してください。\n" + x); }
  });
}
/* 期間が過ぎた値段（公開記念など）の支払いリンクを止める。前に開いたリンクからも、古い値段では申し込めなくなる */
function closeOldLinks() {
  shop().items.forEach(function (p) {
    if (!p.link || !p.to || p.to >= today() || P().getProperty("closed:" + p.link)) return;
    try { stripe("payment_links/" + p.link, { active: false }); } catch (x) { if (x.code !== 404) throw x; }
    P().setProperty("closed:" + p.link, "1");
  });
}
/* 木野さんへのメール（NOTIFY があるとき）。同じ件名は6時間に1通まで */
function tell(title, text) {
  var to = cfg("NOTIFY"), c = CacheService.getScriptCache(); Logger.log(title + "\n" + text);
  if (!to || c.get("tell:" + title)) return; c.put("tell:" + title, "1", 21600);
  try { MailApp.sendEmail(to, "【寺子屋クエスト】" + title, text); } catch (x) { }
}

/* 支払いから戻ってきた画面が呼ぶ：10分待たずに、すぐ名簿に写す（みんなで合わせて15秒に1回まで） */
function paid(s) {
  var c = CacheService.getScriptCache();
  if (!c.get("paidsync")) { c.put("paidsync", "1", 15); try { syncStripe(); } catch (x) { Logger.log(x); } }
  return { ok: true, plan: plan(s) };
}

/* syncStripe を10分ごとに動かす（setup が呼ぶ。STRIPE_KEY がないあいだは何もしない） */
function setupTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "syncStripe") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("syncStripe").timeBased().everyMinutes(10).create();
}
