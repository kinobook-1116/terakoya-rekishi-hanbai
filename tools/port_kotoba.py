"""「この言葉の問題」（単語帳・お宝カードの裏から開く）を、ゲーム館の sougou.html?mode=word から販売版に移す。
  python3 tools/port_kotoba.py ../rekishi-game
作るもの（どれも直接直さない）：
- kotoba.js：play.html?word=言葉 の画面。問題の集め方・えらぶ画面はゲーム館と同じ。はじめと終わりの、問題の受けとり方だけが販売版のもの
- kotoba-hyou.js：言葉ごとに「どの時代に何問あるか」の表（問題文は入らない）。ちがう角度の問題と、その言葉をそのまま答える問題を分けて数える。要る時代だけを受けとるため（1日の上限がある）と、
  遊べる時代に1問もない言葉でボタンを出さないため
- kinds.js：言葉の種類の表（ゲーム館と同じ）
出すのはドリルの問題だけ（難問・地図・写真の問題は出さない）。"""
import os, re, shutil, subprocess, sys
src = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "../rekishi-game")
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
page = open(os.path.join(src, "sougou.html"), encoding="utf-8").read()

def cut(a, b):
    """a で始まる行から、b で始まる行の前まで"""
    i = page.index("\n" + a) + 1
    return page[i:page.index("\n" + b, i) + 1]
def sub(s, old, new):
    assert s.count(old) == 1, f"sougou.html の作りが変わった？（{s.count(old)}か所）: {old[:60]}"
    return s.replace(old, new)

code = (cut("const ERAS=", "const eraName") + cut("const eraName", "const PRM") + cut("const YR=", "function cutObj")
        + cut("function unitsOf(", "const TAKE=") + cut("function gbase(", "function related(") + cut("function ansOf(", "function buildTest(")
        + cut("function unitRate(", "function nigateCands(") + cut("let WNAME=", "function buildReview("))
# 分野の表（CATS）は、エンジンを読む前に play-loader.js が消すので、先にとっておいたものを使う
code = code.replace("window.CATS&&CATS.", "C&&C.")
# 休ませている問題（off）は出さない
code = sub(code, "const st=P.st, T=st.type, us=unitsOf(P),", "const st=P.st, T=st.type, us=unitsOf(P).filter(u=>!u.it.off),")
# 遊べる時代がちがっても同じ問題が集まるように、言葉の名前・年・説明に出てくる言葉は、全時代で数えたときのもの（表）を使う
code = sub(code, "WNAME=wordName(); WCAND=null;", "WNAME=HINT.name||wordName(); WCAND=null;")
code = sub(code, "y=ys[ys.length>>1];", "y=HINT.y!==undefined?HINT.y:ys[ys.length>>1]; YMID=y;")
code = sub(code, "const all=HUBKIT.lists().all, out=[], near=[];", "if(HINT.rel) HINT.rel.forEach(w=>rel.add(w)); RELS=[...rel];\n  const all=HUBKIT.lists().all, out=[], near=[];")
code = sub(code, "onclick=\"WK='${k[0]}';wordTitle()\"", "onclick=\"KOTOBA.kind('${k[0]}')\"")
code = sub(code, 'onclick="startWord(${x})"', 'onclick="KOTOBA.start(${x})"')
code = sub(code, 'onclick="startWord(0)"', 'onclick="KOTOBA.start(0)"')
code = sub(code, "この言葉が出てくる問題は、まだゲーム館にないよ。<br>新しい時代や分野の問題ができたら、ここで解けるようになるよ。", "いま遊べる時代には、この言葉の問題がないよ。")
code = sub(code, "物語のゲーム（相談役）や年表クイズの問題は、ここには出ないよ。</p>", "各時代の問題から集めているよ。相談役・ゲーム・地図の問題は、ここには出ないよ。</p>${NOTE}")
# 1問ずつのステージ：つながりリレーは使わない（mix.js と同じ）
code = sub(code, "st._sec=P.st._sec||P.st.name;", "st.relay=false; st.chain=null; st._sec=P.st._sec||P.st.name;")
css = "".join(l + "\n" for l in page.splitlines() if re.match(r"(@media \(min-width:680px\)\{\.wcols|\.wh\{|\.wrow[ {.])", l))
assert css.count("\n") == 5, "言葉の問題の画面の CSS が変わった？"

js = """/* tools/port_kotoba.py が作る（もとはゲーム館の sougou.html?mode=word）。直接直さない。
   play.html?word=言葉 … その言葉と関係のある問題を、遊べる時代のドリルから集めて解く画面。
   問題をわたすかどうかは、いつも GAS が決める（買っていない時代の問題は受けとれない） */
window.KOTOBA=(function(){
const WORD=(()=>{ try{ return (new URLSearchParams(location.search).get("word")||"").replace(/（[^）]*）$/,"").trim().slice(0,40); }catch(e){ return ""; } })();
const C=window.CATS;
let POOL=[], HINT={}, YMID, RELS=[], NOTE="";
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
""" + code + """
/* 1つの時代のドリルを POOL に入れる（ゲーム館の loadPool と同じ決まりで、難問・地図・写真の問題は入れない） */
function addEra(A,era){
  A.stages.forEach((st,si)=>{
    if(!st.qs||["pick","type","tf"].indexOf(st.type)<0) return;
    const cat=C?C.catOf("drill-"+era+".html",st.name):""; if(cat==="nanmon") return;
    const t=JSON.stringify(st); if(/\\.(jpe?g|png|webp|gif)"/.test(t)||/"img"/.test(t)) return;
    st.qs.forEach((q,i)=>YR.set(q,JUNBAN_ALL.year(A.id,st.name,i)));
    POOL.push({era,si,game:A.id+(cat?"-"+cat:""),title:cat?A.title.replace("分野別ドリル",C.info(cat).name+"ドリル"):A.title,cat:cat||"sougou",st});
  });
}
function script(f){ return new Promise(ok=>{ const s=document.createElement("script"); s.src=f; s.onload=s.onerror=ok; document.head.appendChild(s); }); }
/* 単語帳の辞書（hubkit.js が受けとる）を待つ。来なくても、問題は集められる */
function glossary(){ return new Promise(ok=>{ let n=0; (function w(){ if(window.GLOSSARY||n++>60) return ok(); setTimeout(w,100); })(); }); }
/* 返り値は play-loader.js の getEra と同じ形（app か、読めなかったわけ） */
async function load(getEra){
  await Promise.all([window.KOTOBA_HYOU||script("kotoba-hyou.js"),script("kinds.js"),glossary()]);
  const H=window.KOTOBA_HYOU, h=H&&H.get(WORD); HINT=h||{};
  const own=H?H.owned():null, eras=H?H.eras(WORD,own):[];
  const rs=await Promise.all(eras.map(getEra)); let base=null;
  rs.forEach((j,i)=>{ if(j&&j.ok){ base=base||j.app; addEra(j.app,eras[i]); } });
  const bad=rs.filter(j=>!j||!j.ok), stop=bad.find(j=>j&&j.err==="login")||bad.find(j=>j&&j.err==="limit");
  if(eras.length&&!base&&(stop||bad.some(j=>!j||j.err!=="locked"))) return stop||bad.find(j=>!j||j.err!=="locked");
  if(!base) return {ok:true,empty:"いま遊べる時代には、「"+HUBESC(HINT.name||WORD)+"」の問題がありません。"};
  if(stop&&stop.err==="limit") NOTE='<p class="small center">'+HANBAI.limitMsg()+"</p>";
  POOL.sort((a,b)=>ERAS.findIndex(e=>e[0]===a.era)-ERAS.findIndex(e=>e[0]===b.era)||a.si-b.si);
  return {ok:true,app:{id:"hanbai-word",icon:"📖",title:"言葉の問題",sub:"",host:base.host,ranks:base.ranks,stages:[]}};
}
function HUBESC(t){ return String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }
/* エンジン（engine.js）のあとで1回だけ呼ぶ。1問ずつ続けて出す形は、まぜて出題（mix.js）と同じ */
function hook(){
  const st=document.createElement("style"); st.textContent=`""" + css + """`; document.head.appendChild(st);
  MIX.one({ic:"📖",back:"↩️ 問題をえらび直す",leave:()=>{ S=null; header(); wordTitle(); toTop(); document.title=APP.title; },note:()=>S.pi?"":null});
}
return {on:!!WORD,load,hook,title:()=>goTitle(),start:startWord,kind(k){ WK=k; wordTitle(); },
  /* tools/kotoba_hyou.js（表を作る道具）が使う */
  _count(w,apps){ if(apps){ POOL=[]; apps.forEach(([e,A])=>addEra(A,e)); } HINT={}; WNAME=w; WNAME=wordName(w); WCAND=null; wordCands(); const n={}, o={}; WALL.forEach(c=>{ const x=c.own?o:n; x[c.P.era]=(x[c.P.era]||0)+1; }); return {name:WNAME,y:YMID,rel:RELS,n,o}; },
  _hint(w,h){ HINT=h; WNAME=h.name; WCAND=null; const n={}; wordCands().forEach(c=>{ n[c.P.era]=(n[c.P.era]||0)+1; }); return n; }};
})();
"""
# wordName と wordKeys は、画面では URL の言葉（WORD）、表を作るときはわたした言葉を見る
js = sub(js, "function wordName(){", "function wordName(WD=WORD){ const WORD=WD;")
js = sub(js, "const keys=wordKeys(), full=[WORD,WNAME]", "const keys=wordKeys(), full=[WNAME]")
js = js.replace("「\"+WNAME+\"」", "「\"+WNAME+\"」").replace("📖「${WNAME}」", "📖「${HUBESC(WNAME)}」")
open(os.path.join(root, "kotoba.js"), "w", encoding="utf-8").write(js)
shutil.copy(os.path.join(src, "kinds.js"), os.path.join(root, "kinds.js"))
subprocess.run(["node", os.path.join(root, "tools", "kotoba_hyou.js"), src], check=True)
