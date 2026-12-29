/* ホームのカラム（2026-12-23 木野さん「Finderのカラムみたいに」「販売版もこれがいい」。もとはゲーム館の index.html の colPaint）
   左：時代。1つえらぶ → 右にその時代の一覧。もう1つえらぶ → ランダム／苦手だけ → 問題の数（play.html?mix=）。
   えらんだ時代をもう一度おす（✕）と外れる。一覧の中身は lists.js（ステージ名と数だけ。tools/port_nagare.py が作る）。
   遊べる・🔒・もうすぐ公開 は、index.html の INFO（GAS の me の返事）で決める。画面の表示だけで、問題をわたすかどうかは GAS が決める */
window.COLS = (function () {
  var css = `
#cols{--sub:#6f6151;--ai:#1d3557;--kin:#d9a521;--card:#fffdf7;display:grid;grid-template-columns:216px minmax(0,1fr);align-items:start;border:2px solid var(--line);border-radius:18px;background:linear-gradient(var(--line),var(--line)) 215px 0/2px 100% no-repeat,var(--card);scroll-margin-top:8px}
#cols.has3{grid-template-columns:216px minmax(0,1fr) 264px;background:linear-gradient(var(--line),var(--line)) 215px 0/2px 100% no-repeat,linear-gradient(var(--line),var(--line)) right 263px top 0/2px 100% no-repeat,var(--card)}
@media(min-width:761px){#cols.has3:not(.one){grid-template-columns:216px 272px minmax(0,220px);background:linear-gradient(var(--line),var(--line)) 215px 0/2px 100% no-repeat,linear-gradient(var(--line),var(--line)) 487px 0/2px 100% no-repeat,linear-gradient(var(--line),var(--line)) 707px 0/2px 100% no-repeat,var(--card)}
#cols.has3:not(.one) .c2g{grid-template-columns:1fr}}
#cols>div{padding:12px;min-width:0}
#cols .c1,#cols .c3{position:sticky;top:0;max-height:calc(100vh - var(--barh,96px));overflow-y:auto}
#cols .c2{min-height:560px}
#cols .hd{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px}#cols .hd .cre{width:auto;margin:0;padding:4px 14px}
#cols h3{font:800 24px/1.3 'Shippori Mincho B1',serif;margin:4px 0 2px}
#cols h4{font:900 15px/1.3 'Zen Maru Gothic',sans-serif;margin:18px 0 8px}
#cols h3+h4,#cols h4:first-child{margin-top:6px}
#cols p{margin:6px 0;font-size:14px;color:var(--sub);font-weight:700}
#cols button,#cols a,#cols .crow{font:800 16px/1.35 'Zen Maru Gothic',sans-serif;color:var(--ink);text-decoration:none;text-align:left;touch-action:manipulation}
#cols button,#cols a{cursor:pointer}
#cols :is(button,a):focus-visible{outline:3px solid var(--kin);outline-offset:1px}
.ce{display:flex;align-items:center;gap:6px;width:100%;min-height:42px;padding:5px 10px;border:0;border-radius:10px;background:transparent}.ce+.ce{margin-top:2px}
.ce>span{flex:1}.ce small{display:block;font-weight:500;font-size:11px;color:var(--sub)}.ce i{font-style:normal;font-size:13px;flex:none}.ce::after{content:"›";color:var(--sub);font-size:18px}
.ce:hover{background:rgba(29,53,87,.1)}
#cols .ce.on{background:#1d3557;color:#fff}.ce.on small{color:#cfe0f3}
#cols .ce.on::after{content:"✕";display:grid;place-items:center;flex:none;width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.22);color:#fff;font:900 12px/1 sans-serif}
.cre{width:100%;min-height:40px;margin-top:8px;border:2px solid var(--line);border-radius:10px;background:transparent;padding:4px 10px}
#cols .cre{text-align:center;font-size:14px}#cols .cre:disabled{opacity:.4;cursor:default}
.crow{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;margin-top:8px;padding:9px 12px;border:2px solid var(--line);border-radius:14px;background:var(--card);box-shadow:0 2px 0 var(--line)}
.crow:not(.off):hover{border-color:var(--ai)}
.crow .ic{flex:none;width:30px;font-size:23px;line-height:1.2;text-align:center}.crow .ic img{width:28px;height:28px;display:block}
.crow .m{flex:1;min-width:0}.crow small{display:block;font-size:13px;font-weight:700;color:var(--sub)}
.crow .g{display:inline-block;margin:4px 4px 0 0;padding:1px 8px;border-radius:99px;background:#1d3557;color:#fff;font-size:11px;white-space:nowrap}
.crow .e{flex:none;text-align:right;font-size:12px;color:var(--sub)}
.crow.off{border-style:dashed;box-shadow:none;background:transparent}.crow.off .ic,.crow.off .g{opacity:.5}#cols .crow.off .m{color:var(--sub)}
.crow.sel{background:#1d3557;border-color:#1d3557}#cols .crow.sel{color:#fff}.crow.sel small,.crow.sel .ar{color:#cfe0f3}
.crow .ar{font-size:18px;color:var(--sub)}
.c2g{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}.c2g .crow{margin:0;flex-wrap:wrap}.c2g .crow .m{flex:1 1 55%}.c2g .crow .e.w{flex-basis:100%;margin-left:40px;text-align:left}.c2g .crow .e.w br{display:none}
#cols .big{justify-content:center;font-size:20px;min-height:64px;background:var(--kin);border-color:var(--kin);color:#2a2118}
#cols .cnote{display:block;width:100%;margin:8px 0 4px;padding:10px 12px;border:2px solid #f0d58a;border-radius:14px;background:#fff8e1}#cols .cnote small{display:block;font-size:13px;font-weight:700;color:var(--sub)}
#cols .cback{display:none}
.crow .st{letter-spacing:1px;color:#b57f00;font-weight:900;white-space:nowrap;margin-right:8px}.crow .st i{font-style:normal;color:#b9ad97}.crow .st .hf{position:relative;display:inline-block}.crow .st .hf b{position:absolute;left:0;top:0;width:.5em;overflow:hidden;color:#b57f00;font-weight:inherit}
@media(max-width:760px){
 #cols,#cols.has3{grid-template-columns:98px minmax(0,1fr);margin:0 -8px;grid-template-rows:auto 1fr;background:linear-gradient(var(--line),var(--line)) 98px 0/2px 100% no-repeat,var(--card)}
 #cols>div{padding:8px}#cols .c1{padding:6px 4px;grid-row:1/3;-ms-overflow-style:none;scrollbar-width:none}
 #cols .c3{grid-column:2;position:static;max-height:none;overflow:visible}
 #cols.one.has3 .c2{display:none}#cols.one .cback{display:block}
 #cols .c2{min-height:0}#cols:not(.one).has3 .c3{padding-top:0}
 #cols .nums{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#cols .nums .crow{margin:0;padding:8px 0}
 .ce{padding:5px 6px;min-height:44px}#cols .ce{font-size:14px}.ce small,.ce::after{display:none}
 #cols .ce.on{gap:2px;padding-right:4px}#cols .ce.on i{display:none}
}`;
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var COL = { eras: [], sub: "" }, W = null, failed = false;
  try { var v0 = JSON.parse(sessionStorage.getItem("hanbai-cols") || "null"); if (v0 && Array.isArray(v0.eras)) COL = v0; } catch (e) { }
  function L(id) { return (window.LISTS || {})[id]; }
  function name(id) { return (ERAS.find(function (e) { return e[0] === id; }) || [])[1] || ""; }
  function guest() { return !INFO && HANBAI.ready() && !HANBAI.loggedIn(); }
  function free() { return INFO && INFO.free || ["sim-tenka"]; }
  function has(k, x) { return !!(INFO && (INFO[k] || []).indexOf(x) >= 0); }
  /* ドリルの状態：open 遊べる / login ログインすれば遊べる / lock 🔒 / soon もうすぐ公開 / load 読みこみ中 */
  function drill(id) {
    if (guest()) return SHOP.open() ? "login" : "soon";
    if (!INFO) return HANBAI.ready() ? "load" : "soon";
    return !has("published", id) ? "soon" : has("owned", id) ? "open" : "lock";
  }
  /* 相談役・ゲームの状態 */
  function item(x) {
    var f = free().indexOf(x.id) >= 0;
    if (guest()) return SHOP.open() || f ? "login" : "soon";
    if (!INFO) return HANBAI.ready() ? "load" : "soon";
    return !has("sims", x.id) ? "soon" : f || x.era.some(function (e) { return has("owned", e); }) ? "open" : "lock";
  }
  function of(list, id) { return (list || []).filter(function (x) { return x.era.indexOf(id) >= 0; }); }
  function badge(id) {
    var d = drill(id); if (d === "open" || d === "login" || d === "load") return "";
    return of(window.SIMS, id).some(function (x) { return free().indexOf(x.id) >= 0 && item(x) !== "soon"; }) ? "🆓" : "🔒";
  }
  function open(id) { return drill(id) === "open"; }

  /* 1行。遊べないものは、押せない形（申し込みが始まっていれば、案内へのリンク） */
  function row(state, href, ic, t, sm, tags, e, id) {
    var m = '<span class="ic">' + ic + '</span><span class="m">' + (sm ? "<small>" + esc(sm) + "</small>" : "") + esc(t) + (tags && tags.length ? "<br>" + tags.map(function (x) { return '<span class="g">' + esc(x) + "</span>"; }).join("") : "") + "</span>";
    if (state === "open") return '<a class="crow" href="' + esc(href) + '">' + m + (e ? '<span class="e">' + e + "</span>" : "") + "</a>";
    if (state === "login") return '<button type="button" class="crow" data-login>' + m + '<span class="e w">ログイン<br>して遊ぶ</span></button>';
    if (state === "lock" && SHOP.open()) return '<a class="crow off" href="#plan' + (SHOP.one(id) ? "-" + id : "") + '">' + m + '<span class="e">🔒</span></a>';
    return '<div class="crow off">' + m + '<span class="e' + (state === "soon" ? " w" : "") + '">' + (state === "soon" ? "もうすぐ<br>公開" : state === "load" ? "" : "🔒") + "</span></div>";
  }
  /* 名前の下に説明が入る形（「苦手だけ」と同じ） */
  function tile(state, href, ic, t, sm, id) { return row(state, href, ic, t, "", null, "", id).replace(esc(t) + "</span>", esc(t) + "<small>" + esc(sm) + "</small></span>"); }
  function plan(id) {
    if (!SHOP.open()) return "<p>🔒の時代は、いまのログインでは遊べません。</p>";
    var one = id && SHOP.one(id);
    return '<a class="cnote" href="#plan' + (one ? "-" + id : "") + '">🔓 この時代を遊ぶには<small>おうちの人へ：申し込みのご案内。' + (one ? esc(name(id)) + "だけなら" + one[2].price + "円。全時代のセットもあります" : "全時代の問題・相談役・ゲームが使えます") + "</small></a>";
  }
  function login(only) { return '<button type="button" class="cnote" data-login>🔑 ログインすると、' + (only ? "無料の相談役が" : "") + '遊べます<small>Googleのアカウントでログイン</small></button>'; }
  function counts(k, eras) {
    return '<button type="button" class="cre cback" data-back>‹ もどる</button><h4>' + (k === "mix" ? "🎲 ランダム" : "💪 苦手だけ") + '：何問やる？</h4><div class="nums">' + [5, 10, 15].map(function (q) { return '<a class="crow big" href="play.html?mix=' + k + "&amp;era=" + eras.join(",") + "&amp;n=" + q + '">' + q + "問</a>"; }).join("") +
      "</div><p>" + (k === "mix" ? eras.length > 1 ? "えらんだ時代から、かたよりなく出すよ。" : "この時代の問題をまぜて出すよ。" : "正答率の低い問題をえらんで、年代順に出すよ。足りない分は、ほかの問題をランダムで出すよ。") + "</p>";
  }
  function kinds() {
    return [["mix", "🎲", "ランダム", "いろいろな問題をまぜて"], ["nigate", "💪", "苦手だけ", "正答率の低い問題を"]].map(function (k) {
      return '<button type="button" class="crow ' + (COL.sub === k[0] ? "sel" : "") + '" data-sub="' + k[0] + '"><span class="ic">' + k[1] + '</span><span class="m">' + k[2] + "<small>" + k[3] + '</small></span><span class="ar">›</span></button>'; }).join("");
  }

  function paint() {
    var box = document.getElementById("eras"); if (!box) return;
    if (!W) {
      box.innerHTML = '<div id="cols"><div class="c1"></div><div class="c2" aria-live="polite"></div><div class="c3"></div></div>'; W = box.firstChild; W.addEventListener("click", click);
      W.querySelector(".c1").innerHTML = ERAS.map(function (e) { return '<button type="button" class="ce" data-e="' + e[0] + '"><span>' + esc(e[1]) + "<small>" + esc((L(e[0]) || {}).yr || "") + "</small></span><i></i></button>"; }).join("") + '<button type="button" class="cre" data-all></button>';
    }
    var bar = document.querySelector(".nv-bar"); if (bar) W.style.setProperty("--barh", bar.offsetHeight + "px");
    var c1 = W.querySelector(".c1"), c2 = W.querySelector(".c2"), c3 = W.querySelector(".c3");
    COL.eras = COL.eras.filter(name); var n = COL.eras.length, can = ERAS.map(function (e) { return e[0]; }).filter(open), part = can.length && can.length < ERAS.length;
    try { sessionStorage.setItem("hanbai-cols", JSON.stringify(COL)); } catch (e) { }
    c1.querySelectorAll("[data-e]").forEach(function (b) { var on = COL.eras.indexOf(b.dataset.e) >= 0; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.title = on ? "もう一度おすと外れるよ" : ""; b.querySelector("i").textContent = badge(b.dataset.e); });
    var ab = c1.querySelector("[data-all]"), goal = can.length ? can : ERAS.map(function (e) { return e[0]; });
    ab.textContent = part ? "遊べる全時代" : "全部の時代"; ab.disabled = n === goal.length && goal.every(function (e) { return COL.eras.indexOf(e) >= 0; });
    W.classList.toggle("one", n === 1);
    function show3(h) { c3.innerHTML = h || ""; c3.style.display = h ? "" : "none"; W.classList.toggle("has3", !!h); }
    if (failed) { c2.innerHTML = '<p>読みこめませんでした。電波のよいところで、もう一度開いてください。</p><a class="crow" href=""><span class="m">もう一度開く</span></a>'; return show3(""); }
    if (!n) { c2.innerHTML = "<p>👈 時代をおしてね。<br>2つ以上おすと、まぜて出題できるよ。</p>"; return show3(""); }
    if (n > 1) return multi(c2, show3);
    var id = COL.eras[0], X = L(id) || { name: name(id), flow: [], how: [], field: [] }, d = drill(id), best = {};
    try { best = JSON.parse(localStorage.getItem(HANBAI.bestKey("hanbai-drill-" + id + "-nagare")) || "{}") || {}; } catch (e) { }
    function link(s) { return "play.html?era=" + id + "&stage=" + encodeURIComponent(s); }
    /* ベストは名前で入っている。前の記録は番号（nagare.js） */
    function bs(n, o) { var v = best[n] != null ? best[n] : best[o]; return v != null ? "ベスト " + v + "%" : ""; }
    /* 15問以上の解き方・分野は、10問くらいずつに分けたステージ（parts）でえらぶ（2026-12-25 木野さん） */
    function pick3(h, sm) { return '<button type="button" class="crow ' + (COL.sub === h.id ? "sel" : "") + '" data-sub="' + h.id + '"><span class="ic">' + h.icon + '</span><span class="m">' + esc(h.name) + "<small>" + sm + '</small></span><span class="ar">›</span></button>'; }
    function cell(h) { if (h.parts) return d === "open" ? pick3(h, h.parts.length + "ステージ") : tile(d, link(h.parts[0].stage), h.icon, h.name, h.parts.length + "ステージ", id); return tile(d, link(h.stage), h.icon, h.name, h.n + "問", id); }
    /* 解き方の1行ずつ：[状態, 行き先, 絵文字, 名前, 小さい字]。ドリルの問題（stage）と、ゲームのステージ（links）。
       まだ公開していないゲームは、ほかに遊べるものがある解き方では出さない */
    function howRows(h) {
      var a = h.parts ? h.parts.map(function (p) { return [d, link(p.stage), h.icon, p.label, p.n + "問", bs(p.stage)]; }) : h.stage ? [[d, link(h.stage), h.icon, h.own, h.n + "問"]] : [];
      (h.links || []).forEach(function (l) { var x = (window.APPS || []).filter(function (g) { return g.id === l[0]; })[0]; if (x) a.push([item(x), "app.html?id=" + l[0] + "&stage=" + encodeURIComponent(l[1]), l[2], l[1], l[3]]); });
      var on = a.filter(function (r) { return r[0] !== "soon"; }); return on.length ? on : a;
    }
    /* むずかしさの★（2026-12-29 木野さん。半分もある）。話の流れは lists.js の s（ゲーム館の cats.js の HOSHI で決める）、解き方は byStar。相談役には付けない。
       解き方は★の少ない順にならべ、🔥難問（★4）を最後に入れる（話の流れには出さない） */
    function stars(n) { if (!n) return ""; var f = Math.floor(n), h = n > f; return '<span class="st" role="img" aria-label="むずかしさ ' + f + (h ? "つ半" : "") + '（4つのうち）">' + "★".repeat(f) + (h ? '<i class="hf">☆<b>★</b></i>' : "") + "<i>" + "☆".repeat(4 - Math.ceil(n)) + "</i></span>"; }
    function star(html, n) { return html && html.replace("<small>", "<small>" + stars(n)); }
    function isH(s) { return /^🔥/.test(s.name); }
    function byStar() {
      return X.how.map(function (h) { return [h.id === "pick" ? 1 : h.id === "type" ? 3 : 2, h]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return star(how(x[1]), x[0]); }).join("") +
        X.flow.filter(isH).map(function (s) { var b = d === "open" && bs(s.name, s.o); return star(tile(d, link(s.name), s.icon, s.label, s.n + "問", id), 4).replace("</a>", b ? '<span class="e">' + b + "</span></a>" : "</a>"); }).join("");
    }
    function how(h) {
      var a = howRows(h); if (!a.length) return "";
      var own = h.stage && a[0][3] === h.own ? 1 : 0, k = a.length - own, sm = (own ? h.n + "問" : "") + (own && k ? " ＋ " : "") + (k ? k + "ステージ" : "");
      if (a.length > 1 && a.some(function (r) { return r[0] === "open"; })) return pick3(h, sm);
      return tile(a[0][0], a[0][1], h.icon, h.name, sm, id);
    }
    var sims = of(window.SIMS, id);
    /* 相談役も「解き方で選ぶ」の中に、作品ごとのタイルで入れる（2026-12-24 木野さん） */
    function free1(x) { return free().indexOf(x.id) >= 0; }
    function sim(x) { return tile(item(x), "sim.html?id=" + x.id, '<img src="img/soudanyaku.svg" alt="">', x.t.replace(/ ?～.*$/, ""), "歴史の人物の相談にのって、助言しよう", id); }
    /* ドリルが遊べないときは、無料で遊べる相談役を先に出す */
    var early = d !== "open" && sims.some(function (x) { return free1(x) && item(x) !== "soon"; });
    var H = {
      top: "<h3>" + esc(X.name) + "</h3>" + (d === "login" || guest() && sims.some(function (x) { return item(x) === "login"; }) ? login(d !== "login") : d === "lock" ? plan(id) : d === "load" ? "<p>読みこんでいます…</p>" : ""),
      flow: "<h4>📚 話の流れで選ぶ</h4>" + X.flow.filter(function (s) { return !isH(s); }).map(function (s) { return row(d, link(s.name), s.icon, s.label, s.n + "問", s.tags, bs(s.name, s.o), id).replace("</small>", "　" + stars(s.s) + "</small>"); }).join(""),
      mix: d === "open" ? '<h4>🔀 この時代をまぜて出題</h4><div class="c2g">' + kinds() + "</div>" : "",
      how: '<h4>✏️ 解き方で選ぶ</h4><div class="c2g">' + (early ? sims.filter(function (x) { return !free1(x); }) : sims).map(sim).join("") + byStar() + '</div><h4>🏷 分野で選ぶ</h4><div class="c2g">' + X.field.map(cell).join("") + "</div>"
    };
    c2.innerHTML = H.top + (early ? '<h4>🆓 無料で遊べる</h4><div class="c2g">' + sims.filter(free1).map(sim).join("") + "</div>" : "") + H.flow + H.mix + H.how;
    var G = X.how.concat(X.field).filter(function (h) { return h.id === COL.sub; })[0], R = G ? howRows(G) : [];
    show3(d === "open" && (COL.sub === "mix" || COL.sub === "nigate") ? counts(COL.sub, [id]) : R.length > 1 && R.some(function (r) { return r[0] === "open"; }) ?
      '<button type="button" class="cre cback" data-back>‹ もどる</button><h4>' + G.icon + " " + esc(G.name) + "</h4>" + R.map(function (r) { return row(r[0], r[1], r[2], r[3], r[4], null, r[5] || "", id); }).join("") : "");
  }
  /* 2つ以上えらんだとき。まぜられるのは、遊べる時代だけ */
  function multi(c2, show3) {
    var sel = ERAS.map(function (e) { return e[0]; }).filter(function (e) { return COL.eras.indexOf(e) >= 0; }), ok = sel.filter(open), ng = sel.filter(function (e) { return !open(e); });
    if (COL.sub !== "mix" && COL.sub !== "nigate") COL.sub = "mix";
    var only = sel.length <= 3 ? '<h4>1つの時代だけにする</h4><div class="c2g">' + COL.eras.slice().reverse().map(function (id) { return '<button type="button" class="crow" data-only="' + id + '"><span class="m">' + esc(name(id)) + 'だけ</span><span class="ar">›</span></button>'; }).join("") + "</div>" : "";
    var load = drill(sel[0]) === "load";
    c2.innerHTML = '<div class="hd"><h3>' + (sel.length === ERAS.length ? "全部の時代" : sel.length + "つの時代") + 'をまぜる</h3><button type="button" class="cre" data-clear>✕ 選びなおす</button></div>' + (sel.length === ERAS.length ? "" : "<p>" + sel.map(function (e) { return esc(name(e)); }).join("・") + "</p>") +
      (load ? "<p>読みこんでいます…</p>" : ok.length ? (ng.length ? "<p>🔒 " + ng.map(function (e) { return esc(name(e)); }).join("・") + "は、まだ遊べないので入らないよ。</p>" : "") + kinds()
        : guest() && SHOP.open() ? login() : ng.every(function (e) { return drill(e) === "soon"; }) ? "<p>えらんだ時代の問題は、もうすぐ公開です。</p>" : plan("")) + only;
    show3(ok.length ? counts(COL.sub, ok) : "");
  }
  function top() { return W.getBoundingClientRect().top; }
  function click(ev) {
    var b = ev.target.closest("button"); if (!b || b.disabled) return; var d = b.dataset, was = COL.eras.length;
    if ("login" in d) { document.getElementById("loginbox").scrollIntoView({ block: "center" }); return; }
    if (d.e) { COL.eras = COL.eras.indexOf(d.e) >= 0 ? COL.eras.filter(function (x) { return x !== d.e; }) : COL.eras.concat(d.e); COL.sub = COL.eras.length > 1 && COL.sub === "nigate" ? "nigate" : ""; }
    else if ("all" in d) { var a = ERAS.map(function (e) { return e[0]; }), can = a.filter(open); COL = { eras: can.length ? can : a, sub: "" }; }
    else if ("clear" in d) COL = { eras: [], sub: "" };
    else if (d.only) COL = { eras: [d.only], sub: "" };
    else if ("back" in d) COL.sub = "";
    else if (d.sub) COL.sub = COL.eras.length === 1 && COL.sub === d.sub ? "" : d.sub;
    else return;
    paint();
    if (!was && COL.eras.length && top() > innerHeight * .25) W.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" });
    if ((d.e || d.only || d.sub && innerWidth <= 760) && top() < 0) W.scrollIntoView({ block: "start" });
  }
  return {
    paint: function () { failed = false; paint(); },
    fail: function () { failed = true; paint(); },
    /* #era-<時代> から来たとき：その時代をえらんだ形にする */
    pick: function (id) { if (name(id)) COL = { eras: [id], sub: "" }; paint(); W.scrollIntoView({ block: "start" }); }
  };
})();
