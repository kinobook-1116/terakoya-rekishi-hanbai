"""ゲーム館（rekishi-game）の相棒（buddy.js）とアイテム（items.js・コイン・図鑑・骨董屋）を販売版用に移す。
  python3 tools/port_rewards.py ../rekishi-game
ゲーム館で直したら、これをもう一度実行する。販売版で変えるところ（2026-12-18 木野さん）：
- 記録用スプレッドシートには何も送らない（ゲーム館の記録に、購入者のデータを混ぜない）
- 保存のキーを「hanbai-」で始める（同じサイト上のゲーム館の記録とまざらないように）。遊ぶ人はログイン中のメール
- その日はじめて答えてからのコイン2倍は「はじめの5分」（ゲーム館は15分）
- 集中ボーナスは入れない
- 相棒は無料。カード集め（図鑑・骨董屋・宝箱・出世の宝箱）は、名簿の時代に cards がある人だけ（ない人は見本と「買う」）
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
# はじめの5分
s = sub(s, "var BOOST_LEN = 15 * 60000;", "var BOOST_LEN = 5 * 60000;")
s = sub(s, "/sougou\\.html/.test(location.pathname) && /mode=review/.test(location.search)", "/[?&]review=1/.test(location.search)")
s = sub(s, "var RV_GAMES = /^(drill-[a-z0-9]+|", "var RV_GAMES = /^(hanbai-drill-[a-z0-9]+|drill-[a-z0-9]+|")
s = s.replace("はじめの15分", "はじめの5分").replace("ここから15分間コイン", "ここから5分間コイン").replace("その日はじめて答えてから15分", "その日はじめて答えてから5分")
# 集中ボーナスなし
s = sub(s, "function focusTick() {\n", "function focusTick() { return; /* 販売版：集中ボーナスなし */\n")
s = sub(s, "function focusNudge() {\n", "function focusNudge() { return;\n")
s = re.sub(r'90秒以内に答えつづけて15分たつと「集中ボーナス」🪙\+50（ほかのタブに行くと0から）。', "", s)
# カード集めは買った人だけ
s = sub(s, "  function ADM() { return false; }", "  function ADM() { return false; }\n  function CARDS() { try { return localStorage.getItem(\"hanbai-cards:\" + player()) === \"1\"; } catch (e) { return false; } }")
s = sub(s, "    var s = load();\n    root.innerHTML = '<div class=\"it\">",
       "    var s = load();\n    if (!CARDS()) { root.innerHTML = lockedHtml(s); return; }\n    root.innerHTML = '<div class=\"it\">")
s = sub(s, "  function zukan(s) {", """  /* カード集めを買っていない人：コインと、カードの見本と、買うボタン */
  function lockedHtml(s) {
    var cs = DATA.cards.filter(function (c) { return c.rarity >= 3 && c.rarity < 5; }).slice(0, 6);
    var buy = window.HANBAI_BUY && HANBAI_BUY.cards;
    return '<div class="it"><div class="it-top"><div class="it-seg"><button type="button" class="on">🔒 カード集め</button></div>' +
      '<div class="it-coin" title="クイズでたまるコイン">🪙 <b>' + s.coins + '</b><small>コイン</small></div></div>' +
      '<div class="it-body"><p class="it-note">問題に正解してためたコインで、歴史のお宝カードを集められます（全' + DATA.cards.length + '種類）。図鑑・骨董屋・ふしぎな宝箱は、カード集めを購入すると使えます。コインはこれまでの分もそのまま使えます。</p>' +
      '<div class="it-grid">' + cs.map(function (c) { return '<div class="it-card" style="pointer-events:none">' + face(c, true) + '</div>'; }).join("") + '</div>' +
      (buy ? '<p style="text-align:center"><a class="it-buybtn" href="' + esc(buy) + '" target="_blank" rel="noopener">🎴 カード集めを購入する</a></p>' : '<p class="it-note">カード集めは準備中です。</p>') +
      '</div></div>';
  }
  function zukan(s) {""")
s = sub(s, "  function bonus(lv) {\n    if (!player()) return;", "  function bonus(lv) {\n    if (!player()) return;\n    if ((lv || 4) >= 4 && !CARDS()) { var s9 = load(); s9.coins += 800; save(s9); toast(\"🎉 相棒が大老に出世した！ 🪙 +800\"); refresh(); return; }")
s = sub(s, "  function buyBox() {\n", "  function buyBox() {\n    if (!CARDS()) return;\n")
s = sub(s, "  function onClear(sec) {\n    if (!player()) return;", """  function onClear(sec) {
    if (!player()) return;
    /* 販売版：play.html?era=… のドリル。クリアした時代のたなを開ける */
    if (window.ERA) { loadData(function () { var eraName = DATA.eraOfId[ERA] || ""; if (!eraName || !DATA.cards.some(function (c) { return c.era === eraName; })) return;
      var s = load(); if (s.shop[eraName]) return; s.shop[eraName] = 1; save(s); if (CARDS()) toast("🏺 骨董屋に「" + eraName + "のたな」が開いたよ！"); refresh(); }); return; }""")
s = s.replace('location.href = BASE + "index.html#item"', 'location.href = BASE + "index.html#item"')
s += "\n/* 販売版：カード集めの買うボタン */\n(function(){var c=document.createElement('style');c.textContent='.it-buybtn{display:inline-block;background:#b8862b;color:#fff;font-weight:800;padding:12px 20px;border-radius:14px;text-decoration:none;margin-top:10px}';document.head.appendChild(c);})();\n"
s = "/* tools/port_rewards.py が作る（もとはゲーム館の items.js）。直接直さない */\n" + s
open(os.path.join(root, "items.js"), "w", encoding="utf-8").write(s)

# ---------- buddy.js ----------
b = open(os.path.join(src, "buddy.js"), encoding="utf-8").read()
b = sub(b, 'function player() { try { return localStorage.getItem("hub-player") || ""; } catch (e) { return ""; } }', PLAYER)
b = sub(b, 'function key() { return "hub-buddy:" + player(); }', 'function key() { return "hanbai-buddy:" + player(); }')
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
h = re.sub(r"\(e\.s === \"kokugo\" \? \"\" : '<a class=\"hk-go\" href=\"sougou\.html.*?</a>'\) \+", "", h)
assert "sougou.html?mode=word" not in h, "ことばの問題リンクが消えていない"
# 教科のえらび：販売版は社会・歴史だけ
h = re.sub(r"var SUBJ = \[.*?\];", 'var SUBJ = [{ id: "shakai", n: "社会", u: [["rekishi", "歴史"]] }];', h, count=1, flags=re.S)
h = "/* tools/port_rewards.py が作る（もとはゲーム館の hubkit.js）。直接直さない */\n" + h
open(os.path.join(root, "hubkit.js"), "w", encoding="utf-8").write(h)
shutil.copy(os.path.join(src, "furigana.js"), os.path.join(root, "furigana.js"))

# ---------- 絵とカードの表 ----------
os.makedirs(os.path.join(root, "data"), exist_ok=True)
shutil.copy(os.path.join(src, "data", "cards.json"), os.path.join(root, "data", "cards.json"))
for d in ("cards", "buddy", "items", "fx"):
    t = os.path.join(root, "img", d)
    if os.path.exists(t): shutil.rmtree(t)
    shutil.copytree(os.path.join(src, "img", d), t)
print("items.js / buddy.js / data/cards.json / img を移しました")
