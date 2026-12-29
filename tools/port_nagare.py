"""ゲーム館の「話の流れ」（nagare.js）を販売版用に移し、ホームのカラムに出す一覧 lists.js を作る。
  python3 tools/port_nagare.py ../rekishi-game
- 記録の key は、今までの販売版と同じ「hanbai-drill-<時代>-<分野>|もとのステージ名|問題」のまま（正答率・復習・コインが続く）
- lists.js に入れるのは、ステージ名・絵文字・問題の数・分野・むずかしさ（★）だけ。問題文と答えは入れない（このリポジトリは公開なので）"""
import json, os, re, subprocess, sys
from common import late
src = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game")
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def sub(s, old, new):
    assert s.count(old) == 1, f"見つからない（ゲーム館の作りが変わった？）: {old[:70]}"
    return s.replace(old, new)

s = open(os.path.join(src, "nagare.js"), encoding="utf-8").read()
s = sub(s, "    var old=OLD=APP.stages;\n", """    var old=OLD=APP.stages;
    /* 販売版：記録のゲーム名は分野ごと（hanbai-drill-<時代>-<分野>）。ステージごとに持たせる */
    var DF=String(APP.id).replace(/^hanbai-/,"")+".html";
    old.forEach(function(s){ var c=window.CATS?CATS.catOf(DF,s.name):""; s._game=APP.id+(c?"-"+c:""); });
""")
s = sub(s, "{_t:t||old[p[0]].type,_sec:", "{_t:t||old[p[0]].type,_game:old[p[0]]._game,_sec:")
s = sub(s, 'replace(/^drill-|-nagare$/g,"")', 'replace(/^(hanbai-)?drill-|-nagare$/g,"")')
s = sub(s, "KEYS(Object.assign({type:q._t,_sec:q._sec,", "KEYS(Object.assign({type:q._t,_game:q._game,_sec:q._sec,")
# 問題を出すたびに、もとのステージ名といっしょに、もとのゲーム名も入れる
s = sub(s, "/* 記録は、もとのステージ名で続ける */", "/* 記録は、もとのステージ名で続ける */ st._game=q._game;")
ME = '((JSON.parse(localStorage.getItem("hanbai-user")||"null")||{}).email||"")'
s = sub(s, '"hub-review:"+localStorage.getItem("hub-player")', '"hanbai-review:"+' + ME)
s = sub(s, '"hub-nagare:"+localStorage.getItem("hub-player")', '"hanbai-nagare:"+' + ME)
s = sub(s, 'var ERA=GAME_ID.replace("drill-","");', "var ERA=window.ERA;")
s = "/* tools/port_nagare.py が作る（もとはゲーム館の nagare.js）。直接直さない */\n" + late(s)
assert "hub-" not in s, "ゲーム館の記録のキーが残っている"
open(os.path.join(root, "nagare.js"), "w", encoding="utf-8").write(s)

JS = r"""
const fs=require('fs'),path=require('path'),vm=require('vm'),[src,root]=process.argv.slice(1);
const w={location:{search:""},document:{title:"",addEventListener(){}},localStorage:{getItem(){return null}},URLSearchParams,console}; w.window=w;
vm.createContext(w); for(const f of ["cats.js","nagare.js"]) vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),w);
/* 解き方ごとの一覧には、販売版にあるゲーム（apps-list.js）のステージも入れる。遊べるかはゲームごとに決まるので、ステージだけ別の時代のものも、ゲームの時代に入れる */
for(const f of ["cats.js","stinfo.js"]) vm.runInContext(fs.readFileSync(path.join(src,f),"utf8"),w);
vm.runInContext(fs.readFileSync(path.join(root,"apps-list.js"),"utf8"),w);
const APPF=new Set(w.APPS.map(a=>a.id.slice(4)+".html")); for(const f in w.CATS.map) if(!APPF.has(f)) delete w.STINFO[f]; else w.CATS.map[f].forEach(x=>{ x.length=2; });
const lk=l=>{ const m=/^([a-z0-9-]+)\.html\?cat=\w+&stage=(.*)$/.exec(l[0]); return m&&APPF.has(m[1]+".html")?["app-"+m[1],decodeURIComponent(m[2]),l[2],l[3]]:null; };
const idx=fs.readFileSync(path.join(src,"index.html"),"utf8"), D=JSON.parse(/const DATA=(\{.*?\});\n/.exec(idx)[1]), out={};
for(const f of fs.readdirSync(src).filter(f=>/^drill-[a-z0-9]+\.html$/.test(f))){
  const e=f.slice(6,-5), A=JSON.parse(/\nconst APP = (\{.*?\});\n/s.exec(fs.readFileSync(path.join(src,f),"utf8"))[1]);
  if(!A.flow) throw new Error(e+" に話の流れがない");
  A.stages.forEach(s=>{ if(s.qs) s.qs=s.qs.filter(q=>!q.off); }); /* 地図は話の流れの番号に使わないので、先に外してよい */
  const L=w.NAGARE_LIST({game:"hanbai-drill-"+e,stages:A.stages,flow:A.flow},e), m=D.eras.find(x=>x.id===e)||{};
  out[e]={name:L.name,yr:m.yr||"",flow:L.flow,how:L.how.map(({id,icon,name,n,stage,own,parts,links})=>({id,icon,name,n,stage,own,parts:parts||undefined,links:links.map(lk).filter(Boolean)})).filter(h=>h.n||h.links.length),field:L.field.map(f=>({...f,parts:f.parts||undefined}))};
}
process.stdout.write(JSON.stringify(out));
"""
r = subprocess.run(["node", "-e", JS, src, root], capture_output=True, text=True)
assert r.returncode == 0, r.stderr
L = json.loads(r.stdout)
for e, x in L.items():
    assert all(h["stage"] or h["links"] for h in x["how"]) and x["flow"], e
    assert set(x["flow"][0]) == {"name", "label", "icon", "n", "o", "s", "tags"}, "一覧に、決めたもの以外が入っている"
open(os.path.join(root, "lists.js"), "w", encoding="utf-8").write(
    "/* tools/port_nagare.py が作る。ホームのカラムに出す一覧（ステージ名・問題の数・分野）。問題と答えは入っていない */\nwindow.LISTS = "
    + json.dumps(L, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("nagare.js / lists.js を作りました：", len(L), "時代")
