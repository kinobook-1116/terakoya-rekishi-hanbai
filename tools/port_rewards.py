"""ゲーム館（rekishi-game）の相棒（buddy.js）とアイテム（items.js・コイン・図鑑・骨董屋）を販売版用に移す。
  python3 tools/port_rewards.py ../rekishi-game
ゲーム館で直したら、これをもう一度実行する。販売版で変えるところ（2026-12-18 木野さん）：
- 記録用スプレッドシートには何も送らない（ゲーム館の記録に、購入者のデータを混ぜない）
- 保存のキーを「hanbai-」で始める（同じサイト上のゲーム館の記録とまざらないように）。遊ぶ人はログイン中のメール
- ボーナスは集中ガチャ（10分つづけて答えると1日1回、宝箱を3つから1つ）だけ（2026-12-22 木野さん）。
  朝のボーナスタイム（6:00〜7:30の2倍）、その日はじめて答えてからの2倍、15分ごとの宝箱（ゲーム館だけ）は、3つとも入れない。
  打ち出の小づち（骨董屋で買う2倍）は、ゲーム館と同じ。正誤問題は両方とも1倍
- はじめての宝箱（「天下統一の相談役」の第1章をクリアしたら1人1回）は、販売版だけ（2026-12-25 木野さん）
- 相棒もカード集め（図鑑・骨董屋・宝箱・出世の宝箱）も無料。全員に最初から解除（2026-12-20 木野さん。売るのは時代だけ）
- 管理人モードはない"""
import os, re, shutil, sys
src = sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def sub(s, old, new, n=1):
    c = s.count(old)
    assert c >= n, f"見つからない（ゲーム館の作りが変わった？）: {old[:60]}"
    return s.replace(old, new)

PLAYER = 'function player() { try { return (JSON.parse(localStorage.getItem("hanbai-user") || "null") || {}).email || ""; } catch (e) { return ""; } }'

# ---------- items.js ----------
s = open(os.path.join(src, "items.js"), encoding="utf-8").read()
s = sub(s, 'function player() { try { return localStorage.getItem("hub-player") || ""; } catch (e) { return ""; } }', PLAYER)
s = s.replace('"hub-items-try:"', '"hanbai-items-try:"').replace('"hub-items:"', '"hanbai-items:"').replace('"hub-items-pending"', '"hanbai-items-pending"').replace('"hub-review:"', '"hanbai-review:"')
s = re.sub(r'var EXEC = "https://script\.google\.com[^"]*";', 'var EXEC = ""; /* 販売版：記録は送らない */', s)
s = sub(s, "var batch = q8().slice(0, 50); if (!batch.length || !window.fetch) return;", "q8save([]); return; /* 販売版：記録は送らない */")
s = sub(s, "function ADM() { return !!(window.ADMIN && ADMIN.on); }", "function ADM() { return false; }")
# はじめの2倍はなし：始まらず、残り時間もいつも0
s = sub(s, "  function boostStart() {", "  function boostStart() { boostBadge(); return null; /* 販売版：はじめの2倍はない */")
s = sub(s, "  function boostLeft() {", "  function boostLeft() { return 0; /* 販売版：はじめの2倍はない */")
# 問題の上に出す額（+10コイン）も、2倍になるのは小づちだけ
s = sub(s, "if (kl ? !mo : boostLeft() || !s.boost || s.boost.date !== today()) x = 2;", "if (kl) x = 2; /* 販売版：2倍は小づちだけ */")
s = sub(s, "/sougou\\.html/.test(location.pathname) && /mode=(review|nigate)/.test(location.search)", "/[?&](review=1|mix=nigate)/.test(location.search)")
s = sub(s, "var RV_GAMES = /^(drill-[a-z0-9]+|", "var RV_GAMES = /^(hanbai-drill-[a-z0-9]+|hanbai-sim-[a-z0-9]+|hanbai-[a-z0-9]+-soudan|drill-[a-z0-9]+|")
# 15分ごとの宝箱（ゲーム館だけ）はなし。集中ガチャ（10分・1日1回）は残す
s = sub(s, "    if (now - f.start >= FOCUS_LEN) {", "    if (0) { /* 販売版：15分ごとの宝箱はない */")
# ステージの終わりの「あと◯分で」は、きょうの集中ガチャがまだのときだけ
s = sub(s, "    var f = load().focus; if (!f) return;\n", "    var f = load().focus; if (!f || !gachaReady(load()) || f.g === today()) return;\n")
s = sub(s, "gc = gachaReady(load()) && f2.g !== today();", "gc = gachaReady(load()) && f2.g !== today(); if (!gc) { nudgeOff(); return; }")
s, n = re.subn(r"      '<li>その日はじめて答えてから[^\n]*\n", "", s)
assert n == 1, "コインの説明の「その日はじめて答えてから」が見つからない（ゲーム館の文が変わった？）"
s, n = re.subn(r"      '<li>そのあとも15分つづくたびに[^\n]*\n", "", s)
assert n == 1, "コインの説明の「そのあとも15分」が見つからない（ゲーム館の文が変わった？）"
# ほかのタブからもどったときのお知らせも、きょうの集中ガチャがまだのときだけ（済んだ日は、0分にもどっても何も変わらない）
s = sub(s, "      if (had) setTimeout(function () { awayNote(", "      if (had && gc) setTimeout(function () { awayNote(")
# 朝のボーナスタイムはなし：いつでも「朝ではない」ことにする（2倍の計算・4倍の表示・小づちとの重なりは、みんな isMorning() を見ている）
s = sub(s, "function isMorning() {", "function isMorning() { return false; /* 販売版：朝の2倍はない */")
s, n = re.subn(r"      '<li><b>朝6:00〜7:30[^\n]*\n", "", s)
assert n == 1, "コインの説明の「朝6:00〜7:30」が見つからない（ゲーム館の文が変わった？）"
s = sub(s, "1日1回だけ。ほかのボーナスタイムとはいっしょに使えないよ。", "1日1回だけ。")
# お宝カードの裏の「関連問題をとく」は出さない（開く先の sougou.html が販売版にないため。2026-12-25）。言葉の問題の画面を作ったら、この行を消せば戻る
s = sub(s, "var q = c.quizWord && c.quizCount ? ", "var q = 0 && c.quizWord && c.quizCount ? ")
# はじめての宝箱（販売版だけ。2026-12-25 木野さん）：「天下統一の相談役」の第1章「織田信長」をクリアしたら、宝箱をひとつ（1人1回だけ）。
# s.firstBox：なし＝まだ、"due"＝クリアして開くのを待っている、時刻＝もらった。クラウドにも残るので、別の端末でも1回だけ。
# 前にクリアした人は、復習の記録（最後の場面6の2問目に正解している）で見分けて、次にホームを開いたときにわたす
FIRST_BOX = """  /* はじめての宝箱（販売版だけ。きまりは tools/port_rewards.py） */
  var firstBusy = false;
  function firstBoxState() {
    var f = load().firstBox; if (f) return f === "due" ? "due" : "got";
    try {
      var o = JSON.parse(localStorage.getItem("hanbai-review:" + player()) || "{}") || {};
      for (var k in o) if (k.indexOf("hanbai-sim-tenka|第1章 織田信長|[場面6]") === 0 && /\\|理由$/.test(k) && o[k].n > (o[k].miss || 0)) return "due";
    } catch (e) { }
    return "yet";
  }
  function firstBoxMark(sec) {
    if (window.SIM_GAME !== "hanbai-sim-tenka" || !/^第1章/.test(sec || "") || !player()) return;
    var s = load(); if (s.firstBox) return; s.firstBox = "due"; save(s);
  }
  /* 開くものがあれば true。ほかの端末でもうもらっていないか、クラウドの記録と合わせてから開く */
  function openFirstBox() {
    if (firstBusy) return true;
    if (firstBoxState() !== "due") return false;
    firstBusy = true;
    function end() { firstBusy = false; checkSecret(); setTimeout(openWaiting, 700); }
    (window.CLOUD && CLOUD.wait ? CLOUD.wait(8000) : Promise.resolve()).then(function () { loadData(function () {
      (function wait(n) {
        if (n < 40 && document.querySelector(".bd-over,.it-over")) { setTimeout(function () { wait(n + 1); }, 400); return; }
        if (firstBoxState() !== "due") { end(); return; }
        var p = pool("azuchi").slice(), box = [];
        while (box.length < 3 && p.length) {
          var tot = 0; p.forEach(function (c) { tot += rar(c).dropWeight; });
          var r = Math.random() * tot, k = p.length - 1;
          for (var i = 0; i < p.length; i++) { r -= rar(p[i]).dropWeight; if (r < 0) { k = i; break; } }
          box.push(p.splice(k, 1)[0]);
        }
        chooseChest(box, { t1: "🎁 はじめての宝箱", t2: "第1章「織田信長」をクリアしたごほうび！", how: "はじめての宝箱", title: "はじめての宝箱から出た！", after: end,
          got: function () { var s = load(); s.firstBox = Date.now(); save(s); } });
      })(0);
    }); });
    return true;
  }
"""
s = sub(s, "  /* 待っている集中ガチャがあれば開く", FIRST_BOX + "  /* 待っている集中ガチャがあれば開く")
s = sub(s, "    var s = load(), w = waits(s); if (!w.length) return;", "    if (openFirstBox()) return;\n    var s = load(), w = waits(s); if (!w.length) return;")
s = sub(s, "        o.remove();\n        reveal(grant(", "        o.remove(); if (o2.got) o2.got();\n        reveal(grant(")
s = sub(s, "      try { if (/クリア/.test(ev)) setTimeout(", "      try { if (ev === \"章クリア\") firstBoxMark(o && o.sec); } catch (e) { }\n      try { if (/クリア/.test(ev)) setTimeout(")
s = sub(s, "bonus: bonus, buyBox: buyBox", "bonus: bonus, buyBox: buyBox, firstBox: firstBoxState")
s = sub(s, "      '<li>相棒が出世してもコインがもらえる</li>' +\n", "      '<li>相棒が出世してもコインがもらえる</li>' +\n      '<li>🎁 はじめての宝箱：「天下統一の相談役」の第1章「織田信長」をクリアすると、カードが1枚もらえる（1人1回）</li>' +\n")
# カード集めは全員に解除（2026-12-20 木野さん）
s = sub(s, "  function onClear(sec) {\n    if (!player()) return;", """  function onClear(sec) {
    if (!player()) return;
    /* 販売版：play.html?era=… のドリル。クリアした時代のたなを開ける */
    if (window.ERA) { loadData(function () { var eraName = DATA.eraOfId[ERA] || ""; if (!eraName || !DATA.cards.some(function (c) { return c.era === eraName; })) return;
      var s = load(); if (s.shop[eraName]) return; s.shop[eraName] = 1; save(s); toast("🏺 骨董屋に「" + eraName + "のたな」が開いたよ！"); refresh(); }); return; }""")
s = s.replace('location.href = BASE + "index.html#item"', 'location.href = BASE + "index.html#item"')
s = "/* tools/port_rewards.py が作る（もとはゲーム館の items.js）。直接直さない */\n" + s
open(os.path.join(root, "items.js"), "w", encoding="utf-8").write(s)

# ---------- buddy.js ----------
b = open(os.path.join(src, "buddy.js"), encoding="utf-8").read()
b = sub(b, 'function player() { try { return localStorage.getItem("hub-player") || ""; } catch (e) { return ""; } }', PLAYER)
b = sub(b, 'function key() { return "hub-buddy:" + player(); }', 'function key() { return "hanbai-buddy:" + player(); }')
# 相棒を動かす機能：場所はゲーム館と別に覚える（この端末だけ。クラウドには送らない）
b = b.replace("hub-bdpos", "hanbai-bdpos")
# 動かした相棒には bd-free をつけ、nav.js の「メニューの上に置く」きまりから外す
b = sub(b, "  function area() {\n", '  function area() {\n    floatEl.classList.add("bd-free");\n')
b = sub(b, "    var W = window.innerWidth, w = 190, host = null;\n", '    floatEl.classList.remove("bd-free");\n    var W = window.innerWidth, w = 190, host = null;\n')
b = "/* tools/port_rewards.py が作る（もとはゲーム館の buddy.js）。直接直さない */\n" + b
open(os.path.join(root, "buddy.js"), "w", encoding="utf-8").write(b)

# ---------- hubkit.js（復習の記録・ことば〔辞書とブックマーク〕・問題ごとの正答率・稼げる問題の目印） ----------
h = open(os.path.join(src, "hubkit.js"), encoding="utf-8").read()
h = sub(h, 'function player() { return ls("hub-player") || ""; }', 'function player() { try { return (JSON.parse(ls("hanbai-user") || "null") || {}).email || ""; } catch (e) { return ""; } }')
h = h.replace('"hub-review:"', '"hanbai-review:"').replace('"hub-bm:"', '"hanbai-bm:"').replace('"hub-buddy:"', '"hanbai-buddy:"')
# 辞書は、買った時代の分だけを販売用GASから受けとる（glossary.js は置かない）
h = sub(h, """    ["glossary.js", "glossary-kokugo.js"].forEach(function (f, i) {""", """    var mk = document.createElement("i"); mk.id = "hk-gl"; mk.hidden = true; document.head.appendChild(mk);
    var got = function (w) { window.GLOSSARY = w || []; window.GLOSSARY_KOKUGO = []; done(); done(); };
    var c0 = null; try { c0 = JSON.parse(sessionStorage.getItem("hanbai-gl") || "null"); } catch (e) { }
    if (c0) got(c0);
    else if (window.HANBAI && HANBAI.ready() && HANBAI.loggedIn()) HANBAI.call("glossary").then(function (j) { var w = (j && j.ok && j.words) || []; try { sessionStorage.setItem("hanbai-gl", JSON.stringify(w)); } catch (e) { } got(w); }).catch(function () { got([]); });
    else got([]);
    if (0) [].forEach(function (f, i) {""")
# ゲーム館の下のメニューは出さない（販売版は nav.js）
h = sub(h, "  function mountFab() {\n    addCss();\n", "  function mountFab() {\n    addCss(); return; /* 販売版：メニューは nav.js */\n")
# 「この言葉の問題をとく」（ゲーム館の総合ページ）は販売版にはない
h = re.sub(r"\(e\.s === \"kokugo\"( \|\| e\.o)? \? \"\" : '<a class=\"hk-go\" href=\"sougou\.html.*?</a>'\) \+", "", h)
assert "sougou.html?mode=word" not in h, "ことばの問題リンクが消えていない"
# 教科のえらび：販売版は社会・歴史だけ
h = re.sub(r"var SUBJ = \[.*?\];", 'var SUBJ = [{ id: "shakai", n: "社会", u: [["rekishi", "歴史"]] }];', h, count=1, flags=re.S)
# ホームの一覧から入ったステージは、終わったらホームの同じ場所へもどる。販売版はエンジンをあとから読むので、その合図でもう一度
h = sub(h, 'document.addEventListener("DOMContentLoaded", hook);\n  else hook();', 'document.addEventListener("DOMContentLoaded", hook);\n  else hook();\n  document.addEventListener("engine-ready", function () { setTimeout(hook, 0); }); /* 販売版 */')
# 元寇の相談役の「時宗」は「ときむね」：販売版ではファイル名でなく sim.html?id=sim-mongol
h = sub(h, "/sim-mongol/.test(location.pathname)", "/sim-mongol/.test(location.search)")
# 相談役の場面が移ったときの、記録の引きつぎ（MOVED）：販売版の記録の名前は hanbai- で始まる
h = sub(h, "  function loadRev() {\n", '  MOVED = MOVED.map(function (m) { var h = function (k) { return (/^(sim-|drill-|[a-z0-9]+-soudan\\|)/.test(k) ? "hanbai-" : "hanbai-app-") + k; }; return [h(m[0]), h(m[1])]; }); /* 販売版 */\n  function loadRev() {\n')
i = h.index("  function loadRev() {"); j = h.index("  function retire(", i); lr = h[i:j]
lr = sub(lr, "if (!/^(sim-|", "if (!/^hanbai-(sim-|app-|")
lr = sub(lr, "if (MOVEDT[p[0]]) x.t = MOVEDT[p[0]];", 'var mt = MOVEDT[p[0].replace("hanbai-", "")]; if (mt) x.t = mt;')
h = h[:i] + lr + h[j:]
h = "/* tools/port_rewards.py が作る（もとはゲーム館の hubkit.js）。直接直さない */\n" + h
open(os.path.join(root, "hubkit.js"), "w", encoding="utf-8").write(h)
fu = open(os.path.join(src, "furigana.js"), encoding="utf-8").read()
if '"準備中"' not in fu: fu = sub(fu, "window.FURIGANA={", 'window.FURIGANA={"準備中": "", ')  # よみが空＝よけ。「準備中」が「備中＝びっちゅう」にならない
open(os.path.join(root, "furigana.js"), "w", encoding="utf-8").write(fu)

# ---------- 絵とカードの表 ----------
os.makedirs(os.path.join(root, "data"), exist_ok=True)
shutil.copy(os.path.join(src, "data", "cards.json"), os.path.join(root, "data", "cards.json"))
for d in ("cards", "buddy", "items", "fx"):
    t = os.path.join(root, "img", d)
    if os.path.exists(t): shutil.rmtree(t)
    shutil.copytree(os.path.join(src, "img", d), t)
print("items.js / buddy.js / data/cards.json / img を移しました")
