/* tools/port_rewards.py が作る（もとはゲーム館の buddy.js）。直接直さない */
/* ===== 歴史ゲーム館：相棒（育成と相棒カード） =====
   - 保存はこの端末の localStorage（プレイヤーごと）
   - 経験値は「1回目で正解」で +1 だけ。同じ問題は1日1回まで（v2：前のしくみの10分の1にそろえた）
   - ペア合わせ（組み合わせ問題）は完答のときだけ。組の全部のペアを1回もまちがえずに合わせたら、
     ペアごとに +1（同じペアは1日1回まで）。ページの mR が組の終わりに BUDDY.pairDone(左の言葉の配列, ノーミスか) を呼ぶ（2026-12-14 木野さん）
   - ゲーム画面の相棒は好きな場所に動かせる（2026-12-22 木野さん）。指は少し長おししてから、マウスはそのままつかむ。
     相棒は pointer-events:none のままで、位置を見て window でつかむ。だから軽くタップすれば下の選択肢がおせる。
     場所は端末ごとに hanbai-bdpos（クラウドには送らない）。ホームの相棒コーナーの「もとの場所にもどす」で消す
   - 出世の知らせは問題のとちゅうでは出さず、ステージや章が終わったとき・ホームを開いたときに出す */
window.BUDDY = (function () {
  var ANIMALS = [["hamster", "ハムスター"], ["mouse", "ねずみ"], ["rabbit", "うさぎ"], ["cat", "ねこ"],
    ["penguin", "ペンギン"], ["polarbear", "シロクマ"], ["blackcat", "くろねこ"], ["chick", "ひよこ"],
    ["momonga", "フクロモモンガ"]];
  var GEN2 = { penguin: 1, polarbear: 1, blackcat: 1, chick: 1 };
  var RANKS = ["寺子屋の子", "見習い役人", "若年寄", "老中", "大老"];
  /* 大老までは倍々。大老がさいこうの位（その先は絵がないので置かない。2026-12-18 木野さん） */
  var TH = [0, 10, 30, 70, 150];
  var MAX = RANKS.length - 1;
  /* 絵があるのは5段階目（大老）まで。6段階目からは絵ができるまで大老の絵＋かんむりの印で仮表示 */
  var IMGMAX = 4;
  var BASE = (document.currentScript && document.currentScript.src || "").replace(/buddy\.js.*$/, "");
  var hubEl = null;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function player() { try { return (JSON.parse(localStorage.getItem("hanbai-user") || "null") || {}).email || ""; } catch (e) { return ""; } }
  function key() { return "hanbai-buddy:" + player(); }
  function load() { try { return JSON.parse(localStorage.getItem(key()) || "null"); } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(key(), JSON.stringify(s)); } catch (e) { } }
  var OLD_TH = [0, 100, 300, 600, 1000];
  function lvOld(xp) { var l = 0; for (var i = 0; i < OLD_TH.length; i++) if (xp >= OLD_TH[i]) l = i; return l; }
  /* 位は経験値だけで決まる（今のしきい値 TH） */
  function plv(p) { delete p.lv; return lvOf(p.xp); }
  function lvOf(xp) { var l = 0; for (var i = 0; i < TH.length; i++) if (xp >= TH[i]) l = i; return l; }
  function img(a, l) { return BASE + "img/buddy/" + a + "_" + (Math.min(l, IMGMAX) + 1) + ".webp"; }
  function anim(a, l, k) { return BASE + "img/buddy/anim/" + a + "_" + (Math.min(l, IMGMAX) + 1) + "_" + k + ".webp"; }
  function tmp(l) { return l > IMGMAX ? '<span class="bd-tmp" title="絵はじゅんび中">👑</span>' : ""; }
  var CLIPS = { pos1: 1600, pos2: 1330, pos3: 1420, neg1: 2580, neg2: 1080 };
  var CLIPS2 = { pos1: 2000, pos2: 1670, pos3: 2330, neg1: 1750, neg2: 1750 };
  /* 動物ごとの再生時間（動画が別のもの） */
  var CLIPSBY = {
    chick: { pos1: 1500, pos2: 1830, pos3: 1750, neg1: 2000, neg2: 1670 },
    momonga: { pos1: 2170, pos2: 2170, pos3: 2170, neg1: 1830, neg2: 1670 }
  };
  var preloaded = {};
  function preload(a, l) {
    var k = a + l; if (preloaded[k]) return; preloaded[k] = 1;
    ["base", "pos1", "pos2", "pos3", "neg1", "neg2"].forEach(function (c) { var i = new Image(); i.src = anim(a, l, c); });
  }
  function aname(a) { for (var i = 0; i < ANIMALS.length; i++) if (ANIMALS[i][0] === a) return ANIMALS[i][1]; return ""; }
  /* 管理人モード（admin.js）：経験値の「1日1回」「1回目だけ」なし */
  function ADM() { return !!(window.ADMIN && ADMIN.on); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function pet(s) {
    if (s && s.pets && !s.v2) { Object.keys(s.pets).forEach(function (k) { var p = s.pets[k]; p.xp = Math.round((p.xp || 0) / 10); }); s.v2 = 1; delete s.missed; save(s); }
    return s && s.cur ? s.pets[s.cur] : null;
  }

  /* ---------- 見た目（CSS） ---------- */
  var css = "" +
    ".bd-float{position:fixed;right:8px;bottom:78px;width:200px;z-index:9000;pointer-events:none;text-align:center;font-family:'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif}" +
    ".bd-float img{width:100%;height:auto;transform-origin:50% 100%;animation:bd-idle 2.4s ease-in-out infinite}" +
    ".bd-float .bd-tag{display:inline-block;margin-top:-4px;background:#1d3557;color:#fff;font-size:12px;font-weight:700;border-radius:99px;padding:2px 10px;white-space:nowrap}" +
    ".bd-float .bd-mini{height:6px;border-radius:9px;background:#fff;border:1px solid #e6d9bf;margin:4px 8px 0;overflow:hidden}" +
    ".bd-float .bd-mini i{display:block;height:100%;background:#e3b23c;transition:width .6s}" +
    ".bd-float.bd-corner{width:130px}.bd-float.bd-corner .bd-say{font-size:12px}" +
    ".bd-say{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);margin-bottom:4px;background:#fff;color:#3b2a1e;border:2px solid #e6d9bf;border-radius:14px;padding:4px 10px;font-weight:900;font-size:15px;white-space:nowrap;animation:bd-say 1.8s ease forwards}" +
    ".bd-say::after{content:'';position:absolute;left:50%;top:100%;margin-left:-6px;border:6px solid transparent;border-top-color:#e6d9bf}" +
    ".bd-say.sad{background:#eef3f8;border-color:#b9c9dc}.bd-say.sad::after{border-top-color:#b9c9dc}" +
    "@keyframes bd-say{0%{opacity:0;transform:translate(-50%,6px) scale(.8)}12%{opacity:1;transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0}}" +
    ".bd-fx{position:absolute;font-size:20px;pointer-events:none;animation:bd-fx 1.2s ease-out forwards}" +
    "@keyframes bd-fx{from{opacity:1;transform:translate(0,0) scale(.7)}to{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.2)}}" +
    ".bd-tear{position:absolute;width:9px;height:12px;background:#7fb6e8;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;pointer-events:none;animation:bd-tear 1.2s ease-in forwards}" +
    "@keyframes bd-tear{0%{opacity:0;transform:translateY(0)}15%{opacity:1}100%{opacity:0;transform:translateY(34px)}}" +
    ".bd-blue{filter:saturate(.6) brightness(.95)}" +
    "@keyframes bd-idle{0%,100%{transform:scale(1,1)}50%{transform:scale(1.02,.97)}}" +
    ".bd-joy{animation:bd-joy .7s ease-out!important}" +
    "@keyframes bd-joy{30%{transform:translateY(-40px) rotate(-6deg)}55%{transform:translateY(0) scale(1.08,.9)}75%{transform:translateY(-12px) rotate(4deg)}}" +
    ".bd-sad{animation:bd-sad .9s ease-in-out!important}" +
    "@keyframes bd-sad{20%{transform:translateX(-6px) rotate(-4deg)}40%{transform:translateX(6px) rotate(4deg)}65%{transform:translateY(5px) scale(1,.93)}}" +
    ".bd-pop{position:absolute;left:86%;top:16%;transform:translateX(-50%);font-weight:900;font-size:20px;color:#d8452f;animation:bd-pop 1.1s ease-out forwards;text-shadow:0 2px 0 #fff;white-space:nowrap}" +
    "@keyframes bd-pop{to{opacity:0;transform:translate(-50%,-34px)}}" +
    ".bd-over{position:fixed;inset:0;z-index:9500;background:rgba(29,53,87,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif}" +
    ".bd-box{background:#fbf5e8;border-radius:24px;padding:22px 22px 18px;max-width:380px;width:100%;text-align:center;color:#3b2a1e;animation:bd-in .4s ease-out}" +
    "@keyframes bd-in{from{transform:scale(.8);opacity:0}}" +
    ".bd-box h3{margin:0 0 6px;font-size:22px;font-weight:900}" +
    ".bd-box p{margin:6px 0 12px;font-weight:700}" +
    ".bd-box button{font:inherit;font-weight:900;font-size:17px;min-height:48px;padding:8px 28px;border-radius:14px;border:0;background:#e3b23c;color:#3b2a1e;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.15)}" +
    ".bd-card{width:170px;height:226px;margin:6px auto 12px;perspective:700px}" +
    ".bd-card .in{position:relative;width:100%;height:100%;transition:transform .9s .5s;transform-style:preserve-3d}" +
    ".bd-card.got .in{transform:rotateY(180deg)}" +
    ".bd-face{position:absolute;inset:0;border-radius:14px;backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;border:4px solid #e6d9bf;padding:8px}" +
    ".bd-back{background:repeating-linear-gradient(45deg,#1d3557 0 9px,#24406a 9px 18px);border-color:#1d3557;color:#fff;font-size:40px;font-weight:900}" +
    ".bd-front{transform:rotateY(180deg);background:#fff}" +
    ".bd-front img{max-width:100%;max-height:74%}" +
    ".bd-front b{font-size:14px;margin-top:4px;line-height:1.3}" +
    ".bd-r5 .bd-front{border-color:#e3b23c;background:#fff8e1}" +
    ".bd-flash{animation:bd-flash 1.4s ease}" +
    "@keyframes bd-flash{0%{filter:none;transform:scale(1)}40%{filter:brightness(3);transform:scale(1.15) rotate(360deg)}100%{filter:none;transform:scale(1) rotate(720deg)}}" +
    ".bd-say.dn{bottom:auto;top:100%;margin:4px 0 0}.bd-say::after{margin-left:calc(-6px + var(--ax,0px))}.bd-say.dn::after{top:auto;bottom:100%;border-color:transparent transparent #e6d9bf}.bd-say.sad.dn::after{border-color:transparent transparent #b9c9dc}" +
    ".bd-say.hint{animation-duration:4.5s}" +
    ".bd-float.bd-held{filter:drop-shadow(0 10px 8px rgba(0,0,0,.3));scale:1.08}" +
    "html.bd-hover,html.bd-hover body{cursor:grab}html.bd-drag,html.bd-drag *{cursor:grabbing!important;-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important}" +
    "@media(prefers-reduced-motion:reduce){.bd-float img,.bd-joy,.bd-sad,.bd-flash,.bd-card .in,.bd-box{animation:none!important;transition:none!important}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ---------- ゲーム画面の小さな相棒 ---------- */
  var floatEl = null;
  function mountFloat() {
    if (hubEl) return;
    var s = load(), p = pet(s);
    if (!p) return;
    if (!floatEl) { floatEl = document.createElement("div"); floatEl.className = "bd-float"; floatEl.setAttribute("aria-hidden", "true"); document.body.appendChild(floatEl); }
    var lv = plv(p);
    var pct = lv >= MAX ? 100 : Math.max(0, Math.round((p.xp - TH[lv]) / (TH[lv + 1] - TH[lv]) * 100));
    var im0 = floatEl.querySelector("img");
    if (im0) {
      if (im0.dataset.base !== anim(s.cur, lv, "base")) { im0.dataset.base = anim(s.cur, lv, "base"); im0.setAttribute("src", im0.dataset.base); }
      floatEl.querySelector(".bd-tag").textContent = p.name || aname(s.cur);
      floatEl.querySelector(".bd-mini i").style.width = pct + "%";
    } else floatEl.innerHTML = '<img src="' + anim(s.cur, lv, "base") + '" data-base="' + anim(s.cur, lv, "base") + '" alt=""><div><span class="bd-tag">' + esc(p.name || aname(s.cur)) + '</span></div><div class="bd-mini"><i style="width:' + pct + '%"></i></div>';
    preload(s.cur, lv); place(); setTimeout(place, 400); setTimeout(hint, 900);
  }
  var JOY = ["やったー！", "さすが！", "その調子！", "かんぺき！", "やるね！"];
  var SAD = ["うう…", "おしい…", "つぎはいける！", "いっしょに覚えよ"];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function react(cls, text, say) {
    var targets = [];
    if (floatEl) targets.push(floatEl);
    if (hubEl) { var h = hubEl.querySelector(".bd-hubpet"); if (h) targets.push(h.parentNode); }
    targets.forEach(function (box) {
      var im = box.querySelector("img"); if (!im) return;
      box.style.position = box.style.position || (box === floatEl ? "fixed" : "relative");
      im.classList.remove("bd-joy", "bd-sad", "bd-blue"); void im.offsetWidth; im.classList.add(cls);
      if (cls === "bd-sad") im.classList.add("bd-blue");
      setTimeout(function () { im.classList.remove(cls, "bd-blue"); }, cls === "bd-sad" ? 1600 : 900);
      var old = box.querySelector(".bd-say"); if (old) old.remove();
      var line = say || (cls === "bd-sad" ? pick(SAD) : pick(JOY));
      var b = document.createElement("div"); b.className = "bd-say" + (cls === "bd-sad" ? " sad" : ""); b.textContent = line;
      box.appendChild(b); if (box === floatEl) fitSay(b); setTimeout(function () { b.remove(); }, 1800);
      if (im.dataset.base) {
        var neg = cls === "bd-sad";
        var am = /\/([a-z]+)_\d_base\.webp$/.exec(im.dataset.base), an = am ? am[1] : "";
        var g2 = /^(penguin|polarbear|blackcat|chick|momonga)$/.test(an);
        var clip = neg ? pick(g2 ? ["neg1", "neg2"] : ["neg1", "neg1", "neg2"]) : pick(["pos1", "pos2", "pos3"]);
        var base = im.dataset.base, src = base.replace(/_base\.webp$/, "_" + clip + ".webp");
        im.classList.remove("bd-joy", "bd-sad", "bd-blue");
        clearTimeout(im._bdT); im.setAttribute("src", src + "?t=" + Date.now());
        im._bdT = setTimeout(function () { im.setAttribute("src", base); }, (CLIPSBY[an] || (g2 ? CLIPS2 : CLIPS))[clip]);
      }
      if (text) { var t2 = document.createElement("div"); t2.className = "bd-pop"; t2.textContent = text; box.appendChild(t2); setTimeout(function () { t2.remove(); }, 1100); }
    });
  }
  /* 問題の横に置く。横にすきまがなければ右下の小さな相棒にする */
  function place() {
    if (!floatEl || (grab && grab.on)) return;
    floatEl.classList.remove("bd-free");
    var W = window.innerWidth, w = 190, host = null;
    ["#app", "#game", ".wrap", "main"].some(function (sel) {
      var el = document.querySelector(sel); if (!el) return false;
      var r = el.getBoundingClientRect(); if (r.width > 0 && r.width < W * 0.86) { host = r; return true; } return false;
    });
    if (host && W - host.right >= w + 28) {
      floatEl.classList.remove("bd-corner");
      floatEl.style.left = Math.round(host.right + 6) + "px"; floatEl.style.right = "auto";
      floatEl.style.top = Math.round(Math.max(90, window.innerHeight * 0.24)) + "px"; floatEl.style.bottom = "auto";
    } else {
      floatEl.classList.add("bd-corner");
      floatEl.style.left = "auto"; floatEl.style.right = "8px"; floatEl.style.top = "auto"; floatEl.style.bottom = (document.querySelector(".hk-bar") ? 78 : 8) + "px";
    }
    var q = getPos(); if (q) { var a = area(); moveTo(q.x * a.w, q.y * a.h); }
  }
  /* ---------- 相棒を好きな場所に動かす ---------- */
  var POSKEY = "hanbai-bdpos", HINTKEY = "hanbai-bdpos-hint", HOLD = 250, SLOP = 8;
  var grab = null, eatClick = 0;
  function getPos() {
    try { var q = JSON.parse(localStorage.getItem(POSKEY) || "null"); return q && q.x >= 0 && q.x <= 1 && q.y >= 0 && q.y <= 1 ? q : null; } catch (e) { return null; }
  }
  /* 相棒の左上を置ける範囲（下のメニューには重ねない）。場所は 0〜1 の割合で覚え、画面の大きさや向きが変わっても外に出ないようにする */
  function area() {
    floatEl.classList.add("bd-free");
    var bar = document.querySelector(".hk-bar");
    return { w: Math.max(1, document.documentElement.clientWidth - floatEl.offsetWidth), h: Math.max(1, window.innerHeight - (bar ? bar.offsetHeight : 0) - floatEl.offsetHeight) };
  }
  function moveTo(x, y) {
    var a = area(); x = Math.min(a.w, Math.max(0, x)); y = Math.min(a.h, Math.max(0, y));
    floatEl.style.left = Math.round(x) + "px"; floatEl.style.top = Math.round(y) + "px";
    floatEl.style.right = floatEl.style.bottom = "auto";
    return { x: x / a.w, y: y / a.h };
  }
  /* ふきだしが画面の外に出ないように、横にずらす・上がせまければ下に出す */
  function fitSay(b) {
    var f = floatEl.getBoundingClientRect(), W = document.documentElement.clientWidth, half = b.offsetWidth / 2, c = f.left + floatEl.offsetWidth / 2;
    var d = Math.max(half + 4, Math.min(W - half - 4, c)) - c;
    b.style.left = "calc(50% + " + d + "px)"; b.style.setProperty("--ax", -d + "px");
    if (f.top < b.offsetHeight + 10) b.classList.add("dn");
  }
  /* 動かせることを、この端末で1回だけ知らせる */
  function hint() {
    try { if (!floatEl || getPos() || localStorage.getItem(HINTKEY)) return; localStorage.setItem(HINTKEY, "1"); } catch (e) { return; }
    var b = document.createElement("div"); b.className = "bd-say hint";
    b.textContent = window.matchMedia && matchMedia("(pointer:coarse)").matches ? "長おしで動かせるよ" : "つかんで動かせるよ";
    floatEl.appendChild(b); fitSay(b); setTimeout(function () { b.remove(); }, 4500);
  }
  /* その点が相棒の上か。下のメニューや開いているまど（相棒より手前のもの）の上ならつかまない */
  function onPet(x, y, t) {
    var im = floatEl && floatEl.querySelector("img"); if (!im) return false;
    var r = im.getBoundingClientRect(), m = r.width * 0.08;
    if (x < r.left + m || x > r.right - m || y < r.top + m || y > r.bottom) return false;
    for (var e = t; e && e.nodeType === 1 && e !== document.body; e = e.parentElement) {
      var c = getComputedStyle(e); if (c.position === "fixed" && +c.zIndex > 9000) return false;
    }
    return true;
  }
  function typing(t) { return !!(t && t.closest && t.closest("input,textarea,select,[contenteditable]")); }
  function start(x, y, touch) {
    var r = floatEl.getBoundingClientRect();
    grab = { x: x, y: y, dx: x - r.left, dy: y - r.top, on: false, moved: false, touch: touch, t: null };
    if (touch) grab.t = setTimeout(lift, HOLD);
  }
  function lift() {
    if (!grab) return; grab.on = true;
    document.documentElement.classList.add("bd-drag"); floatEl.classList.add("bd-held");
  }
  function drag(x, y) {
    if (Math.abs(x - grab.x) + Math.abs(y - grab.y) > SLOP) grab.moved = true;
    if (grab.moved) grab.pos = moveTo(x - grab.dx, y - grab.dy);
  }
  function drop() {
    if (!grab) return; var g = grab; grab = null; clearTimeout(g.t);
    document.documentElement.classList.remove("bd-drag"); if (floatEl) floatEl.classList.remove("bd-held");
    if (!g.pos) return;
    if (!g.touch) eatClick = Date.now() + 100;   /* 動かしたあとのクリックで、下の選択肢がおされないように */
    try { localStorage.setItem(POSKEY, JSON.stringify(g.pos)); } catch (e) { }
  }
  var NP = { capture: true, passive: false };
  window.addEventListener("touchstart", function (e) {
    if (grab) { drop(); return; }
    if (!floatEl || e.touches.length !== 1) return;
    var t = e.touches[0]; if (onPet(t.clientX, t.clientY, e.target)) start(t.clientX, t.clientY, true);
  }, { capture: true, passive: true });
  window.addEventListener("touchmove", function (e) {
    if (!grab) return; var t = e.touches[0];
    if (grab.on) { if (e.cancelable) e.preventDefault(); drag(t.clientX, t.clientY); return; }
    /* 長おしになる前に動いたら、ふつうのスクロール */
    if (Math.abs(t.clientX - grab.x) + Math.abs(t.clientY - grab.y) > SLOP) drop();
  }, NP);
  window.addEventListener("touchend", function (e) { if (grab && grab.pos && e.cancelable) e.preventDefault(); drop(); }, NP);
  window.addEventListener("touchcancel", drop, true);
  window.addEventListener("contextmenu", function (e) { if (grab && grab.on) e.preventDefault(); }, true);
  /* マウスは pointer〜 で見る（mouse〜 は、まちがえて おせなくなった選択肢の上では届かない） */
  window.addEventListener("mousedown", function (e) { if (grab && !typing(e.target)) e.preventDefault(); }, true);   /* 下の文字がえらばれないように */
  window.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse" || e.button !== 0 || !floatEl || grab || !onPet(e.clientX, e.clientY, e.target)) return;
    start(e.clientX, e.clientY, false);
  }, true);
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || !floatEl) return;
    if (!grab) { document.documentElement.classList.toggle("bd-hover", onPet(e.clientX, e.clientY, e.target)); return; }
    if (!(e.buttons & 1)) { drop(); return; }
    if (!grab.on && Math.abs(e.clientX - grab.x) + Math.abs(e.clientY - grab.y) > SLOP) lift();
    if (grab.on) drag(e.clientX, e.clientY);
  }, true);
  window.addEventListener("pointerup", function (e) { if (e.pointerType === "mouse") drop(); }, true);
  window.addEventListener("blur", drop);
  window.addEventListener("dragstart", function (e) { if (grab) e.preventDefault(); }, true);
  window.addEventListener("click", function (e) { if (Date.now() < eatClick) { eatClick = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  window.addEventListener("resize", place);

  /* ---------- 出世（進化）の演出 ---------- */
  function evolveShow(a, lv, name, onClose) {
    var o = document.createElement("div"); o.className = "bd-over";
    o.innerHTML = '<div class="bd-box" role="dialog" aria-label="出世した"><h3>出世した！</h3>' +
      '<p>' + esc(name) + 'は「' + RANKS[lv] + '」になった</p>' +
      '<div class="bd-card ' + (lv >= 4 ? "bd-r5" : "") + '"><div class="in"><div class="bd-face bd-back">？</div>' +
      '<div class="bd-face bd-front">' + tmp(lv) + '<img src="' + img(a, lv) + '" alt=""><b>' + esc(aname(a)) + '<br>' + RANKS[lv] + '</b></div></div></div>' +
      '<p style="font-size:14px">相棒カードを手に入れた！</p><button type="button">やったね！</button></div>';
    document.body.appendChild(o);
    setTimeout(function () { var c = o.querySelector(".bd-card"); if (c) c.classList.add("got"); }, 50);
    o.querySelector("button").onclick = function () { o.remove(); if (onClose) onClose(); };
  }

  /* ---------- 答えを受け取る（HUB.log から呼ばれる） ---------- */
  var pairBuf = [];
  function hstrip(t) { var d = document.createElement("div"); d.innerHTML = String(t == null ? "" : t); return (d.textContent || "").replace(/\s+/g, " ").trim().slice(0, 400); }
  /* 経験値もコインと同じきまり（items.js の rule）：まちがえた問題はふつうではもらえず、復習でもらえる */
  function rule(keys, k, r, ok) {
    if (ADM()) return ok;   /* 管理人は、経験値だけ制限なし（コインはふつうと同じ。2026-12-22） */
    if (window.ITEMS && ITEMS.rule) return ITEMS.rule(keys, k, r.mode === "復習" || r.mode === "苦手10問", !!r._pw, ok);
    if (keys[k]) return false; keys[k] = ok ? 1 : "x"; return ok;
  }
  function onAnswer(r) {
    /* 答える前に「まちがえた問題」だったかを控えておく（このあと HUBKIT が復習の記録を書きかえるので） */
    try { if (r && r.ev === "回答" && r._pw === undefined && window.ITEMS && ITEMS.wasWrong) r._pw = ITEMS.wasWrong([r.game, r.sec, r.q, r.step || ""].join("|")); } catch (e) {}
    try { if (window.ITEMS) ITEMS.onAnswer(r); } catch (e) {}
    try { if (window.HUBKIT) HUBKIT.onAnswer(r); } catch (e) {}
    /* ペア合わせの正解は、組が完答になるまでためておく（ごほうびは pairDone で） */
    if (r && r.ev === "回答" && (r.kind === "ペア" || r.kind === "ならべかえ" || r.kind === "流れ") && r.ok === "○") {
      if (r.tryNo === 1 || ADM()) pairBuf.push(r);
      if (pet(load())) react("bd-joy");
      return;
    }
    var s = load(), p = pet(s);
    if (!p || !r || r.ev !== "回答" || (r.ok !== "○" && r.ok !== "×")) return;
    var qk = [r.game, r.sec, r.q, r.step].join("|");
    if (r.ok === "×") {
      /* その日の1回目でまちがえたら、その日の経験値は使い切り（コインと同じ。2026-12-14 木野さん） */
      if (r.tryNo === 1 && !ADM()) { var d0 = today(); if (!s.day || s.day.date !== d0) s.day = { date: d0, keys: {} }; rule(s.day.keys, qk, r, false); save(s); }
      react("bd-sad"); return;
    }
    if (r.tryNo !== 1 && !ADM()) { react("bd-joy", null, "とれた！"); return; }
    var d = today();
    if (!s.day || s.day.date !== d) s.day = { date: d, keys: {} };
    if (!rule(s.day.keys, qk, r, true)) { react("bd-joy"); save(s); return; }
    var before = plv(p); p.xp += 1; var after = plv(p);
    if (after > before) s.evo = { a: s.cur, lv: after, name: p.name || aname(s.cur) };
    save(s);
    react("bd-joy", "+1", after > before ? "出世したよ！あとでごほうびをあげるね" : null);
    mountFloat(); if (hubEl) renderHub();
  }
  /* ペア合わせの組が終わったとき。perfect（1回もまちがえなかった）ときだけ、ためておいたペアの経験値とコインをわたす */
  function pairDone(lefts, perfect, label) {
    var want = {}; (lefts || []).forEach(function (q) { want[hstrip(q)] = 1; });
    var rows = pairBuf.filter(function (r) { return want[r.q]; });
    pairBuf = pairBuf.filter(function (r) { return !want[r.q]; });
    try { if (window.ITEMS && ITEMS.pairSet) ITEMS.pairSet(perfect ? rows : [], perfect, label); } catch (e) {}
    if (!perfect || !rows.length) return;
    var s = load(), p = pet(s); if (!p) return;
    var d = today();
    if (!s.day || s.day.date !== d) s.day = { date: d, keys: {} };
    var add = 0;
    rows.forEach(function (r) { var qk = [r.game, r.sec, r.q, r.step].join("|"); if (rule(s.day.keys, qk, r, true)) add++; });
    if (!add) { save(s); react("bd-joy"); return; }
    var before = plv(p); p.xp += add; var after = plv(p);
    if (after > before) s.evo = { a: s.cur, lv: after, name: p.name || aname(s.cur) };
    save(s);
    react("bd-joy", "+" + add, after > before ? "出世したよ！あとでごほうびをあげるね" : "完答！");
    mountFloat(); if (hubEl) renderHub();
  }
  /* 出世の知らせ：ステージ・章の終わりや、ホームを開いたときにまとめて出す */
  function showEvo() {
    var s = load(); if (!s || !s.evo) return;
    var e = s.evo; delete s.evo; save(s);
    if (!(e.lv >= 1 && e.lv <= MAX)) return;
    evolveShow(e.a, e.lv, e.name, function () { if (hubEl) renderHub(); try { if (window.ITEMS) ITEMS.bonus(e.lv); } catch (x) {} });
  }
  window.addEventListener("load", function () { ["stageEnd", "finalScreen", "chapterEnd", "result", "retryEnd"].forEach(function (fn) {
    (function () {
      var f = window[fn]; if (typeof f !== "function" || f.__bd) return;
      var w = function () { var r = f.apply(this, arguments); setTimeout(showEvo, 400); return r; }; w.__bd = 1;
      try { window[fn] = w; } catch (e) {}
    })();
  }); });

  /* ---------- 目次ページ：相棒コーナー ---------- */
  function renderHub() {
    if (!hubEl) return;
    var pl = player();
    if (!pl) { hubEl.innerHTML = '<div class="bd-hub"><p class="bd-note">「だれがあそぶ？」をえらぶと、相棒に会えるよ。</p></div>'; return; }
    var s = load();
    if (!s || !s.cur || s.choosing) { renderChoose(s); return; }
    var p = pet(s), lv = plv(p);
    preload(s.cur, lv);
    var next = lv >= MAX ? "さいこうの位！" : "つぎの出世まで あと " + (TH[lv + 1] - p.xp) + "問";
    var pct = lv >= MAX ? 100 : Math.max(0, Math.round((p.xp - TH[lv]) / (TH[lv + 1] - TH[lv]) * 100));
    var cards = ANIMALS.map(function (A) {
      var pp = s.pets[A[0]], l = pp ? plv(pp) : -1;
      return '<div class="bd-row"><span class="bd-rowname">' + A[1] + '</span>' + RANKS.map(function (r, i) {
        var got = i <= l;
        return '<div class="bd-mc ' + (got ? "got" : "") + (i >= 4 && got ? " r5" : "") + '" title="' + (got ? A[1] + "・" + r : "まだ") + '">' + (got ? tmp(i) + '<img src="' + img(A[0], i) + '" alt="' + A[1] + r + '">' : "？") + '</div>';
      }).join("") + '</div>';
    }).join("");
    var nOwned = ANIMALS.reduce(function (n, A) { var pp = s.pets[A[0]]; return n + (pp ? plv(pp) + 1 : 0); }, 0);
    hubEl.innerHTML = '<div class="bd-hub">' +
      '<div class="bd-main"><div class="bd-stage"><img class="bd-hubpet" src="' + anim(s.cur, lv, "base") + '" data-base="' + anim(s.cur, lv, "base") + '" alt="' + esc(p.name) + '"></div>' +
      '<div class="bd-info"><div class="bd-rank">' + RANKS[lv] + '</div><div class="bd-name">' + esc(p.name || aname(s.cur)) + '<small>（' + aname(s.cur) + '）</small></div>' +
      '<div class="bd-bar"><i style="width:' + pct + '%"></i></div><div class="bd-next">レベル ' + (lv + 1) + '／' + RANKS.length + '　' + next + '</div>' +
      '<p class="bd-note">1回目で正解すると経験値+1（同じ問題は1日1回まで）。経験値10・30・70・150で出世して、大老をめざそう。</p>' +
      '<button type="button" class="bd-btn bd-ghost" data-act="new">相棒をかえる</button>' +
      (getPos() ? ' <button type="button" class="bd-btn bd-ghost" data-act="pos0">相棒をもとの場所にもどす</button>' : '') +
      '</div></div>' +
      '<div class="bd-shelfhead">相棒カード　' + nOwned + '／' + ANIMALS.length * RANKS.length + '</div><div class="bd-shelf">' + cards + '</div></div>';
  }
  var chosen = null;
  function renderChoose(s) {
    chosen = null;
    var started = (s && s.pets) || {};
    var anyNew = ANIMALS.some(function (A) { return !started[A[0]]; });
    hubEl.innerHTML = '<div class="bd-hub"><div class="bd-choosehead">' + (s && s.cur ? "いっしょにあそぶ相棒をえらんでね" : "いっしょに出世する相棒をえらんでね") + '</div>' +
      (s && s.cur ? '<p class="bd-note">とちゅうでかえても、それぞれの経験値はそのまま残るよ。</p>' : '') +
      '<div class="bd-choose">' + ANIMALS.map(function (A) {
        var pp = started[A[0]], l = pp ? plv(pp) : 0;
        var sub = pp ? '<small class="bd-optsub">' + esc(pp.name || "") + '・' + RANKS[l] + '<br>経験値 ' + pp.xp + '</small>' : '<small class="bd-optsub">はじめから</small>';
        return '<button type="button" class="bd-opt' + (s && s.cur === A[0] ? " cur" : "") + '" data-a="' + A[0] + '"><img src="' + img(A[0], l) + '" alt=""><span>' + A[1] + '</span>' + sub + '</button>';
      }).join("") + '</div>' +
      '<div class="bd-namerow" id="bdNameRow" hidden><label for="bdName">名前をつけてね</label><input id="bdName" maxlength="10" placeholder="例：もちまる"></div>' +
      '<p class="bd-err" id="bdErr" role="alert"></p>' +
      '<p class="bd-picked" id="bdPicked">上から相棒をえらんでね</p>' +
      '<button type="button" class="bd-btn bd-go" data-act="go" id="bdGo" disabled>これで決定！</button> ' +
      (s && s.cur ? '<button type="button" class="bd-btn bd-ghost" data-act="cancel">やめる</button>' : '') + '</div>';
  }
  function hubClick(e) {
    var b = e.target.closest("button"); if (!b || !hubEl.contains(b)) return;
    var s = load() || { pets: {} };
    if (b.dataset.act === "new") { s.choosing = true; save(s); renderHub(); return; }
    if (b.dataset.act === "pos0") { try { localStorage.removeItem(POSKEY); } catch (x) { } renderHub(); react("bd-joy", null, "もとの場所にもどったよ"); return; }
    if (b.dataset.act === "cancel") { delete s.choosing; save(s); renderHub(); return; }
    if (b.dataset.a) {
      /* えらぶだけ。決定ボタンでセーブ */
      chosen = b.dataset.a;
      var isNew = !(s.pets && s.pets[chosen]);
      hubEl.querySelectorAll(".bd-opt").forEach(function (o) { o.classList.toggle("pick", o.dataset.a === chosen); });
      var row = document.getElementById("bdNameRow"); if (row) row.hidden = !isNew;
      var pk = document.getElementById("bdPicked");
      if (pk) pk.textContent = isNew ? aname(chosen) + "をえらんだよ。名前を入れて「これで決定！」をおしてね" : aname(chosen) + "（" + (s.pets[chosen].name || "") + "）をえらんだよ。「これで決定！」をおしてね";
      var go = document.getElementById("bdGo"); if (go) go.disabled = false;
      var er0 = document.getElementById("bdErr"); if (er0) er0.textContent = "";
      if (isNew) { var inp = document.getElementById("bdName"); if (inp) inp.focus(); }
      return;
    }
    if (b.dataset.act === "go" && chosen) {
      s.pets = s.pets || {};
      if (s.pets[chosen]) {
        var sw = s.cur !== chosen; s.cur = chosen; delete s.choosing; save(s); chosen = null; renderHub();
        setTimeout(function () { react("bd-joy", null, sw ? "また いっしょだね！" : "このまま いっしょにいこう！"); }, 50);
        return;
      }
      var nm = ((document.getElementById("bdName") || {}).value || "").trim();
      if (!nm) { var er = document.getElementById("bdErr"); if (er) er.textContent = "先に名前を入れてね"; return; }
      s.pets[chosen] = { xp: 0, name: nm.slice(0, 10) }; s.cur = chosen; delete s.choosing;
      save(s); chosen = null; renderHub();
      setTimeout(function () { react("bd-joy", null, "よろしくね！ セーブしたよ"); }, 50);
    }
  }
  var hubCss = "" +
    ".bd-hub{background:var(--card,#fffdf7);border:2px solid var(--line,#e6d9bf);border-radius:20px;padding:18px;margin:0 0 28px}" +
    ".bd-main{display:grid;grid-template-columns:200px minmax(0,1fr);gap:18px;align-items:center}" +
    "@media(max-width:600px){.bd-main{grid-template-columns:1fr;text-align:center}}" +
    ".bd-stage{position:relative;height:220px;border-radius:16px;background:#dcecf7;overflow:visible;display:flex;align-items:flex-end;justify-content:center;border-bottom:26px solid #c9a874}" +
    ".bd-stage img{width:220px;height:auto;margin-bottom:-18px;transform-origin:50% 100%;animation:bd-idle 2.4s ease-in-out infinite}" +
    ".bd-rank{display:inline-block;background:#1d3557;color:#fff;border-radius:99px;padding:2px 14px;font-weight:900;font-size:14px}" +
    ".bd-name{font-size:26px;font-weight:900;line-height:1.3;margin:4px 0}.bd-name small{font-size:14px;font-weight:700;opacity:.7}" +
    ".bd-bar{height:18px;border-radius:99px;background:#fff;border:2px solid var(--line,#e6d9bf);overflow:hidden}.bd-bar i{display:block;height:100%;background:#e3b23c;transition:width .6s}" +
    ".bd-next{font-weight:700;font-size:14px;margin-top:4px}.bd-note{font-size:14px;color:var(--sub,#6f6151);margin:8px 0}" +
    ".bd-btn{font:inherit;font-weight:900;min-height:44px;padding:6px 18px;border-radius:12px;border:0;background:#e3b23c;color:#3b2a1e;cursor:pointer;margin-top:6px}.bd-ghost{background:transparent;border:2px solid var(--line,#e6d9bf)}" +
    ".bd-shelfhead{font-weight:900;margin:16px 0 8px}" +
    ".bd-shelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,620px),1fr));column-gap:28px}.bd-row{display:grid;grid-template-columns:76px repeat(9,minmax(0,1fr));gap:6px;align-items:center;margin-bottom:6px}.bd-rowname{font-size:13px;font-weight:700}" +
    ".bd-mc{position:relative}.bd-tmp{position:absolute;top:-6px;left:50%;transform:translateX(-50%);font-size:16px;line-height:1;z-index:2}" +
    ".bd-mc{aspect-ratio:3/4;border-radius:8px;background:#1d3557;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;border:2px solid #1d3557}" +
    ".bd-mc.got{background:#fff;border-color:var(--line,#e6d9bf)}.bd-mc.r5{border-color:#e3b23c;background:#fff8e1}.bd-mc img{max-width:92%;max-height:92%}" +
    ".bd-choosehead{font-weight:900;font-size:18px;margin-bottom:10px}" +
    ".bd-choose{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}" +
    ".bd-opt{font:inherit;font-weight:900;border:2px solid var(--line,#e6d9bf);background:#fff;border-radius:16px;padding:8px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--ink,#3b2a1e)}.bd-opt:hover,.bd-opt:focus-visible{border-color:#e3b23c;outline:none}.bd-opt img{height:110px;width:auto}.bd-opt.cur{border-color:#e3b23c;background:#fff8e6}.bd-optsub{font-weight:700;font-size:12px;color:#7a6a58;text-align:center;line-height:1.4}" +
    ".bd-namerow{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px;font-weight:700}.bd-namerow input{font:inherit;font-size:16px;min-height:44px;padding:6px 12px;border-radius:10px;border:2px solid var(--line,#e6d9bf);width:200px}" +
    ".bd-opt.pick{border-color:#1d3557;background:#e8eef5;box-shadow:0 0 0 3px #1d3557}.bd-picked{font-weight:700;margin:8px 0 0}.bd-go{font-size:18px;min-width:200px}.bd-go:disabled{opacity:.4;cursor:default}" +
    ".bd-err{color:#d8452f;font-weight:700;font-size:14px;margin:6px 0 0;min-height:1em}";
  function mountHub(el) {
    hubEl = el;
    if (floatEl) { floatEl.remove(); floatEl = null; }
    var s2 = document.createElement("style"); s2.textContent = hubCss; document.head.appendChild(s2);
    el.addEventListener("click", hubClick);
    setTimeout(showEvo, 600);
    el.addEventListener("keydown", function (e) { if (e.target.id === "bdName" && e.key === "Enter" && !e.isComposing) { var g = document.getElementById("bdGo"); if (g && !g.disabled) g.click(); } });
    el.addEventListener("input", function (e) { if (e.target.id === "bdName") { var er = document.getElementById("bdErr"); if (er) er.textContent = ""; } });
    renderHub();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountFloat); else mountFloat();
  /* 管理人パネルから（items.js の管理人パネル）。相棒がいないときは何もしない */
  function addXp(n) {
    if (!ADM()) return;
    var s = load(), p = pet(s); if (!p) { alert("先に相棒をえらんでね"); return; }
    var before = plv(p); p.xp += n; var after = plv(p);
    if (after > before) s.evo = { a: s.cur, lv: after, name: p.name || aname(s.cur) };
    save(s); react("bd-joy", "+" + n, after > before ? "出世したよ！" : null);
    mountFloat(); if (hubEl) renderHub();
  }
  return { addXp: addXp, onAnswer: onAnswer, pairDone: pairDone, mountHub: mountHub, refresh: function () { mountFloat(); renderHub(); } };
})();
