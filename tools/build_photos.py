"""問題に出す写真を、ゲーム館の img/ から販売版の img/q/ に移し、出典の表 imgsrc.js を作る。
  python3 tools/build_photos.py ../rekishi-game
写真を販売版に入れるかは木野さんが決める。入れてよいと決まったものだけを OK_PHOTOS に書く（全部なら "all"）。
入れていない写真の問題は、画面のほう（photos.js）が自動で外すので、問題ファイルを書き出し直す必要はない。"""
import json, os, re, shutil, sys
OK_PHOTOS = "all"  # 2026-12-22 木野さん「全部入れる」
src = sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
js = open(os.path.join(src, "imgsrc.js"), encoding="utf-8").read()
m = re.search(r"window\.IMGSRC = (\{.*?\n\});", js, re.S)
table = json.loads(m.group(1))
# 全部：出典の表にある写真と、問題に使っている img/ の写真
used = set()
for f in os.listdir(src):
    if f.endswith(".html"): used |= set(re.findall(r'(?:"|\bimg/)([\w-]+\.jpg)\b', open(os.path.join(src, f), encoding="utf-8").read()))
have = {n for n in used | set(table) if os.path.exists(os.path.join(src, "img", n))}
names = sorted(have) if OK_PHOTOS == "all" else sorted(OK_PHOTOS)
out = os.path.join(root, "img", "q")
if os.path.exists(out): shutil.rmtree(out)
os.makedirs(out)
for n in names: shutil.copy(os.path.join(src, "img", n), os.path.join(out, n))
js = js[:m.start(1)] + json.dumps({n: table[n] for n in names if n in table}, ensure_ascii=False, indent=2) + js[m.end(1):]
open(os.path.join(root, "imgsrc.js"), "w", encoding="utf-8").write(
    "/* tools/build_photos.py が作る（もとはゲーム館の imgsrc.js）。直接直さない */\n" + js + "/* img/q/ にある写真。photos.js が、ここにない写真の問題を外す */\nwindow.PHOTOS = " + json.dumps(names) + ";\n")
print("img/q/ と imgsrc.js を作りました：写真", len(names), "枚")
