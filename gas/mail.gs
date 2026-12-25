/* 寺子屋クエスト 返信メールを送る係（Apps Script・hanbai.gs とは別のプロジェクト）
   - terakoya.quest@gmail.com のアカウントで作る。ここから送ると、どのブラウザ・スマホで押しても、差出人は terakoya.quest@gmail.com になる
   - デプロイ：ウェブアプリ／次のユーザーとして実行：自分／アクセスできるユーザー：全員。できたURL（…/exec）を hanbai.gs のスクリプト プロパティ MAIL_URL に入れる
   - 合い言葉（秘密の鍵）はいらない：受けとるのは「使い捨ての番号」だけ。あて先と文は、下の HANBAI（販売版の門番）に自分で聞きに行く。
     門番が答えるのは、管理人が「送信する」を押した番号だけで、1回きり・2分まで。だから、このURLを知っている人が何を送りつけても、メールは出ない */
var HANBAI = "https://script.google.com/macros/s/AKfycbwK3_HJllsPaynbVR3qHeVT5HxPgS3W5XRgDv1D6cRatF5xmiKmsG60H9PNz2vdJjl2/exec";
var FROM = "terakoya.quest@gmail.com";

function doGet() { return out({ ok: true, app: "terakoya-mail" }); }

function doPost(e) {
  try {
    var job = String(JSON.parse(e.postData.contents).job || "");
    if (!/^[0-9a-f-]{36}$/.test(job)) return out({ ok: false, err: "job" });
    if (Session.getEffectiveUser().getEmail().toLowerCase() !== FROM) return out({ ok: false, err: "account" }); // ちがうアカウントで作ってしまったとき
    if (MailApp.getRemainingDailyQuota() < 1) return out({ ok: false, err: "quota" });
    var r = UrlFetchApp.fetch(HANBAI, { method: "post", contentType: "application/json", payload: JSON.stringify({ op: "mailjob", job: job }), muteHttpExceptions: true });
    var j = JSON.parse(r.getContentText());
    if (!j.ok || !/^[^\s@,;<>"]+@[^\s@,;<>"]+$/.test(j.to) || !j.body) return out({ ok: false, err: "job" });
    MailApp.sendEmail({ to: j.to, subject: j.subject, body: j.body, name: "寺子屋クエスト" });
    return out({ ok: true });
  } catch (x) { Logger.log(x); return out({ ok: false, err: "send" }); }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* はじめに1回だけ実行する（許可の画面が出る）。メールは送らない */
function setup() {
  var me = Session.getEffectiveUser().getEmail().toLowerCase();
  var r = UrlFetchApp.fetch(HANBAI, { muteHttpExceptions: true });
  Logger.log(me === FROM ? "準備OK：差出人は " + me : "× アカウントがちがいます：" + me + "（" + FROM + " で作り直してください）");
  Logger.log("門番：" + r.getResponseCode() + "／きょう送れる数 " + MailApp.getRemainingDailyQuota());
}
