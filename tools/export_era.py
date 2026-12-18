"""販売版に載せる時代の問題を、ゲーム館（rekishi-game）のドリルから書き出す。
  python3 tools/export_era.py ../rekishi-game genshi azuchi
→ export/<時代>.json ができる。これを販売用のDriveフォルダに上げる（同じ名前のファイルは置きかえ）。
載せてよいのは、著作権の点検が済んで木野さんが確認した時代だけ（下の OK に書く）。
export/ は git に入れない（問題をリポジトリに置かないため）。"""
import json, os, re, sys
# 著作権の点検（辞書の書き直し）が済んだ時代。2026-12-18 全14時代が main に反映済み。
# 書き出しても Drive に置くまでは公開されない。どの時代を出すかは木野さんが決める
OK = {"genshi", "asuka", "nara", "heian", "kamakura", "muromachi", "azuchi", "edo1", "edo2", "bakumatsu", "meiji", "taisho", "showa1", "showa2"}
src = sys.argv[1]; eras = sys.argv[2:]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(os.path.join(root, "export"), exist_ok=True)
for e in eras:
    if e not in OK and "--force" not in os.environ.get("HANBAI_EXPORT", ""):
        print(f"× {e}：点検済みの一覧（OK）に入っていないので書き出しません"); continue
    html = open(os.path.join(src, f"drill-{e}.html"), encoding="utf-8").read()
    m = re.search(r"\nconst APP = (\{.*?\});\n", html, re.S)
    app = json.loads(m.group(1))
    app["id"] = "hanbai-drill-" + e
    # ことばの辞書（その時代の分）。販売用GASが、その時代を買った人にだけ渡す
    G = json.loads(open(os.path.join(src, "glossary.js"), encoding="utf-8").read().split("=", 1)[1].rsplit(";", 1)[0])
    own = [g for g in G if g.get("e") == e]
    # 時代をまたぐ言葉（2026-12-18 木野さん：明治を解くのに江戸の身分制がいる、など）：
    # その時代の問題文・説明・辞書の説明に出てくる、ほかの時代の言葉も入れる
    text = json.dumps(app["stages"], ensure_ascii=False) + "".join(g["d"] for g in own)
    def head(w): return re.sub(r"（[^）]*）", "", w)
    more = [g for g in G if g.get("e") != e and len(head(g["w"])) >= 2 and head(g["w"]) in text]
    app["glossary"] = own + more
    p = os.path.join(root, "export", e + ".json")
    json.dump(app, open(p, "w", encoding="utf-8"), ensure_ascii=False)
    print(f"○ {e}：{sum(len(s.get('qs') or s.get('items') or s.get('pairs') or []) for s in app['stages'])}問 → {p}")
