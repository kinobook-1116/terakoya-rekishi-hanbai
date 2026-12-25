"""ゲーム館（rekishi-game）の相談役シミュの画面から、販売版の sim.html と sim-engine.js を作る。
場面の中身（sims/<id>.js）は入れない（ログインした人に、販売用GASが渡す。中身は tools/export_sim.py で書き出す）。
  python3 tools/build_sim.py ../rekishi-game
ゲーム館の sims/template.html を直したら、これをもう一度実行する。"""
import os, re, shutil, sys
from common import icons, late
src = sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tpl = open(os.path.join(src, "sims", "template.html"), encoding="utf-8").read()

head, body = tpl.split("</head>", 1)
head = re.sub(r'<script src="(cloud|admin)\.js[^"]*"></script>', "", head)
head = icons(head.replace("__TITLE__", "相談役シミュレーション"))
assert "__DATA__" not in head

wrap = re.search(r'<div class="wrap">.*?\n</div>\n', body, re.S).group(0)
m = re.search(r'<script>\n__DATA__\n(.*)</script>\s*</body>', body, re.S)
eng = m.group(1).replace('KAO("__ID__",', 'KAO(String(window.SIM_GAME||"").replace("hanbai-",""),')  # 人物の顔（kao.js）
assert "__DATA__" not in eng and "__ID__" not in eng
eng = "/* tools/build_sim.py が作る（もとはゲーム館の sims/template.html）。直接直さない。\n   場面の中身（META・SUMMARY・CHAPTERS）は sim-loader.js が先に読みこむ */\n" + eng
# 言葉の種類の表（KINDS。ひとことを出すかどうかに使う）は、ゲーム館の sims/build.py ができあがりのページに入れる。販売版は画面のほうに持つ
made = open(os.path.join(src, "sim-tenka.html"), encoding="utf-8").read()
if "KINDS" in eng: eng = re.search(r"^const KINDS=\{.*\};$", made, re.M).group(0) + "\n" + eng
eng = late(eng)
open(os.path.join(root, "sim-engine.js"), "w", encoding="utf-8").write(eng)

# せまいスマホでは、解説の表の字とすきまを少し小さくして、横にはみ出さないようにする（家斉から忠邦の「4つの改革」の表）
assert "</style>" in head
i = head.rindex("</style>"); head = head[:i] + "@media(max-width:400px){table{font-size:14px}th,td{padding:7px 4px}}\n" + head[i:]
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
</script>
<script src="buddy.js"></script><script src="hubkit.js"></script><script src="items.js"></script><script src="cats.js"></script><script src="maps.js"></script><script src="kao.js"></script>
""" + wrap + """<script src="nav.js"></script><script src="report.js"></script><script src="stat.js"></script><script src="takara.js"></script><script src="sim-loader.js"></script>
</body>
</html>
"""
open(os.path.join(root, "sim.html"), "w", encoding="utf-8").write(page)
# 地図は相談役ごとに simmaps/<id>.js（sim-loader.js が、えらんだ相談役のぶんだけ読む）
t = os.path.join(root, "simmaps")
if os.path.exists(t): shutil.rmtree(t)
shutil.copytree(os.path.join(src, "simmaps"), t)
# 相談役の人物の顔の絵（ゲーム館の tools/kao/kao.py が作る）
shutil.copyfile(os.path.join(src, "kao.js"), os.path.join(root, "kao.js"))
k = os.path.join(root, "img", "kao")
if os.path.exists(k): shutil.rmtree(k)
shutil.copytree(os.path.join(src, "img", "kao"), k)
print("sim.html / sim-engine.js を作りました")
