"""ゲーム館の相談役シミュ（sims/<id>.js）を、販売用の Drive フォルダに置く export/<id>.json に書き出す。
あわせて、画面の一覧に使う sims-list.js（題名・説明・時代だけ。場面は入れない）を作る。
  python3 tools/export_sim.py ../rekishi-game            … 一覧を作り、OK_SIMS のシミュを書き出す
  python3 tools/export_sim.py ../rekishi-game sim-asuka  … 名前を指定（OK_SIMS にないものは HANBAI_EXPORT=--force のときだけ）
できた export/<id>.json を、問題フォルダ（FOLDER_ID）にそのまま置くと公開。ファイル名は変えない。
遊べる人：その時代（json の era のどれか）を買った人。GAS の FREE_SIMS（天下統一の相談役）はログインした人みんな。
ヒヨシ丸転生記は売らない（README）。"""
import json, os, re, sys
src = sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 中身を木野さんが確かめたシミュ（2026-12-18 天下統一の相談役をローンチOK、2026-12-24 飛鳥・奈良・平安・鎌倉幕府・元寇・南北朝・室町・江戸前期の鎖国・徳川家康（天下統一から分けた）・明治維新・日清日露、12-25 江戸中期の5本・幕末・大正）
OK_SIMS = {"sim-tenka", "sim-asuka", "sim-nara", "sim-heian", "sim-genpei", "sim-mongol", "sim-nanboku", "muromachi-soudan", "sim-sakoku", "sim-ieyasu", "sim-ito", "sim-nisshin",
           "sim-edomachi", "sim-edobunka", "sim-yoshimune", "sim-tanuma", "sim-tenpo", "bakumatsu-soudan", "sim-taisen", "sim-sengo", "sim-genshi", "sim-war2"}

sys.path.insert(0, os.path.join(src, "tools")); from hyo import nw
idx = open(os.path.join(src, "index.html"), encoding="utf-8").read()
DATA = json.loads(re.search(r"const DATA=(\{.*?\});\n", idx).group(1))
SIMERA = json.loads(re.search(r"const SIMERA=(\{.*?\});", idx).group(1))
build = open(os.path.join(src, "sims", "build.py"), encoding="utf-8").read()
SC = re.search(r"SC='''(.*?)'''", build, re.S).group(1)

games = {g["id"]: g for g in DATA["games"]}
have = sorted(f[:-3] for f in os.listdir(os.path.join(src, "sims")) if f.endswith(".js"))
sims = [i for i in have if i in SIMERA and i != "hiyoshimaru"]
lst = [{"id": i, "era": SIMERA[i], "t": games[i]["t"], "d": games[i]["d"], "o": games[i].get("o", 0)} for i in sims]
lst.sort(key=lambda x: x["o"])
open(os.path.join(root, "sims-list.js"), "w", encoding="utf-8").write(
    "/* tools/export_sim.py が作る。相談役シミュの一覧（題名・説明・時代）。場面は入っていない */\nwindow.SIMS = " + json.dumps(lst, ensure_ascii=False) + ";\n")
print("sims-list.js：", len(lst), "作")

ids = sys.argv[2:] or sorted(OK_SIMS)
os.makedirs(os.path.join(root, "export"), exist_ok=True)
for i in ids:
    assert i in sims, i
    if i not in OK_SIMS and "--force" not in os.environ.get("HANBAI_EXPORT", ""):
        print(f"× {i}：OK_SIMS に入っていないので書き出しません"); continue
    d = open(os.path.join(src, "sims", i + ".js"), encoding="utf-8").read()
    d = re.sub(r"(?<![\w/])img/([\w-]+\.jpg)", r"img/q/\1", d)  # 解説に直接書いた写真。販売版の写真は img/q/ にある
    d = nw(d)  # 解説の表：左の列の短い言葉を途中で折らない（ゲーム館の sims/build.py と同じ）
    m = re.search(r'title:"([^"]+)",\s*sub:"([^"]+)"', d)
    out = {"id": "hanbai-" + i, "era": SIMERA[i], "title": m.group(1) + " ～" + m.group(2) + "～", "js": SC + d}
    p = os.path.join(root, "export", i + ".json")
    json.dump(out, open(p, "w", encoding="utf-8"), ensure_ascii=False)
    print("○", i, "→", p, os.path.getsize(p), "バイト")
