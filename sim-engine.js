const KINDS={"もの": "打製石器|黒曜石|縄文土器|磨製石器|骨角器|土偶|稲作|弥生土器|石包丁|田げた|青銅器|銅鐸|鉄器|埴輪|須恵器|富本銭|国書|和同開珎|宋銭|明銭|木綿|石高|有田焼|三味線|新田開発|備中ぐわ|千歯こき|唐み|油かす|ほしか|金肥|商品作物|一里塚|菱垣廻船|樽廻船|北前船|生糸|松下村塾|原子爆弾|国民学校", "時代・文化": "旧石器時代|縄文時代|弥生時代|古墳時代|飛鳥時代|飛鳥文化|白鳳文化|奈良時代|天平文化|平安時代|国風文化|北山文化|東山文化|戦国時代|桃山文化|元禄時代|元禄文化|化政文化|大衆文化", "場所": "岩宿遺跡|貝塚|大森貝塚|三内丸山遺跡|板付遺跡|登呂遺跡|環濠集落|吉野ヶ里遺跡|奴国|邪馬台国|古墳|大仙古墳|伽耶諸国|百済|唐|法隆寺|藤原京|高松塚古墳|隋|新羅|平城京|駅|国分寺|東大寺|唐招提寺|正倉院|長安|シルクロード|平安京|大輪田泊|厳島神社|宋|延暦寺|金剛峯寺|平等院鳳凰堂|中尊寺金色堂|鎌倉街道|切通し|元|石塁|高麗|東大寺南大門|花の御所|明|朝鮮|琉球王国|門前町|港町|金閣|銀閣|城下町|信玄堤|堺|種子島|安土城|関所|石山本願寺|比叡山延暦寺|大阪城|姫路城|伏見城|幕領|藩|日本町|出島|清|対馬藩|薩摩藩|松前藩|長崎|塩田|佐渡金山|石見銀山|三都|将軍のおひざもと|天下の台所|蔵屋敷|上方|宿場町|五街道|東海道|西廻り航路|東廻り航路|藩校|台場|五稜郭|居留地|沖縄県|官営工場|満州|八幡製鉄所|中華民国|満州国|闇市|大韓民国|朝鮮民主主義人民共和国|中華人民共和国|北方領土", "人": "豪族|卑弥呼|大王|倭の五王|渡来人|蘇我氏|推古天皇|聖徳太子|小野妹子|中大兄皇子|中臣鎌足|防人|天智天皇|天武天皇|持統天皇|聖武天皇|行基|道鏡|光明皇后|山上憶良|阿倍仲麻呂|鑑真|貴族|桓武天皇|坂上田村麻呂|蝦夷|藤原氏|藤原道長|藤原頼通|菅原道真|武士|武士団|源義家|奥州藤原氏|白河上皇|僧兵|平清盛|最澄|空海|紀貫之|紫式部|清少納言|空也|源信|源頼朝|北条政子|源義経|御家人|北条義時|後鳥羽上皇|北条泰時|フビライ=ハン|北条時宗|マルコ=ポーロ|問丸|法然|親鸞|一遍|日蓮|栄西|道元|運慶|後醍醐天皇|楠木正成|新田義貞|足利尊氏|守護大名|足利義満|足利義政|倭寇|問屋|土倉|馬借|町衆|雪舟|戦国大名|フランシスコ=ザビエル|宣教師|キリシタン大名|南蛮人|織田信長|明智光秀|豊臣秀吉|李舜臣|狩野永徳|徳川家康|石田三成|旗本|大名|親藩|譜代大名|外様大名|徳川家光|百姓|本百姓|村方三役|町人|山田長政|天草四郎|シャクシャイン|徳川綱吉|新井白石|浪人|地主|両替商|三井高利|飛脚|井原西鶴|松尾芭蕉|近松門左衛門|菱川師宣|本居宣長|杉田玄白|伊能忠敬|シーボルト|青木昆陽|十返舎一九|与謝蕪村|小林一茶|喜多川歌麿|東洲斎写楽|葛飾北斎|歌川広重|徳川吉宗|田沼意次|松平定信|水野忠邦|ラクスマン|間宮林蔵|ペリー|ハリス|井伊直弼|吉田松陰|坂本龍馬|西郷隆盛|大久保利通|木戸孝允|徳川慶喜|勝海舟|津田梅子|福沢諭吉|お雇い外国人|板垣退助|大隈重信|伊藤博文|岩倉具視|陸奥宗光|小村寿太郎|東郷平八郎|与謝野晶子|幸徳秋水|内村鑑三|安重根|工女|渋沢栄一|小作人|田中正造|北里柴三郎|志賀潔|野口英世|夏目漱石|樋口一葉|黒田清輝|新渡戸稲造|成金|尾崎行雄|犬養毅|吉野作造|原敬|平塚らいてう|市川房枝|芥川龍之介|東条英機|ヒトラー|杉原千畝|マッカーサー|自作農|吉田茂|湯川秀樹|川端康成", "作品": "漢書地理志|金印|後漢書東夷伝|魏志倭人伝|好太王の碑|戸籍|木簡|大仏|貧窮問答歌|古事記|日本書紀|風土記|万葉集|万葉がな|かな文字|古今和歌集|竹取物語|源氏物語|枕草子|大和絵|金剛力士像|新古今和歌集|平家物語|徒然草|二条河原落書|勘合|連歌|御伽草子|能|観阿弥・世阿弥|狂言|水墨画|茶の湯|障壁画|千利休|出雲の阿国|オランダ風説書|人形浄瑠璃|歌舞伎|浮世絵|解体新書|狂歌|川柳|からかさ連判状|地券|学問のすゝめ|民選議院設立建白書|五日市憲法|教育勅語|墨ぬり教科書", "しくみ": "ヤマト政権|氏姓制度|摂政|冠位十二階|憲法十七条|遣隋使|公地公民|改新の詔|大宝律令|律令政治|二官八省|太政官|国司|大宰府|班田収授の法|口分田|租|調|庸|雑徭|三世一身の法|墾田永年私財法|荘園|条里制|遣唐使|征夷大将軍|摂関政治|関白|不輸の権|不入の権|院政|太政大臣|日宋貿易|守護|地頭|鎌倉幕府|侍所|政所|問注所|御恩と奉公|封建制度|執権|執権政治|六波羅探題|御成敗式目|徳政令|定期市|座|建武の新政|南北朝|室町幕府|管領|鎌倉府|勘合貿易|中継貿易|惣|寄合|分国法|天正遣欧使節|南蛮貿易|楽市・楽座|兵農分離|江戸幕府|老中|大老|大目付|京都所司代|武家諸法度|参勤交代|禁中並公家諸法度|士農工商|苗字帯刀|五人組|朱印船貿易|鎖国|朝鮮通信使|生類憐みの令|正徳の治|入鉄砲に出女|問屋制家内工業|工場制手工業|株仲間|上げ米の制|目安箱|公事方御定書|異国船打払令|日米和親条約|日米修好通商条約|領事裁判権|関税自主権|薩長同盟|五か条の御誓文|五榜の掲示|四民平等|解放令|徴兵令|地租改正|郵便制度|太陽暦|学制|藩閥政治|自由党|立憲改進党|内閣制度|大日本帝国憲法|欽定憲法|帝国議会|衆議院|貴族院|制限選挙|岩倉使節団|不平等条約|日清修好条規|日朝修好条規|樺太・千島交換条約|下関条約|日英同盟|ポーツマス条約|朝鮮総督府|軽工業|重工業|労働組合|二十一か条の要求|ベルサイユ条約|国際連盟|財閥|政党内閣|普通選挙法|治安維持法|全国水平社|関東軍|リットン調査団|国家総動員法|大政翼賛会|日独伊三国同盟|日ソ中立条約|隣組|配給制|ポツダム宣言|GHQ|独占禁止法|農地改革|労働組合法|労働基準法|教育基本法|日本国憲法|国際連合|警察予備隊|自衛隊|サンフランシスコ平和条約|日米安全保障条約|所得倍増計画|日ソ共同宣言|日韓基本条約|日中共同声明|日中平和友好条約", "考え": "儒教|仏教|天台宗|真言宗|浄土教|一所懸命|鎌倉仏教|禅宗|下剋上|キリスト教|儒学|朱子学|国学|蘭学|富国強兵|殖産興業|征韓論|民本主義|大東亜共栄圏|国民主権|基本的人権の尊重|平和主義", "できごと": "大化の改新|白村江の戦い|壬申の乱|遣唐使の停止|平将門の乱|藤原純友の乱|保元の乱|平治の乱|壇ノ浦の戦い|承久の乱|元寇|文永の役|弘安の役|応仁の乱|一揆|土一揆|正長の土一揆|山城の国一揆|加賀の一向一揆|鉄砲伝来|桶狭間の戦い|長篠の戦い|本能寺の変|山崎の戦い|検地|太閤検地|刀狩|文禄の役|慶長の役|関ヶ原の戦い|大阪の陣|島原・天草一揆|絵踏|明暦の大火|享保の改革|天明の大ききん|寛政の改革|大塩平八郎の乱|天保の改革|百姓一揆|打ちこわし|モリソン号事件|蛮社の獄|アヘン戦争|産業革命|黒船来航|安政の大獄|桜田門外の変|尊王攘夷運動|薩英戦争|大政奉還|王政復古の大号令|戊辰戦争|ええじゃないか|明治維新|版籍奉還|廃藩置県|文明開化|西南戦争|自由民権運動|秩父事件|第一回衆議院議員総選挙|ノルマントン号事件|甲午農民戦争|日清戦争|三国干渉|日露戦争|日比谷焼き打ち事件|韓国併合|労働争議|足尾銅山鉱毒事件|サラエボ事件|第一次世界大戦|ロシア革命|シベリア出兵|三・一独立運動|五・四運動|大戦景気|関東大震災|米騒動|護憲運動|大正デモクラシー|小作争議|世界恐慌|昭和恐慌|満州事変|柳条湖事件|五・一五事件|二・二六事件|日中戦争|盧溝橋事件|南京事件|皇民化政策|第二次世界大戦|太平洋戦争|真珠湾攻撃|ミッドウェー海戦|空襲|学徒出陣|沖縄戦|極東国際軍事裁判|いわゆる人間宣言|財閥解体|冷たい戦争|朝鮮戦争|特需景気|安保闘争|高度経済成長|石油危機|バブル経済|沖縄返還|東京オリンピック|東海道新幹線|大阪万博"};
/* tools/build_sim.py が作る（もとはゲーム館の sims/template.html）。直接直さない。
   場面の中身（META・SUMMARY・CHAPTERS）は sim-loader.js が先に読みこむ */
const RANKS = META.ranks.map((n,i)=>({min:[95,80,60,0][i],name:n[1],face:n[0],msg:["ほぼ完ぺき！この時代はもう得意分野と言っていいね。","かなりの実力！まちがえたところだけ復習すれば完成だ。","いい調子。まぎらわしいところをもう一度チェックしよう。","ここから伸びる！下の解説を読んで、もう一回挑戦しよう。"][i]}));

const app = document.getElementById("app");
const topEl = document.getElementById("top");
const pbar = document.getElementById("pbar");
const pfill = document.getElementById("pfill");
const TOTAL = CHAPTERS.reduce((a,c)=>a+c.scenes.length,0);
/* 問いの数：2段目（why）のない場面は1問 */
function NQ(s){ return s.why?2:1; }
function chapQ(c){ return c.scenes.reduce((a,s)=>a+NQ(s),0); }
function RQ(){ return retryList.reduce((a,r)=>a+NQ(CHAPTERS[r.ci].scenes[r.si]),0); }
const MARKS = ["ア","イ","ウ","エ","オ","カ"];
let state;

function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function toTop(){window.scrollTo({top:0,behavior:"smooth"});}

function renderTop(){
  if(state.review){topEl.innerHTML=`<span class="pill">🔁 復習モード</span><span class="pill">${ri+1} / ${retryList.length}</span>`;pbar.style.display="block";pfill.style.width=(ri/retryList.length*100)+"%";return;}
  if(state.mode==="title"){topEl.innerHTML="";pbar.style.display="none";return;}
  const c = CHAPTERS[state.ci];
  const label = state.mode==="final" ? "結果発表" : c.no+"　"+c.title;
  topEl.innerHTML = `<span class="pill" style="border-color:${c?c.color:'var(--line)'}">${label}</span>`;
  pbar.style.display="block";
  const planned = state.plan.reduce((a,i)=>a+chapQ(CHAPTERS[i]),0);
  pfill.style.width = (state.total/planned*100)+"%";
}

function titleScreen(){
  state = {mode:"title", review:false, tried:[]};
  renderTop();
  app.innerHTML = `
  <div class="card center">
    <div class="big-emoji">${META.icon}</div>
    <h1>${META.title}<br><span style="font-size:.7em">～${META.sub}～</span></h1>
    <p class="lead">${META.lead}<br><b>史実どおり</b>の助言ができるかな？</p>
    <div class="flow">${META.flow.map(f=>`<span>${f}</span>`).join("<b>▶</b>")}</div>
    <button class="btn main" onclick="startGame(CHAPTERS.map((c,i)=>i))">最初から通しでプレイ（全${TOTAL}場面）</button>
    <h3 style="text-align:left">📚 章をえらんでプレイ</h3>
    <div class="chap-list">
      ${CHAPTERS.map((c,i)=>`<button class="chap-btn" onclick="startGame([${i}])"><i style="background:${c.color}"></i><span>${c.no}　${c.title}</span><span class="small" style="margin-left:auto">${c.scenes.length}場面 ▶</span></button>`).join("")}
    </div>
    <p class="small" style="margin-top:14px">✍️マークの問題は、自分で答えを<b>打ちこむ</b>よ（ひらがなだと「漢字で書いてみよう」と教えてくれる）。まちがえたら4択で再チャレンジ。選ぶ問題でまちがえると…しばらく『もしもの歴史』が進んでから失敗！時をまきもどしてこたえなおそう。正答率に数えるのは、1回目で当てたときだけ。</p>
  </div>`;
}

function startGame(plan){
  state = {mode:"chap", review:false, tried:[], plan, pi:0, ci:plan[0], si:0, score:0, total:0, missed:[], answered:false, chapScore:{}};
  chapterIntro();
}

function chapterIntro(){
  state.mode="chap"; state.si=0; state.chapStart=state.score;
  const c = CHAPTERS[state.ci];
  renderTop();
  app.innerHTML = `
  <div class="card">
    <div class="chap-band" style="background:${c.color}">
      <div class="no">${c.no}</div>
      <div class="ttl">${c.title}</div>
      <div class="yr">${c.years}</div>
    </div>
    <div class="who"><div class="face">${window.KAO?KAO(String(window.SIM_GAME||"").replace("hanbai-",""),c.leader):c.leader.face}</div><div><div class="name">${c.leader.name}</div><div class="role">${c.leader.role}</div></div></div>
    <p style="font-weight:500">${c.intro}</p>
    <button class="btn main" onclick="scene()">はじめる（${c.scenes.length}場面）</button>
  </div>`;
  toTop();
}



function cur(){
  if(state.review){const r=retryList[ri];return {c:CHAPTERS[r.ci], s:CHAPTERS[r.ci].scenes[r.si], ci:r.ci, si:r.si};}
  return {c:CHAPTERS[state.ci], s:CHAPTERS[state.ci].scenes[state.si], ci:state.ci, si:state.si};
}
function whoOf(c,s){ return s.who || {face:c.leader.face, name:c.leader.name}; }
/* 何個えらぶか・地図でえらぶか（SC の cn / wn、cmap / wmap） */
function selN(s, step){ return step===1 ? (s.n1||1) : (s.why&&s.why.n||1); }
function stepMap(s, step){ return step===1 ? s.map1 : (s.why&&s.why.map); }
const MAPBB={jp:[128.0,30.6,146.2,45.7],ok:[126.8,25.8,146.8,45.8],kanto_pf:[138.2,34.55,141.0,37.25],kinki_pf:[134.0,33.4,137.0,35.85]};
function mapBase(b){ return (window.SIMMAPS||{})[b] || (window.MAPS||{})[b]; }
function mapXY(b,lon,lat){ const bb=(mapBase(b)&&mapBase(b).bb)||MAPBB[b], W=900, sx=W/(bb[2]-bb[0]), sy=sx/Math.cos((bb[1]+bb[3])/2*Math.PI/180); return [(lon-bb[0])*sx,(bb[3]-lat)*sy]; }
function mapHTML(list, mp, tried, handler){
  const B=mapBase(mp.b); if(!B) return "";
  /* タップの範囲は、となりの●との中間まで（近い●どうしで、となりの●がえらばれないように。2026-12-20） */
  const XY=list.map(x=>{ const p=mp.p[x.t]; return p?mapXY(mp.b,p[0],p[1]):null; });
  const hitR=i=>XY.reduce((r,q,j)=>(j===i||!q)?r:Math.min(r,Math.hypot(q[0]-XY[i][0],q[1]-XY[i][1])/2),36);
  const dots=list.map((x,i)=>{ const p=mp.p[x.t]; if(!p) return ""; const [X,Y]=XY[i]; const t=tried.includes(i);
    return `<g class="mdot${t?" ng":""}" data-idx="${i}" onclick="${handler}(${i})"><circle cx="${X}" cy="${Y}" r="${Math.max(16,hitR(i))}" class="hit"/><circle cx="${X}" cy="${Y}" r="16" class="dot"/><text class="mlab" x="${X+(X>620?-24:24)}" y="${Y+9}" text-anchor="${X>620?"end":"start"}">${x.t}</text></g>`; }).join("");
  /* 土地の形を押す地図（SIMMAPS の area＝{l:陸地, d:囲み}。はじめはグレー、えらぶと黄色。2026-12-24 木野さん） */
  const areas=!B.area?"":list.map((x,i)=>{ const a=B.area[x.t], p=mp.p[x.t]; if(!a||!p) return ""; const [X,Y]=XY[i], R=X>620;
    return `<g class="mdot marea${tried.includes(i)?" ng":""}" data-idx="${i}" onclick="${handler}(${i})"><path d="${a.d}" class="aline"/><path d="${a.l}" class="aland"/><text class="mlab" x="${X}" y="${Y+9}" text-anchor="${R?"end":X<200?"start":"middle"}">${x.t}</text></g>`; }).join("");
  return `<div class="mapbox"><svg viewBox="0 0 ${B.w} ${B.h}" xmlns="http://www.w3.org/2000/svg"${B.area?` onclick="areaTap(event,this,${handler})" onpointermove="areaHover(event,this)" onpointerleave="areaHover(event,this)"`:""}>${B.svg}${B.area?areas:dots}</svg></div><div class="small" style="text-align:center">${B.area?"グレーの土地":"●"}を${selN(cur().s,state.step)>1?selN(cur().s,state.step)+"つ":""}タップしてこたえよう</div>`;
}
/* 小さい土地は、少しはずれて押しても、いちばん近い土地をえらぶ（指で押しやすいように） */
function areaNear(e, svg){
  const g=e.target.closest&&e.target.closest(".marea"); if(g) return g;
  const m=svg.getScreenCTM(); if(!m) return null;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()); let best=null, bd=48;
  svg.querySelectorAll(".marea").forEach(a=>{ const l=a.querySelector(".aline");
    if(!l._pts){ const n=l.getTotalLength(); l._pts=Array.from({length:Math.ceil(n/8)},(_,k)=>l.getPointAtLength(k*8)); }
    l._pts.forEach(q=>{ const d=Math.hypot(q.x-p.x,q.y-p.y); if(d<bd){ bd=d; best=a; } }); });
  return best;
}
/* 答えたあとの土地の名前が、となりの土地の下にかくれないように、いちばん上に出す */
function areaFront(b){ if(b.classList.contains("marea")) b.parentNode.appendChild(b); }
function areaTap(e, svg, handler){ if(e.target.closest(".marea")) return; const a=areaNear(e,svg); if(a) handler(+a.dataset.idx); }
function areaHover(e, svg){
  const a=e.type==="pointermove"&&e.pointerType==="mouse"&&!state.answered?areaNear(e,svg):null;
  svg.querySelectorAll(".marea").forEach(x=>x.classList.toggle("hov",x===a)); svg.style.cursor=a?"pointer":"";
}
/* 見せるだけの地図（SC の smap） */
function showMap(mp){
  const B=mapBase(mp.b); if(!B) return "";
  return `<div class="mapbox" style="margin-bottom:12px"><svg viewBox="0 0 ${B.w} ${B.h}" xmlns="http://www.w3.org/2000/svg">${B.svg}${Object.values(mp.p).map(p=>{ const [X,Y]=mapXY(mp.b,p[0],p[1]); return `<g class="mdot show"><circle cx="${X}" cy="${Y}" r="18" class="dot"/></g>`; }).join("")}</svg></div>`;
}
function stepList(s, step){ return step===1 ? s.choices : s.why.choices; }
function stepInput(s, step){ return step===1 ? s.in1 : s.why.input; }
function SCQ(step){ return SCQof(cur(),step); }
function SCQof(x,step){ const s=x.s; const t=String(s.text||"").replace(/<[^>]+>/g,"").replace(/\s+/g," "); return "[場面"+(x.si+1)+"] "+(s.year||"")+"「"+t.slice(0,45)+(t.length>45?"…":"")+"」"+(step===1?s.q:s.why.q); }
function stripName(q){ return q.replace(/^[^「]*「([\s\S]*)」$/,"$1"); }

function choicesHTML(list, order, tried, handler){
  /* 絵でえらぶ（SC の cpic）：言葉は出さず、同じ大きさの四角に切って2列にならべる */
  if(list.every(x=>x.pic)) return `<div class="pics">${order.map((idx,k)=>{const t=tried.includes(idx);
    return `<button class="choice pic${t?" tried":""}" data-idx="${idx}" ${t?"disabled":""} aria-label="絵 ${MARKS[k]}" onclick="${handler}(${idx})"><span class="mk">${t?"✕":MARKS[k]}</span>${list[idx].pic}</button>`}).join("")}</div>`;
  return order.map((idx,k)=>{const t=tried.includes(idx);
    return `<button class="choice${t?" tried":""}" data-idx="${idx}" ${t?"disabled":""} onclick="${handler}(${idx})"><span class="mk">${t?"✕":MARKS[k]}</span><span>${list[idx].t}${t?'<span class="small">（失敗した答え）</span>':""}</span></button>`}).join("");
}
function inputHTML(){
  return `<div class="inbox">
    <input id="ansIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ここに答えを入力" onkeydown="if(event.key==='Enter'&&!event.isComposing){submitInput()}">
    <button class="btn main" style="margin-top:10px" onclick="submitInput()">こたえる ✍️</button>
    <button class="btn sub" style="margin-top:8px;font-size:15px;padding:10px" onclick="giveUp()">わからない…（選択肢を見る）</button>
    <div id="hint"></div>
  </div>`;
}

function sceneHTML(){
  const {c,s} = cur();
  const w = whoOf(c,s), w2 = s.who2 || w;
  const sub = state.review ? `${c.no} ${c.title}` : `場面 ${state.si+1} / ${c.scenes.length}`;
  const step = state.step;
  const tried = step===1 ? state.tried1 : state.tried2;
  const list = stepList(s, step), order = step===1 ? state.order1 : state.order2;
  const useInput = stepInput(s, step) && !state.fb[step];
  const rewound = tried.length ? `<div class="rewind">⏪ 時をまきもどした！ もう一度、こたえなおそう</div>` : "";
  const fbNote = state.fb[step] && !tried.length ? `<div class="rewind" style="background:var(--gold);color:#3b2a05">🔁 選択肢から再チャレンジ！</div>` : "";
  const mp = stepMap(s, step);
  const body = step===1&&s.match1 ? `<div id="mpArea">${matchHTML(s)}</div>` : useInput ? inputHTML() : (mp ? mapHTML(list, mp, tried, step===1?"pick":"pickWhy") : `<div>${choicesHTML(list, order, tried, step===1?"pick":"pickWhy")}</div>`);
  let top;
  if(step===1){
    top = `${s.map0?showMap(s.map0):""}<div class="q">${s.q}${selN(s,1)>1&&!useInput&&!s.match1?` <span class="tag">${selN(s,1)}つえらぶ</span>`:""}${useInput?' <span class="tag">✍️ 書いてこたえる</span>':''}</div>${s.fig?`<div class="wfig">${s.fig}</div>`:""}`;
  }else{
    const oks = s.choices.filter(x=>x.ok).map(x=>x.t), okc = {t:oks.join(oks.every(t=>t.length<7)?"と":"」と「")};   /* 複数えらぶ場面は「広島と長崎」のように全部出す（2026-12-24 木野さん） */
    top = `<div class="adopted">${s.match1?`⭕ 正解は「${okMatch(s)}」！`:s.cq?`⭕ 正解は「${okc.t}」！`:`⭕ あなたのこたえ「${okc.t}」が${adp(s)}た！`}</div>
      <div class="who" style="margin-top:12px"><div class="face">${window.KAO?KAO(String(window.SIM_GAME||"").replace("hanbai-",""),w2):w2.face}</div><div class="name">${w2.name}</div></div>
      <div class="bubble why">${stripName(s.why.q)}</div>
      ${s.why.fig?`<div class="wfig">${s.why.fig}</div>`:""}
      <div class="q">${useInput?'書いてこたえよう <span class="tag">✍️</span>':(s.why.all?'<b>すべて</b>えらんで、こたえよう':selN(s,2)>1?`<b>${selN(s,2)}つ</b>えらんで、こたえよう`:(stepMap(s,2)?'地図でこたえよう':s.why.choices.every(x=>x.pic)?'絵からえらぼう':'こたえて、説明しよう'))}</div>`;
  }
  return `
  <div class="card">
    ${rewound}${fbNote}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="year">${s.year}</span><span class="small">${sub}</span></div>
    <div class="who"><div class="face">${window.KAO?KAO(String(window.SIM_GAME||"").replace("hanbai-",""),w):w.face}</div><div class="name">${w.name}</div></div>
    <div class="bubble">${s.text}</div>
    ${top}${(state.qr&&state.qr[step])||""}
    <div id="hintArea">${hintHTML(step)}</div>
    ${body}
    <div id="res"></div>
  </div>`;
}

/* ヒント：場面の h（1段目）・wh（2段目）と、ことばの意味 g（その段の画面に出ている言葉だけ） */
function plain(x){ return String(x||"").replace(/<[^>]+>/g,""); }
function hintData(step){
  const {s} = cur();
  const h = step===1 ? s.hint1 : s.hint2;
  const showC = !(stepInput(s,step)&&!state.fb[step]) && !stepMap(s,step);
  const vis = step===1 ? plain(s.text)+plain(s.q)+(showC?s.choices.map(x=>x.t).join(""):"") : plain(s.why.q)+(showC?s.why.choices.map(x=>x.t).join(""):"");
  /* 答えの言葉（名前を問う短い正解）の説明は出さない。問いの文にもう出ている言葉ならよい */
  const ask = step===1 ? plain(s.text)+plain(s.q) : plain(s.why.q);
  const oks = (step===1?s.choices:s.why.choices).filter(x=>x.ok).map(x=>plain(x.t)).filter(t=>t.length<=12);
  const words = (s.words||[]).filter(w=>vis.indexOf(w[0])>=0 && (ask.indexOf(w[0])>=0 || !oks.some(t=>t.indexOf(w[0])>=0)));
  return (h||words.length) ? {h, words} : null;
}
function hintHTML(step){
  const d = hintData(step); if(!d) return "";
  if(!state.hint[step]) return `<button class="hintbtn" onclick="openHint(${step})">💡 ヒント・ことばの意味</button>`;
  return `<div class="hintopen">${d.h?`<div class="hh">💡 ${d.h}</div>`:""}${d.words.length?`<dl>${d.words.map(w=>`<dt>📖 ${w[0]}：</dt><dd>${w[1]}</dd>`).join("")}</dl>`:""}</div>`;
}
function openHint(step){ state.hint[step]=true; const el=document.getElementById("hintArea"); if(el) el.innerHTML=hintHTML(step); }
function hintNote(step){ return state.hint&&state.hint[step] ? "ヒントを見た" : ""; }
function render(){ app.innerHTML = sceneHTML(); renderTop(); toTop(); }

function scene(){
  state.mode="scene"; state.answered=false; state.step=1; state.sel=[]; state.tried1=[]; state.tried2=[];
  state.mt=null; state.fb={1:false,2:false}; state.tallied={1:false,2:false}; state.hint={1:false,2:false};
  const {s,c} = cur();
  /* 一度でもまちがえた問題に、その問題の正答率を出す（hubkit.js）。HUB.log と同じ sec・q・step */
  state.qr={1:"",2:""};
  try{ if(window.HUBKIT&&HUBKIT.qrate) state.qr={1:HUBKIT.qrate({game:GID,sec:c.no+" "+c.title,q:SCQ(1),step:"判断"}),2:s.why?HUBKIT.qrate({game:GID,sec:c.no+" "+c.title,q:SCQ(2),step:"理由"}):""}; }catch(e){}
  state.order1 = shuffle(s.choices.map((x,i)=>i));
  state.order2 = s.why ? shuffle(s.why.choices.map((x,i)=>i)) : [];
  render();
}
function rewind(){ state.answered=false; render(); }

function showRes(html){
  const r = document.getElementById("res");
  r.innerHTML = html;
  setTimeout(()=>r.scrollIntoView({behavior:"smooth",block:"start"}),80);
}
function lockChoices(idx, cls){
  document.querySelectorAll(".choice").forEach(b=>{ b.disabled=true; if(+b.dataset.idx===idx) b.classList.add(cls); });
  document.querySelectorAll(".mdot").forEach(b=>{ if(+b.dataset.idx===idx){ b.classList.add(cls==="ok"?"ok":"ng"); areaFront(b); } });
}
function tally(ok, step, wrong, note){
  if(state.tallied[step]) return;
  state.tallied[step]=true;
  const {ci,si} = cur();
  if(state.review){ if(ok) rScore++; return; }
  /* 前の場面にもどって解き直しても、数えるのは最初の1回だけ */
  const sk=ci+"-"+si+"-"+step; state.seen=state.seen||{}; if(state.seen[sk]) return; state.seen[sk]=1;
  state.total++;
  if(ok) state.score++;
  else state.missed.push({ci, si, step, wrong, note:note||""});
}

/* 書いてこたえる */
/* 表記ゆれをそろえる（別の漢字・旧字・送りがな・「式」「の」・数字。2026-12-18 木野さん） */
function yure(s){
  const M="庖壕臺嶋嶌國學會檜鐵條寶經禮藏傳實稻號靑圓舊黨來對戰爭區縣廢鹽聯舘埜冨晝豐惠榮參將莊壽齊斉繩峯樓櫻澤濱毀廬廻撰嶽崋嚴耀洲", T="包濠台島島国学会桧鉄条宝経礼蔵伝実稲号青円旧党来対戦争区県廃塩連館野富昼豊恵栄参将荘寿斎斎縄峰楼桜沢浜壊盧回選岳華厳曜州";
  s=s.replace(/[庖壕臺嶋嶌國學會檜鐵條寶經禮藏傳實稻號靑圓舊黨來對戰爭區縣廢鹽聯舘埜冨晝豐惠榮參將莊壽齊斉繩峯樓櫻澤濱毀廬廻撰嶽崋嚴耀洲]/g,c=>T[M.indexOf(c)]);
  /* 「226事件」「2-26事件」「5.15事件」「31独立運動」など、日付からついた名前の数字の書き方（2026-12-24 木野さん） */
  s=s.replace(/[-‐‑‒–—−/·•]/g,"").replace(/^[2二](26|二十六|二六)(?=事件|じけん|$)/,"二二六").replace(/^[5五](15|十五|一五)(?=事件|じけん|$)/,"五一五").replace(/^[3三][1一](?=独立|どくりつ|運動|うんどう)/,"三一").replace(/^[5五][4四](?=運動|うんどう)/,"五四").replace(/うぃ/g,"うい");   /* ウイルソンも正しい書き方 */
  s=s.replace(/\d+/g,n=>{const D="〇一二三四五六七八九";n=+n;if(n>=10000)return String(n);let r="",u=[[1000,"千"],[100,"百"],[10,"十"]];for(const [v,k] of u){const q=Math.floor(n/v);if(q){r+=(q>1?D[q]:"")+k;n%=v;}}return r+(n?D[n]:"");});
  s=s.replace(/大坂/g,"大阪").replace(/羽柴秀吉/g,"豊臣秀吉").replace(/厩戸(王|皇子)/g,"聖徳太子").replace(/焼き?[討打]ち/g,"焼打");
  s=s.replace(/ご誓文/g,"御誓文").replace(/お伽草子/g,"御伽草子").replace(/十七条の?憲法/g,"憲法十七条").replace(/じゅう(しち|なな)じょうの?けんぽう/g,"けんぽうじゅうしちじょう").replace(/けんぽうじゅうななじょう/g,"けんぽうじゅうしちじょう").replace(/禁中並びに/g,"禁中並").replace(/日米安保条約/g,"日米安全保障条約").replace(/冷戦/g,"冷たい戦争").replace(/れいせん/g,"つめたいせんそう").replace(/薩長連合/g,"薩長同盟").replace(/[=゠]/g,"").toLowerCase();
  s=s.replace(/([一二三四五六七八九十百])[箇個かヵケヶけがゖ](?=条)/g,"$1が");
  s=s.replace(/(穴|床|あな|ゆか)(式|しき)/g,"$1");
  s=s.replace(/(\p{sc=Han})[のりちきしえげみれいつぎびめ]{1,3}(?=\p{sc=Han})/gu,"$1");
  s=s.replace(/(\p{sc=Han})[りしきちえげ]$/u,"$1");
  s=s.replace(/(.)ゝ/g,"$1$1");
  [[/大山古墳|仁徳天皇陵|仁徳陵古墳|仁徳陵/g,"大仙古墳"],[/蒙古襲来/g,"元寇"],[/下克上/g,"下剋上"],[/上地令/g,"上知令"],[/太安麻呂/g,"太安万侶"],[/太宰府/g,"大宰府"],[/千歯扱/g,"千歯こき"],[/備中(鍬|くわ)/g,"備中ぐわ"],[/唐箕/g,"唐み"],[/仮名|がな/g,"かな"],[/島原天草乱|島原乱/g,"島原天草一揆"],[/打ちこわし|打こわし/g,"打壊"],[/広開土王碑/g,"好太王碑"],[/応仁文明乱/g,"応仁乱"],[/国姓爺/g,"国性爺"]].forEach(([r,v])=>{s=s.replace(r,v);});
  /* 教科書・参考書にある別の書き方・別名（2026-12-24 木野さん「クビライ」）。ほかの人・できごとにも当てはまる名前は足さない */
  s=s.replace(/ゔぁ/g,"ば").replace(/ゔぃ/g,"び").replace(/ゔぇ/g,"べ").replace(/ゔぉ/g,"ぼ").replace(/ゔ/g,"ぶ").replace(/[ふく]びらい(はーん|はん|かあん|かーん|かん)?/g,"ふびらい").replace(/[ちじ]んぎす(はーん|はん|かあん|かーん|かん)?/g,"ちんぎす").replace(/ふらんしすこ・?で・?ざびえる/g,"ふらんしすこざびえる");
  [[/あどるふひ/g,"ひ"],[/ひっとらー/g,"ひとらー"],[/^(ましゅー)?(ぺりー|ぺるり)(提督)?$/,"ぺりー"],[/たうんぜんとはりす/g,"はりす"],[/れざーのふ/g,"れざのふ"],[/(あだむ)?らっ?くすまん/g,"らくすまん"],[/みっどうぇい/g,"みっどうぇー"],[/ぷろしあ/g,"ぷろいせん"],[/^官営/,""],[/倭国/g,"倭"],[/弘法大師/g,"空海"],[/伝教大師/g,"最澄"],[/卜部兼好/g,"吉田兼好"],[/千宗易/g,"千利休"],[/勝(安房|麟太郎)/g,"勝海舟"],[/一橋慶喜/g,"徳川慶喜"],[/足利高氏/g,"足利尊氏"],[/手習所/g,"寺子屋"],[/^まにゅふぁくちゅあ$/,"工場制手工業"],[/石築地/g,"石塁"],[/(やまと|大和)(政権|王権|朝廷)/g,"やまと政権"],[/^連合国軍?(最高司令官)?総司令部$/,"ghq"],[/^国連$/,"国際連合"],[/日清講和条約/g,"下関条約"],[/日露講和条約/g,"ぽーつます条約"],[/世界大恐慌/g,"世界恐慌"],[/一向宗/g,"浄土真宗"],[/法華宗/g,"日蓮宗"],
   /* 後ろに一字つく・略す・古い言い方（2026-12-24 木野さん「勘合符」） */
   [/^勘合[符札]$/,"勘合"],[/^かんごうふ$/,"かんごう"],[/王政復古号令/g,"王政復古大号令"],[/戊辰役/g,"戊辰戦争"],[/御定書百.?条/g,"公事方御定書"],[/竪穴建物/g,"竪穴住居"],[/^関東御成敗/,"御成敗"],[/^(五.{0,2}条の?)誓文$/,"$1御誓文"],[/^徴兵制度?$/,"徴兵令"],[/^戦国家法$/,"分国法"],[/^墨絵$/,"水墨画"],[/^班田制$/,"班田収授法"],[/^墾田永[年世]私財[法令]$/,"墾田永年私財法"],[/^農地解放$/,"農地改革"],[/^冠位十二階(の?制度?)$/,"冠位十二階"],[/^藤原文化$/,"国風文化"],[/建武中興/g,"建武新政"],[/金閣寺/g,"金閣"],[/銀閣寺/g,"銀閣"],[/足利幕府/g,"室町幕府"],[/徳川幕府/g,"江戸幕府"],[/承久変/g,"承久乱"],[/の?大?(飢饉|ききん)/g,"飢饉"],[/富岡製糸工場/g,"富岡製糸場"],[/教育に?関する勅語/g,"教育勅語"],[/^(明治|帝国)憲法$/,"大日本帝国憲法"],[/参覲交代/g,"参勤交代"],[/さんふらんしすこ講和条約/g,"さんふらんしすこ平和条約"]].forEach(([r,v])=>{s=s.replace(r,v);});
  /* 戦いの名前の書き方：合戦＝戦い。壇ノ浦・壇の浦・壇之浦は「の戦い」がなくても同じ（2026-12-24 木野さん） */
  s=s.replace(/(合戦|闘い?|海戦)$/,"戦い").replace(/かっせん$/,"たたかい").replace(/^((?:壇|だん)[の之]?(?:浦|うら))(の?(戦い?|たたかい))?$/,(m,h)=>/^壇[の之]?浦$/.test(h)?"壇浦戦い":/^だんの?うら$/.test(h)?"だんのうらのたたかい":h+(/浦$/.test(h)?"戦い":"の戦い"));
  s=s.replace(/ぢ/g,"じ").replace(/づ/g,"ず");
  return s;
}
function norm(t){return yure(norm0(t));}
function norm0(t){
  return (t||"").normalize("NFKC").replace(/[\s　「」『』()（）・、。,.!！?？]/g,"").replace(/[ァ-ヶ]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0x60)).replace(/[龍澤邊邉齋鷗濱廣澁德髙﨑廐廏]/g,c=>"竜沢辺辺斎鴎浜広渋徳高崎厩厩"["龍澤邊邉齋鷗濱廣澁德髙﨑廐廏".indexOf(c)]).replace(/尊皇/g,"尊王").replace(/らいちょう/g,"らいてう").replace(/雷鳥/g,"らいてう").replace(/(\p{sc=Han})[がゖけ](?=\p{sc=Han})/gu,"$1が").replace(/たて穴/g,"竪穴").replace(/(式|しき)(?=住居|倉庫|じゅうきょ|そうこ)/g,"");
}
/* 漢字とひらがなのまぜ書き（土ぐう など）で読みが合っているか（2026-12-18 木野さん） */
function mixOK(ans,kana,nv){
  const V=[...nv]; if(!V.some(c=>/\p{sc=Han}/u.test(c))||!V.some(c=>/[ぁ-ゖー]/.test(c))) return false;
  const H=c=>/\p{sc=Han}/u.test(c);
  return (ans||[]).some(a0=>(kana||[]).some(k0=>{
    const A=[...norm(a0)], K=[...norm(k0)], memo=new Map();
    const go=(i,j,p)=>{ const key=i+","+j+","+p; if(memo.has(key)) return memo.get(key); let r=false;
      if(i===A.length) r=(j===V.length&&p===K.length);
      else if(!H(A[i])) r=(V[j]===A[i]&&K[p]===A[i]&&go(i+1,j+1,p+1));
      else{
        if(V[j]===A[i]) for(let q=p+1;q<=K.length&&!r;q++) r=go(i+1,j+1,q);
        for(let n=1;!r&&j+n<=V.length&&p+n<=K.length;n++){ if(H(V[j+n-1])||V[j+n-1]!==K[p+n-1]) break; r=go(i+1,j+n,p+n); }
      }
      memo.set(key,r); return r; };
    return go(0,0,0);
  }));
}
function submitInput(){
  if(state.answered) return;
  const el = document.getElementById("ansIn"); if(!el) return;
  const v = el.value; const inp0 = stepInput(cur().s, state.step); const two = window.HUBTWO ? HUBTWO(inp0.ans, v, norm, inp0.kana) : ""; const nv = two || (window.HUBSAME ? HUBSAME(inp0.ans, norm(v), norm) : norm(v));
  if(!nv){ document.getElementById("hint").innerHTML='<div class="hintbox">答えを入力してね</div>'; return; }
  if(two===false){ document.getElementById("hint").innerHTML=`<div class="hintbox">${HUBNEARMSG}</div>`; return; }
  const {s} = cur(); const step=state.step; const inp = stepInput(s, step);
  const cp=inp.ans.some(a=>norm(a)===nv)&&window.HUBCOPY?HUBCOPY(inp.ans,v,(s.text||"")+(step===1?s.q:s.why.q)):""; if(cp){ document.getElementById("hint").innerHTML=`<div class="hintbox">${cp}</div>`; return; }
  if(!inp.ans.concat(inp.kana).some(a=>norm(a)===nv)&&window.HUBNEAR&&HUBNEAR(inp.ans,nv,norm,inp.kana)){ document.getElementById("hint").innerHTML=`<div class="hintbox">${HUBNEARMSG}</div>`; return; }
  HUB.log({sec:cur().c.no+" "+cur().c.title, q:SCQ(step), step:step===1?"判断":"理由", ans:v, ok:inp.ans.some(a=>norm(a)===nv), correct:inp.ans[0], kind:"記述", mode:state.review?"復習":"本番", note:[(!inp.ans.some(a=>norm(a)===nv)&&(inp.kana.some(k=>norm(k)===nv)||mixOK(inp.ans,inp.kana,nv)))?"読みは合っている（漢字で書けず）":"", hintNote(step)].filter(Boolean).join("・")});
  document.getElementById("hint").innerHTML=""; document.getElementById("res").innerHTML="";
  if(inp.ans.some(a=>norm(a)===nv)){
    state.answered=true; el.disabled=true;
    const again = state.tallied[step];
    tally(true, step, v);
    const head = again ? `⭕ こんどは正解！「${inp.ans[0]}」<span class='small'>（正答率に数えるのは1回目で当てたときだけ）</span>` : `⭕ 正解！「${inp.ans[0]}」`; const alt = window.HUBALT ? HUBALT(inp.ans, v, norm) : "";
    if(step===1 && s.why){
      showRes(`<div class="result good"><div class="head">${head}</div>${alt}<div>…でも、まだ終わりじゃない。つぎの質問が来るぞ！</div></div>
        <button class="btn main" onclick="toWhy()">つぎへ ▶</button>`);
    } else finishScene(!again, head+alt);
    renderTop();
    return;
  }
  if((inp.kana.some(k=>norm(k)===nv)||mixOK(inp.ans,inp.kana,nv))){
    document.getElementById("hint").innerHTML='<div class="hintbox">👀 読みはOK！'+(/[ぁ-んァ-ヶ]/.test((inp.ans[0]||"").replace(/の/g,""))?'こんどは<b>漢字もまぜて</b>書いてみよう':'こんどは<b>漢字</b>で書いてみよう')+'</div>';
    return;
  }
  wrongInput(v);
}
function giveUp(){ if(state.answered) return; const {c,s}=cur(); HUB.log({sec:c.no+" "+c.title, q:SCQ(state.step), step:state.step===1?"判断":"理由", ans:"（わからない）", ok:false, correct:(stepInput(s,state.step)||{ans:[""]}).ans[0], kind:"記述", mode:state.review?"復習":"本番", note:hintNote(state.step)}); wrongInput(""); }
function inpAns(s,step){ return (stepInput(s,step)||{ans:[]}).ans; }
function wrongInput(v){
  const {s}=cur(); const step=state.step;
  tally(false, step, v?v:"（わからない）", "");
  state.fb[step]=true;
  renderTop();
  if(!v){ state.answered=false; render(); return; }  /* わからない：すぐ選択肢を出す（2026-12-18 木野さん） */
  /* まちがえても、入力欄はそのまま使える（書き直して「こたえる」を押せば判定する。2026-12-20 Museの報告） */
  const el=document.getElementById("ansIn"); if(el){ el.select(); }
  const say=whyWrong(s,step,v);
  showRes(`<div class="result bad"><div class="head">${(window.HUBKANJI&&HUBKANJI(inpAns(s,step),v))||`💦 「${esc(v)}」はちがうみたい…`}</div>${say?`<div style="margin:4px 0 8px;font-weight:700">${say}</div>`:""}<div>上の欄に書き直してもう一度こたえるか、選択肢から選んで再チャレンジ！</div></div>
    <button class="btn main" onclick="rewind()">🔁 選択肢から再チャレンジ</button>`);
}
/* 記述でまちがえたときのひとこと：①惜しい答え（iikata.txt の「?」）②選択肢にある誤答なら、その説明のせりふ ③何を答える問題か */
function whyWrong(s,step,v){
  const m=window.HUBWHY&&HUBWHY(inpAns(s,step),v,norm); if(m) return m;
  const c=((step===1?s.choices:s.why.choices)||[]).find(o=>!o.ok&&(o.back||o.then)&&norm(o.t)===norm(v)); if(c) return c.back||`📜 ${adp(s)}ていたら… ${c.then}`;
  const q=String(step===1?s.q:s.why.q).replace(/<[^>]*>/g,""), a=inpAns(s,step)[0]||"";
  const K="文化|法律|法令|条約|役所|役職|地位|制度|しくみ|一揆|戦い|争い|戦争|震災|大震災|事件|出来事|できごと|貿易|建物|お堂|倉|寺|神社|都|組合|村|むら|道具|武器|石器|器|人形|住まい|学問|宗派|教え|考え|絵|物語|劇|芸能|権利|税|改革|政治|政策|方針|制度|運動|宣言|要求|命令|組織|使節|書物|本|国|証明書|好景気|ききん|称号|古墳|街道";
  const k=/だれ|誰|人物/.test(q)?"人の名前":(new RegExp("("+K+")(?:(?:のこと)?(?:を|は)[、]?(?:今の教科書では|日本では|一般的に|漢字で)?何と|の名(?:前)?は)").exec(q)||[])[1];
  const g=w=>Object.keys(KINDS).find(x=>KINDS[x].split("|").some(y=>norm(y)===norm(w)));
  const gv=g(v), ga=g(a);
  if(!gv||!ga||gv===ga) return "";  /* 同じ種類（本に本）や、種類がわからない言葉では出さない */
  return k&&!a.includes(k)?`ここで聞いているのは、<b>${k==="人の名前"?k:k+"のよび名"}</b>だよ。`:"";
}
function esc(t){ return String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }

/* 1段目：選ぶ */
function pick(idx){
  if(state.answered) return;
  if(selN(cur().s,1)>1) return toggleSel(idx);
  state.answered=true;
  const {s} = cur();
  const ch = s.choices[idx];
  HUB.log({sec:cur().c.no+" "+cur().c.title, q:SCQ(1), step:"判断", ans:ch.t, ok:!!ch.ok, correct:(s.choices.find(x=>x.ok)||{}).t, kind:"選択", mode:state.review?"復習":"本番", note:hintNote(1)});
  const first = !state.tallied[1];
  tally(!!ch.ok, 1, ch.t, ch.note);
  if(ch.ok){
    lockChoices(idx,"ok");
    const head = first ? (s.cq?"⭕ 正解！":"⭕ 名助言！") : "⭕ こんどは正解！<span class='small'>（正答率に数えるのは1回目で当てたときだけ）</span>";
    if(!s.why){ renderTop(); finishScene(first, first ? (s.cq?"⭕ 正解！":"⭕ 名助言！") : "⭕ こんどは正解！"); return; }
    showRes(`<div class="result good"><div class="head">${head}</div><div>…でも、まだ終わりじゃない。つぎの質問が来るぞ！</div></div>
      <button class="btn main" onclick="toWhy()">つぎへ ▶</button>`);
    renderTop();
  }else if(ch.back){
    /* 1段目が知識の問題（SC の cq）のときは、2段目と同じく手がかりで返す */
    lockChoices(idx,"ng"); state.tried1.push(idx); renderTop();
    showRes(`<div class="result bad"><div class="head"><i class="ngx" role="img" aria-label="まちがい"></i> ${ch.back}</div>${ch.later?`<div class="later">📜 のちの話：${ch.later}</div>`:""}</div>
      <button class="btn main" onclick="rewind()">⏪ こたえなおす</button>`);
  }else{
    lockChoices(idx,"picked");
    renderTop();
    showRes(`<div class="ifbox"><div class="head">📜 あなたのこたえが${adp(cur().s)}た…</div><div>${ch.then}</div></div>
      <button class="btn main" onclick="reveal(${idx})">それで…どうなった？ ▶</button>`);
  }
}
function reveal(idx){
  const {s} = cur();
  const ch = s.choices[idx];
  state.tried1.push(idx);
  const end = String(ch.end||"").split("｜");
  const head = ch.end ? `<div class="head">💥 失敗！「${end[0]}」</div><div>${end[1]||""}</div>` : `<div class="head">💥 失敗！歴史はそうは進まなかった…</div>`;
  showRes(`<div class="result bad">${head}</div>
      <button class="btn main" onclick="rewind()">⏪ 時をまきもどして、こたえなおす</button>`);
}
/* 組み合わせ（SC の m1）：左をえらんで右の名前をタップすると結ばれる。右は余る（2026-12-24 木野さん、将門と純友） */
function okMatch(s){ return s.match1.map(m=>m[0]+"＝"+m[1]).join("・"); }
function matchHTML(s){
  if(!state.mt||state.mt.k!==cur().ci+"-"+cur().si) state.mt={k:cur().ci+"-"+cur().si,a:s.match1.map(()=>-1),on:0};
  const M=state.mt;
  return `<div class="small" style="margin-top:12px;font-weight:700">左をえらんで、右の${s.match1w||"人物"}をタップしよう（右は余るよ）</div>
    <div class="mpair${s.match1.length>2?" many":""}"><div>${s.match1.map((m,k)=>`<button class="mpb mpl ${M.a[k]>=0?"p"+k:""} ${M.on===k?"sel":""}" aria-pressed="${M.on===k}" data-k="${k}" onclick="mpLeft(${k})">${m[0]}<span class="ans">${M.a[k]>=0?"＝ "+s.choices[M.a[k]].t:""}</span></button>`).join("")}</div>
    <div>${state.order1.map(i=>{ const k=M.a.indexOf(i); return `<button class="mpb mpr ${k>=0?"p"+k:""}" aria-pressed="${k>=0}" data-i="${i}" onclick="mpRight(${i})">${s.choices[i].t}</button>`; }).join("")}</div></div>
    <button class="btn main" id="mpGo" style="${M.a.every(x=>x>=0)?"":"display:none"}" onclick="submitMatch()">この組み合わせでこたえる ▶</button>`;
}
/* ボタンは作り直さず、色と「＝名前」だけ変える（続けてタップしても取りこぼさない） */
function mpDraw(){
  const s=cur().s, M=state.mt;
  document.querySelectorAll(".mpl").forEach(b=>{ const k=+b.dataset.k, a=M.a[k]; b.classList.toggle("p"+k,a>=0); b.classList.toggle("sel",M.on===k); b.setAttribute("aria-pressed",M.on===k);
    const v=b.querySelector(".ans"); v.textContent=a>=0?"＝ "+s.choices[a].t:""; });
  document.querySelectorAll(".mpr").forEach(b=>{ const k=M.a.indexOf(+b.dataset.i); s.match1.forEach((m,j)=>b.classList.toggle("p"+j,j===k)); b.setAttribute("aria-pressed",k>=0); });
  document.getElementById("mpGo").style.display=M.a.every(x=>x>=0)?"":"none";
}
function mpLeft(k){ if(state.answered) return; state.mt.on=k; mpDraw(); }
function mpRight(i){
  if(state.answered) return;
  const M=state.mt, was=M.a.indexOf(i);
  if(M.on<0){ if(was>=0){ M.a[was]=-1; M.on=was; mpDraw(); } return; }
  if(was>=0) M.a[was]=-1;
  M.a[M.on]=i; M.on=M.a.indexOf(-1); mpDraw();
}
function submitMatch(){
  const {s,c}=cur(), M=state.mt; if(state.answered||M.a.some(x=>x<0)) return;
  state.answered=true;
  const good=s.match1.map((m,k)=>s.choices[M.a[k]].t===m[1]), ok=good.every(x=>x);
  const ans=s.match1.map((m,k)=>m[0]+"＝"+s.choices[M.a[k]].t).join("・");
  HUB.log({sec:c.no+" "+c.title, q:SCQ(1), step:"判断", ans:ans, ok:ok, correct:okMatch(s), kind:"組み合わせ", mode:state.review?"復習":"本番", note:hintNote(1)});
  const first=!state.tallied[1];
  tally(ok,1,ans,"");
  renderTop();
  document.querySelectorAll(".mpb").forEach(b=>b.disabled=true);
  document.querySelectorAll(".mpl").forEach(b=>b.classList.add(good[+b.dataset.k]?"good":"ng"));
  const go=document.getElementById("mpGo"); if(go) go.remove();
  if(ok){
    const head=first?"⭕ 正解！":"⭕ こんどは正解！<span class='small'>（正答率に数えるのは1回目で当てたときだけ）</span>";
    if(s.why) showRes(`<div class="result good"><div class="head">${head}</div><div>…でも、まだ終わりじゃない。つぎの質問が来るぞ！</div></div><button class="btn main" onclick="toWhy()">つぎへ ▶</button>`);
    else finishScene(first, head);
    return;
  }
  const nOk=good.filter(x=>x).length;
  showRes(`<div class="result bad">${s.match1.map((m,k)=>{ if(good[k]) return ""; const ch=s.choices[M.a[k]];
      return `<div class="head"><i class="ngx" role="img" aria-label="まちがい"></i> ${m[0]}＝${ch.t}？<br>${ch.back||m[2]||""}</div>${ch.later?`<div class="later">📜 のちの話：${ch.later}</div>`:""}`; }).join("")}
    ${nOk?`<div style="margin-top:8px;font-weight:700">${s.match1.length>2?`あとの${nOk}つは、合っているぞ。`:"もう一方は合っているぞ。"}</div>`:""}</div>
    <button class="btn main" onclick="mpRetry()">⏪ こたえなおす</button>`);
}
/* 合っていた組はのこして、まちがえた組だけやり直す */
function mpRetry(){ const {s}=cur(), M=state.mt; M.a=M.a.map((x,k)=>s.choices[x].t===s.match1[k][1]?x:-1); M.on=M.a.indexOf(-1); rewind(); }
function toWhy(){ state.step=2; state.answered=false; state.sel=[]; render(); }
function rewind2(){ state.sel=[]; rewind(); }

/* いくつかえらぶ問題（SC の cn・wn。wall は数を出さない「すべてえらぼう」） */
function selAll(){ return state.step===2 && cur().s.why && cur().s.why.all; }
function toggleSel(idx){
  const n=selN(cur().s,state.step); state.sel=state.sel||[];
  if((state.step===1?state.tried1:state.tried2).includes(idx)) return;  /* 地図の、まちがえた●は押せない */
  const k=state.sel.indexOf(idx);
  if(k>=0) state.sel.splice(k,1); else { if(state.sel.length>=n&&!selAll()) return; state.sel.push(idx); }
  document.querySelectorAll(".choice,.mdot").forEach(b=>b.classList.toggle("picked", state.sel.includes(+b.dataset.idx)));
  const r=document.getElementById("res");
  if(selAll()){ r.innerHTML = state.sel.length ? `<button class="btn main" onclick="submitSel()">これでこたえる ▶</button>` : ""; return; }
  r.innerHTML = state.sel.length===n ? `<button class="btn main" onclick="submitSel()">この${n}つでこたえる ▶</button>` : `<div class="small" style="margin-top:10px">あと${n-state.sel.length}つえらんでね</div>`;
}
function submitSel(){
  if(state.answered) return;
  const {s} = cur(); const step=state.step; const n=selN(s,step); const sel=(state.sel||[]).slice();
  const all=selAll(); if(all ? !sel.length : sel.length!==n) return;
  state.answered=true;
  const list=stepList(s,step); const wrong=sel.filter(i=>!list[i].ok);
  const right=sel.length-wrong.length, ok=!wrong.length&&right===n;
  const ans=sel.map(i=>list[i].t).join("・"), correct=list.filter(x=>x.ok).map(x=>x.t).join("・");
  HUB.log({sec:cur().c.no+" "+cur().c.title, q:SCQ(step), step:step===1?"判断":"理由", ans:ans, ok:ok, correct:correct, kind:all?"選択（すべて）":"選択（"+n+"つ）", mode:state.review?"復習":"本番", note:hintNote(step)});
  const first = !state.tallied[step];
  tally(ok, step, ans, wrong.map(i=>list[i].note).filter(Boolean).join(" "));
  renderTop();
  document.querySelectorAll(".choice").forEach(b=>{ b.disabled=true; const i=+b.dataset.idx; if(sel.includes(i)){ b.classList.remove("picked"); b.classList.add(list[i].ok?(ok?"ok":"picked"):"ng"); } });
  document.querySelectorAll(".mdot").forEach(b=>{ const i=+b.dataset.idx; if(sel.includes(i)){ b.classList.remove("picked"); b.classList.add(list[i].ok?(ok?"ok":"picked"):"ng"); areaFront(b); } });
  if(ok){
    if(step===1 && s.why){ showRes(`<div class="result good"><div class="head">${first?"⭕ 正解！":"⭕ こんどは正解！"}</div><div>…でも、まだ終わりじゃない。つぎの質問が来るぞ！</div></div><button class="btn main" onclick="toWhy()">つぎへ ▶</button>`); return; }
    finishScene(first, first ? "⭕ 見事！" : "⭕ こんどは正解！"); return;
  }
  wrong.forEach(i=>(step===1?state.tried1:state.tried2).push(i));
  showRes(`<div class="result bad">${wrong.map(i=>{const ch=list[i];return `<div class="head"><i class="ngx" role="img" aria-label="まちがい"></i> 「${ch.t}」…${ch.back||ch.then||""}</div>${ch.later?`<div class="later">📜 のちの話：${ch.later}</div>`:""}`}).join("")}
    ${!wrong.length?`<div class="head"><i class="ngx" role="img" aria-label="まちがい"></i> えらんだものは合っているぞ。でも、まだほかにもある！</div>`:right?`<div style="margin-top:8px;font-weight:700">えらんだうち、${right}つは合っているぞ。</div>`:""}</div>
    <button class="btn main" onclick="rewind2()">⏪ こたえなおす</button>`);
}

/* 2段目 */
function pickWhy(idx){
  if(state.answered) return;
  if(selN(cur().s,2)>1) return toggleSel(idx);
  state.answered=true;
  const {s} = cur();
  const ch = s.why.choices[idx];
  HUB.log({sec:cur().c.no+" "+cur().c.title, q:SCQ(2), step:"理由", ans:ch.t, ok:!!ch.ok, correct:(s.why.choices.find(x=>x.ok)||{}).t, kind:"選択", mode:state.review?"復習":"本番", note:hintNote(2)});
  const first = !state.tallied[2];
  tally(!!ch.ok, 2, ch.t, ch.note);
  renderTop();
  if(ch.ok){
    lockChoices(idx,"ok");
    finishScene(first, first ? "⭕ 見事！" : "⭕ こんどは納得してもらえた！");
  }else{
    lockChoices(idx,"ng");
    state.tried2.push(idx);
    showRes(`<div class="result bad"><div class="head"><i class="ngx" role="img" aria-label="まちがい"></i> ${ch.back}</div>${ch.later?`<div class="later">📜 のちの話：${ch.later}</div>`:""}</div>
      <button class="btn main" onclick="rewind()">⏪ こたえなおす</button>`);
  }
}
/* 正解のあと、ほかの答えをえらんでいたら出た説明をタップで見られる（2026-12-18 木野さん） */
/* 正解・失敗のときの言い方。場面の ad に「記事になっ」のように『た』の前まで書くと、相手に合わせて変わる（2026-12-24 木野さん。書かなければ「採用され」） */
function adp(s){ return s.ad||"採用され"; }
function peekOne(ch){
  let h="";
  if(ch.then){ const end=String(ch.end||"").split("｜"); h+=`<div>📜 ${adp(cur().s)}ていたら… ${ch.then}</div><div style="margin-top:6px"><b>💥 失敗！${ch.end?"「"+end[0]+"」":""}</b> ${end[1]||""}</div>`; }
  else if(ch.back) h+=`<div>🤔 ${ch.back}</div>`;
  if(ch.later) h+=`<div class="later">📜 のちの話：${ch.later}</div>`;
  if(ch.note) h+=`<div class="small" style="margin-top:6px">📝 ${ch.note}</div>`;
  return h;
}
function peekHTML(){
  const {s}=cur(); const parts=[[s.choices,s.q]]; if(s.why) parts.push([s.why.choices,s.why.q]);
  const blocks=parts.map(([list,q])=>[list.filter(x=>!x.ok&&peekOne(x)),q]).filter(([l])=>l.length);
  if(!blocks.length) return "";
  return `<details class="peek"><summary>🔎 ほかの答えをえらんでいたら？（タップで説明）</summary>${blocks.map(([l,q])=>(blocks.length>1?`<div class="pkh">${plain(stripName(q||""))}</div>`:"")+l.map(x=>`<details class="pk"><summary>「${x.t}」</summary><div>${peekOne(x)}</div></details>`).join("")).join("")}</details>`;
}
function finishScene(first, head){
  const {c,s} = cur();
  const isLast = state.review ? ri===retryList.length-1 : state.si===c.scenes.length-1;
  const next = state.review ? (isLast?"retryEnd()":"ri++;scene()") : (isLast?"chapterEnd()":"nextScene()");
  const label = state.review ? (isLast?"復習の結果へ":"次へ ▶") : (isLast?"この章のまとめへ":"次の場面へ ▶");
  showRes(`<div class="result good"><div class="head">${head}</div><div class="exp">${s.exp}</div><span class="key">🔑 ${s.key}</span></div>${peekHTML()}
    <button class="btn main" onclick="${next}">${label}</button>`);
}

function nextScene(){ state.si++; scene(); }

function chapterEnd(){
  state.mode="chapEnd";
  const c = CHAPTERS[state.ci];
  const got = state.score - state.chapStart;
  HUB.mark("章クリア",{sec:c.no+" "+c.title, note:"1回目で正解 "+got});
  state.chapScore[state.ci] = got;
  renderTop();
  const hasNext = state.pi < state.plan.length-1;
  const nextIdx = state.ci+1;
  app.innerHTML = `
  <div class="card">
    <div class="chap-band" style="background:${c.color}">
      <div class="no">${c.no} クリア！</div>
      <div class="ttl">${c.title}</div>
    </div>
    <div class="center"><div class="small" style="font-weight:800">この章の正答率</div><div style="font-size:30px;font-weight:900">${Math.round(got/chapQ(c)*100)}%</div><div class="small">1回目で正解 ${got} / ${chapQ(c)}問</div></div>
    <h3>🔑 この章のキーワード</h3>
    <div class="kw">${c.keywords.map(k=>`<span>${k}</span>`).join("")}</div>
    ${hasNext
      ? `<button class="btn main" onclick="nextChapter()">次の章へ ▶</button><button class="btn sub" onclick="finalScreen()">ここまでの結果を見る</button>`
      : `<button class="btn main" onclick="finalScreen()">結果を見る 🏆</button>
         ${nextIdx<CHAPTERS.length && !state.plan.includes(nextIdx) ? `<button class="btn sub" onclick="contChapter(${nextIdx})">続けて${CHAPTERS[nextIdx].no}「${CHAPTERS[nextIdx].title}」へ ▶</button>`:""}`}
  </div>`;
  toTop();
}

/* 1章ずつ続けて遊んだときも、最後の結果は遊んだ章ぜんぶの合計にする（2026-12-22 Museの報告：最終章だけの成績になっていた） */
function contChapter(i){ state.plan.push(i); nextChapter(); }
function nextChapter(){ state.pi++; state.ci = state.plan[state.pi]; chapterIntro(); }

/* 「時代の流れ」の枠は出さない（2026-12-23 木野さん）。くらべる表のあるまとめは残す */
function summaryTable(){
  if(typeof SUMMARY!=="function") return "";
  const d=document.createElement("div"); d.innerHTML=SUMMARY();
  [...d.querySelectorAll(".card")].forEach(x=>{ if(/時代の流れ/.test((x.querySelector("h2")||{}).textContent||"")) x.remove(); });
  return d.innerHTML.trim();
}

/* 復習タブ：1回目でまちがえた相談役の問題も、復習タブから「?review=1」で開いて解き直せる（2026-12-23 木野さん） */
const GID=window.SIM_GAME||(location.pathname.split("/").pop()||"").replace(/\.html?$/,"");
const RVTAB=window.HANBAI?"play.html?review=1":"sougou.html?mode=review";
const RVPAGE=/[?&]review=1/.test(location.search);
/* この相談役の、いま復習タブにある問題。rest＝2回続けてまちがえて1時間ひと休み中 */
function reviewScenes(){
  let w=[]; try{ w=HUBKIT.lists().wrong.filter(x=>x.g===GID); }catch(e){}
  const T=t=>{ const d=document.createElement("div"); d.innerHTML=String(t); return (d.textContent||"").replace(/\s+/g," ").trim().slice(0,400); };
  const K=(a,b,c)=>[T(a),T(b),c||""].join("|"), on={}; let rest=0;
  w.forEach(x=>{ if(x.rest) rest++; else on[K(x.sec,x.q,x.step)]=1; });
  const list=[], live={}; let n=0;
  CHAPTERS.forEach((c,ci)=>c.scenes.forEach((s,si)=>{
    [1,2].forEach(st=>{ if(st===1||s.why) live[K(c.no+" "+c.title,SCQof({s,si},st),st===1?"判断":"理由")]=1; });
    const k=[1,2].filter(st=>(st===1||s.why)&&on[K(c.no+" "+c.title,SCQof({s,si},st),st===1?"判断":"理由")]).length;
    if(k){ n+=k; list.push({ci,si}); } }));
  /* 問題を書きかえて、もう出なくなったものは復習から外す（一覧に「1問」と残って、開いても解けないため。2026-12-24） */
  try{ const gone=w.filter(x=>!live[K(x.sec,x.q,x.step)]); if(gone.length&&HUBKIT.retire){ HUBKIT.retire(gone.map(x=>x.key)); rest-=gone.filter(x=>x.rest).length; } }catch(e){}
  return {list,n,rest};
}
function startReviewTab(){
  const r=reviewScenes();
  state={mode:"chap",review:true,tried:[],plan:[0],pi:0,ci:0,si:0,score:0,total:0,missed:[],answered:false,chapScore:{}};
  retryList=r.list; ri=0; rScore=0;
  if(r.list.length) return scene();
  topEl.innerHTML='<span class="pill">🔁 復習</span>'; pbar.style.display="none";
  app.innerHTML=`<div class="card center"><div class="big-emoji">🎉</div><p style="font-weight:700">${r.rest?`${r.rest}問は、2回続けてまちがえたのでひと休み中。1時間たつと、また解けるよ。`:"この相談役で、復習する問題はないよ。"}</p><a class="btn main" href="${RVTAB}" style="text-decoration:none">復習タブにもどる</a></div>`;
}
/* 結果の画面：まちがえた問題の解説。同じ場面の2問は、解説を1回だけ出す */
function missHTML(){
  const g=[]; state.missed.forEach(m=>{ const x=g.find(y=>y.ci===m.ci&&y.si===m.si); if(x) x.ms.push(m); else g.push({ci:m.ci,si:m.si,ms:[m]}); });
  return g.map(x=>{ const c=CHAPTERS[x.ci], s=c.scenes[x.si];
    return `<div class="miss"><div class="t">${c.no} ${c.title}・${s.year}</div>${x.ms.map(m=>{
      const ok=m.step===1&&s.match1?okMatch(s):stepList(s,m.step).filter(y=>y.ok).map(y=>y.t).join("・");
      return `<div style="margin-top:6px"><div style="font-weight:700">${m.step===1?s.text+"<br>→ "+s.q:stripName(s.why.q)}</div><div class="small">あなたの答え：${esc(plain(m.wrong))}</div><div class="ans">正解：${ok}</div>${m.note?`<div class="small" style="color:#5a3a33">${m.note}</div>`:""}</div>`; }).join("")}
      <div style="margin-top:8px;padding:10px 12px;border-radius:12px;background:var(--green-l);font-weight:500"><b>📖 解説</b><br>${s.exp}</div><span class="key">🔑 ${s.key}</span></div>`; }).join("");
}

function finalScreen(){
  state.mode="final";
  renderTop();
  const pct = state.total ? Math.round(state.score/state.total*100) : 0;
  const r = RANKS.find(x=>pct>=x.min);
  const played = Object.keys(state.chapScore).map(Number);
  const rv = reviewScenes();
  app.innerHTML = `
  <div class="card center">
    <div class="big-emoji">${r.face}</div>
    <div class="small" style="font-weight:700">あなたの相談役ランク</div>
    <div class="rank">${r.name}</div>
    <div class="scorebig">${state.score}<span style="font-size:24px"> / ${state.total}</span></div>
    <div class="small">1回目で正解した数／答えた問題の数${played.length&&played.length<CHAPTERS.length?`（遊んだ${played.length}つの章の合計。全部で${CHAPTERS.length}章）`:""}</div>
    <p style="font-weight:700">${r.msg}</p>
    <div class="chap-list" style="text-align:left">
      ${played.map(i=>{const c=CHAPTERS[i];const g=state.chapScore[i];return `<div><i style="background:${c.color}"></i>${c.title}<span style="margin-left:auto;font-weight:800">${Math.round(g/chapQ(c)*100)}%</span></div>`}).join("")}
    </div>
  </div>
  ${state.missed.length?`
  <div class="card" style="margin-top:18px">
    <h2>📖 まちがえた${state.missed.length}問の解説</h2>
    ${missHTML()}
  </div>
  <div class="card center" style="margin-top:18px">
    <h2>🔁 復習タブで解き直そう</h2>
    <p>まちがえた${state.missed.length}問は「復習」に入ったよ。1回目で正解できたら、コインがもらえて、復習から消えるよ。</p>
    <a class="btn main" href="${RVTAB}" style="text-decoration:none">復習タブをひらく ▶</a>
  </div>`:state.total?`<div class="card center" style="margin-top:18px"><h2>🎉 パーフェクト！</h2>${rv.n?`<p>前にまちがえた問題が、復習タブに${rv.n}問残っているよ。</p><a class="btn main" href="${RVTAB}" style="text-decoration:none">復習タブをひらく ▶</a>`:`<p>選択肢の順番は毎回変わるので、もう一度やっても力だめしになるよ。</p>`}</div>`:""}
  ${summaryTable()}
  <button class="btn ${state.missed.length||rv.n?"sub":"main"}" onclick="titleScreen()">タイトルにもどる</button>`;
  toTop();
}

/* 復習（復習タブから開いたとき） */
let retryList = [], ri = 0, rScore = 0;
function retryEnd(){
  topEl.innerHTML = `<span class="pill">🔁 復習モード</span>`; pfill.style.width="100%";
  app.innerHTML = `
  <div class="card center">
    <div class="big-emoji">${rScore===RQ()?"🎉":"💪"}</div>
    <h2>復習 1回目で正解 ${rScore} / ${RQ()}問</h2>
    <p style="font-weight:700">${rScore===RQ()?"苦手を全部つぶせた！":"あと少し。もう一度チャレンジしてみよう。"}</p>
    <a class="btn main" href="${RVTAB}" style="text-decoration:none">復習タブにもどる</a>
  </div>`;
}

titleScreen();
/* 再読み込みしても、とちゅうの場面からつづける（2026-12-20 Museの報告）。場面を出すたびにこのタブの sessionStorage へ。タイトル・章のまとめで消す */
const SNAPK="hub-snap:"+(location.pathname.split("/").pop()||"")+location.search.replace(/[?&]v=[^&]*/,"");
function snapClear(){ try{ sessionStorage.removeItem(SNAPK); }catch(e){} }
/* 場面の中身が変わったあとに古い続きは開かない（番号がずれて進めなくなるため。2026-12-21） */
function snapSig(ci){ const t=JSON.stringify(CHAPTERS[ci]||null); let h=0; for(let i=0;i<t.length;i++) h=(h*31+t.charCodeAt(i))|0; return h+":"+t.length; }
(function(){
  const f0=scene; scene=function(){ const r=f0.apply(this,arguments); try{ sessionStorage.setItem(SNAPK, JSON.stringify({t:Date.now(),state,rl:retryList,ri,rs:rScore,sig:snapSig(state.ci)})); }catch(e){} return r; };
  ["titleScreen","chapterEnd","retryEnd"].forEach(n=>{ const f=window[n]; window[n]=function(){ snapClear(); return f.apply(this,arguments); }; });
})();
(function(){
  let d=null; try{ d=JSON.parse(sessionStorage.getItem(SNAPK)||"null"); }catch(e){}
  if(d&&d.state&&Date.now()-d.t<6*3600e3&&CHAPTERS[d.state.ci]&&d.sig===snapSig(d.state.ci)){
    state=d.state; retryList=d.rl||[]; ri=d.ri||0; rScore=d.rs||0;
    try{ scene(); const top=app.querySelector(".card"); if(top){ const n=document.createElement("div"); n.className="small"; n.style.cssText="margin:0 0 8px;padding:6px 10px;border-radius:10px;background:#fff3d6;font-weight:700";
      n.innerHTML='⏯ 前のつづきから再開したよ <button class="btn sub" style="display:inline-block;width:auto;margin:0 0 0 6px;padding:4px 10px;font-size:13px" onclick="titleScreen()">タイトルにもどる</button>'; top.insertBefore(n,top.firstChild); } return; }
    catch(e){ snapClear(); titleScreen(); }
  }
  if(RVPAGE){ const h=document.getElementById("hub-back"); if(h){ h.href=RVTAB; h.textContent="← 復習にもどる"; } return startReviewTab(); }
  if(window.CATS) CATS.auto(CHAPTERS.map(c=>c.title), startGame);
})();
