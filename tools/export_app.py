"""ゲーム館の app系ゲーム（仕分け・ならべかえ・ペアなど）の問題を export/app-<id>.json に書き出し、一覧 apps-list.js を作る。
  python3 tools/export_app.py ../rekishi-game            … 一覧を作り、OK_APPS のゲームを書き出す
  HANBAI_EXPORT=--force python3 tools/export_app.py ../rekishi-game genshi-kuni …
対象：kurofune.html と同じエンジンのゲーム（apps/*.js から作ったものも）。画像を埋めこんだもの・エンジンがちがうものは、いまは入れない。
export/app-<id>.json を問題フォルダに置くと公開（遊べるのはその時代を買った人）。"""
import hashlib, json, os, re, sys
src = sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 中身を木野さんが確かめたゲーム（2026-12-26 江戸中期〜戦後の7本。原始〜鎌倉の6本はまだ）
OK_APPS = {"edo-roju", "roju-junban", "kurofune", "meiji-kindai", "taisho-demo", "showa1-sensou", "showa2-sengo"}
idx = open(os.path.join(src, "index.html"), encoding="utf-8").read()
DATA = json.loads(re.search(r"const DATA=(\{.*?\});\n", idx).group(1))
def parts(html):
    a = html.index("const APP = {"); b = html.index("const ICON=")
    return html[:a], html[a:b], html[b:]
_, _, ENG = parts(open(os.path.join(src, "kurofune.html"), encoding="utf-8").read())
def eng_key(e):
    """エンジンが同じか。注釈と、ならべかえ（kurofune のほうは 1組・3つずつの組の両方に対応）のちがいは、販売版の画面でそのまま動くので見ない"""
    e = re.sub(r"/\* -+ ならべかえ -+ \*/.*?(?=/\* -+ )", "", e, flags=re.S)
    e = re.sub(r'\n *if\(st\.type==="order"\) return [^\n]*', "", e)
    e = re.sub(r"👀 読みはOK！[^\n]*?</div>`", "", e)  # 「漢字もまぜて」の言い方のちがいも見ない
    return hashlib.md5(re.sub(r"\s+", "", re.sub(r"/\*.*?\*/", "", e, flags=re.S)).encode()).hexdigest()
ok_eng = eng_key(ENG)
games = {}
for g in DATA["games"]:
    if g["engine"] != "app" or g["era"] in ("all", "sim") or g["id"].startswith("drill-"): continue
    p = os.path.join(src, g["file"].split("?")[0])
    if not os.path.exists(p): continue
    h = open(p, encoding="utf-8").read()
    try: head, body, eng = parts(h)
    except ValueError: continue
    if eng_key(eng) != ok_eng or len(head) > 30000 or "data:image" in body: continue
    main = (re.search(r"--main:(#[0-9a-fA-F]{6});\}", head) or [None, ""])[1]
    # 問題と写真の出典が別の <script> に分かれているゲームは、1つにつなぐ（タグが残ると文法エラーで動かない）
    body = re.sub(r"</script>\s*<script>", "\n", body)
    assert "<script" not in body and "</script" not in body, g["id"]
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
