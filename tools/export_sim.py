"""ゲーム館の相談役シミュの中身（sims/<id>.js）を、販売用の Drive フォルダに置く export/<id>.json に書き出す。
  python3 tools/export_sim.py ../rekishi-game sim-tenka
できた export/sim-tenka.json を、問題フォルダ（FOLDER_ID）にそのまま置く。ファイル名は変えない。
いまは無料の「天下統一の相談役（sim-tenka）」だけ。ヒヨシ丸転生記は売らない（README）。"""
import json, os, re, sys
src = sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game"
ids = sys.argv[2:] or ["sim-tenka"]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
build = open(os.path.join(src, "sims", "build.py"), encoding="utf-8").read()
SC = re.search(r"SC='''(.*?)'''", build, re.S).group(1)
os.makedirs(os.path.join(root, "export"), exist_ok=True)
for i in ids:
    assert re.fullmatch(r"sim-[a-z0-9]+", i), i
    assert i != "hiyoshimaru"
    d = open(os.path.join(src, "sims", i + ".js"), encoding="utf-8").read()
    m = re.search(r'title:"([^"]+)",\s*sub:"([^"]+)"', d)
    out = {"id": "hanbai-" + i, "title": m.group(1) + " ～" + m.group(2) + "～", "js": SC + d}
    p = os.path.join(root, "export", i + ".json")
    json.dump(out, open(p, "w", encoding="utf-8"), ensure_ascii=False)
    print("書き出し:", p, os.path.getsize(p), "バイト")
