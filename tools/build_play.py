"""ゲーム館（rekishi-game）のドリルの画面から、販売版の play.html と engine.js を作る。
問題は入れない（ログインした購入者に、販売用GASが時代ごとに渡す）。
  python3 tools/build_play.py ../rekishi-game
ゲーム館の drills/template.html を直したら、これをもう一度実行する。"""
import json, os, re, shutil, sys
from common import IMG_JS, icons, late
src = sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tpl = open(os.path.join(src, "drills", "template.html"), encoding="utf-8").read()

head, body = tpl.split("</head>", 1)
# <head>：ゲーム館のクラウド保存・管理画面は読まない
head = re.sub(r'<script src="(cloud|admin)\.js[^"]*"></script>', "", head)
head = icons(head.replace("__TITLE__", "寺子屋クエスト"))
style = head  # CSS はそのまま

# 画面の本体（<div class="wrap">…）とエンジン（const APP = … から tf.js の前まで）を取り出す
wrap = re.search(r'<div class="wrap">.*?\n</div>\n', body, re.S).group(0)
m = re.search(r'<script>\nconst APP = __APP__;(.*)</script>\n<script src="tf\.js', body, re.S)
eng = m.group(1)
eng = eng.replace("</script>\n<script>", "\n")  # 2つのブロックを1つのファイルに
eng = "/* tools/build_play.py が作る（もとはゲーム館の drills/template.html）。直接直さない */\nconst APP = window.APP_DATA;\n" + eng
# ファイル名で分野を決めているところ → 時代のドリルのファイル名を使う
eng = eng.replace('decodeURIComponent(location.pathname.split("/").pop()||"")', "DRILL_FILE")
# 分野えらびのリンク：時代をのこす
eng = eng.replace('href="?cat=${c}"', 'href="?era=${ERA}&cat=${c}"')
eng = eng.replace("__ID__", "")
eng = eng.replace('const GAME_ID="";', 'const GAME_ID=APP.id;')
# 正誤のステージにまざる記述（opts がない）でも、「稼げる問題の数」を数えられるように（ゲーム館で直ったら何もしない）
eng = eng.replace('if(st.type==="tf") return st.qs.map(q=>[K(q.q+"（"', 'if(st.type==="tf") return st.qs.map(q=>!q.opts?[K(TQ(st,q),"記述")]:[K(q.q+"（"')
eng = late(eng)
# 1問ずつ出す（復習・まぜて出題）とき、記録の key をもとのステージの問題全部を見て決める（ゲーム館の sougou.html と同じ）
PQ = "(st.qs.filter(x=>(x.q||st.ask)===(q.q||st.ask)).length>1"
assert eng.count(PQ) == 1, "pickQ の作りが変わった？"
eng = eng.replace(PQ, "((st._all||st.qs).filter(x=>(x.q||st.ask)===(q.q||st.ask)).length>1")
# ステージのベスト：ゲーム館と同じキーを使わず、人ごとに（cloud.js がクラウドに送る）
assert '"best_"+APP.id' in eng
eng = eng.replace('"best_"+APP.id', 'HANBAI.bestKey(APP.id)')
open(os.path.join(root, "engine.js"), "w", encoding="utf-8").write(eng)

page = head + """<script src="config.js"></script><script src="auth.js"></script><script src="cloud.js"></script>
</head>
<body>
<a href="index.html" id="hub-back" style="display:block;background:#1d3557;color:#fff;font:700 15px/1 'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif;padding:12px 16px;text-decoration:none">← 時代えらびにもどる</a>
<script>
/* 販売版では、ここから回答を送らない（ゲーム館の HUB と同じ形の記録を作って、相棒とコインにわたすだけ）。だれの分か残さない、数だけの集計は stat.js */
window.HUB=(function(){
  var tries={}, sid=Date.now().toString(36);
  function strip(s){ if(s===undefined||s===null) return ""; var d=document.createElement("div"); d.innerHTML=String(s); return (d.textContent||"").replace(/\\s+/g," ").trim().slice(0,400); }
  var REVIEW=/[?&]review=1/.test(location.search), NIGATE=/[?&]mix=nigate/.test(location.search), WORDS=/[?&]word=/.test(location.search);
  /* 復習では、ステージごとにもとのゲームとステージ名（_game・_sec）で記録する（ゲーム館の sougou.html と同じ） */
  function cur(){ try{ return (typeof S!=="undefined"&&S&&APP.stages[S.si])||null; }catch(e){ return null; } }
  function game(){ var st=cur(); return (st&&st._game)||(window.APP_DATA&&APP_DATA.id)||""; }
  function secOf(sec){ var st=cur(); return (st&&st._sec&&strip(sec)===strip(st.name))?st._sec:sec; }
  function log(o){ o=o||{}; var sec=secOf(o.sec); var key=game()+"|"+strip(sec)+"|"+strip(o.q)+"|"+(o.step||""); tries[key]=(tries[key]||0)+1;
    var r={ev:"回答",sid:sid,game:game(),title:(cur()&&cur()._title)||(window.APP_DATA&&APP_DATA.title)||"",sec:strip(sec),q:strip(o.q),step:o.step||"",tryNo:tries[key],ans:strip(o.ans),
      ok:o.ok===true?"○":o.ok===false?"×":"",correct:strip(o.correct),kind:o.kind||"",note:strip(o.note),mode:o.mode||(REVIEW?"復習":NIGATE&&!(cur()||{})._fill?"苦手10問":WORDS?"辞書から":"")};
    try{ if(window.BUDDY) BUDDY.onAnswer(r); }catch(e){} }
  function mark(){}
  return {log:log,mark:mark,flush:function(){}};
})();
""" + IMG_JS + """
</script>
<script src="buddy.js"></script><script src="hubkit.js"></script><script src="jidai.js"></script><script src="imgsrc.js"></script><script src="photos.js"></script><script src="items.js"></script><script src="maps.js"></script><script src="cats.js"></script><script src="junban.js"></script><script src="junban-all.js"></script><script src="nagare.js"></script>
""" + wrap + """<script src="nav.js"></script><script src="report.js"></script><script src="stat.js"></script><script src="mix.js"></script><script src="kotoba.js"></script><script src="play-loader.js"></script>
</body>
</html>
"""
open(os.path.join(root, "play.html"), "w", encoding="utf-8").write(page)
# 問題の入っていない部品をコピー（地図の形・分野の表・正誤問題の動き）
for f in ("maps.js", "cats.js", "tf.js", "junban.js", "jidai.js"):
    shutil.copy(os.path.join(src, f), os.path.join(root, f))
# つながりリレー（順番どおりに出す）は id が drill- で始まるときだけ動く。販売版の id は hanbai-drill-…
tf = open(os.path.join(root, "tf.js"), encoding="utf-8").read()
old = 'String(APP.id).indexOf("drill-")===0'
assert tf.count(old) == 1, "tf.js の作りが変わった？"
open(os.path.join(root, "tf.js"), "w", encoding="utf-8").write(tf.replace(old, "/^(hanbai-)?drill-/.test(APP.id)"))
c = open(os.path.join(root, "cats.js"), encoding="utf-8").read()
assert '"best_" + APP.id' in c
open(os.path.join(root, "cats.js"), "w", encoding="utf-8").write(c.replace('"best_" + APP.id', 'HANBAI.bestKey(APP.id)'))
# 復習・苦手だけを年代順に出すための年の表。販売版で復習に出るのはドリルだけなので、ドリルの行だけを入れる
a = open(os.path.join(src, "junban-all.js"), encoding="utf-8").read()
head, rest = a.split("/*表*/", 1); table, tail = rest.split("/*表おわり*/", 1)
table = {k: v for k, v in json.loads(table).items() if k.startswith("drill-")}
assert len(table) == 14, "junban-all.js にドリルの年の表がたりない"
open(os.path.join(root, "junban-all.js"), "w", encoding="utf-8").write(head + json.dumps(table, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + tail)
print("play.html / engine.js を作りました")
