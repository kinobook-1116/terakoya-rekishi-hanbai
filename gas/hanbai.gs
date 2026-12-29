/* 寺子屋クエスト 歴史ドリル 販売版（Apps Script・ゲーム館の記録用・保存用とは別のプロジェクト）
   - Googleログイン（IDトークン）を確かめ、購入者名簿にある時代の問題だけを渡す
   - 問題はDriveの非公開フォルダの <時代>.json（tools/export_era.py で作る）。フォルダにある時代が「公開中」
   - デプロイ：ウェブアプリ／次のユーザーとして実行：自分／アクセスできるユーザー：全員
   - スクリプトプロパティ（プロジェクトの設定 → スクリプト プロパティ）に3つ入れる
       CLIENT_ID … OAuth クライアントID
       SHEET_ID  … 購入者名簿のスプレッドシートのID（シート名「名簿」）
       FOLDER_ID … 問題ファイルを入れるDriveフォルダのID
       STRIPE_KEY … Stripe の制限付きキー（rk_…。許可するものは README）。支払いを始めるときに入れる
   名簿の列：A メール（「@school.ed.jp」と書くとそのドメイン全員） / B 時代（all か genshi,azuchi のように） / C 期限（空ならなし） / D メモ / E 状態（月額の人と40日プランの人。自動で書く）
   値段は「商品」、売り出す日・支払い失敗の猶予などは「設定」のシート（setup が作る）。無料お試しは「無料の日数」が0ならなし（2026-12-24 から） */
var SESSION_DAYS = 180;
var MAX_DEVICES = 2;      // 1アカウントで同時に使える端末
var DAILY_ERA_LOADS = 60; // 1日に問題を受け取れる回数（ふつうに遊ぶ量の数倍。同じタブの中では2回目から受け取らない）

function P() { return PropertiesService.getScriptProperties(); }
function cfg(k) { return P().getProperty(k) || ""; }

/* ログインする前の画面に、値段を出すため（支払いページのURLは入れない）。guest は、ログインなしのお問い合わせを受け取れる印 */
function doGet() { var sh = null; try { sh = shopInfo({ email: "" }); } catch (x) { } return out({ ok: true, app: "terakoya-hanbai", guest: true, shop: sh }); }

function doPost(e) {
  var req = {};
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, err: "bad json" }); }
  try {
    if (req.op === "login") return out(login(req.idToken));
    if (req.op === "logout") { endSession(req.token); return out({ ok: true }); }
    if (req.op === "mailjob") return out(mailJob(String(req.job || "")));
    var s = session(req.token);
    if (!s && req.op === "contact" && req.guest) return out(guestContact(req));
    if (!s) return out({ ok: false, err: "login" });
    if (req.op === "me") return out({ ok: true, email: s.email, owned: owned(s), published: published(), sims: simsOpen(), free: FREE_SIMS, plan: plan(s), shop: shopInfo(s), admin: isAdmin(s), todo: isAdmin(s) ? todoCount() : undefined });
    if (/^inbox/.test(req.op) && !isAdmin(s)) return out({ ok: false, err: "admin" });
    if (req.op === "inbox") return out(inboxList());
    if (req.op === "inboxset") return out(inboxSet(req));
    if (req.op === "inboxsend") return out(inboxSend(req));
    if (/^code/.test(req.op) && !isAdmin(s)) return out({ ok: false, err: "admin" });
    if (req.op === "codes") return out(codeList());
    if (req.op === "codeadd") return out(codeAdd(req));
    if (req.op === "codestop") return out(codeStop(req));
    if (req.op === "stats") return out(isAdmin(s) ? statView() : { ok: false, err: "admin" });
    if (req.op === "stat") return out(statAdd(s, req));
    if (req.op === "paid") return out(paid(s));
    if (req.op === "era") return out(era(s, String(req.era || "")));
    if (req.op === "glossary") return out(glossary(s));
    if (req.op === "sim") return out(sim(s, String(req.id || "")));
    if (req.op === "cload") return out(cloudLoad(s, req));
    if (req.op === "csave") return out(cloudSave(s, req));
    if (req.op === "cwipe") return out(cloudWipe(s, req));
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

/* 遊べる時代：名簿（買った人・配った人）と、無料お試し（「無料の日数」が0ならなし） */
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
  ["売り出す日", "", "この日から、申し込みの画面が始まる。空のあいだは何も売らない"],
  ["無料の日数", 0, "0なら無料お試しなし。数を入れると、はじめて開いた日のあと、その日数だけ全時代が無料になる"],
  ["支払い失敗の猶予", 7, "月額の引き落としに失敗したあと、何日は使えるままにするか（そのあいだに Stripe が引き落としをやり直す）"],
  ["解約ページのURL", "", "makeStripe が書く"],
  ["ためす人", "", "売り出す前に、申し込みをためす人のGoogleメール（何人かなら , で区切る）。この人にだけ、申し込みの画面が出る"],
  ["管理人", "", "アプリのホームで割引コードを作れる人のGoogleメール（何人かなら , で区切る）。空ならだれも作れない"],
  ["返信の署名", "", "管理人の画面から送る返信の最後に、はじめから入る署名（何行でもよい）。氏名が入るので、公開のファイルには書かない"]
];
var PRODUCT_COLS = ["種類", "値段（税込・円）", "この日から", "この日まで", "支払いリンクのID", "支払いリンクのURL", "時代", "ドリルの問題数"];
/* 1時代のばら売りは、ドリルの問題数で3段階（2026-12-22 木野さん）：100問より少ない 280円／130問より少ない 380円／それより多い 480円 */
var ERA_PRICE = { asuka: 380, showa1: 280, taisho: 280, nara: 380, azuchi: 380, kamakura: 380, showa2: 380, genshi: 380, edo2: 480, heian: 480, muromachi: 480, bakumatsu: 480, edo1: 480, meiji: 480 };
var ERA_NAME = { genshi: "原始・古墳", asuka: "飛鳥", nara: "奈良", heian: "平安", kamakura: "鎌倉", muromachi: "室町", azuchi: "安土・桃山", edo1: "江戸前期", edo2: "江戸中期", bakumatsu: "江戸後期（幕末）", meiji: "明治", taisho: "大正", showa1: "昭和（戦前・戦中）", showa2: "昭和（戦後）" };
var PRODUCTS = [["買い切り", 2000, "", "2027/02/28", "", "", "", ""], ["買い切り", 3980, "2027/03/01", "", "", "", "", ""], ["月額", 500, "", "", "", "", "", ""], ["40日プラン", 500, "2026/12/29", "2027/01/03", "", "", "", ""]]
  .concat(Object.keys(ERA_NAME).map(function (e) { return ["1時代", ERA_PRICE[e], "", "", "", "", e, ""]; }));
var KIND = { "買い切り": "life", "月額": "month", "1時代": "one", "40日プラン": "days" };
var PASS_DAYS = 40, PASS_NAME = "受験応援プラン"; // 40日プラン：1回払いで、申し込んだ日のあと PASS_DAYS 日たつ日の終わりまで。自動更新なし

function mails(v) { return String(v || "").toLowerCase().split(/[,、\s]+/).filter(String); }
function isAdmin(s) { return shop().admins.indexOf(s.email.toLowerCase()) >= 0; }
function shop() {
  var c = CacheService.getScriptCache(), v = c.get("shop");
  if (v) return JSON.parse(v);
  var st = rowsOf("設定"), m = {}; st.rows.forEach(function (r) { m[String(r[0]).trim()] = r[1]; });
  var pr = rowsOf("商品");
  function num(k, d) { var n = m[k] === "" || m[k] == null ? NaN : Number(m[k]); return isNaN(n) ? d : n; }
  var o = {
    from: cellDay(m["売り出す日"], st.tz) || "", trialDays: num("無料の日数", 0), grace: num("支払い失敗の猶予", 7), portal: String(m["解約ページのURL"] || "").trim(),
    testers: mails(m["ためす人"]), admins: mails(m["管理人"]),
    items: pr.rows.map(function (r, i) {
      return { row: i + 2, kind: KIND[String(r[0]).trim()] || "", price: Number(r[1]) || 0, from: cellDay(r[2], pr.tz), to: cellDay(r[3], pr.tz), link: String(r[4] || "").trim(), url: String(r[5] || "").trim(), era: String(r[6] || "").trim().toLowerCase(), count: Number(r[7]) || 0 };
    }).filter(function (p) { return p.kind && (p.kind !== "one" || ERA_NAME[p.era]) && p.price > 0 && p.from !== null && p.to !== null; }) // 日付が読めない行は売らない
  };
  c.put("shop", JSON.stringify(o), 300);
  return o;
}
/* 売り出し中か。「ためす人」には、売り出す前でも出す。
   テスト用のキーのあいだは、売り出す日が来ても「ためす人」にだけ出す（テスト用のカードの番号は公開されていて、だれでも0円で申し込めるため） */
function selling(s) {
  var sh = shop(), open = !!sh.from && sh.from <= today() && !/_test_/.test(cfg("STRIPE_KEY")) && published().length > 0;
  return open || (!!s.email && sh.testers.indexOf(s.email.toLowerCase()) >= 0); // ためす人には、時代の問題を置く前でも出す
}

/* 画面に出す値段。日付で自動で切りかわる。next は、期間が終わったあとの値段 */
function shopInfo(s) {
  if (!selling(s)) return null;
  var sh = shop(), d = today(), plans = {}, eras = {};
  [["life"], ["month"], ["days"]].concat(published().map(function (e) { return ["one", e]; })).forEach(function (x) {
    var ps = sh.items.filter(function (p) { return p.kind === x[0] && (!x[1] || p.era === x[1]); });
    var now = ps.filter(function (p) { return (!p.from || p.from <= d) && (!p.to || p.to >= d); })[0]; if (!now) return;
    var nx = now.to ? ps.filter(function (p) { return p.from && p.from > now.to; }).sort(function (a, b) { return a.from < b.from ? -1 : 1; })[0] : null;
    var o = { price: now.price, until: now.to, next: nx ? { price: nx.price, from: nx.from } : null, url: s.email && /^https:\/\//.test(now.url) ? payUrl(now.url, s.email) : "" };
    if (x[0] === "days") { o.days = PASS_DAYS; o.end = addDays(d, PASS_DAYS); } // end：きょう申し込むと、いつまで使えるか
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

/* ---------- 無料お試し（「無料の日数」が1以上のときだけ。いまは0＝なし） ----------
   売り出す日からあとに、はじめて開いたときに始まる。シート「お試し」に1人1行（A メール / B 始めた日 / C 終わる日 / D GoogleのID番号）。
   C を書きかえれば、その人だけ延ばせる。カードの登録はなく、期限が来れば自動で止まる。
   ID番号で見分けるので、ブラウザの記録を消しても、メールアドレスの書き方を変えても、始めからにはならない */
var TRIAL_COLS = ["メール", "始めた日", "終わる日", "GoogleのID番号"];
function trialOf(s) {
  if (!(shop().trialDays > 0)) return null;
  var c = CacheService.getScriptCache(), k = "tr:" + s.sub, v = c.get(k);
  if (v) return JSON.parse(v);
  function find() {
    var t = rowsOf("お試し"), hit = t.rows.filter(function (r) { return String(r[3]) === "id" + s.sub; })[0];
    return hit ? { until: cellDay(hit[2], t.tz) || "0000-00-00" } : null;
  }
  var got = find();
  if (!got) {
    if (!selling(s)) return null;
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
  var rs = rowsFor(s.email).filter(isAll), live = rs.filter(alive), sub = rs.filter(function (r) { return r.sub || r.state === "40日"; });
  function last(a) { return a.sort(function (x, y) { return x.until < y.until ? 1 : -1; })[0]; }
  if (live.some(function (r) { return !r.until && r.paid; })) return { kind: "life" };
  var m = last(live.filter(function (r) { return r.sub; }));
  if (m) return { kind: "month", until: m.until, state: m.state === "解約ずみ" ? "canceled" : m.state === "支払い失敗" ? "failed" : m.state === "終わり" ? "canceled" : "ok" };
  if (live.some(function (r) { return !r.until; })) return { kind: "pass", until: "" };
  var p = last(live); if (p) return Object.assign({ kind: "pass", until: p.until }, p.state === "40日" ? { days: 1 } : {});
  var t = trialOf(s);
  if (t && t.until >= today()) return { kind: "trial", until: t.until, left: Math.round((Date.parse(t.until) - Date.parse(today())) / 864e5) };
  if (some) return { kind: "some" };
  if (sub.length) { var e = last(sub); return { kind: "ended", was: e.sub ? "month" : "days", until: e.until, state: e.state === "支払い失敗" || e.state === "止まっている" ? "failed" : "" }; }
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
/* ログインできない人のお問い合わせ。メールアドレスは本人が書いたもので、確かめていない。画像は受け取らず、全員で1日 FEEDBACK_MAX 件まで */
function guestContact(req) {
  var mail = String(req.mail || "").trim();
  if (mail.length > 200 || !/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]+$/.test(mail)) return { ok: false, err: "mail" };
  if (!String(req.text || "").trim()) return { ok: false, err: "text" };
  return feedback({ sub: "guest", email: mail }, "問い合わせ", { kind: "【ログインなし】" + String(req.kind || ""), text: req.text, page: req.page, ua: req.ua });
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
  row = row.map(safe);
  var ss = book(), sh = sheetOf(name, FEEDBACK_COLS[name]);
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
  setupTrigger();
  clearCache();
  Logger.log("準備OK");
  Logger.log("売り出す日：" + (shop().from || "まだ決めていません（「設定」のシートに入れるまで、申し込みは始まりません）"));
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
  var st = rowsOf("設定"), have = st.rows.map(function (r) { return String(r[0]).trim(); });
  SETTINGS.forEach(function (x) { if (have.indexOf(x[0]) < 0) st.sh.appendRow(x); }); // あとから増えた項目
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
var RETURN_TEXT = "お客様のご都合による返金は、理由にかかわらずお受けしません。アプリに不具合があって使えないときは、まず修正します。こちらの原因で使えず、直すこともできないときに限り、法律にしたがって返金などの対応をします。未成年の方は、保護者の方がお申し込みください。";

function form(o, pre) { // {a:{b:1}} → a[b]=1
  return Object.keys(o).map(function (k) {
    var key = pre ? pre + "[" + k + "]" : k, v = o[k];
    return v !== null && typeof v === "object" ? form(v, key) : encodeURIComponent(key) + "=" + encodeURIComponent(v);
  }).join("&");
}
function stripe(path, data, method, ver) {
  var opt = { method: method || (data ? "post" : "get"), headers: { Authorization: "Bearer " + cfg("STRIPE_KEY") }, muteHttpExceptions: true };
  if (ver) opt.headers["Stripe-Version"] = ver;
  if (data) { opt.payload = form(data); opt.contentType = "application/x-www-form-urlencoded"; }
  var r = UrlFetchApp.fetch("https://api.stripe.com/v1/" + path, opt);
  if (r.getResponseCode() !== 200) { var e = new Error("stripe " + r.getResponseCode() + " " + path.split("?")[0] + " " + r.getContentText().slice(0, 300)); e.code = r.getResponseCode(); throw e; }
  return JSON.parse(r.getContentText());
}
function stripeAll(path, ver) {
  var all = [], after = "";
  for (var page = 0; page < 50; page++) {
    var j = stripe(path + (after ? "&starting_after=" + after : ""), null, null, ver); all = all.concat(j.data);
    if (!j.has_more || !j.data.length) return all;
    after = j.data[j.data.length - 1].id;
  }
  throw new Error("stripe の一覧が長すぎます：" + path);
}
function yen(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ",") + "円"; }
function jday(d) { var a = d.split("-"); return +a[0] + "年" + +a[1] + "月" + +a[2] + "日"; }

/* 支払いページ（最終確認画面）に出す文。特定商取引法で要る、期間・値段・支払いの時期・提供の時期・申込みの期限・解約のことを書く */
var CODE_TEXT = "割引コードを使った場合のお支払いは、この画面に表示される割引後の金額です。";
function payText(p) {
  if (p.kind === "one") return "【1時代の買い切り】「" + ERA_NAME[p.era] + "」の問題・相談役・ゲームを、" + yen(p.price) + "（税込）の1回払いで使えます。他の時代は含みません。自動の引き落としはありません。" + CODE_TEXT +
    (p.to ? "この値段でのお申し込みは" + jday(p.to) + "までです。" : "") +
    "お支払いの確認後すぐ（長くて10分ほど）に使え、サービスを提供しているあいだは期限がありません。あとから全時代を申し込む場合も、このお支払い分は差し引かれません。" + RETURN_TEXT;
  if (p.kind === "days") return "【" + PASS_NAME + "（" + PASS_DAYS + "日間）】全時代を、" + yen(p.price) + "（税込）の1回払いで、お申し込みの日のあと" + PASS_DAYS + "日間使えます。期間が終わると自動で止まり、自動の更新・引き落としはありません。" + CODE_TEXT +
    (p.to ? "お申し込みは" + jday(p.to) + "までです。" : "") +
    "お支払いの確認後すぐ（長くて10分ほど）に使えます。途中でやめても、日割りの返金はありません。あとから買い切りや月額を申し込む場合も、このお支払い分は差し引かれません。" + RETURN_TEXT;
  if (p.kind === "life") return "【買い切り】全時代を、" + yen(p.price) + "（税込）の1回払いで使えます。自動の引き落としはありません。" + CODE_TEXT +
    (p.to ? "この値段でのお申し込みは" + jday(p.to) + "までです。" : "") +
    "お支払いの確認後すぐ（長くて10分ほど）に使え、サービスを提供しているあいだは期限がありません。" + RETURN_TEXT;
  return "【月額】" + yen(p.price) + "（税込）で、1か月ごとに自動で更新されます。解約するまで続く、期間の定めのない契約です（12か月続けた場合の目安は" + yen(p.price * 12) + "）。" +
    "割引コードを使った場合は、この画面に表示される割引後の金額と期間になり、割引の期間が終わると、もとの金額で更新されます。" +
    "1回目のお支払いはお申し込みのとき、2回目からは、月初からではなく、お申し込みの日から1か月ごとです（1月15日にお申し込みの場合、次は2月15日）。お支払いの確認後すぐ（長くて10分ほど）に使えます。" +
    "解約は、アプリのホームにある「月額の解約・カードの変更」から、いつでもできます。次の更新日の前に解約すれば、次のお支払いはありません。解約のあとも、お支払い済みの期間の終わりまで使えます。日割りの返金はありません。" + RETURN_TEXT;
}
/* 値段のシートのとおりに、支払いリンクと解約ページを作る。何回実行してもよい（シートと同じものがあれば、何もしない） */
function makeStripe() {
  if (!cfg("STRIPE_KEY")) throw new Error("スクリプト プロパティに STRIPE_KEY がありません");
  setupSheets(book()); clearCache();
  var live = /_live_/.test(cfg("STRIPE_KEY")), sh = book().getSheetByName("商品"), sp = shop(), prods = null;
  /* 同じ種類の商品が Stripe にあれば、それを使う（商品が変わると、前に作った割引コードが使えなくなるため） */
  function product(name, meta) {
    prods = prods || stripeAll("products?limit=100&active=true");
    var hit = prods.filter(function (x) { var m = x.metadata || {}; return m.terakoya === meta.terakoya && (m.era || "") === (meta.era || ""); })[0];
    if (!hit) { hit = stripe("products", { name: name, metadata: meta }); prods.push(hit); }
    return hit;
  }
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
      if (old.active && old.allow_promotion_codes && old.livemode === live && pr.currency === "jpy" && pr.unit_amount === p.price && !!pr.recurring === (p.kind === "month") && old.custom_text.submit && old.custom_text.submit.message === payText(p)) return;
    } catch (x) { if (x.code !== 404) throw x; } // 404：テスト用と本番用のキーを替えたとき
    var name = p.kind === "days" ? "寺子屋クエスト " + PASS_NAME + "（全時代・" + PASS_DAYS + "日間）" : p.kind === "life" ? "寺子屋クエスト 全時代（買い切り）" : p.kind === "one" ? "寺子屋クエスト " + ERA_NAME[p.era] + "（1時代の買い切り）" : "寺子屋クエスト 全時代（月額）", meta = p.kind === "one" ? { terakoya: "one", era: p.era } : { terakoya: p.kind };
    var prod = product(name, meta);
    var price = stripe("prices", Object.assign({ product: prod.id, currency: "jpy", unit_amount: p.price, tax_behavior: "inclusive" }, p.kind === "month" ? { recurring: { interval: "month" } } : {}));
    var link = stripe("payment_links", Object.assign({
      line_items: { 0: { price: price.id, quantity: 1 } }, allow_promotion_codes: true, metadata: meta, custom_text: { submit: { message: payText(p) } },
      after_completion: { type: "redirect", redirect: { url: SITE + "index.html#thanks" + (p.kind === "one" ? "-" + p.era : p.kind === "days" ? "-days" : "") } },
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
    var md = cs.metadata || {}, l = links[cs.payment_link] || {}, kind = md.terakoya || l.kind, era = kind === "one" ? md.era || l.era : "all"; if (!kind || known[cs.id] || (cs.payment_status !== "paid" && cs.payment_status !== "no_payment_required")) return; // no_payment_required：割引コードで0円
    var pay = String((cs.customer_details && cs.customer_details.email) || "").trim().toLowerCase(), email = refEmail(cs.client_reference_id) || pay; if (!email) return;
    var sid = cs.subscription ? (cs.subscription.id || cs.subscription) : ""; if (kind === "month" && !(sid && subOf(sid))) return;
    found.push({ id: cs.id, sid: sid, days: kind === "days", row: [safe(email), era, "", "Stripe " + cs.id + (sid ? " " + sid : "") + " " + Utilities.formatDate(new Date(cs.created * 1000), "Asia/Tokyo", "yyyy-MM-dd HH:mm") + (pay && pay !== email ? " 支払った人 " + pay : ""), ""], b: sid ? subOf(sid) : null });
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
      if (f.days) { f.row[2] = addDays(today(), PASS_DAYS).replace(/-/g, "/"); f.row[4] = "40日"; } // 支払いを確かめた日から数える（あとから入金される払い方でも短くならない）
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
      if ((b.status === "active" || b.status === "trialing") && !b.cancel_at_period_end && !b.cancel_at) stripe("subscriptions/" + b.id, { cancel_at_period_end: true });
      else if (b.status === "past_due" || b.status === "unpaid") stripe("subscriptions/" + b.id, null, "delete"); // 失敗した引き落としのやり直しも止める
    } catch (x) { tell("月額を自動で解約できませんでした", "買い切りにした人の月額 " + b.id + " が残っています。Stripe の画面で解約してください。\n" + x); }
  });
}
/* 40日プランを始める前に月額に入った人の、次の引き落としを 2027年2月10日まで延ばす（手で実行する。何回実行してもよい）。
   Stripe の「無料期間」を足す形なので、もう払った分はそのまま、2月10日までは引き落としがなく、そのあとは2月10日から1か月ごと。解約した人・もう2月10日よりあとの人は変えない。
   はじめに extendMonthsCheck で、だれも変えずに人数だけを見る */
var EXTEND_BEFORE = "2026-12-30", EXTEND_TO = "2027-02-10";
function extendMonthsCheck() { extendMonths_(true); }
function extendMonths() { extendMonths_(false); }
function extendMonths_(dry) {
  var to = Date.parse(EXTEND_TO + "T12:00:00+09:00") / 1000, n = 0;
  stripeAll("subscriptions?limit=100").forEach(function (b) {
    var it = (b.items && b.items.data && b.items.data[0]) || {}, end = it.current_period_end || b.current_period_end;
    if ((b.metadata || {}).terakoya !== "month" || b.status !== "active" || b.cancel_at_period_end || b.cancel_at || dayOf(b.created * 1000) >= EXTEND_BEFORE || end >= to) return;
    n++; if (dry) { Logger.log("延ばす人：" + b.id + "　いまの次の更新日 " + dayOf(end * 1000)); return; }
    var x = stripe("subscriptions/" + b.id, { trial_end: to, proration_behavior: "none" });
    if (x.trial_end !== to) throw new Error("延ばせていません：" + b.id);
    Logger.log("延ばしました：" + b.id + "　" + dayOf(end * 1000) + " → " + EXTEND_TO);
  });
  Logger.log((dry ? "延ばす人は" : "延ばした人は") + n + "人です");
  if (!dry && n) syncStripe();
}
/* 期間が過ぎた値段（公開記念など）の支払いリンクを止める。前に開いたリンクからも、古い値段では申し込めなくなる */
function closeOldLinks() {
  shop().items.forEach(function (p) {
    if (!p.link || !p.to || p.to >= today() || P().getProperty("closed:" + p.link)) return;
    try { stripe("payment_links/" + p.link, { active: false }); } catch (x) { if (x.code !== 404) throw x; }
    P().setProperty("closed:" + p.link, "1");
  });
}
/* ---------- 割引コード（画面は waribiki.js。シート「設定」の「管理人」の人だけ） ----------
   Stripe のクーポンとプロモーションコードを作る。お客さんは、Stripe の支払いページで入れる。コードの正本は Stripe（シートには書かない）。
   kind：life 全時代の買い切り / month 月額 / one 1時代。off：pct（％）/ yen（円）。months：月額の割引が続く月数（0 はずっと） */
var CODE_VER = "2026-09-30.endive"; // プロモーションコードは、Stripe の版によって項目の形がちがうので決めておく
function codeList() {
  if (!cfg("STRIPE_KEY")) return { ok: false, err: "nokey" };
  try {
    var now = Date.now() / 1000, list = stripeAll("promotion_codes?limit=100", CODE_VER).map(function (c) {
      var m = c.metadata || {};
      return { id: c.id, code: c.code, kind: m.kind || "", off: m.off || "", n: +m.n || 0, months: +m.months || 0, memo: m.memo || "", used: c.times_redeemed || 0, max: c.max_redemptions || 0, until: c.expires_at ? dayOf(c.expires_at * 1000) : "",
        state: c.expires_at && c.expires_at <= now ? "期限切れ" : c.max_redemptions && c.times_redeemed >= c.max_redemptions ? "回数終わり" : c.active ? "使える" : "停止" };
    });
    return { ok: true, test: /_test_/.test(cfg("STRIPE_KEY")), codes: list, items: codeItems() };
  } catch (x) { return codeErr(x); }
}
/* 割引のもとになる値段（終わった値段はのぞく） */
function codeItems() { return shop().items.filter(function (p) { return !p.to || p.to >= today(); }).map(function (p) { return { kind: p.kind, era: p.era, price: p.price, from: p.from, to: p.to }; }); }
function codeErr(x) { Logger.log(x); return { ok: false, err: x.code === 401 || x.code === 403 ? "perm" : "stripe", detail: String(x.message || x).slice(0, 300) }; }
function codeAdd(req) {
  if (!cfg("STRIPE_KEY")) return { ok: false, err: "nokey" };
  function whole(v) { return /^\d+$/.test(String(v)) ? +v : NaN; }
  var code = String(req.code || "").trim().toUpperCase(), kind = String(req.kind || ""), pct = req.off === "pct", n = whole(req.n), months = kind === "month" ? whole(req.months) : 1, max = whole(req.max || 0), until = String(req.until || "");
  if (!/^[A-Z0-9-]{4,20}$/.test(code)) return { ok: false, err: "code" }; // _ は使わない（名簿のメモの cs_・sub_ とまぎれないように）
  if (["life", "month", "one"].indexOf(kind) < 0 || (!pct && req.off !== "yen")) return { ok: false, err: "input" };
  if (!(n >= 1) || (pct && n > 100)) return { ok: false, err: "n" };
  if (!(months >= 0 && months <= 36) || !(max >= 0 && max <= 100000)) return { ok: false, err: "input" };
  if (until && (!/^\d{4}-\d\d-\d\d$/.test(until) || isNaN(Date.parse(until + "T23:59:59+09:00")) || until < today())) return { ok: false, err: "until" };
  /* Stripe は、0円か50円以上でないと支払いを受け付けない */
  var low = codeItems().filter(function (p) { return p.kind === kind; }).some(function (p) { var x = pct ? Math.round(p.price * (100 - n) / 100) : p.price - n; return x > 0 && x < 50; });
  if (low) return { ok: false, err: "low" };
  try {
    if (stripeAll("promotion_codes?limit=100&active=true", CODE_VER).some(function (c) { return c.code.toUpperCase() === code; })) return { ok: false, err: "same" };
    var ids = stripeAll("products?limit=100").filter(function (x) { return (x.metadata || {}).terakoya === kind; }).map(function (x) { return x.id; });
    if (!ids.length) return { ok: false, err: "nolink" };
    var label = pct ? n + "%引き" : yen(n) + "引き";
    var cp = stripe("coupons", Object.assign({ name: label, applies_to: { products: ids } }, pct ? { percent_off: n } : { amount_off: n, currency: "jpy" },
      months === 0 ? { duration: "forever" } : months === 1 ? { duration: "once" } : { duration: "repeating", duration_in_months: months }), null, CODE_VER);
    try {
      stripe("promotion_codes", Object.assign({ promotion: { type: "coupon", coupon: cp.id }, code: code, metadata: { terakoya: "code", kind: kind, off: pct ? "pct" : "yen", n: n, months: months, memo: String(req.memo || "").slice(0, 100) } },
        until ? { expires_at: Math.floor(Date.parse(until + "T23:59:59+09:00") / 1000) } : {}, max ? { max_redemptions: max } : {}), null, CODE_VER);
    } catch (x) { try { stripe("coupons/" + cp.id, null, "delete", CODE_VER); } catch (y) { } throw x; }
  } catch (x) { return codeErr(x); }
  return codeList();
}
/* 止める：これからの申し込みで使えなくなる。もう使った人の割引は変わらない */
function codeStop(req) {
  var id = String(req.id || ""); if (!/^promo_[A-Za-z0-9]+$/.test(id)) return { ok: false, err: "input" };
  try { stripe("promotion_codes/" + id, { active: false }, null, CODE_VER); } catch (x) { return codeErr(x); }
  return codeList();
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

/* ---------- 利用状況の集計（送るのは stat.js、見るのは管理人の画面 riyou.js） ----------
   だれの記録かは残さない：ログインしているかだけを確かめ、メールアドレス・GoogleのID番号・時刻・答えの文は書かない。残すのは日付と数だけ。
   名簿とは別のスプレッドシート（STAT_SHEET。setupStats が作る）に置く。
   届いた分は「集計まち」に1行ずつ足し、rollStats が1時間ごと（と、管理人が開いたとき）に数を足し合わせて、もとの行を消す。
   ここで失敗しても、ログイン・問題・保存・支払いには関係しない */
var STAT_COLS = {
  "集計まち": ["日付", "だれが（free 無料／paid 申し込み済み）", "中身"],
  "日ごと": ["日付", "だれが", "人数", "ドリル（回）", "相談役（回）", "ゲーム（回）", "答えた数", "正解した数", "はじめてログインした端末"],
  "相談役": ["相談役", "だれが", "場面の番号", "題名", "場面", "いまここにいる人数"],
  "問題": ["ゲーム", "ステージ・章", "問題", "段階", "はじめて答えた数", "正解した数", "正答率（%）", "「わからない」の数", "ヒントを見た数"]
};
var STAT_MAX_Q = 10000;  // 「問題」の行の上限（いたずらでふくらまないように）
var STAT_PER_USER = 300; // 1人が6時間に送れる回数（数えるのはキャッシュの中だけで、残さない）

function statAdd(s, req) {
  if (!cfg("STAT_SHEET")) return { ok: false, err: "nostat" };
  if (isAdmin(s)) return { ok: true }; // 管理人が確かめた分は数えない
  var c = CacheService.getScriptCache(), k = "st:" + s.sub, n = +(c.get(k) || 0);
  if (n >= STAT_PER_USER) return { ok: false, err: "limit" };
  c.put(k, String(n + 1), 21600);
  var d = statClean(req.d); if (!d) return { ok: false, err: "data" };
  SpreadsheetApp.openById(cfg("STAT_SHEET")).getSheetByName("集計まち").appendRow([statText(today()), req.k === "paid" ? "paid" : "free", statText(JSON.stringify(d))]);
  return { ok: true };
}
/* 文字のまま入れる（日付や式に変わらないように） */
function statText(v) { return "'" + v; }
/* 決まった形のものだけを通す。n その日はじめての端末か / l はじめてログインした端末か / p 遊んだ回数 / q 問題ごとの、はじめて解いたときの○×・わからない・ヒント / s 相談役で進んだところ */
function statClean(d) {
  if (!d || typeof d !== "object") return null;
  function t(v, max) { return String(v == null ? "" : v).slice(0, max); }
  function id(v) { return /^[a-z0-9-]{1,40}$/.test(String(v)); }
  function pos(v) { return v === "done" || v === "" || (typeof v === "number" && v >= 0 && v <= 200 && v % 1 === 0); }
  var p = d.p || {}, o = { n: d.n ? 1 : 0, l: d.l ? 1 : 0, p: {}, q: [], s: [] };
  ["drill", "sim", "game"].forEach(function (x) { o.p[x] = Math.max(0, Math.min(20, Math.floor(+p[x]) || 0)); });
  (Array.isArray(d.q) ? d.q : []).slice(0, 40).forEach(function (x) { if (Array.isArray(x) && id(x[0]) && x[2]) o.q.push([x[0], t(x[1], 80), t(x[2], 170), t(x[3], 20), x[4] ? 1 : 0, x[5] ? 1 : 0, x[6] ? 1 : 0]); });
  (Array.isArray(d.s) ? d.s : []).slice(0, 5).forEach(function (x) { if (Array.isArray(x) && id(x[0]) && pos(x[2]) && pos(x[4]) && x[4] !== "") o.s.push([x[0], t(x[1], 60), x[2], t(x[3], 100), x[4], t(x[5], 100), x[6] === "paid" || x[6] === "free" ? x[6] : ""]); });
  return o.n || o.l || o.q.length || o.s.length || o.p.drill || o.p.sim || o.p.game ? o : null;
}
function statRows(ss, name) { return ss.getSheetByName(name).getDataRange().getValues().slice(1); }

function rollStats() {
  if (!cfg("STAT_SHEET")) return;
  var c = CacheService.getScriptCache(), lock = LockService.getScriptLock(), me = Utilities.getUuid();
  if (!lock.tryLock(5000)) return;
  try { if (c.get("rolling")) return; c.put("rolling", me, 360); } finally { lock.releaseLock(); } // ロックは一瞬だけ（ログインを待たせない）
  try { rollStats_(); } finally { if (c.get("rolling") === me) c.remove("rolling"); }
}
function rollStats_() {
  var ss = SpreadsheetApp.openById(cfg("STAT_SHEET")), tz = ss.getSpreadsheetTimeZone(), wait = ss.getSheetByName("集計まち"), rows = statRows(ss, "集計まち").slice(0, 3000);
  if (!rows.length) return;
  function load(name, keys, fix) {
    var m = {}, list = statRows(ss, name).map(function (r) { if (fix) fix(r); m[JSON.stringify(r.slice(0, keys).map(String))] = r; return r; });
    return { list: list, at: function (key, rest, max) { var k = JSON.stringify(key.map(String)), r = m[k]; if (!r) { if (max && list.length >= max) return null; r = key.concat(rest); m[k] = r; list.push(r); } return r; } };
  }
  var days = load("日ごと", 2, function (r) { r[0] = cellDay(r[0], tz); r[8] = +r[8] || 0; }), sims = load("相談役", 3), qs = load("問題", 4);
  rows.forEach(function (w) {
    var d; try { d = JSON.parse(w[2]); } catch (x) { return; }
    var r = days.at([cellDay(w[0], tz), w[1]], [0, 0, 0, 0, 0, 0, 0]);
    r[2] += d.n; r[3] += d.p.drill; r[4] += d.p.sim; r[5] += d.p.game; r[8] += d.l || 0;
    d.q.forEach(function (x) {
      r[6]++; r[7] += x[4];
      var q = qs.at(x.slice(0, 4), [0, 0, 0, 0, 0], STAT_MAX_Q); if (q) { q[4]++; q[5] += x[4]; q[7] += x[5]; q[8] += x[6]; q[6] = Math.round(q[5] / q[4] * 100); }
    });
    /* 前にいた場面から1人へらし、いまの場面に1人足す → やめた人は、最後にいた場面に残る */
    d.s.forEach(function (x) {
      if (x[2] !== "") { var a = sims.at([x[0], x[6] || w[1], x[2]], [x[1], x[3], 0]); a[5]--; }
      var b = sims.at([x[0], w[1], x[4]], [x[1], x[5], 0]); b[3] = x[1]; b[4] = x[5]; b[5]++;
    });
  });
  function save(name, list) {
    if (!list.length) return;
    var sh = ss.getSheetByName(name), need = list.length + 1 - sh.getMaxRows(); if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
    sh.getRange(2, 1, list.length, STAT_COLS[name].length).setValues(list.map(function (r) { return r.map(function (v) { return typeof v === "number" ? v : statText(v); }); }));
  }
  save("日ごと", days.list); save("相談役", sims.list); save("問題", qs.list);
  if (wait.getMaxRows() <= rows.length + 1) wait.insertRowsAfter(wait.getMaxRows(), 10); // 見出しだけを残して全部は消せないため
  wait.deleteRows(2, rows.length);
  SpreadsheetApp.flush();
}

/* ---------- 管理人の画面：売り上げ・お客さんの流れ・報告の件数 ---------- */
/* 売り上げ。Stripe の申し込み（checkout session）と月額の契約から出す。だれの分かは返さない。
   いまのキーでは領収（invoice）と返金は読めないので、月額の2回目からは、割引前の値段で足す。返金は引かない */
function salesView() {
  if (!cfg("STRIPE_KEY")) return { err: "nokey" };
  var c = CacheService.getScriptCache(), v = c.get("sales"); if (v) return JSON.parse(v);
  try {
    var links = {}; shop().items.forEach(function (p) { if (p.link) links[p.link] = p.kind; });
    var d = today(), month = d.slice(0, 7), o = { day: 0, month: 0, all: 0, renew: 0, life: 0, one: 0, days: 0, sub: 0, stop: 0, people: 0, free: 0 }, who = {};
    function add(day, yen) { o.all += yen; if (day.slice(0, 7) === month) o.month += yen; if (day === d) o.day += yen; }
    stripeAll("checkout/sessions?limit=100&status=complete").forEach(function (cs) {
      var kind = (cs.metadata || {}).terakoya || links[cs.payment_link]; if (!kind || (cs.payment_status !== "paid" && cs.payment_status !== "no_payment_required")) return;
      var yen = cs.amount_total || 0; if (!yen) { o.free++; return; } // 0円（100%引きのコード）は、数だけ別に出す
      add(dayOf(cs.created * 1000), yen); if (kind === "life" || kind === "one" || kind === "days") o[kind]++;
      who[refEmail(cs.client_reference_id) || String((cs.customer_details || {}).email || "").toLowerCase() || cs.id] = 1;
    });
    stripeAll("subscriptions?limit=100&status=all").forEach(function (b) {
      if ((b.metadata || {}).terakoya !== "month" || b.status === "incomplete" || b.status === "incomplete_expired") return;
      if (b.status === "canceled" || b.status === "unpaid" || b.cancel_at_period_end || b.cancel_at) o.stop++; else o.sub++;
      /* 更新の分：始めた日から、いまの期間の始まりまでの、1か月ごと */
      var it = (b.items && b.items.data && b.items.data[0]) || {}, start = it.current_period_start || b.current_period_start, p = (it.price || {}).unit_amount || 0;
      if (b.status === "past_due" || b.status === "unpaid") return; // いまの期間の分が、まだ払われていない
      if (start && start - (b.start_date || b.created) > 20 * 86400) { var day = dayOf(start * 1000); if (day === d) o.day += p; if (day.slice(0, 7) === month) { o.month += p; o.renew += p; } }
    });
    o.people = Object.keys(who).length; delete o.all;
    o.test = /_test_/.test(cfg("STRIPE_KEY"));
    c.put("sales", JSON.stringify(o), 120); return o;
  } catch (x) { Logger.log(x); return { err: "stripe" }; }
}
/* 「対応」がまだ空の報告・問い合わせの数 */
function inboxView() {
  var o = {}; ["報告", "問い合わせ"].forEach(function (n) {
    var at = FEEDBACK_COLS[n].indexOf("対応"); o[n] = rowsOf(n).rows.filter(function (r) { return r[0] !== "" && String(r[at] == null ? "" : r[at]).trim() === ""; }).length;
  });
  o.url = book().getUrl(); return o;
}
function todoCount() { try { var o = inboxView(); return o["報告"] + o["問い合わせ"]; } catch (x) { Logger.log(x); return undefined; } }

/* ---------- 管理人の「問い合わせと報告」の画面（todoke.js） ----------
   新しい順に INBOX_MAX 件。row はシートの行の番号、id は行の中身から作る印。
   書きこむときに id を確かめるので、シートで行を消したり並べかえたりしたあとに、別の行へ書くことはない */
var INBOX_MAX = 200;
function rowId(r) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify([r[0] instanceof Date ? r[0].getTime() : String(r[0]), String(r[1])].concat(r.slice(2, 4).map(String))), Utilities.Charset.UTF_8)).slice(0, 16); }
function inboxList() {
  var a = [];
  ["問い合わせ", "報告"].forEach(function (n) {
    var c = FEEDBACK_COLS[n], t = rowsOf(n); function v(r, k) { var x = r[c.indexOf(k)]; return x == null ? "" : String(x); }
    t.rows.forEach(function (r, i) {
      if (r[0] === "") return;
      var d = r[0] instanceof Date;
      a.push({ name: n, row: i + 2, id: rowId(r), t: d ? r[0].getTime() : 0, at: d ? Utilities.formatDate(r[0], "Asia/Tokyo", "yyyy/MM/dd HH:mm") : String(r[0]), mail: v(r, "メール"), kind: n === "報告" ? v(r, "どこが") : v(r, "種類"),
        where: n === "報告" ? [v(r, "タイトル"), v(r, "章・ステージ"), v(r, "問題")].filter(String).join("／") : "", text: v(r, "内容"),
        imgs: n === "報告" ? [] : v(r, "画像").split("\n").filter(function (u) { return /^https:\/\/(drive|docs)\.google\.com\//.test(u); }), state: v(r, "対応").trim() });
    });
  });
  a.sort(function (x, y) { return y.t - x.t; });
  var sign = rowsOf("設定").rows.filter(function (r) { return String(r[0]).trim() === "返信の署名"; })[0];
  return { ok: true, items: a.slice(0, INBOX_MAX), url: book().getUrl(), sign: sign ? String(sign[1] || "") : "" };
}
function inboxSet(req) {
  var n = String(req.name || ""), row = Math.floor(+req.row), to = String(req.to || "");
  if (["問い合わせ", "報告"].indexOf(n) < 0 || ["", "対応中", "対応済み"].indexOf(to) < 0) return { ok: false, err: "bad" };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var t = rowsOf(n), r = t.rows[row - 2];
    if (!r || r[0] === "" || rowId(r) !== req.id) return { ok: false, err: "moved" };
    t.sh.getRange(row, FEEDBACK_COLS[n].indexOf("対応") + 1).setValue(to);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/* 返信を送る（管理人だけ）。あて先は、シートのその行のメールアドレスだけ（画面からは受けとらない）。
   送るのは mail.gs（terakoya.quest のアカウント）。渡すのは使い捨ての番号だけで、mail.gs が mailjob で中身を取りに来る。
   返事：ok／err nomail（MAIL_URL が正しくない）・moved・bad・fail（送っていない）・maybe（送れたかわからない） */
var REPLY_MAX = 6000;
// 返信メールを送る係（gas/mail.gs）のウェブアプリURL。プロパティが50個を超えると設定の画面から足せないので、ここに書く（知られてもメールは出せない）
var MAIL_URL = "https://script.google.com/macros/s/AKfycbx1Tll62BO6uBjT5ARCTJjhPSt7oufz36l0AXYTfH5T0W_uf2DltzMdas3dJqHWKEDqKw/exec";
function inboxSend(req) {
  var n = String(req.name || ""), row = Math.floor(+req.row), body = String(req.body || "").trim(), once = String(req.once || "");
  var url = cfg("MAIL_URL") || MAIL_URL, c = CacheService.getScriptCache();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return { ok: false, err: "nomail" };
  if (["問い合わせ", "報告"].indexOf(n) < 0 || !body || body.length > REPLY_MAX || !/^[\w-]{8,64}$/.test(once)) return { ok: false, err: "bad" };
  var r = rowsOf(n).rows[row - 2];
  if (!r || r[0] === "" || rowId(r) !== req.id) return { ok: false, err: "moved" };
  var to = String(r[FEEDBACK_COLS[n].indexOf("メール")]).trim();
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+$/.test(to)) return { ok: false, err: "bad" };
  // 同じ返信を二重に送らない（once は、画面が返信ごとに作る番号）
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { if (c.get("re:" + once)) return { ok: false, err: "maybe" }; c.put("re:" + once, "1", 21600); } finally { lock.releaseLock(); }
  var job = Utilities.getUuid(), j = null;
  c.put("job:" + job, JSON.stringify({ to: to, subject: "寺子屋クエスト " + (n === "報告" ? "ご報告" : "お問い合わせ") + "の件", body: body }), 120);
  try { j = JSON.parse(UrlFetchApp.fetch(url, { method: "post", contentType: "application/json", payload: JSON.stringify({ job: job }), muteHttpExceptions: true }).getContentText()); } catch (x) { Logger.log(x); }
  if (!j || !j.ok) {
    if (!c.get("job:" + job)) return { ok: false, err: "maybe" };   // 中身を取りに来たあとの失敗。送れたかもしれない
    c.remove("job:" + job); c.remove("re:" + once);
    return { ok: false, err: "fail", why: j ? String(j.err || "") : "" };
  }
  var done = false; try { done = inboxSet({ name: n, row: row, id: req.id, to: "対応済み" }).ok; } catch (x) { Logger.log(x); }
  return { ok: true, done: done };
}
function mailJob(job) {
  if (!/^[0-9a-f-]{36}$/.test(job)) return { ok: false, err: "job" };
  var c = CacheService.getScriptCache(), v = c.get("job:" + job); if (!v) return { ok: false, err: "job" };
  c.remove("job:" + job);
  var o = JSON.parse(v); return { ok: true, to: o.to, subject: o.subject, body: o.body };
}

/* 管理人の画面に返す：30日分の日ごと・相談役・正答率の低い問題・解きにくそうな問題（「わからない」とヒントが多い）（STAT_MIN 回より少ない問題は、まだ何とも言えないので出さない） */
var STAT_MIN = 5;
function statView() {
  if (!cfg("STAT_SHEET")) return { ok: false, err: "nostat" };
  try { rollStats(); } catch (x) { Logger.log(x); }
  var ss = SpreadsheetApp.openById(cfg("STAT_SHEET")), tz = ss.getSpreadsheetTimeZone(), from = addDays(today(), -29), all = statRows(ss, "日ごと"), simRows = statRows(ss, "相談役"), qs = statRows(ss, "問題"), many = qs.filter(function (r) { return r[4] >= STAT_MIN; });
  function hard(r) { return (r[7] + r[8]) / r[4]; }
  /* お客さんの流れ：無料の相談役（FREE_SIMS）を、無料の人も申し込み済みの人も合わせて数える */
  function people(ok) { return simRows.filter(function (r) { return FREE_SIMS.indexOf(r[0]) >= 0 && ok(r[2]); }).reduce(function (n, r) { return n + r[5]; }, 0); }
  var sales = salesView(), inbox = null; try { inbox = inboxView(); } catch (x) { Logger.log(x); }
  return {
    ok: true, sales: sales, inbox: inbox,
    flow: { login: all.reduce(function (n, r) { return n + (+r[8] || 0); }, 0), start: people(function (p) { return p !== 0; }), done: people(function (p) { return p === "done"; }), buy: sales.err ? null : sales.people },
    today: today(), url: ss.getUrl(), min: STAT_MIN, total: qs.length,
    days: all.map(function (r) { r[0] = cellDay(r[0], tz); return r; }).filter(function (r) { return r[0] >= from; }),
    sims: simRows.filter(function (r) { return r[5] > 0; }),
    qs: many.slice().sort(function (a, b) { return a[5] / a[4] - b[5] / b[4] || b[4] - a[4]; }).slice(0, 100),
    hard: many.filter(hard).sort(function (a, b) { return hard(b) - hard(a) || b[4] - a[4]; }).slice(0, 100)
  };
}
/* はじめに1回だけ手で実行する：集計のスプレッドシート（共有しない）と、1時間ごとの rollStats を用意する。何回実行してもよい */
function setupStats() {
  var ss = cfg("STAT_SHEET") ? SpreadsheetApp.openById(cfg("STAT_SHEET")) : SpreadsheetApp.create("寺子屋クエスト 利用状況の集計");
  ss.setSpreadsheetTimeZone("Asia/Tokyo");
  Object.keys(STAT_COLS).forEach(function (n) { if (!ss.getSheetByName(n)) { var sh = ss.insertSheet(n); sh.appendRow(STAT_COLS[n]); sh.setFrozenRows(1); } else ss.getSheetByName(n).getRange(1, 1, 1, STAT_COLS[n].length).setValues([STAT_COLS[n]]); }); // あとから増えた列の見出し
  P().setProperty("STAT_SHEET", ss.getId());
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "rollStats") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("rollStats").timeBased().everyHours(1).create();
  Logger.log("集計のシート：" + ss.getUrl());
}

/* syncStripe を10分ごとに動かす（setup が呼ぶ。STRIPE_KEY がないあいだは何もしない） */
function setupTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "syncStripe") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("syncStripe").timeBased().everyMinutes(10).create();
}
