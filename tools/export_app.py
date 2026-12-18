"""ゲーム館の app系ゲーム（仕分け・ならべかえ・ペアなど）の問題を export/app-<id>.json に書き出し、一覧 apps-list.js を作る。
  python3 tools/export_app.py ../rekishi-game            … 一覧を作り、OK_APPS のゲームを書き出す
  HANBAI_EXPORT=--force python3 tools/export_app.py ../rekishi-game genshi-kuni …
対象：kurofune.html と同じエンジンのゲーム（apps/*.js から作ったものも）。画像を埋めこんだもの・エンジンがちがうものは、いまは入れない。
export/app-<id>.json を問題フォルダに置くと公開（遊べるのはその時代を買った人）。"""
import hashlib, json, os, re, sys
src = sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OK_APPS = set()  # 中身を木野さんが確かめたゲーム
idx = open(os.path.join(src, "index.html"), encoding="utf-8").read()
DATA = json.loads(re.search(r"const DATA=(\{.*?\});\n", idx).group(1))
def parts(html):
    a = html.index("const APP = {"); b = html.index("const ICON=")
    return html[:a], html[a:b], html[b:]
_, _, ENG = parts(open(os.path.join(src, "kurofune.html"), encoding="utf-8").read())
ok_eng = hashlib.md5(ENG.encode()).hexdigest()
games = {}
for g in DATA["games"]:
    if g["engine"] != "app" or g["era"] in ("all", "sim") or g["id"].startswith("drill-"): continue
    p = os.path.join(src, g["file"].split("?")[0])
    if not os.path.exists(p): continue
    h = open(p, encoding="utf-8").read()
    try: head, body, eng = parts(h)
    except ValueError: continue
    if hashlib.md5(eng.encode()).hexdigest() != ok_eng or len(head) > 30000 or "data:image" in body: continue
    main = (re.search(r"--main:(#[0-9a-fA-F]{6});\}", head) or [None, ""])[1]
    games[g["id"]] = {"g": g, "js": body, "main": main}
lst = [{"id": "app-" + i, "era": [x["g"]["era"]], "t": x["g"]["t"], "d": x["g"]["d"]} for i, x in games.items()]
open(os.path.join(root, "apps-list.js"), "w", encoding="utf-8").write(
    "/* tools/export_app.py が作る。app系ゲームの一覧（題名・説明・時代）。問題は入っていない */\nwindow.APPS = " + json.dumps(lst, ensure_ascii=False) + ";\n")
print("apps-list.js：", len(lst), "作", " ".join(games))
ids = sys.argv[2:] or sorted(OK_APPS)
os.makedirs(os.path.join(root, "export"), exist_ok=True)
for i in ids:
    assert i in games, i
    if i not in OK_APPS and "--force" not in os.environ.get("HANBAI_EXPORT", ""):
        print(f"× {i}：OK_APPS に入っていないので書き出しません"); continue
    x = games[i]
    out = {"id": "hanbai-app-" + i, "era": [x["g"]["era"]], "title": x["g"]["t"], "main": x["main"], "js": x["js"]}
    p = os.path.join(root, "export", "app-" + i + ".json")
    json.dump(out, open(p, "w", encoding="utf-8"), ensure_ascii=False)
    print("○", i, "→", p, os.path.getsize(p), "バイト")
