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
import hashlib, json, os, re, shutil, sys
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
# お宝カードの裏の「関連問題をとく」：数は、遊べる時代のドリルにある分だけ（kotoba-hyou.js）。1問もないカードには出さない（2026-12-26）
s = sub(s, "var q = c.quizWord && c.quizCount ? ", "var qn = c.quizWord && window.KOTOBA_HYOU ? KOTOBA_HYOU.count(c.quizWord) : 0;\n    var q = qn ? ")
s = sub(s, "'sougou.html?mode=word&amp;w=' + encodeURIComponent(c.quizWord) + '\">▶ 関連問題をとく（' + c.quizCount + '問）", "'play.html?word=' + encodeURIComponent(c.quizWord) + '\">▶ 関連問題をとく（' + qn + '問）")
# 骨董屋のたな：その時代のドリル・相談役・ゲームのどれでも、ステージか章を1つクリアしたら開く（2026-12-25 木野さん）。
# それより前に相談役の章をクリアした人は、復習の記録で見分けて、ホームを開いたときに開ける。DONE_BEFORE は 12/25 の相談役の
# 「章・最後の場面・最後の段」で、あとから章や場面を変えても直さなくてよい（新しくクリアした分は onClear が開ける）
DONE_BEFORE = {
    "sim-genshi": "第1章 大型動物を追う人々:3 / 第2章 縄文のむら:6w / 第3章 米づくりとクニ:6w / 第4章 古墳と大王:7",
    "sim-asuka": "第1章 聖徳太子の国づくり:4 / 第2章 大化の改新:6w / 第3章 壬申の乱と藤原京:3",
    "sim-nara": "第1章 律令の国と平城京:3w / 第2章 聖武天皇と大仏:3w / 第3章 海をこえて来た僧:4",
    "sim-heian": "第1章 桓武天皇の立て直し:3w / 第2章 藤原氏の栄華:5w / 第3章 地方で力をつける武士:2w / 第4章 平清盛の栄華:5",
    "sim-genpei": "第1章 源頼朝と鎌倉幕府:4w / 第2章 北条氏の執権政治:4",
    "sim-mongol": "第1章 モンゴルの襲来:5w / 第2章 ゆらぐ幕府:6",
    "sim-nanboku": "第1章 建武の新政と二つの朝廷:4w / 第2章 足利義満の全盛期:7",
    "muromachi-soudan": "第1章 室町幕府のしくみ:3w / 第2章 海をこえる船:4w / 第3章 立ち上がる民衆:7w / 第4章 都の大乱と戦国時代:7 / 第5章 東山文化:4",
    "sim-tenka": "第1章 織田信長:6w / 第2章 豊臣秀吉:11",
    "sim-ieyasu": "第1章 徳川家康:4",
    "sim-sakoku": "第1章 海外へ広がる貿易:3w / 第2章 鎖国の完成:4",
    "sim-edomachi": "第1章 三都と商業:5w / 第2章 街道と航路:8w / 第3章 村の名主と産業の発達:9",
    "sim-edobunka": "第1章 町人たちの楽しみ:7w / 第2章 新しい学問:5",
    "sim-yoshimune": "第1章 吉宗と幕府のお金:4 / 第2章 人々のくらしと新しい学び:5",
    "sim-tanuma": "第1章 田沼意次、商業に目をつける:6w / 第2章 松平定信の引きしめ:7",
    "sim-tenpo": "第1章 家斉のころの江戸の町:10 / 第2章 近づく外国船:5w / 第3章 米のとれない夏:3 / 第4章 水野忠邦、幕府を立て直せ:6",
    "bakumatsu-soudan": "第1章 復習！ 近づく外国船:5w / 第2章 黒船来航と開国:7w / 第3章 尊王攘夷の嵐:3w / 第4章 江戸幕府の終わり:7",
    "sim-ito": "第1章 新しい政府の出発:3w / 第2章 富国強兵:3w / 第3章 ゆれる政府:3w / 第4章 憲法と国会:5",
    "sim-nisshin": "第1章 条約改正と日清戦争:5w / 第2章 日露戦争:4w / 第3章 明治の終わり:3",
    "sim-taisen": "第1章 第一次世界大戦と日本:4w / 第2章 大正デモクラシー:4w / 第3章 震災と普通選挙:3",
    "sim-war2": "第1章 不景気から満州事変へ:3w / 第2章 軍部の力と日中戦争:3w / 第3章 太平洋戦争:5",
    "sim-sengo": "第1章 占領と民主化:3w / 第2章 独立と国際社会への復帰:4 / 第3章 高度経済成長:4",
}
LAST = {}  # "hanbai-<相談役>|<章>|[場面N]" → 最後の段（理由か判断）
for sid, chs in DONE_BEFORE.items():
    for sec, n, w in re.findall(r"(第\d+章 .+?):(\d+)(w?)(?: / |$)", chs): LAST[f"hanbai-{sid}|{sec}|[場面{n}]"] = "理由" if w else "判断"
SHELVES = """  /* 骨董屋のたな（販売版。きまりは tools/port_rewards.py）。cb には開いたたなの数をわたす */
  function openShelves(ids, cb) {
    loadData(function () {
      var s = load(), got = [];
      ids.forEach(function (id) { var e = DATA.eraOfId[id] || ""; if (!e || s.shop[e] || !DATA.cards.some(function (c) { return c.era === e; })) return; s.shop[e] = 1; got.push(e); });
      if (got.length) { save(s); toast("🏺 骨董屋（お宝カードを買う）に「" + got.join("・") + "のたな」が開いたよ！", 4000); refresh(); }
      if (cb) cb(got.length);
    });
  }
  /* 相談役の章の、最後の場面の最後の段 */
  var LAST_SCENE = %s;
  /* 前にクリアした相談役の章（復習の記録に、最後の段の正解があるもの）を ["sim-tenka|第1章 織田信長", …] で */
  function clearedBefore() {
    var out = [];
    try {
      var o = JSON.parse(localStorage.getItem("hanbai-review:" + player()) || "{}") || {};
      for (var k in o) { var p = k.split("|"), h = p[0] + "|" + p[1] + "|" + ((/^\\[場面\\d+\\]/.exec(p[2] || "") || [""])[0]); if (LAST_SCENE[h] && LAST_SCENE[h] === p[p.length - 1] && o[k].n > (o[k].miss || 0)) out.push(p[0].replace("hanbai-", "") + "|" + p[1]); }
    } catch (e) { }
    return out;
  }
""" % json.dumps(LAST, ensure_ascii=False)
s = sub(s, "  /* ステージをクリアした：その時代のたなを開け", SHELVES + "  /* ステージをクリアした：その時代のたなを開け")
s = sub(s, "setTimeout(openWaiting, 1200); }", "setTimeout(function () { if (player()) openShelves(clearedBefore().map(function (x) { return SIM_ERA[x.split(\"|\")[0]]; }), openWaiting); }, 1200); }")
# はじめての宝箱（販売版だけ。2026-12-25 木野さん）：「天下統一の相談役」の第1章「織田信長」をクリアしたら、宝箱をひとつ（1人1回だけ）。
# s.firstBox：なし＝まだ、"due"＝クリアして開くのを待っている、時刻＝もらった。クラウドにも残るので、別の端末でも1回だけ。
# 前にクリアした人は、復習の記録（最後の場面6の2問目に正解している）で見分けて、次にホームを開いたときにわたす
FIRST_BOX = """  /* はじめての宝箱（販売版だけ。きまりは tools/port_rewards.py） */
  var firstBusy = false;
  function firstBoxState() {
    var f = load().firstBox; if (f) return f === "due" ? "due" : "got";
    if (clearedBefore().indexOf("sim-tenka|第1章 織田信長") >= 0) return "due";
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
        chooseChest(box, { t1: "🎁 はじめての宝箱", t2: "第1章「織田信長」をクリアしたごほうび！ 安土・桃山のカードが出るよ", how: "はじめての宝箱", title: "はじめての宝箱から出た！", after: end,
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
s = sub(s, "      '<li>相棒が出世してもコインがもらえる</li>' +\n", "      '<li>相棒が出世してもコインがもらえる</li>' +\n      '<li>🎁 はじめての宝箱：「天下統一の相談役」の第1章「織田信長」をクリアすると、安土・桃山のカードが1枚もらえる（1人1回）</li>' +\n")
# カード集めは全員に解除（2026-12-20 木野さん）
s = sub(s, "  function onClear(sec) {\n    if (!player()) return;", """  function onClear(sec) {
    if (!player()) return;
    /* 販売版：ドリルは play.html?era=… の時代、相談役とゲームは sim-loader.js が残す SIM_ERAS の時代。どれか1つクリアしたら、たなを開ける（2026-12-25 木野さん） */
    openShelves(window.ERA ? [ERA] : window.SIM_ERAS || []); return;""")
s = s.replace('location.href = BASE + "index.html#item"', 'location.href = BASE + "index.html#item"')
# 画面の文では「ドリル」と言わない（2026-12-27 木野さん）
for a, b in (("のドリルや相談役などで", "の問題や相談役などで"), ("<li>ドリルでも相談役でも", "<li>各時代の問題でも相談役でも"), ("買えるよ。ドリルでも相談役でも", "買えるよ。各時代の問題でも相談役でも"), ("ないよ。ドリルか相談役で", "ないよ。各時代の問題か相談役で")):
    assert a in s, a; s = s.replace(a, b)
assert not re.search("ドリル", re.sub(r"/\*.*?\*/|(?m:^\s*//.*$)", "", s, flags=re.S)), "items.js の画面の文に「ドリル」が残っている"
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
# 「この言葉の問題をとく」は play.html?word=… で開く（tools/port_kotoba.py）。遊べる時代に1問もない言葉には出さない（2026-12-26 木野さん）
h = sub(h, '(e.s === "kokugo" || e.o ? "" : \'<a class="hk-go" href="sougou.html?mode=word&amp;w=\'', '(!window.KOTOBA_HYOU || !KOTOBA_HYOU.count(e.w) ? "" : \'<a class="hk-go" href="play.html?word=\'')
assert "mode=word" not in h, "ことばの問題リンクが残っている"
# 単語帳の「出どころ」：記録の題「飛鳥 分野別ドリル」「飛鳥 文化ドリル」は、出すときだけ「飛鳥時代」「飛鳥時代・文化」にする（記録はそのまま。2026-12-27 木野さん）
h = sub(h, "esc([e.en, e.t, e.sec].filter(Boolean)", "esc([e.en, srcName(e.t), e.sec].filter(Boolean)")
h = sub(h, "    function item(e, on) {\n", """    function srcName(t) { var m = /^(.+?) (分野別|.+)ドリル$/.exec(t || ""); return m ? m[1] + (/(期|）)$/.test(m[1]) ? "" : "時代") + (m[2] === "分野別" ? "" : "・" + m[2]) : t; }
    function item(e, on) {\n""")
hy = hashlib.md5(open(os.path.join(root, "kotoba-hyou.js"), "rb").read()).hexdigest()[:8]
h += '\n/* 販売版：言葉ごとの問題の数の表（単語帳とお宝カードのボタンが使う） */\n(function () { if (window.KOTOBA_HYOU) return; var s = document.createElement("script"); s.async = true; s.src = "kotoba-hyou.js?v=%s"; document.head.appendChild(s); })();\n' % hy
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
