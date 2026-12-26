"""ゲーム館を直したあと、販売版をまるごと最新にする。これ1つでよい。
  git -C ../rekishi-game pull
  python3 tools/refresh.py ../rekishi-game [出す先のフォルダ]
すること：①画面（ドリル・相談役・ゲーム・相棒・カード・写真）を作り直す ②問題を全部書き出す ③文法と中身を確かめる
出す先（書かなければ export/drive/）には、Drive の問題フォルダに置く形でならべる。木野さんが中身を確かめていない
相談役・ゲーム（export_sim.py の OK_SIMS、export_app.py の OK_APPS にないもの）は「未点検のシミュとゲーム」に入れる。
Drive に置くと公開になるので、置くのは木野さん。"""
import glob, json, os, re, shutil, subprocess, sys
src = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game")
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dst = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else os.path.join(root, "export", "drive")
exp = os.path.join(root, "export")
env = dict(os.environ, HANBAI_EXPORT="--force")

def run(tool, *a): subprocess.run([sys.executable, os.path.join(root, "tools", tool), src, *a], check=True, env=env)
def ok_set(tool, name):
    m = re.search(name + r" = (\{.*?\}|set\(\))", open(os.path.join(root, "tools", tool), encoding="utf-8").read(), re.S)
    return set(re.findall(r'"([^"]+)"', m.group(1)))

for t in ("build_photos.py", "build_play.py", "port_nagare.py", "build_sim.py", "build_app.py", "port_kotoba.py", "port_rewards.py"): run(t)
for f in glob.glob(os.path.join(exp, "*.json")): os.remove(f)
run("export_sim.py"); run("export_app.py")  # 一覧（sims-list.js・apps-list.js）を先に作る
def ids(f): return [x["id"] for x in json.loads(open(os.path.join(root, f), encoding="utf-8").read().split(" = ", 1)[1].rstrip().rstrip(";"))]
sims, apps = ids("sims-list.js"), ids("apps-list.js")
run("export_sim.py", *sims); run("export_app.py", *[a[4:] for a in apps])
run("export_era.py", *sorted(ok_set("export_era.py", "OK")))

# 確かめる：ドリルはゲーム館と同じ中身か、相談役・ゲームは文法エラーがないか
for p in sorted(glob.glob(os.path.join(exp, "*.json"))):
    n = os.path.basename(p)[:-5]; txt = open(p, encoding="utf-8").read(); d = json.loads(txt)
    for f in set(re.findall(r"src=\\?['\"](img/[^'\"\\〇]+)", txt)): assert os.path.exists(os.path.join(root, f)), n + " の写真がない：" + f
    if "js" in d:
        r = subprocess.run(["node", "--check", "-"], input=d["js"], text=True, capture_output=True)
        assert r.returncode == 0, n + " の文法エラー：\n" + r.stderr
    else:
        h = open(os.path.join(src, f"drill-{n}.html"), encoding="utf-8").read()
        a = json.loads(re.search(r"\nconst APP = (\{.*?\});\n", h, re.S).group(1))
        assert a["stages"] == d["stages"] and a.get("flow") == d.get("flow"), n + " がゲーム館とちがう"
good = {i for i in ok_set("export_sim.py", "OK_SIMS")} | {"app-" + i for i in ok_set("export_app.py", "OK_APPS")}
sub = os.path.join(dst, "未点検のシミュとゲーム"); os.makedirs(sub, exist_ok=True)
made = set()
for p in sorted(glob.glob(os.path.join(exp, "*.json"))):
    n = os.path.basename(p); place = dst if "-" not in n or n[:-5] in good else sub
    shutil.copyfile(p, os.path.join(place, n)); made.add(os.path.join(place, n))
left = [f for f in glob.glob(os.path.join(dst, "*.json")) + glob.glob(os.path.join(sub, "*.json")) if f not in made]
print(f"\n○ 全部で {len(made)} ファイル → {dst}")
print("  ゲーム館の版：", subprocess.run(["git", "-C", src, "log", "-1", "--format=%h %cd"], capture_output=True, text=True).stdout.strip())
if left: print("△ 今回は書き出していない古いファイル：", *left)
