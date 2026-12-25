"""ゲーム館の app系ゲーム（仕分け・ならべかえ・ペアなど。ひな形は kurofune.html）の画面から、
販売版の app.html と app-engine.js を作る。問題（const APP = {…}）は入れない（tools/export_app.py で書き出し、GAS が渡す）。
  python3 tools/build_app.py ../rekishi-game"""
import os, re, sys
from common import IMG_JS, icons, late
src = sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tpl = open(os.path.join(src, "kurofune.html"), encoding="utf-8").read()
a = tpl.index("const APP = {"); b = tpl.index("const ICON=")
head, body = tpl[:a].split("</head>", 1)
head = re.sub(r'<script src="(cloud|admin)\.js[^"]*"></script>', "", head)
# ならべかえの長い年代は折り返す（roju-junban.html にだけある直し。販売版は全ゲームで同じ画面を使う）
head = head.replace("</style>", ".ordlist li .y{white-space:normal;flex:0 1 auto;max-width:60%;min-width:0;overflow-wrap:anywhere}\n</style>", 1)
head = re.sub(r"<title>[^<]*</title>", "<title>寺子屋クエスト</title>", head)
head = icons(head)
wrap = re.search(r'<div class="wrap">.*?\n</div>\n', body, re.S).group(0)
e = tpl.index("</script>", b)
eng = "/* tools/build_app.py が作る（もとはゲーム館の kurofune.html）。直接直さない。問題（APP）は sim-loader.js が先に読みこむ */\n" + late(tpl[b:e])
assert '"best_"+APP.id' in eng
eng = eng.replace('"best_"+APP.id', 'HANBAI.bestKey(APP.id)')  # ステージのベストは人ごと（ゲーム館と分ける）
open(os.path.join(root, "app-engine.js"), "w", encoding="utf-8").write(eng)
page = head + """<script src="config.js"></script><script src="auth.js"></script><script src="cloud.js"></script>
</head>
<body>
<a href="index.html" id="hub-back" style="display:block;background:#1d3557;color:#fff;font:700 15px/1 'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif;padding:12px 16px;text-decoration:none">← ホームにもどる</a>
<script>
/* 販売版では、ここから回答を送らない（ゲーム館の HUB と同じ形の記録を作って、相棒とコインにわたすだけ）。だれの分か残さない、数だけの集計は stat.js */
window.HUB=(function(){
  var tries={}, sid=Date.now().toString(36);
  function strip(s){ if(s===undefined||s===null) return ""; var d=document.createElement("div"); d.innerHTML=String(s); return (d.textContent||"").replace(/\\s+/g," ").trim().slice(0,400); }
  function log(o){ o=o||{}; var key=strip(o.sec)+"|"+strip(o.q)+"|"+(o.step||""); tries[key]=(tries[key]||0)+1;
    var r={ev:"回答",sid:sid,game:window.SIM_GAME||"",title:window.SIM_TITLE||"",sec:strip(o.sec),q:strip(o.q),step:o.step||"",tryNo:tries[key],ans:strip(o.ans),
      ok:o.ok===true?"○":o.ok===false?"×":"",correct:strip(o.correct),kind:o.kind||"",note:strip(o.note),mode:o.mode||""};
    try{ if(window.BUDDY) BUDDY.onAnswer(r); }catch(e){} }
  return {log:log,mark:function(){},flush:function(){}};
})();
""" + IMG_JS + """
window.GAME_ENGINE="app-engine.js";
</script>
<script src="buddy.js"></script><script src="hubkit.js"></script><script src="jidai.js"></script><script src="imgsrc.js"></script><script src="photos.js"></script><script src="items.js"></script><script src="cats.js"></script><script src="junban.js"></script><script src="maps.js"></script>
""" + wrap + """<script src="nav.js"></script><script src="report.js"></script><script src="stat.js"></script><script src="sim-loader.js"></script>
</body>
</html>
"""
open(os.path.join(root, "app.html"), "w", encoding="utf-8").write(page)
print("app.html / app-engine.js を作りました")
