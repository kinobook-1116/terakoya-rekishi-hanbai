/* tools/port_rewards.py が作る（もとはゲーム館の items.js）。直接直さない */
/* ===== 歴史ゲーム館：アイテム（図鑑と骨董屋） =====
   - 骨董屋の入口と案内の文では「骨董屋（お宝カードを買う）」と書く（2026-12-27 木野さん。何をする所か伝わりにくいため）
   - カードの正本は data/cards.json（100枚）。画像がまだないカードは枠と名前だけの仮カードで表示
   - 保存はこの端末の localStorage（プレイヤーごと）
     hub-items:<名前> … {coins, own:{id:枚数}, at:{id:手に入れた時刻}, shop:{時代:1}, sets:{セットid:ボーナスをわたした時刻}}
   - 骨董屋のたなは時代ごと。その時代のドリル・相談役・ゲームのどれでも、ステージか章を1つクリアすると開く（2026-12-25 木野さん。onClear）
   - ITEMS.drawBox(時代, 分野) が宝箱の抽選。まだどのゲームからも呼んでいない */
window.ITEMS = (function () {
  var BASE = (document.currentScript && document.currentScript.src || "").replace(/items\.js.*$/, "");
  var DATA = null, waiting = [];
  function loadData(cb) {
    if (DATA) { cb(); return; }
    waiting.push(cb);
    if (waiting.length > 1) return;
    fetch(BASE + "data/cards.json?v=202612311250").then(function (r) { return r.json(); }).then(function (d) {
      /* 絵がまだないカードは、図鑑・骨董屋・宝箱のどこにも出さない（d.all に全100枚を残す） */
      d.all = d.cards;
      d.cards = d.all.filter(function (c) { return !!c.img; });
      var has = {}; d.cards.forEach(function (c) { has[c.id] = 1; });
      d.sets = d.sets.filter(function (st) { return st.cards.every(function (id) { return has[id]; }); });
      DATA = d; var w = waiting; waiting = []; w.forEach(function (f) { f(); });
    });
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function player() { try { return (JSON.parse(localStorage.getItem("hanbai-user") || "null") || {}).email || ""; } catch (e) { return ""; } }
  function key() { return (opts && opts.preview ? "hanbai-items-try:" : "hanbai-items:") + player(); }
  function load() {
    var s = null; try { s = JSON.parse(localStorage.getItem(key()) || "null"); } catch (e) { }
    s = s || {}; s.coins = s.coins || 0; s.own = s.own || {}; s.at = s.at || {}; s.shop = s.shop || {};
    if (DATA && DATA.eraMerge) for (var k in s.shop) if (DATA.eraMerge[k]) { s.shop[DATA.eraMerge[k]] = 1; delete s.shop[k]; }
    if (ADM() && DATA) DATA.eras.forEach(function (e) { s.shop[e] = 1; });
    return s;
  }
  function save(s) { earnCtx = null; try { localStorage.setItem(key(), JSON.stringify(s)); } catch (e) { } try { showCoins(s.coins); } catch (e) { } }
  /* 残高の表示は、下の帯と図鑑・骨董屋の上の2か所。いつもいっしょに書きかえる */
  function showCoins(n) {
    if (statEl) statEl.querySelector(".c b").textContent = n;
    if (root) [].slice.call(root.querySelectorAll(".it-coin b")).forEach(function (b) { b.textContent = n; });
  }
  function byId(id) { for (var i = 0; i < DATA.cards.length; i++) if (DATA.cards[i].id === id) return DATA.cards[i]; return null; }
  function rar(c) { return DATA.rarities[String(c.rarity)]; }
  function stars(c) { return c.rarity === 5 ? "✦ シークレット ✦" : new Array(c.rarity + 1).join("★"); }
  var opts = {};
  /* 管理人モード（admin.js）：たなは全部開く・小づちはいつでも（コインのきまりは、あそぶ人と同じ）・ためしパネルを出す */
  function ADM() { return false; }

  /* ---------- 入手・コイン ---------- */
  function addCoins(n, kind, detail) { var s = load(), b = s.coins; s.coins = Math.max(0, s.coins + n); save(s); coinLog(kind || "ためし", detail, s.coins - b, s.coins); refresh(); return s.coins; }
  function grant(id, how, memo) {
    var s = load(), c = byId(id); if (!c) return null;
    var dup = !!s.own[id], coins = 0;
    s.own[id] = (s.own[id] || 0) + 1;
    if (dup) { coins = rar(c).duplicateCoins || 0; s.coins += coins; } else s.at[id] = Date.now();
    var done = dup ? [] : setsDone(s);
    save(s); refresh();
    if (how) logGet(c, how, (memo ? memo + " " : "") + (dup ? "（もう持っていたので 🪙+" + coins + "）" : ""));
    logSets(done);
    if (dup) coinLog("被り（コインに変わった）", c.name, coins, s.coins - done.reduce(function (a, st) { return a + st.rewardCoins; }, 0));
    done.forEach(function (st, i) { coinLog("セットボーナス", st.name, st.rewardCoins, s.coins - done.slice(i + 1).reduce(function (a, x) { return a + x.rewardCoins; }, 0)); });
    return { card: c, dup: dup, coins: coins, sets: done };
  }
  /* セットがそろったら rewardCoins をわたす。s.sets に {セットid: 時刻} で1回だけ（s は呼んだ側で save する） */
  function setsDone(s) {
    s.sets = s.sets || {};
    var got = [];
    s.setPay = s.setPay || {};
    (DATA && DATA.sets || []).forEach(function (st) {
      if (!st.cards.every(function (id) { return s.own[id]; })) return;
      /* もらった額を s.setPay に。セットの額が上がったら差の分だけたす（2026-12-09 に一律300 → 枚数×100 → 枚数×200−100） */
      var paid = s.sets[st.id] ? (s.setPay[st.id] || 300) : 0, add = (st.rewardCoins || 0) - paid;
      if (add <= 0) return;
      s.sets[st.id] = s.sets[st.id] || Date.now(); s.setPay[st.id] = st.rewardCoins; s.coins += add;
      got.push({ id: st.id, name: st.name, rewardCoins: add });
    });
    return got;
  }
  function setsHtml(list) {
    return list.map(function (st) { return '<p style="font-weight:900;color:#c28a00">🎴 セット「' + esc(st.name) + '」がそろった！ 🪙+' + st.rewardCoins + '</p>'; }).join("");
  }
  function logSets(list) {
    if (opts.preview || !player() || !list.length) return;
    var l = q8();
    list.forEach(function (st) {
      SEQ++;
      l.push({ id: SID + "-it" + SEQ, ts: new Date().toISOString(), sid: SID, player: player(), game: "items", title: "アイテム", ev: "セットボーナス",
        sec: "セットがそろった", q: st.name, step: "", tryNo: "", ans: "🪙+" + st.rewardCoins, ok: "", correct: "", kind: "", note: "", mode: "" });
    });
    q8save(l); if (!sendT) sendT = setTimeout(flushGet, 800);
  }
  /* 前からそろっていたのに、まだボーナスをもらっていないセット（2026-12-09 より前にそろえた分）をまとめてわたす */
  function claimSets() {
    if (!DATA || !player()) return;
    var s = load(), done = setsDone(s);
    if (!done.length) return;
    save(s); logSets(done);
    done.forEach(function (st, i) { coinLog("セットボーナス", st.name, st.rewardCoins, s.coins - done.slice(i + 1).reduce(function (a, x) { return a + x.rewardCoins; }, 0), "前にそろえた分"); });
    refresh();
    var sum = done.reduce(function (a, st) { return a + (st.rewardCoins || 0); }, 0);
    modal('<div style="grid-column:1/-1"><h3>🎉 セットボーナス！</h3>' + setsHtml(done) + '<p>あわせて 🪙' + sum + ' コインもらったよ（いま ' + s.coins + '）</p><button type="button" class="it-btn" data-close>OK</button></div>');
  }
  /* 手に入れたカードを記録用スプレッドシート（ログ）へ。できごと「アイテム入手」。ためしページでは送らない */
  var EXEC = ""; /* 販売版：記録は送らない */
  var SID = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), SEQ = 0, sendT = null, sending = false;
  function q8() { try { return JSON.parse(localStorage.getItem("hanbai-items-pending") || "[]") || []; } catch (e) { return []; } }
  function q8save(l) { try { localStorage.setItem("hanbai-items-pending", JSON.stringify(l.slice(-300))); } catch (e) { } }
  function logGet(c, how, memo) {
    if (opts.preview || !player()) return;
    var l = q8(); SEQ++;
    l.push({ id: SID + "-it" + SEQ, ts: new Date().toISOString(), sid: SID, player: player(), game: "items", title: "アイテム", ev: "アイテム入手",
      sec: how, q: c.name, step: "", tryNo: "", ans: c.rarity === 5 ? "シークレット" : "★" + c.rarity, ok: "", correct: c.era || "",
      kind: c.mainField || "", note: memo || "", mode: "" });
    q8save(l); if (!sendT) sendT = setTimeout(flushGet, 800);
  }
  /* コインの出納：増えた・減ったたびに「ログ」へ ev「コイン」の1行。章・ステージ＝種類、問題＝くわしく、選んだ答え＝増減、正解＝そのあとの残高。
     問題の正解でもらう分は1行ずつだと多いので、ページごとにまとめて送る（ほかの出入りの前・ページを閉じるとき・3分ごと） */
  var ansAgg = null, ansT = null;
  function coinLog(kind, detail, delta, bal, memo) {
    if (opts.preview || !player() || !delta) return;
    if (kind !== "問題に正解") flushAns();
    startLedger(bal - delta);
    var l = q8(); SEQ++;
    l.push({ id: SID + "-it" + SEQ, ts: new Date().toISOString(), sid: SID, player: player(), game: "items", title: "アイテム", ev: "コイン",
      sec: kind, q: detail || "", step: "", tryNo: "", ans: delta, ok: "", correct: bal, kind: "", note: memo || "", mode: "" });
    q8save(l); if (!sendT) sendT = setTimeout(flushGet, 800);
  }
  function flushAns() {
    if (ansT) { clearTimeout(ansT); ansT = null; }
    var a = ansAgg; ansAgg = null;
    if (!a || !a.sum) return;
    var memo = [];
    if (a.recall) memo.push("思い出せた " + a.recall + "問");
    coinLog("問題に正解", a.n + "問（" + a.games.join("・") + "）", a.sum, a.bal - (a.extra || 0) - (a.bx || 0) - (a.kx || 0), memo.join("、"));
    if (a.bx) coinLog("はじめの15分ボーナス", a.bn + "問ぶんが2倍", a.bx, a.bal - (a.extra || 0) - (a.kx || 0), "その日はじめて答えてから15分");
    if (a.kx) coinLog("打ち出の小づち", a.kn + "問ぶんが2倍", a.kx, a.bal - (a.extra || 0), "小づちを使ってから15分");
    if (a.extra) coinLog("朝のボーナスタイム", a.mn + "問ぶんが2倍", a.extra, a.bal, "6:00〜7:30");
  }
  /* はじめて記録するとき、そのときの残高を1行（これより前の出入りは残っていない） */
  function startLedger(before) {
    if (opts.preview || !player()) return;
    var s = load(); if (s.ledger) return;
    s.ledger = Date.now(); save(s);
    if (before === undefined) before = s.coins || 0;
    var l = q8(); SEQ++;
    l.push({ id: SID + "-it" + SEQ, ts: new Date().toISOString(), sid: SID, player: player(), game: "items", title: "アイテム", ev: "コイン",
      sec: "記録を始めたときの残高", q: "", step: "", tryNo: "", ans: before, ok: "", correct: before, kind: "", note: "これより前の出入りは記録なし", mode: "" });
    q8save(l); if (!sendT) sendT = setTimeout(flushGet, 800);
  }
  window.addEventListener("pagehide", flushAns);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flushAns(); });
  function flushGet() {
    sendT = null; if (sending) { sendT = setTimeout(flushGet, 1500); return; }
    q8save([]); return; /* 販売版：記録は送らない */
    sending = true;
    fetch(EXEC, { method: "POST", mode: "no-cors", credentials: "omit", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ rows: batch }) })
      .then(function () { var ids = {}; batch.forEach(function (r) { ids[r.id] = 1; }); var rest = q8().filter(function (r) { return !ids[r.id]; }); q8save(rest); sending = false; if (rest.length) sendT = setTimeout(flushGet, 500); })
      .catch(function () { sending = false; });
  }
  setTimeout(flushGet, 1500);
  window.addEventListener("pagehide", flushGet);
  function unlockEra(era) { var s = load(); s.shop[era] = 1; save(s); refresh(); }
  /* 宝箱：同じ箱の中はレア度の重みで抽選。0枚のマスは時代の総合へ、地図地名は時代をこえて地図のカードも入れる */
  function pool(era, field) {
    /* 時代・分野は名前でも id（genshi / seiji など）でもよい */
    var en = {}, fn = {}, k;
    for (k in DATA.eraOfId) en[k] = DATA.eraOfId[k];
    for (k in DATA.fieldIds) fn[DATA.fieldIds[k]] = k;
    era = en[era] || era; field = fn[field] || field;
    var cs = DATA.cards.filter(function (c) { return c.rarity < 5; });
    if (!field || field === "総合" || field === "sougou") return cs.filter(function (c) { return c.era === era; });
    var p = cs.filter(function (c) { return c.era === era && c.mainField === field; });
    if (field === "地名・地図") {
      cs.forEach(function (c) { if ((c.mainField === field || c.subFields.indexOf(field) >= 0) && p.indexOf(c) < 0) p.push(c); });
    }
    if (!p.length) p = cs.filter(function (c) { return c.era === era; });
    return p;
  }
  function drawBox(era, field, how, memo) {
    var p = pool(era, field), tot = 0;
    p.forEach(function (c) { tot += rar(c).dropWeight; });
    var r = Math.random() * tot;
    for (var i = 0; i < p.length; i++) { r -= rar(p[i]).dropWeight; if (r < 0) return grant(p[i].id, how, memo); }
    return p.length ? grant(p[p.length - 1].id, how, memo) : null;
  }

  /* ---------- 見た目 ---------- */
  var css =
    ".it{--it-wood:#b08457;--it-silver:#a7b0ba;--it-gold:#d9a521}" +
    ".it-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin:0 0 18px}" +
    ".it-seg{display:flex;gap:8px}" +
    ".it-seg button{font:900 17px/1 'Zen Maru Gothic',sans-serif;min-height:48px;padding:12px 22px;border-radius:99px;border:2px solid var(--line,#e6d9bf);background:var(--card,#fffdf7);color:var(--ink,#2a2118);cursor:pointer}" +
    ".it-seg button.on{background:#1d3557;color:#fff;border-color:#1d3557}.it-seg button small{font-size:15px}" +
    "@media(max-width:560px){.it-seg button{padding:9px 16px;white-space:nowrap}.it-seg button small{display:block;margin-top:5px;font-size:14px}}" +
    ".it-coin{display:flex;align-items:center;gap:8px;font:900 20px/1 'Zen Maru Gothic',sans-serif;padding:10px 18px;border-radius:99px;background:#fff6d8;border:2px solid #e9c95c;color:#6b4c00}" +
    ".it-prog{background:var(--card,#fffdf7);border:2px solid var(--line,#e6d9bf);border-radius:16px;padding:14px 16px;margin:0 0 16px}" +
    ".it-prog .t{display:flex;justify-content:space-between;align-items:baseline;font-weight:900;font-size:17px}" +
    ".it-prog .t b{font-size:24px}" +
    ".it-bar{height:14px;border-radius:7px;background:color-mix(in srgb,var(--line,#e6d9bf) 70%,transparent);overflow:hidden;margin-top:8px}" +
    ".it-bar i{display:block;height:100%;background:linear-gradient(90deg,#f6b6c8,#f5d77a,#9fd8c2,#9fc3ea);border-radius:7px}" +
    ".it-f{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}" +
    ".it-f button{font:800 15px/1.2 'Zen Maru Gothic',sans-serif;min-height:42px;padding:8px 16px;border-radius:99px;border:2px solid var(--line,#e6d9bf);background:var(--card,#fffdf7);color:var(--ink,#2a2118);cursor:pointer}" +
    ".it-f button small{font-weight:700;font-size:12px;color:var(--sub,#6f6151);margin-left:4px}" +
    ".it-f button.on{background:#1d3557;color:#fff;border-color:#1d3557}.it-f button.on small{color:#cfe0f3}" +
    ".it-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:14px;margin:16px 0 8px}" +
    ".it-c{display:flex;flex-direction:column;gap:6px;align-items:stretch;background:none;border:0;padding:0;cursor:pointer;font:inherit;color:inherit;text-align:center}" +
    ".it-c:focus-visible{outline:3px solid var(--kin,#d9a521);outline-offset:3px;border-radius:12px}" +
    ".it-c .nm{font-weight:800;font-size:13.5px;line-height:1.3}" +
    ".it-c.no .nm{color:var(--sub,#6f6151)}" +
    ".it-c:hover .face{transform:translateY(-3px)}" +
    ".face{position:relative;aspect-ratio:428/675;border-radius:10px;overflow:hidden;transition:transform .15s;box-shadow:0 3px 0 rgba(0,0,0,.08)}" +
    ".face img{display:block;width:100%;height:100%;object-fit:cover}" +
    ".face.ph{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:9%;background:var(--fr);}" +
    ".face.ph::before{content:'';position:absolute;inset:6%;border-radius:6px;background:#fffdf7}" +
    ".face.ph>*{position:relative}" +
    ".face.ph .q{font:900 40px/1 'Shippori Mincho B1',serif;color:color-mix(in srgb,var(--fr2) 70%,#2a2118)}" +
    ".face.ph .pn{font:800 13px/1.3 'Zen Maru Gothic',sans-serif;color:#2a2118;padding:0 4px}" +
    ".face.ph .wip{font:700 11px/1.2 'Zen Maru Gothic',sans-serif;color:#8a7c69}" +
    ".r1{--fr:repeating-linear-gradient(100deg,#c49a6c 0 6px,#b08457 6px 11px);--fr2:#b08457}" +
    ".r2{--fr:linear-gradient(135deg,#d7dde3,#a7b0ba 50%,#e4e8ec);--fr2:#7f8a96}" +
    ".r3{--fr:linear-gradient(135deg,#f3d77e,#d9a521 50%,#f6e3a1);--fr2:#b8860b}" +
    ".r4{--fr:linear-gradient(135deg,#f6b6c8,#f5d77a,#9fd8c2,#9fc3ea,#d4b8f0);--fr2:#c07aa0}" +
    ".r5{--fr:linear-gradient(135deg,#3b1f5c,#8a1c2b 50%,#d9a521);--fr2:#5c2a7a}" +
    ".it-c.no .face.ph::before{background:#efe7d6}" +
    ".it-sets{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px;margin-top:10px}" +
    ".it-set{background:var(--card,#fffdf7);border:2px solid var(--line,#e6d9bf);border-radius:16px;padding:12px 14px}" +
    ".it-set.done{border-color:var(--kin,#d9a521);background:color-mix(in srgb,#f5d77a 18%,var(--card,#fffdf7))}" +
    ".it-set h4{margin:0 0 6px;font:900 16px/1.3 'Zen Maru Gothic',sans-serif;display:flex;justify-content:space-between;gap:8px}" +
    ".it-set h4 span{font-size:13px;color:var(--sub,#6f6151);white-space:nowrap}" +
    ".it-set ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}" +
    ".it-set li{font-size:13px;font-weight:700;padding:3px 10px;border-radius:99px;background:color-mix(in srgb,var(--line,#e6d9bf) 60%,transparent)}" +
    ".it-set li.y{background:#1d3557;color:#fff}" +
    ".it-shelf{background:var(--card,#fffdf7);border:2px solid var(--line,#e6d9bf);border-radius:18px;padding:14px 16px;margin:0 0 14px}" +
    ".it-shelf h3{margin:0 0 4px;font:800 21px/1.2 'Shippori Mincho B1',serif}" +
    ".it-shelf .lock{color:var(--sub,#6f6151);font-weight:700;margin:6px 0 2px}" +
    ".it-shop{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:10px}" +
    ".it-item{display:flex;gap:10px;align-items:center;padding:10px;border-radius:14px;border:2px solid var(--line,#e6d9bf);background:var(--bg,#fbf5e8);cursor:pointer;font:inherit;color:inherit;text-align:left}" +
    ".it-item .face{width:52px;flex:none;border-radius:6px}.it-item .face.ph .q{font-size:22px}" +
    ".it-item b{display:block;font-size:14.5px;line-height:1.3}" +
    ".it-item .pr{font-weight:900;color:#8a6200;font-size:14px}" +
    ".it-item .st{font-size:12px;color:var(--sub,#6f6151)}" +
    ".it-item[aria-disabled=true]{opacity:.55}" +
    ".it-note{color:var(--sub,#6f6151);font-size:15px;margin:0 0 14px}" +
    ".it-rule{color:var(--sub,#6f6151);font-size:15px;line-height:1.6;margin:0 0 14px}" +
    ".it-rule h3{margin:0 0 4px;font-size:16px;font-weight:900;color:var(--ink,#2b2622)}" +
    ".it-rule ul{margin:0 0 12px;padding-left:1.4em;list-style:disc}.it-rule li{margin:0 0 4px}.it-rule .n{white-space:nowrap}" +
    ".it-rule summary{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:4px 16px;border-radius:99px;border:2px solid var(--line,#e6d9bf);background:var(--card,#fffdf7);color:var(--ink,#2b2622);font-weight:900;cursor:pointer;list-style:none}" +
    ".it-rule summary::-webkit-details-marker{display:none}.it-rule[open] summary{margin-bottom:12px}.it-rule[open] .ar{transform:rotate(180deg)}" +
    ".it-over{position:fixed;inset:0;z-index:9500;background:rgba(20,32,46,.55);display:flex;align-items:center;justify-content:center;padding:16px}" +
    ".it-pan{background:var(--card,#fffdf7);color:var(--ink,#2a2118);border-radius:22px;max-width:640px;width:100%;max-height:92vh;overflow:auto;padding:20px;display:grid;grid-template-columns:minmax(0,220px) 1fr;gap:20px;position:relative}" +
    "@media(max-width:560px){.it-pan{grid-template-columns:1fr}.it-pan .face{max-width:220px;margin:0 auto}}" +
    ".it-pan .x{position:absolute;right:10px;top:10px;width:40px;height:40px;border-radius:50%;border:2px solid var(--line,#e6d9bf);background:var(--card,#fffdf7);color:inherit;font-size:18px;cursor:pointer}" +
    ".it-pan h3{margin:0 40px 4px 0;font:900 24px/1.25 'Zen Maru Gothic',sans-serif}" +
    ".it-pan .rs{color:#c28a00;font-size:18px;letter-spacing:2px;margin:0 0 8px}" +
    ".it-pan .tg{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}" +
    ".it-pan .tg span{font-size:13px;font-weight:700;padding:3px 10px;border-radius:99px;background:color-mix(in srgb,var(--line,#e6d9bf) 70%,transparent)}" +
    ".it-pan p{margin:0 0 12px;line-height:1.75}" +
    ".it-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;font:900 16px/1.2 'Zen Maru Gothic',sans-serif;min-height:48px;padding:10px 20px;border-radius:99px;border:2px solid #1d3557;background:#1d3557;color:#fff;cursor:pointer;text-decoration:none;margin:4px 8px 4px 0}" +
    ".it-btn.sub{background:transparent;color:var(--ink,#2a2118);border-color:var(--line,#e6d9bf)}" +
    ".it-btn[disabled]{opacity:.45;cursor:default}" +
    ".it-hint{background:color-mix(in srgb,#9fc3ea 22%,transparent);border-radius:12px;padding:10px 12px;font-weight:700}" +
    ".it-get{text-align:center;grid-template-columns:1fr}.it-get .face{max-width:240px;margin:0 auto;animation:it-pop .6s cubic-bezier(.2,1.4,.4,1)}" +
    ".it-get h3{margin:4px 0}" +
    "@keyframes it-pop{0%{transform:scale(.3) rotate(-8deg);opacity:0}100%{transform:none;opacity:1}}" +
    "@media(prefers-reduced-motion:reduce){.it-get .face{animation:none}.face{transition:none}}" +
    ".it-try{margin:22px 0 0;padding:12px 14px;border:2px dashed #d8452f;border-radius:16px}" +
    ".it-try b{color:#d8452f}" +
    ".it-nudge{margin:0 0 12px;background:#1d3557;color:#fff;font:800 17px/1.5 'Zen Maru Gothic',sans-serif;padding:12px 22px;border-radius:18px;box-shadow:0 6px 18px rgba(0,0,0,.25);text-align:center}.it-nudge.fl{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:9550;max-width:92vw}" +
    ".hk-bar.it-stbar{flex-wrap:wrap;padding-top:0}" +
    ".it-stat{flex:0 0 100%;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:34px;padding:6px 8px 4px;margin-bottom:2px;border-bottom:1px dashed #e6d9bf;font:800 13px/1.2 'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif;color:#6b4c00}" +
    ".hk-bar .it-stat .c{flex:0 0 auto;max-width:none;flex-direction:row;align-items:center;gap:4px;background:#fff6d8;border:2px solid #e9c95c;border-radius:99px;padding:2px 10px;font:900 14px/1.2 'Zen Maru Gothic',sans-serif;color:#6b4c00;cursor:pointer}.it-stat .c b{font-size:16px}.it-stat .c small{font-size:11px}" +
    ".it-stat .t{display:flex;align-items:center;gap:5px;white-space:nowrap}.it-stat .t:empty{display:none}" +
    ".it-stat.kz .t,.it-stat.bs .t{background:#fff6d8;border:2px solid #e9c95c;border-radius:99px;padding:1px 10px 1px 3px}.it-stat.bs .t{padding-left:10px}" +
    ".it-stat .t img{height:26px;width:auto;border-radius:4px}.it-stat .t b{color:#8a5a00;font-size:15px}.it-stat .t i{font-style:normal;font-weight:900;font-variant-numeric:tabular-nums;color:#8a5a00}" +
    ".it-stat .t em{font-style:normal}@media (max-width:359px){.it-stat{padding:3px 4px 2px}.hk-bar .it-stat .c small,.it-stat .t em{display:none}}" +
    "body.hk-has-bar.it-stat-on{padding-bottom:124px}body.it-stat-on .bd-float{bottom:118px}body.it-stat-on .it-nudge.fl{bottom:126px}" +
    "@media (prefers-color-scheme:dark){.it-stat{border-color:#2f425a}}" +
    ".it-kozuchi:after{content:'';display:block;clear:both}.it-kozuchi img.kz{float:left;width:110px;margin:0 14px 6px 0;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,.18);cursor:zoom-in}" +
    ".it-kozuchi.off>*:not(img.kz){filter:grayscale(1);opacity:.6}.it-kozuchi.off img.kz{filter:grayscale(1);opacity:.6}" +
    ".it-kzcard{position:fixed;right:10px;top:52px;z-index:9500;width:104px;background:#fff6d8;border:2px solid #e9c95c;border-radius:12px;padding:5px;box-shadow:0 4px 14px rgba(0,0,0,.22);text-align:center;pointer-events:none;font:800 13px/1.35 'Zen Maru Gothic',sans-serif;color:#6b4c00}" +
    ".it-kzcard img{display:block;width:100%;border-radius:7px}.it-kzcard span{display:block;margin-top:4px}.it-kzcard b{color:#8a5a00;font-size:15px}" +
    ".it-boost{position:fixed;right:10px;top:10px;z-index:9500;background:#fff6d8;border:2px solid #e9c95c;color:#6b4c00;font:800 14px/1 'Zen Maru Gothic',sans-serif;padding:7px 12px;border-radius:99px;box-shadow:0 3px 10px rgba(0,0,0,.15);pointer-events:none}.it-boost b{color:#8a5a00;font-size:16px}" +
    ".it-nudge{position:relative;padding-right:46px!important}.it-nudge .nx{position:absolute;right:4px;top:4px;width:36px;height:36px;border:0;background:none;color:#fff;font-size:18px;cursor:pointer}" +
    ".it-away{flex:0 0 100%;box-sizing:border-box;position:relative;background:#1d3557;color:#fff;border-radius:12px;margin:2px 0 4px;padding:9px 46px 9px 14px;font:700 14px/1.5 'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif}.it-away p{margin:0;text-align:left}.it-away b{color:#f5d77a}.it-away small{font-size:12px}" +
    ".hk-bar .it-away .nx,.it-away .nx{position:absolute;right:2px;top:2px;width:42px;height:42px;max-width:none;border:0;background:none;color:#fff;font-size:18px;padding:0;display:block;cursor:pointer}.it-away.fl{position:fixed;left:8px;right:8px;bottom:8px;z-index:9550}" +
    "body.it-away-on .bd-float.bd-corner:not(.bd-free){margin-bottom:var(--it-away,0)}body.it-away-on::after{content:'';display:block;height:var(--it-away,0)}" +
    ".it-nudge b{color:#f5d77a;font-size:20px}.it-nudge span{font-size:15px;font-weight:700}" +
    /* コインのお知らせは右上のすみに小さく（問題文に重ならないように。2026-12-21 Museの報告） */
    ".it-toast{position:fixed;right:8px;top:4px;z-index:9600;background:#fff6d8;border:2px solid #e9c95c;color:#6b4c00;font:900 14px/1.3 'Zen Maru Gothic',sans-serif;padding:4px 12px;border-radius:16px;width:max-content;max-width:min(260px,calc(100vw - 16px));box-sizing:border-box;text-align:center;box-shadow:0 3px 10px rgba(0,0,0,.12);animation:it-up 1.3s ease-out forwards;pointer-events:none}" +
    "@keyframes it-up{0%{opacity:0;transform:translateY(-6px)}15%{opacity:1;transform:translateY(0)}75%{opacity:1}100%{opacity:0;transform:translateY(-8px)}}" +
    ".it-f .lb{align-self:center;font-weight:800;font-size:14px;color:var(--sub,#6f6151);margin-right:2px}" +
    ".it-flip{position:relative;width:min(360px,88vw)}" +
    ".it-grid.wide{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}" +
    ".it-mini{cursor:pointer}.it-mini .in{position:relative;aspect-ratio:360/495;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.3,1.2,.4,1)}" +
    ".it-mini .in.flip{transform:rotateY(180deg)}" +
    ".it-mini .fr,.it-mini .bk{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:10px;overflow:hidden}" +
    ".it-mini .fr .face{height:100%;aspect-ratio:auto}" +
    ".it-mini .bk{transform:rotateY(180deg);background:var(--fr);padding:8px}" +
    ".it-mini .bi{height:100%;overflow:auto;background:#fffdf7;color:#2a2118;border-radius:7px;padding:10px;text-align:left}" +
    ".it-mini .bi h3{margin:0;font:900 16px/1.3 'Zen Maru Gothic',sans-serif}.it-mini .bi .rs{color:#c28a00;font-size:13px;margin:1px 0 5px}" +
    ".it-mini .bi .tg{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 6px}.it-mini .bi .tg span{font-size:11px;font-weight:700;padding:1px 7px;border-radius:99px;background:#efe6d3}" +
    ".it-mini .bi .ex{margin:0 0 6px;font-size:13px;line-height:1.6}.it-mini .bi .st2{font-size:12px;font-weight:700;margin:0 0 6px}" +
    ".it-mini .bi .it-btn{min-height:36px;font-size:13px;padding:6px 10px;width:100%;margin:2px 0 0}.it-mini .qw{font-size:11px;color:#6f6151;margin:4px 0 0}" +
    ".it-flip .x{position:absolute;right:-6px;top:-6px;z-index:3;width:40px;height:40px;border-radius:50%;border:2px solid var(--line,#e6d9bf);background:var(--card,#fffdf7);color:var(--ink,#2a2118);font-size:18px;cursor:pointer}" +
    ".it-flip .in{position:relative;aspect-ratio:360/495;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.3,1.2,.4,1);cursor:pointer;outline:none}" +
    ".it-flip .in.flip{transform:rotateY(180deg)}" +
    ".it-flip .in:focus-visible{outline:3px solid var(--kin,#d9a521);outline-offset:6px;border-radius:14px}" +
    ".it-flip .fr,.it-flip .bk{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.35)}" +
    ".it-flip .fr .face{height:100%;aspect-ratio:auto;border-radius:14px}" +
    ".it-flip .bk{transform:rotateY(180deg);background:var(--fr);padding:12px}" +
    ".it-flip .bi{height:100%;overflow:auto;background:#fffdf7;color:#2a2118;border-radius:10px;padding:16px 16px 14px;text-align:left}" +
    ".it-flip .bi h3{margin:0;font:900 22px/1.3 'Zen Maru Gothic',sans-serif}" +
    ".it-flip .bi .rs{color:#c28a00;letter-spacing:2px;margin:2px 0 8px}" +
    ".it-flip .bi .tg{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 10px}.it-flip .bi .tg span{font-size:12.5px;font-weight:700;padding:2px 9px;border-radius:99px;background:#efe6d3}" +
    ".it-flip .bi .ex{margin:0 0 10px;line-height:1.75;font-size:15.5px}.it-flip .bi .st2{font-weight:700;font-size:14px;margin:0 0 8px}" +
    ".it-flip .bi .it-btn{margin:4px 0 0;width:100%}.it-flip .qw{font-size:13px;color:#6f6151;margin:6px 0 0}" +
    ".it-flip .tip{text-align:center;color:#fff;font-weight:800;margin:12px 0 0;text-shadow:0 1px 3px rgba(0,0,0,.5)}" +
    "@media(prefers-reduced-motion:reduce){.it-flip .in{transition:none}}" +
    ".it-chest{position:relative;overflow:hidden;background:#313131;color:#fff;border-radius:24px;padding:22px 14px 24px;width:min(680px,95vw);text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.5)}" +
    ".it-chest .t1,.it-chest h3,.it-chest .t2{position:relative;z-index:2}.it-chest .t1{margin:0;font-weight:900;color:#f5d77a}.it-chest h3{margin:4px 0 2px;font:900 22px/1.35 'Zen Maru Gothic',sans-serif}.it-chest .t2{margin:0 0 6px;color:#cfcfcf;font-size:14px;min-height:1.2em}" +
    ".it-chest .row{display:flex;justify-content:center;gap:clamp(0px,2vw,18px);margin-top:8px}" +
    ".it-chest .ch{position:relative;background:none;border:0;padding:0;cursor:pointer;width:clamp(96px,28vw,200px);animation:it-bob 1.6s ease-in-out infinite;border-radius:16px}" +
    ".it-chest .ch:hover,.it-chest .ch:focus-visible{outline:3px solid #f5d77a;outline-offset:-6px}" +
    ".it-chest .spr{display:block;width:100%;mix-blend-mode:lighten;aspect-ratio:1;background-size:2000% 100%;background-position:0 0;background-repeat:no-repeat}" +
    ".it-chest .picked .ch:not(.pick),.it-chest.picked .ch:not(.pick){opacity:.2;filter:grayscale(1);animation:none;transition:opacity .4s}" +
    ".it-chest.picked .ch.pick{animation:it-shake .9s ease-in-out}" +
    ".it-chest .ch::before{content:'';position:absolute;inset:-18%;border-radius:50%;opacity:0;pointer-events:none;-webkit-mask:radial-gradient(circle,transparent 40%,#000 58%);mask:radial-gradient(circle,transparent 40%,#000 58%)}.it-chest .ch.pick{outline:none!important}" +
    ".it-chest.picked .ch.g3::before{background:radial-gradient(circle,rgba(255,215,90,1) 45%,rgba(255,200,60,.6) 60%,rgba(255,200,60,0) 72%);animation:it-halo 1.4s .9s ease-out forwards}" +
    ".it-chest.picked .ch.g2::before{background:radial-gradient(circle,rgba(220,232,245,1) 45%,rgba(200,215,230,.6) 60%,rgba(200,215,230,0) 72%);animation:it-halo 1.4s .9s ease-out forwards}" +
    ".it-chest.picked .ch.g4::before{background:conic-gradient(#ff8fb1,#ffd36e,#9be7a5,#8fd3ff,#c9a2ff,#ff8fb1);filter:blur(10px);animation:it-halo 1.4s .9s ease-out forwards,it-spin 2s linear .9s infinite}" +
    ".it-chest.picked .ch.pick .spr{position:relative;animation:it-open 1.6s steps(19) .9s forwards}" +
    ".it-chest.picked .ch.g4 .spr{position:relative;animation:it-open 1.6s steps(19) .9s forwards,it-rain 1s linear 1.3s infinite}" +
    "@keyframes it-open{from{background-position:0 0}to{background-position:100% 0}}" +
    "@keyframes it-rain{from{filter:hue-rotate(0deg) saturate(1.4)}to{filter:hue-rotate(360deg) saturate(1.4)}}" +
    "@keyframes it-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}" +
    "@keyframes it-shake{0%,100%{transform:rotate(0) scale(1)}15%{transform:rotate(-12deg) scale(1.08)}30%{transform:rotate(11deg) scale(1.08)}45%{transform:rotate(-9deg) scale(1.1)}60%{transform:rotate(8deg) scale(1.1)}75%{transform:rotate(-5deg) scale(1.12)}90%{transform:rotate(3deg) scale(1.15)}}" +
    "@keyframes it-halo{0%{opacity:0;transform:scale(.4)}100%{opacity:1;transform:scale(1.25)}}" +
    "@keyframes it-spin{to{rotate:360deg}}" +
    "@media(prefers-reduced-motion:reduce){.it-chest .ch{animation:none}}" +
    ".it-empty{color:var(--sub,#6f6151);font-weight:700}";
  function addCss() { if (document.getElementById("it-css")) return; var s = document.createElement("style"); s.id = "it-css"; s.textContent = css; document.head.appendChild(s); }

  function face(c, show) {
    if (show && c.img) return '<div class="face r' + c.rarity + '"><img src="' + BASE + esc(c.img) + '?v=' + esc(DATA.version) + '" alt="' + esc(c.name) + '" loading="lazy"></div>';
    if (show) return '<div class="face ph r' + c.rarity + '"><span class="pn">' + esc(c.name) + '</span><span class="wip">絵はじゅんび中</span></div>';
    return '<div class="face ph r' + c.rarity + '"><span class="q">？</span></div>';
  }
  function hintOf(c) {
    if (c.rarity === 5) return "なぞのカード。ほかのカードをぜんぶあつめると…？";
    return "【" + c.era + "】のカード。" + c.era + "の問題や相談役などで、ステージか章を1つクリアすると、骨董屋（お宝カードを買う）にたなが開いて買えるようになるよ。";
  }

  /* ---------- 画面 ---------- */
  var ruleOpen = false; /* コインの説明：ふだんは閉じておく（2026-12-25 木野さん）。描き直しても開け閉めはそのまま */
  var root = null, view = "zukan", fEra = "", fField = "", fSort = "id", fOwn = "", fAll = false;
  function mount(el, o) {
    root = el; opts = o || {}; addCss();
    loadData(function () { startLedger(); draw(); claimSets(); });
  }
  function refresh() { try { boostBadge(); } catch (e) { } if (root && DATA) draw(); }
  function draw() {
    if (!root) return;
    if (!player()) { root.innerHTML = '<p class="it-empty">右上で「のん」か「お試し」をえらぶと、図鑑と骨董屋が使えるよ。</p>'; return; }
    var s = load();
    root.innerHTML = '<div class="it"><div class="it-top"><div class="it-seg">' +
      '<button type="button" data-v="zukan" class="' + (view === "zukan" ? "on" : "") + '">📚 図鑑</button>' +
      '<button type="button" data-v="shop" class="' + (view === "shop" ? "on" : "") + '">🏺 骨董屋<small>（お宝カードを買う）</small></button></div>' +
      '<div class="it-coin" title="クイズでたまるコイン">🪙 <b>' + s.coins + '</b><small>コイン</small></div></div>' +
      '<div class="it-body">' + (view === "zukan" ? zukan(s) : shop(s)) + '</div>' + (opts.preview || ADM() ? tryPanel() : "") + '</div>';
  }
  function zukan(s) {
    var cs = DATA.cards, own = cs.filter(function (c) { return s.own[c.id]; }).length;
    var h = '<details class="it-rule"' + (ruleOpen ? " open" : "") + '><summary>🪙 コインのため方・使い方<span class="ar" aria-hidden="true">🔽</span></summary><h3>🪙 コインのため方</h3><ul>' +
      '<li>クイズで1回目に正解すると <span class="n">🪙+10</span></li>' +
      '<li>きのうまでにまちがえた問題を、復習で1回目に正解すると「思い出せた！」で、おまけの <span class="n">🪙+10</span>（1問につき1回）</li>' +
      '<li>90秒以内に答えつづけて' + FOCUS_GACHA_MIN + '分たつと、1日1回「集中ガチャ」で宝箱がひとつ（ほかのタブに行くと0分から）。たなが開いている時代のカードが出る（開いているたながなければ 🪙+50）</li>' +
      '<li>相棒が出世してもコインがもらえる</li>' +
      '<li>🎁 はじめての宝箱：「天下統一の相談役」の第1章「織田信長」をクリアすると、安土・桃山のカードが1枚もらえる（1人1回）</li>' +
      '</ul><h3>🏺 コインの使い方</h3><ul>' +
      '<li>上の「骨董屋（お宝カードを買う）」をおすと、コインでカードを買える</li>' +
      '<li>各時代の問題でも相談役でも、ステージか章を1つクリアすると、その時代のたなが開く</li>' +
      '</ul></details>';
    h += '<div class="it-prog"><div class="t"><span>集めたカード</span><span><b>' + own + '</b> / ' + cs.length + '</span></div><div class="it-bar"><i style="width:' + (own / cs.length * 100) + '%"></i></div></div>';
    h += '<div class="it-f" data-f="era"><button type="button" data-x="" class="' + (fEra ? "" : "on") + '">ぜんぶ</button>' + DATA.eras.filter(function (e) { return cs.some(function (c) { return c.era === e; }); }).map(function (e) {
      var a = cs.filter(function (c) { return c.era === e; }), n = a.filter(function (c) { return s.own[c.id]; }).length;
      return '<button type="button" data-x="' + esc(e) + '" class="' + (fEra === e ? "on" : "") + '">' + esc(e) + '<small>' + n + '/' + a.length + '</small></button>';
    }).join("") + '</div>';
    h += '<div class="it-f" data-f="field"><button type="button" data-x="" class="' + (fField ? "" : "on") + '">すべての分野</button>' + DATA.fields.map(function (f) {
      return '<button type="button" data-x="' + esc(f) + '" class="' + (fField === f ? "on" : "") + '">' + esc(f) + '</button>';
    }).join("") + '</div>';
    h += '<div class="it-f" data-f="sort"><span class="lb">ならべかた</span>' + [["id", "番号順"], ["hi", "レア度が高い順 ★4→★1"], ["lo", "レア度が低い順 ★1→★4"]].map(function (o) {
      return '<button type="button" data-x="' + o[0] + '" class="' + (fSort === o[0] ? "on" : "") + '">' + o[1] + '</button>';
    }).join("") + '<button type="button" data-own="1" class="' + (fOwn ? "on" : "") + '">もっているカードだけ</button>' +
      (opts.preview ? '<button type="button" data-allflip="1" class="' + (fAll ? "on" : "") + '">🔄 カードを全部めくる</button>' : "") + '</div>';
    var list = cs.filter(function (c) {
      if (fEra && c.era !== fEra) return false;
      if (fField && c.mainField !== fField && c.subFields.indexOf(fField) < 0) return false;
      if (fOwn && !s.own[c.id]) return false;
      return true;
    });
    if (fSort !== "id") list = list.slice().sort(function (a, b) { return (fSort === "hi" ? b.rarity - a.rarity : a.rarity - b.rarity) || (a.id < b.id ? -1 : 1); });
    h += list.length ? '<div class="it-grid' + (fAll ? " wide" : "") + '">' + list.map(function (c) {
      var y = !!s.own[c.id];
      if (fAll && y) return '<div class="it-c y it-mini" data-mini="' + c.id + '"><div class="in flip"><div class="fr">' + face(c, true) + '</div>' + backHtml(c, s) + '</div></div>';
      return '<button type="button" class="it-c ' + (y ? "y" : "no") + '" data-id="' + c.id + '">' + face(c, y) + '<span class="nm">' + (y ? esc(c.name) : "？？？") + '</span></button>';
    }).join("") + '</div>' : '<p class="it-empty">この組み合わせのカードはないよ。</p>';
    if (DATA.sets.length) h += '<h3 class="sh">🎴 セットをそろえよう</h3><div class="it-sets">' + DATA.sets.map(function (st) {
      var n = st.cards.filter(function (id) { return s.own[id]; }).length, done = n === st.cards.length;
      return '<div class="it-set' + (done ? " done" : "") + '"><h4>' + esc(st.name) + '<span>' + (done ? "そろった！" : n + "/" + st.cards.length) + '・🪙' + st.rewardCoins + '</span></h4><ul>' +
        st.cards.map(function (id) { var c = byId(id), y = s.own[id]; return '<li class="' + (y ? "y" : "") + '">' + (y ? esc(c.name) : "？") + '</li>'; }).join("") + '</ul></div>';
    }).join("") + '</div>';
    return h;
  }
  function shop(s) {
    var h = '<p class="it-note">クイズでためたコインで、まだもっていないカードを買えるよ。各時代の問題でも相談役でも、ステージか章を1つクリアすると、その時代のたなが開くよ。</p>';
    var nOpen = DATA.cards.filter(function (c) { return c.rarity < 5 && s.shop[c.era]; }).length;
    h += '<div class="it-shelf it-mys"><h3>🎁 ふしぎな宝箱</h3><p class="lock">開いているたなのカードから1枚。★1〜★4のどれが出るかはお楽しみ。もう持っているカードが出たら、骨董屋の値段の半分がコインでもどるよ。</p>' +
      (nOpen ? '<button type="button" class="it-btn" data-boxbuy="1"' + (s.coins >= BOX_PRICE ? "" : " disabled") + '>🎁 ' + BOX_PRICE + ' コインで買う</button>' + (s.coins >= BOX_PRICE ? "" : '<span class="lock" style="margin-left:6px">あと ' + (BOX_PRICE - s.coins) + ' コイン</span>')
        : '<p class="lock">まだ開いているたながないよ。各時代の問題か相談役で、ステージか章を1つクリアしよう。</p>') + '</div>';
    h += kozuchiShelf(s);
    DATA.eras.forEach(function (e) {
      if (!DATA.cards.some(function (c) { return c.era === e; })) return;
      var open = !!s.shop[e], left = DATA.cards.filter(function (c) { return c.era === e && !s.own[c.id]; });
      h += '<div class="it-shelf"><h3>' + (open ? "🏺 " : "🔒 ") + esc(e) + 'のたな</h3>';
      if (!open) h += '<p class="lock">' + esc(e) + 'の問題や相談役などで、ステージか章を1つクリアすると、たなが開くよ。</p>';
      else if (!left.length) h += '<p class="lock">この時代はぜんぶそろった！</p>';
      else h += '<div class="it-shop">' + left.map(function (c) {
        var p = rar(c).shopPrice, ok = s.coins >= p;
        return '<button type="button" class="it-item" data-buy="' + c.id + '" aria-disabled="' + (!ok) + '">' + face(c, false) +
          '<span><b>' + esc(c.name) + '</b><span class="pr">🪙 ' + p + '</span><br><span class="st">' + stars(c) + '</span>' + (ok ? "" : '<br><span class="st">あと ' + (p - s.coins) + ' コイン</span>') + '</span></button>';
      }).join("") + '</div>';
      h += '</div>';
    });
    return h;
  }
  function tryPanel() {
    return '<div class="it-try"><b>' + (ADM() ? "🔑 管理人パネル（管理人の記録だけが変わる）" : "ためしパネル（このページだけ）") + '</b><br>' +
      (ADM() && window.BUDDY && BUDDY.addXp ? '<button type="button" class="it-btn sub" data-t="xp10">🐾 相棒の経験値 +10</button><button type="button" class="it-btn sub" data-t="xp100">🐾 経験値 +100</button>' : "") +
      '<button type="button" class="it-btn sub" data-t="c100">🪙 +100</button><button type="button" class="it-btn sub" data-t="c1000">🪙 +1000</button>' +
      '<button type="button" class="it-btn sub" data-t="promo">🎉 出世ボーナス（若年寄）</button><button type="button" class="it-btn sub" data-t="gacha">🎉 大老の宝箱</button>' +
      '<button type="button" class="it-btn sub" data-t="all">🎴 ぜんぶ持っている状態にする</button><button type="button" class="it-btn sub" data-t="open">🏺 たなを全部あける</button><button type="button" class="it-btn sub" data-t="reset">↩ さいしょにもどす</button></div>';
  }

  /* ---------- ダイアログ ---------- */
  function modal(html, cls) {
    addCss();
    var o = document.createElement("div"); o.className = "it-over";
    o.innerHTML = '<div class="it-pan ' + (cls || "") + '" role="dialog" aria-modal="true"><button type="button" class="x" aria-label="とじる">✕</button>' + html + '</div>';
    document.body.appendChild(o);
    function close() { o.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    o.addEventListener("click", function (e) { if (e.target === o || e.target.closest(".x,[data-close]")) close(); });
    var f = o.querySelector(".x"); f && f.focus();
    return { el: o, close: close };
  }
  function detail(id) {
    var c = byId(id), s = load(), y = !!s.own[id];
    if (y) { flipCard(c, s); return; }
    var tags = c.rarity === 5 ? "" : '<div class="tg"><span>' + esc(c.era) + '</span><span>' + esc(c.mainField) + '</span></div>';
    var p = rar(c).shopPrice, open = c.era && s.shop[c.era];
    var body = '<h3>？？？</h3><div class="rs">' + stars(c) + '</div>' + tags + '<p class="it-hint">💡 ' + esc(hintOf(c)) + '</p>' +
      (p == null ? "" : open
        ? '<button type="button" class="it-btn" data-buy="' + id + '"' + (s.coins >= p ? "" : " disabled") + '>🏺 骨董屋で買う（🪙' + p + '）</button>' + (s.coins >= p ? "" : '<p style="font-size:14px">あと ' + (p - s.coins) + ' コイン</p>')
        : '<p style="font-size:14px;color:var(--sub,#6f6151)">' + esc(c.era) + 'のステージをクリアすると、骨董屋で買えるようになるよ。</p>');
    var m = modal(face(c, false) + '<div>' + body + '</div>');
    m.el.addEventListener("click", function (e) { var b = e.target.closest("[data-buy]"); if (b && !b.disabled) { m.close(); confirmBuy(b.dataset.buy); } });
  }
  /* 持っているカード：タップするとめくれて、うらに説明と関連問題 */
  function backHtml(c, s) {
    var tags = c.rarity === 5 ? "" : '<div class="tg"><span>' + esc(c.era) + '</span>' + (c.period && c.period !== c.era ? '<span>' + esc(c.period) + '</span>' : "") + '<span>' + esc(c.mainField) + '</span>' +
      c.subFields.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join("") + '</div>';
    var sets = DATA.sets.filter(function (st) { return st.cards.indexOf(c.id) >= 0; }).map(function (st) { return "🎴 " + st.name; }).join("　");
    var qn = c.quizWord && window.KOTOBA_HYOU ? KOTOBA_HYOU.count(c.quizWord) : 0;
    var q = qn ? '<a class="it-btn" href="' + BASE + 'play.html?word=' + encodeURIComponent(c.quizWord) + '">▶ 関連問題をとく（' + qn + '問）</a>' +
      (c.quizWord !== c.name ? '<p class="qw">「' + esc(c.quizWord) + '」が出てくる問題</p>' : "") : "";
    var back = '<div class="bk r' + c.rarity + '"><div class="bi"><h3>' + esc(c.name) + '</h3><div class="rs">' + stars(c) + '</div>' + tags +
      '<p class="ex">' + esc(c.explanation) + '</p>' + (sets ? '<p class="st2">' + esc(sets) + '</p>' : "") + q +
      (s.own[c.id] > 1 ? '<p class="qw">これまでに ' + s.own[c.id] + ' 回手に入れたよ</p>' : "") + '</div></div>';
    return back;
  }
  function flipCard(c, s) {
    var back = backHtml(c, s);
    var o = document.createElement("div"); o.className = "it-over it-flipov";
    o.innerHTML = '<div class="it-flip" role="dialog" aria-modal="true" aria-label="' + esc(c.name) + '"><button type="button" class="x" aria-label="とじる">✕</button>' +
      '<div class="in" tabindex="0"><div class="fr">' + face(c, true) + '</div>' + back + '</div><p class="tip">👆 カードをタップするとめくれるよ</p></div>';
    addCss(); document.body.appendChild(o);
    var inner = o.querySelector(".in");
    function close() { o.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") close(); else if ((e.key === "Enter" || e.key === " ") && document.activeElement === inner) { e.preventDefault(); inner.classList.toggle("flip"); } }
    document.addEventListener("keydown", onKey);
    o.addEventListener("click", function (e) {
      if (e.target === o || e.target.closest(".x")) { close(); return; }
      if (e.target.closest("a")) return;
      if (e.target.closest(".in")) inner.classList.toggle("flip");
    });
    inner.focus();
  }
  function confirmBuy(id) {
    var c = byId(id), s = load(), p = rar(c).shopPrice;
    if (s.coins < p) { detail(id); return; }
    var m = modal('<div style="grid-column:1/-1"><h3>「' + esc(c.name) + '」を買う？</h3><p>🪙 ' + p + ' コインつかうよ（いま ' + s.coins + ' → ' + (s.coins - p) + '）</p>' +
      '<button type="button" class="it-btn" data-ok>買う！</button><button type="button" class="it-btn sub" data-close>やめる</button></div>');
    m.el.querySelector("[data-ok]").onclick = function () {
      var s2 = load(); if (s2.coins < p || s2.own[id]) { m.close(); return; }
      s2.coins -= p; save(s2); coinLog("骨董屋で買った", c.name, -p, s2.coins); m.close(); reveal(grant(id, "骨董屋で買った", "🪙" + p + " つかった"), "骨董屋で手に入れた！", checkSecret);
    };
  }
  function reveal(r, title, after, extra) {
    if (!r) { if (after) after(); return; }
    var c = r.card;
    var m = modal(face(c, true) + '<div><p style="margin:0;font-weight:900;color:#c28a00">' + esc(title || "カードを手に入れた！") + '</p><h3>' + esc(c.name) + '</h3><div class="rs">' + stars(c) + '</div>' +
      (r.dup ? '<p>もう持っているカードだったので、🪙' + r.coins + ' コインに変わったよ。</p>' : '<p>図鑑に入ったよ！</p>') + setsHtml(r.sets || []) + (extra || "") +
      '<button type="button" class="it-btn" data-close>OK</button></div>', "it-get");
    if (after) { var obs = new MutationObserver(function () { if (!m.el.isConnected) { obs.disconnect(); after(); } }); obs.observe(document.body, { childList: true }); }
  }

  /* ---------- シークレット：ほかのカードがぜんぶそろったら ---------- */
  function checkSecret() {
    if (!DATA) return;
    var s = load(), sec = DATA.cards.filter(function (c) { return c.rarity === 5; })[0];
    if (!sec || s.own[sec.id]) return;
    var rest = DATA.cards.filter(function (c) { return c.rarity < 5; });
    if (rest.length && rest.every(function (c) { return s.own[c.id]; })) {
      setTimeout(function () { reveal(grant(sec.id, "ぜんぶあつめた（シークレット）"), "🎉 ぜんぶあつめた！ なぞのカードがあらわれた！"); }, 300);
    }
  }

  /* ---------- ゲームとのつなぎ ---------- */
  var COIN = 10;
  var SIM_ERA = { "sim-genshi": "genshi", "sim-asuka": "asuka", "sim-nara": "nara", "sim-heian": "heian", "sim-genpei": "kamakura", "sim-mongol": "kamakura",
    "sim-nanboku": "muromachi", "muromachi-soudan": "muromachi", "sim-tenka": "azuchi", "hiyoshimaru": "azuchi", "sim-ieyasu": "edo1", "sim-sakoku": "edo1",
    "sim-yoshimune": "edo2", "sim-tanuma": "edo2", "edo2-soudan": "edo2", "sim-edomachi": "edo2", "sim-edobunka": "edo2", "sim-tenpo": "edo2", "bakumatsu-soudan": "bakumatsu", "sim-ito": "meiji", "sim-nisshin": "meiji", "sim-taisen": "taisho", "sim-war2": "showa1", "sim-sengo": "showa2" };
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function toast(t, ms) {
    addCss();
    var e = document.createElement("div"); e.className = "it-toast"; e.textContent = t; e.style.animationDuration = (ms || 1300) + "ms"; document.body.appendChild(e);
    setTimeout(function () { e.remove(); }, ms || 1300);
  }
  /* 1回目で正解：コイン（同じ問題は1日1回まで。相棒の経験値と同じ考え方） */
  var RECALL = 10;
  /* 朝のボーナスタイム：6:00〜7:30 は問題に正解したときのコイン（思い出せたボーナスもふくむ）が2倍（2026-12-09 木野さん）。端末の時計で判定 */
  var MORNING = [6 * 60, 7 * 60 + 30];
  function isMorning() { return false; /* 販売版：朝の2倍はない */ var d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return m >= MORNING[0] && m < MORNING[1]; }
  /* はじめの15分ボーナス（2026-12-12 木野さん）：その日はじめて問題に答えたとき（正誤は問わない）から15分間は、
     問題に正解したときのコインが2倍。朝のボーナスタイムと重なれば 2倍×2倍＝4倍。端末の時計で判定（s.boost {date, start}） */
  var BOOST_LEN = 15 * 60000;
  function boostStart() { boostBadge(); return null; /* 販売版：はじめの2倍はない */
    if (opts.preview || !player()) return null;
    var s = load(), d = today();
    if (kozuchiLeft()) { boostBadge(); return null; }
    if (!s.boost || s.boost.date !== d) {
      s.boost = { date: d, start: Date.now() }; save(s);
      setTimeout(function () { toast("🌟 今日はじめての回答！ ここから15分間コイン" + (isMorning() ? "4倍（朝のボーナスつき）" : "2倍") + "。" + FOCUS_GACHA_MIN + "分つづけて答えると 🎁 宝箱ガチャ！", 4500); }, 600);
    }
    boostBadge();
    return s.boost;
  }
  function boostLeft() { return 0; /* 販売版：はじめの2倍はない */
    var s = load(), b = s.boost;
    if (!b || b.date !== today()) return 0;
    var left = b.start + BOOST_LEN - Date.now();
    return left > 0 && left <= BOOST_LEN ? left : 0;
  }
  /* 打ち出の小づち（2026-12-12 木野さん）：骨董屋で1日1回だけ 200コイン。買ってから15分間、問題に正解したときのコインが2倍。
     ほかのボーナスタイム（はじめの15分・朝のボーナスタイム）とはいっしょに使えない：その間は売り場をグレーアウト。
     小づちの15分が朝のボーナスタイムにかかったら、その間は朝の2倍だけ（小づちの分はつかない）。小づちを先に使ったら、はじめの15分は小づちが終わってから次に答えたときに始まる（s.kozuchi {date, start}） */
  var KOZUCHI_PRICE = 200, KOZUCHI_LEN = 15 * 60000, kozuchiT = null, KOZUCHI_IMG = BASE + "img/items/kozuchi.webp";
  function kozuchiLeft() {
    var k = load().kozuchi;
    if (!k || k.date !== today()) return 0;
    var left = k.start + KOZUCHI_LEN - Date.now();
    return left > 0 && left <= KOZUCHI_LEN ? left : 0;
  }
  function mmss(ms) { var sec = Math.ceil(ms / 1000); return Math.floor(sec / 60) + ":" + (sec % 60 < 10 ? "0" : "") + sec % 60; }
  function kozuchiShelf(s) {
    var A = ADM(), used = !A && s.kozuchi && s.kozuchi.date === today(), kl = kozuchiLeft(), bl = A ? 0 : boostLeft(), ok = s.coins >= KOZUCHI_PRICE;
    var mo = !A && isMorning();
    var why = kl ? "🔨 小づちタイム中！ あと " + mmss(kl) : used ? "今日はもう使ったよ。また明日！"
      : bl ? "はじめの15分ボーナス中は使えないよ（あと " + mmss(bl) + "）" : mo ? "朝のボーナスタイム中（7:30まで）は使えないよ" : !ok ? "あと " + (KOZUCHI_PRICE - s.coins) + " コイン" : "";
    var can = !used && !bl && !mo && ok;
    /* ボーナスや小づちが終わったら、売り場をかきなおす */
    var wait = bl || kl || (mo ? (function () { var d = new Date(); return (MORNING[1] - d.getHours() * 60 - d.getMinutes()) * 60000 - d.getSeconds() * 1000; })() : 0);
    if (wait > 0 && !kozuchiT) kozuchiT = setTimeout(function () { kozuchiT = null; refresh(); }, wait + 500);
    return '<div class="it-shelf it-mys it-kozuchi' + (can ? "" : " off") + '"><img class="kz" src="' + KOZUCHI_IMG + '" alt="打ち出の小づちのカード" data-kzzoom="1"><h3>🔨 打ち出の小づち</h3>' +
      '<p class="lock">ふれば宝が出てくる、昔話の小づち。使ってから15分間、問題に正解したときのコインが2倍になるよ。1日1回だけ。</p>' +
      '<p class="lock" style="font-size:13px">📜 おとぎ話「一寸法師」で、鬼が落としていった宝の小づち。ふると、お望みの物が出てくるといわれ、一寸法師はこの小づちで大きな体になった。一寸法師の話は、室町時代につくられた『御伽草子』に収められている。</p>' +
      '<button type="button" class="it-btn" data-kozuchi="1"' + (can ? "" : " disabled") + '>🔨 ' + KOZUCHI_PRICE + ' コインで使う</button>' +
      (why ? '<span class="lock" style="margin-left:6px">' + why + '</span>' : "") + '</div>';
  }
  function buyKozuchi() {
    var s = load();
    if (s.coins < KOZUCHI_PRICE || (!ADM() && ((s.kozuchi && s.kozuchi.date === today()) || boostLeft() || isMorning()))) return;
    var m = modal('<div style="grid-column:1/-1"><h3>🔨 打ち出の小づちを使う？</h3><p>🪙 ' + KOZUCHI_PRICE + ' コインつかうよ（いま ' + s.coins + ' → ' + (s.coins - KOZUCHI_PRICE) + '）</p>' +
      '<p style="font-size:14px">すぐに15分のカウントが始まるよ。問題をとけるときに使おう！</p>' +
      '<button type="button" class="it-btn" data-ok>使う！</button><button type="button" class="it-btn sub" data-close>やめる</button></div>');
    m.el.querySelector("[data-ok]").onclick = function () {
      var s2 = load(); m.close();
      if (s2.coins < KOZUCHI_PRICE || (!ADM() && ((s2.kozuchi && s2.kozuchi.date === today()) || boostLeft() || isMorning()))) return;
      s2.coins -= KOZUCHI_PRICE; s2.kozuchi = { date: today(), start: Date.now() }; save(s2);
      coinLog("骨董屋で買った", "打ち出の小づち", -KOZUCHI_PRICE, s2.coins);
      toast("🔨 打ち出の小づち！ 15分間コイン2倍", 3000);
      boostBadge(); refresh();
    };
  }
  /* 下のメニューの上に「いまのコイン」と、ボーナス・小づちののこり時間を出す帯（2026-12-14 木野さん：
     小づちが問題文にかぶっていた。コインの枚数はいつでも見えるように）。下のメニューと同じ固定の場所なので問題にはかぶらない。
     下のメニューがないページ（ためしページなど）だけ、前と同じ右上の表示 */
  var badgeEl = null, badgeT = null, statEl = null;
  function statMount() {
    if (statEl && document.body.contains(statEl)) return statEl;
    var bar = document.querySelector(".hk-bar");
    if (!bar || opts.preview || !player()) return null;
    addCss();
    statEl = document.createElement("div"); statEl.className = "it-stat"; statEl.setAttribute("role", "status");
    statEl.innerHTML = '<button type="button" class="c" aria-label="お宝カード（骨董屋）を開く">🪙 <b></b><small>コイン</small></button><span class="t"></span>';
    statEl.querySelector(".c").onclick = function () {
      if (/(^|\/)(index\.html)?$/.test(location.pathname)) location.hash = "item"; else location.href = BASE + "index.html#item";
    };
    bar.insertBefore(statEl, bar.firstChild);
    bar.classList.add("it-stbar"); document.body.classList.add("it-stat-on");
    return statEl;
  }
  function statCoins() {
    var el = statMount(); if (!el) return;
    showCoins(load().coins);
  }
  function boostBadge() {
    if (!document.body) return;
    addCss(); statCoins();
    if (badgeT) return;
    function tick() {
      var kl = kozuchiLeft(), left = kl || boostLeft(), st = statMount();
      if (!left || opts.preview || !player()) {
        clearInterval(badgeT); badgeT = null;
        if (badgeEl) { badgeEl.remove(); badgeEl = null; }
        if (st) { st.querySelector(".t").innerHTML = ""; st.classList.remove("kz", "bs"); }
        return;
      }
      if (st) {
        if (badgeEl) { badgeEl.remove(); badgeEl = null; }
        var t = st.querySelector(".t"), mode = kl ? "kz" : "bs";
        if (!st.classList.contains(mode)) {
          st.classList.remove("kz", "bs"); st.classList.add(mode);
          t.innerHTML = kl ? '<img src="' + KOZUCHI_IMG + '" alt="打ち出の小づち"><span><em>小づち コイン</em><b>2倍</b> あと <i></i></span>' : '<span>🪙<b></b>タイム あと <i></i></span>';
        }
        if (!kl) t.querySelector("b").textContent = (isMorning() ? "4" : "2") + "倍";
        t.querySelector("i").textContent = mmss(left);
        return;
      }
      var cls = kl ? "it-kzcard" : "it-boost";
      if (badgeEl && badgeEl.className !== cls) { badgeEl.remove(); badgeEl = null; }
      if (!badgeEl) {
        badgeEl = document.createElement("div"); badgeEl.className = cls; badgeEl.setAttribute("role", "status");
        if (kl) badgeEl.innerHTML = '<img src="' + KOZUCHI_IMG + '" alt="打ち出の小づち"><span></span>';
        document.body.appendChild(badgeEl);
      }
      if (kl) badgeEl.querySelector("span").innerHTML = "コイン<b>2倍</b><br>あと <b>" + mmss(left) + "</b>";
      else badgeEl.innerHTML = "🪙 <b>" + (isMorning() ? "4" : "2") + "倍</b>タイム あと" + mmss(left);
    }
    tick(); if (kozuchiLeft() || boostLeft()) badgeT = setInterval(tick, 1000);
  }
  /* ページを開いたとき・ほかのタブでコインが変わったときにも帯をかきなおす（下のメニューは hubkit.js が DOMContentLoaded で作る） */
  function statInit() { setTimeout(boostBadge, 0);
    if (/(^|\/)(index\.html)?$/.test(location.pathname)) setTimeout(function () { if (player()) openShelves(clearedBefore().map(function (x) { return SIM_ERA[x.split("|")[0]]; }), openWaiting); }, 1200); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", statInit); else statInit();
  window.addEventListener("storage", function (e) { if (e.key === key()) refresh(); });
  /* 「もどる」で前の画面がそのまま出たとき（ブラウザの控え）も、いまの残高にする */
  window.addEventListener("pageshow", function (e) { if (e.persisted) { earnCtx = null; refresh(); } });
  function dayStart() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
  /* 集中ボーナス（2026-12-10 木野さん）：答えと答えの間が90秒以内のまま15分続いたら宝箱ガチャ（2026-12-24 木野さん。前は 🪙+50）。続ければ15分ごとに何回でも。
     ほかのタブで動画を見はじめるなどして90秒あくと、そこから数えなおし。ページをまたいでも続く（localStorage の s.focus {start, last}） */
  var FOCUS_GAP = 90000, FOCUS_LEN = 15 * 60000, FOCUS_COIN = 50;
  /* 集中ガチャ（2026-12-20 木野さん：15分の+50は遠すぎてやる気が乗らない）：その日はじめて集中タイムが FOCUS_GACHA_MIN 分つづいたら、
     1日1回だけ宝箱ガチャ（骨董屋のふしぎな宝箱と同じ中身をただで）。分数はここだけで変える。集中タイムは0にもどさず、15分の宝箱もそのまま */
  var FOCUS_GACHA_MIN = 10, FOCUS_GACHA_LEN = FOCUS_GACHA_MIN * 60000;
  function gachaReady(s) { return ADM() || s.focusGacha !== today(); }
  /* 待っている宝箱：s.gachaWait は「何分の宝箱か」のならび（前の版の 1 は 10分の1つ分） */
  function waits(s) { return Array.isArray(s.gachaWait) ? s.gachaWait : s.gachaWait ? [FOCUS_GACHA_MIN] : []; }
  function addWait(min) { var s = load(); s.gachaWait = waits(s).concat(min); save(s); }
  function focusTick() {
    if (opts.preview || !player()) return;
    awayOff();
    var s = load(), now = Date.now(), f = s.focus;
    if (!f || now - f.last > FOCUS_GAP || now < f.last) f = { start: now, last: now };
    delete f.away;
    f.last = now;
    if (now - f.start >= FOCUS_GACHA_LEN && gachaReady(s) && !(f.g === today())) {
      f.g = today(); s.focusGacha = today(); s.focus = f; save(s);
      /* 問題のとちゅうでは開かない：印だけつけて、ステージ・章が終わったとき（またはホームにもどったとき）に開く。
         とちゅうで開くと選択肢や「次へ」が押せなくなる（2026-12-22 Museの報告） */
      addWait(FOCUS_GACHA_MIN);
      setTimeout(function () { toast("⏱ " + FOCUS_GACHA_MIN + "分集中できた！ このステージが終わったら宝箱が開くよ", 5000); }, 1400);
      return;
    }
    if (0) { /* 販売版：15分ごとの宝箱はない */
      f.start = now; s.focus = f; save(s);
      addWait(15);
      setTimeout(function () { toast("⏱ 15分集中できた！ このステージが終わったら宝箱が開くよ", 5000); }, 1400);
      return;
    }
    s.focus = f; save(s);
  }
  /* 別のタブに移ったら（2026-12-10 木野さん）集中タイムはリセット。ページの移動（ゲームを変える）は数えない：
     かくれた時刻を f.away に残し、同じページにもどったら（2秒以上はなれていたら）リセット。
     つぎのページが開いたときは、5秒以内ならページの移動とみなして away を消す */
  function focusAway() {
    if (opts.preview || !player()) return;
    var s = load(); if (!s.focus) return;
    s.focus.away = Date.now(); save(s);
  }
  function focusBack(nav) {
    if (opts.preview || !player()) return;
    var s = load(), f = s.focus; if (!f || !f.away) return;
    var gone = Date.now() - f.away;
    delete f.away;
    if (gone >= (nav ? 5000 : 2000)) {
      var had = Date.now() - f.start >= 60000;
      var gc = gachaReady(s) && f.g !== today();
      s.focus = null; save(s);
      if (had && gc) setTimeout(function () { awayNote(gc ? FOCUS_GACHA_MIN : 15); }, 300);
      return;
    }
    save(s);
  }
  /* ほかのタブからもどったときのお知らせ（2026-12-24 木野さん：すぐ消えて「今のなんだった？」となった）。
     問題や選択肢にかぶらないよう下のメニューの上の段に出し、✕をおすか次の問題に答えるまで残す */
  var awayEl = null;
  function awayOff() { if (awayEl) { awayEl.remove(); awayEl = null; document.body.classList.remove("it-away-on"); } }
  function awayNote(min) {
    awayOff(); addCss();
    var st = statMount();
    awayEl = document.createElement("div"); awayEl.className = "it-away" + (st ? "" : " fl"); awayEl.setAttribute("role", "status");
    awayEl.innerHTML = '<p>👀 ほかの画面を見ていたので、<b>🎁 宝箱までの時間</b>は0分にもどったよ。<br>また' + min + '分つづけて答えると、宝箱がもらえるよ。<small>（コインはへっていません）</small></p><button type="button" class="nx" aria-label="とじる">✕</button>';
    awayEl.querySelector(".nx").onclick = function (e) { e.stopPropagation(); awayOff(); }; /* 下のメニューの「ボタンを押したら移動」に伝えない */
    if (st) st.parentNode.insertBefore(awayEl, st); else document.body.appendChild(awayEl);
    document.body.style.setProperty("--it-away", awayEl.offsetHeight + "px"); document.body.classList.add("it-away-on");
  }
  document.addEventListener("visibilitychange", function () {
    try { if (document.visibilityState === "hidden") { nudgeOff(); focusAway(); } else focusBack(false); } catch (e) { }
  });
  document.addEventListener("DOMContentLoaded", function () { try { focusBack(true); } catch (e) { } try { boostBadge(); } catch (e) { } });
  /* ステージが終わったとき（2026-12-10 木野さん：終わると動画を見に行ってしまう）：集中タイムの残りを下に出しつづけ、
     「あと◯秒で次の問題を答えれば続く」をカウントダウン。次に答えるか、タブを離れると消える */
  var nudgeEl = null, nudgeT = null;
  function nudgeOff() { if (nudgeT) { clearInterval(nudgeT); nudgeT = null; } if (nudgeEl) { nudgeEl.remove(); nudgeEl = null; } }
  function focusNudge() {
    if (opts.preview || !player()) return;
    var f = load().focus; if (!f || !gachaReady(load()) || f.g === today()) return;
    nudgeOff(); addCss();
    nudgeEl = document.createElement("div"); nudgeEl.className = "it-nudge"; nudgeEl.setAttribute("role", "status");
    nudgeEl.innerHTML = '<div></div><button type="button" class="nx" aria-label="とじる">✕</button>';
    /* 結果のカードの上に、ふつうの行として入れる（前は画面の下に浮かせていて、ボタンに重なった。2026-12-22 Museの報告） */
    var app = document.getElementById("app"), mk = nudgeEl;
    setTimeout(function () { if (nudgeEl === mk) { if (app && app.querySelector(".opt,.choice,#ansIn,.bin,.mapbox")) { nudgeOff(); return; } if (app) app.insertBefore(mk, app.firstChild); else { mk.classList.add("fl"); document.body.appendChild(mk); } mk._in = 1; } }, 80);
    function tick() {
      var f2 = load().focus, now = Date.now();
      if (!f2 || (nudgeEl._in && !nudgeEl.isConnected)) { nudgeOff(); return; }
      var left = Math.ceil((FOCUS_GAP - (now - f2.last)) / 1000);
      if (left <= 0) { nudgeEl.firstChild.innerHTML = "⏱ 集中タイムがきれちゃった… つぎの問題からまた0分スタート"; clearInterval(nudgeT); nudgeT = null; setTimeout(nudgeOff, 5000); return; }
      var min = Math.floor((now - f2.start) / 60000), gc = gachaReady(load()) && f2.g !== today(); if (!gc) { nudgeOff(); return; }
      var rest = Math.max(1, Math.ceil(((gc ? FOCUS_GACHA_LEN : FOCUS_LEN) - (now - f2.start)) / 60000));
      nudgeEl.firstChild.innerHTML = "⏱ 集中タイム <b>" + min + "分</b>　あと" + rest + "分で 🎁 宝箱ガチャ！<br><span>つぎのステージへ。<b>" + left + "秒</b>以内に答えれば つづくよ</span>";
    }
    nudgeEl.onclick = function (e) { if (e.target.closest(".nx")) nudgeOff(); };
    tick(); nudgeT = setInterval(tick, 1000);
  }
  /* ---------- 稼げる問題の目印（2026-12-14 木野さん：稼げる問題がひと目でわかるように） ----------
     ITEMS.earn(key) … key は「ゲーム|ステージ|問題|段階」（HUB.log の記録と同じ形）。
       "coin"   … きょうはまだ。1回目で正解すると 🪙（と経験値）がもらえる
       "recall" … そのうえ「思い出せた！」のおまけもつく（きのうまでにまちがえた問題）
       "done"   … きょうはもうもらった（くり返しはれんしゅう）
       "used"   … きょうの1回目でまちがえた（その日は使い切り）
       "page"   … このページでもう答えた（ページの中の2回目からは、コインは出ない）
       ""       … あそぶ人が決まっていない */
  var pageSeen = {}, earnCtx = null;
  /* 2026-12-14 木野さん：まちがえた問題（復習の「まちがえた問題」にある問題）は、ふつうのステージではコインなし。復習から解けばもらえる。
     ふつう：その日の1回目だけ。1回目でまちがえたら、その日は使い切り。まちがえた問題に正解しても0枚（その日はもう出ない）
     復習　：1問につき1日1回。その日ふつうでまちがえた問題でも、復習ならもらえる（ふつうでもうもらった問題は出ない）
     day.keys[k] … ふつうの記録（1=もらった "x"=使い切り）、day.keys["rv|"+k] … 復習の記録 */
  var REVIEW_PAGE = /[?&](review=1|mix=nigate)/.test(location.search) || /[?&]review=1/.test(location.search);
  function rule(keys, k, review, prevWrong, ok) {
    var rk = "rv|" + k;
    if (review) {
      if (keys[k] === 1 || keys[rk]) return false;
      keys[rk] = ok ? 1 : "x"; return ok;
    }
    if (keys[k]) return false;
    if (prevWrong) { keys[k] = "x"; return false; }
    keys[k] = ok ? 1 : "x"; return ok;
  }
  /* 復習（sougou.html）で出せる問題か。出せない問題（理科・品詞・物語のゲーム・地図・ならべかえ・画像の問題）は、
     まちがえていても、ふつうのほうでコインがもらえる（もらえる場所がなくなるから） */
  var RV_GAMES = /^(hanbai-drill-[a-z0-9]+|hanbai-sim-[a-z0-9]+|hanbai-[a-z0-9]+-soudan|drill-[a-z0-9]+|sim-[a-z0-9]+|[a-z0-9]+-soudan|kamakura-bunka|muromachi-shiwake|azuchi|edo-roju|edo-shonin|edo-bunka|roju-junban|kurofune|genshi-kuni|asuka-kuni|nara-miyako|heian-emaki|kamakura-bushi|meiji-kindai|taisho-demo|showa1-sensou|showa2-sengo)$/;
  function reviewable(k) {
    var p = String(k).split("|");
    return RV_GAMES.test(p[0]) && p[1] !== "地図でさがせ！" && !/：\d+番目$/.test(p[2] || "") && (p[2] || "").indexOf("［画像：") < 0;
  }
  function wasWrong(k) { if (!reviewable(k)) return false; try { var x = (JSON.parse(localStorage.getItem("hanbai-review:" + player()) || "{}") || {})[k]; return !!(x && x.lastFirst === "×"); } catch (e) { return false; } }
  function earn(k, mode) {
    if (!player()) return "";
    if (pageSeen[k]) return "page";
    /* 一度にたくさん数えるとき（ホーム・品詞）のために、記録の読みこみは同じ流れの中で1回だけにする */
    if (!earnCtx) {
      var rvAll = {}; try { rvAll = JSON.parse(localStorage.getItem("hanbai-review:" + player()) || "{}") || {}; } catch (x) { }
      earnCtx = { s: load(), rv: rvAll }; setTimeout(function () { earnCtx = null; }, 0);
    }
    var s = earnCtx.s, d = today(), keys = (s.day && s.day.date === d && s.day.keys) || {};
    var rv = earnCtx.rv[k], wrong = !!(rv && rv.lastFirst === "×") && reviewable(k);
    if (mode === "復習" || mode === "苦手10問" || (mode === undefined && REVIEW_PAGE)) {
      if (keys[k] === 1) return "done";
      if (keys["rv|" + k]) return keys["rv|" + k] === "x" ? "used" : "done";
      var old = (s.miss && s.miss[k] && s.miss[k] < dayStart()) || (rv && rv.lastFirst === "×" && (rv.at || 0) < dayStart());
      return old && !(s.recall && s.recall[k]) ? "recall" : "coin";
    }
    if (keys[k]) return keys[k] === "x" ? "used" : "done";
    if (wrong) return "review";
    return s.miss && s.miss[k] && s.miss[k] < dayStart() && !(s.recall && s.recall[k]) ? "recall" : "coin";
  }
  /* いま1回目で正解したら、実際に何コインもらえるか（onAnswer と同じ計算。2026-12-22 木野さん：金額を出す）
     → {n:コイン, x:倍率}。今日まだ答えていなければ、その1問からはじめの15分の2倍がつく */
  function pay(kind, recall) {
    var s = load(), mo = isMorning(), kl = kozuchiLeft(), x = 1;
    if (kl) x = 2; /* 販売版：2倍は小づちだけ */
    if (mo) x *= 2;
    return { n: (COIN + (recall ? RECALL : 0)) * x, x: x };
  }
  function payText(kind, recall) { var p = pay(kind, recall); return "+" + p.n + "コイン" + (p.x > 1 ? "（いま" + p.x + "倍）" : ""); }
  /* 2倍タイムが始まった・終わったら、問題の上の額も書きかえる */
  setInterval(function () {
    [].slice.call(document.querySelectorAll("[data-pay]")).forEach(function (e) {
      var a = e.getAttribute("data-pay").split("|"), t = payText(a[0], a[1] === "1"); if (e.textContent !== t) e.textContent = t;
    });
  }, 1000);
  /* かたまり（1問が段階に分かれる問題）は、どれか1つでも「もらえる」ならもらえる */
  function earnAny(keys, mode) {
    var R = { "": 0, page: 1, review: 2, used: 2, done: 2, coin: 3, recall: 4 }, best = "";
    (keys || []).forEach(function (k) { var e = earn(k, mode); if (R[e] > R[best]) best = e; });
    return best;
  }
  function onAnswer(r, quiet) {
    if (r && r.ev === "回答" && !r.setDone) { nudgeOff(); pageSeen[[r.game, r.sec, r.q, r.step || ""].join("|")] = 1; }
    if (player() && r && r.ev === "回答" && !r.setDone) { try { focusTick(); } catch (e) { } try { boostStart(); } catch (e) { } }
    if (!player() || !r || r.ev !== "回答" || r.tryNo !== 1) return;
    var s = load(), d = today(), now = Date.now();
    var k = [r.game, r.sec, r.q, r.step || ""].join("|");
    s.miss = s.miss || {}; s.recall = s.recall || {};
    var review = r.mode === "復習" || r.mode === "苦手10問", prevWrong = r._pw !== undefined ? r._pw : wasWrong(k);
    if (!s.day || s.day.date !== d) s.day = { date: d, keys: {} };
    /* 1回目でまちがえた問題をおぼえておく（思い出せたボーナス用）。その日の分は使い切り（rule） */
    if (r.ok === "×") {
      if (!s.recall[k]) s.miss[k] = s.miss[k] || now;
      rule(s.day.keys, k, review, prevWrong, false);
      /* 書いてまちがえたあと、4択にして当ててもコインは出さない（はじめから「わからない」で4択にしたときは、4択の1回目で出る） */
      if (r.step === "記述" && r.ans !== "（わからない）" && String(r.note || "").indexOf("読みは合っている") < 0) s.day.keys["w4|" + k] = 1;
      save(s); return;
    }
    if (r.ok !== "○") return;
    /* ペア合わせは完答のときだけ（組が終わったら buddy.js の pairDone → pairSet でまとめてわたす） */
    /* ならべかえ・流れも、組を1回もまちがえずに並べたときだけ（2026-12-20 木野さん「1回目で正解したときだけ満額」） */
    if ((r.kind === "ペア" || r.kind === "ならべかえ" || r.kind === "流れ") && !r.setDone) return;
    if (r.step === "4択で再挑戦" && s.day.keys["w4|" + [r.game, r.sec, r.q, "記述"].join("|")]) { save(s); return; }
    /* 正誤問題もほかの問題と同じ1倍（2026-12-24 木野さん。前は2倍） */
    var got = 0, msg = "";
    if (rule(s.day.keys, k, review, prevWrong, true)) {
      got += COIN;
      /* 思い出せたボーナス：きのうまでにまちがえた問題を（復習で）1回目で正解。1問につき1回だけ */
      var rv = null; try { rv = (JSON.parse(localStorage.getItem("hanbai-review:" + player()) || "{}") || {})[k]; } catch (x) { }
      var old = (s.miss[k] && s.miss[k] < dayStart()) || (prevWrong && rv && (rv.at || 0) < dayStart());
      if (old && !s.recall[k]) { s.recall[k] = 1; got += RECALL; msg = " 思い出せた！"; }
    } else if (prevWrong && !review) {
      toast("🔁 まちがえたことのある問題は、復習で解くとコインがもらえるよ", 2400);
    }
    delete s.miss[k];
    if (!got) { save(s); return; }
    /* はじめの15分で2倍、朝のボーナスタイムでさらに2倍（重なれば4倍） */
    var kz = kozuchiLeft() && !isMorning() ? 1 : 0;
    var bx = (kz || (!kozuchiLeft() && boostLeft())) ? got : 0;
    var extra = isMorning() ? got + bx : 0;
    s.coins += got + bx + extra; save(s);
    ansAgg = ansAgg || { n: 0, sum: 0, recall: 0, games: [], extra: 0, mn: 0, bx: 0, bn: 0 };
    ansAgg.n++; ansAgg.sum += got; ansAgg.bal = s.coins; if (extra) { ansAgg.extra += extra; ansAgg.mn++; } if (bx && kz) { ansAgg.kx = (ansAgg.kx || 0) + bx; ansAgg.kn = (ansAgg.kn || 0) + 1; } else if (bx) { ansAgg.bx = (ansAgg.bx || 0) + bx; ansAgg.bn = (ansAgg.bn || 0) + 1; } if (msg.indexOf("思い出せた") >= 0) ansAgg.recall++;
    if (ansAgg.games.indexOf(r.title || r.game) < 0) ansAgg.games.push(r.title || r.game);
    if (!ansT) ansT = setTimeout(flushAns, 180000);
    var bname = kz ? "打ち出の小づち" : "はじめの15分";
    if (bx && extra) msg += " " + bname + "×朝のボーナスタイムで4倍！";
    else if (bx) msg += " " + bname + "で2倍！";
    else if (extra) msg += " 朝のボーナスタイムでさらに2倍！";
    if (quiet) return { got: got + bx + extra, msg: msg };
    toast("🪙 +" + (got + bx + extra) + msg, msg ? 2400 : 1300); refresh();
  }
  /* ペア合わせの組が終わったとき（buddy.js の pairDone から）。完答なら、組のペアごとのコインをまとめて1回だけ知らせる。
     まちがえがあった組はコインなし（2026-12-14 木野さん：組み合わせ問題は完答で正解） */
  function pairSet(rows, perfect, label) {
    if (!player()) return;
    if (!perfect) { toast(label === "ならべかえ" || label === "流れ" ? "🔢 ならべかえは、1回もまちがえずに並べると（完答）コインがもらえるよ" : "🔗 ペアは全部1回で合わせると（完答）コインがもらえるよ", 2600); return; }
    var sum = 0, recall = 0, bonus = "";
    (rows || []).forEach(function (r) {
      var o = onAnswer(Object.assign({}, r, { setDone: 1 }), true); if (!o) return;
      sum += o.got; if (o.msg.indexOf("思い出せた") >= 0) recall++;
      if (!bonus) bonus = o.msg.replace(" 思い出せた！", "");
    });
    if (sum) { toast("🔗 完答！ 🪙 +" + sum + (recall ? " 思い出せた×" + recall : "") + bonus, 2200); refresh(); }
  }
  var GAMES = null;
  function loadGames(cb) {
    if (GAMES) { cb(); return; }
    fetch(BASE + "index.html", { cache: "no-cache" }).then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/const DATA=(\{[\s\S]*?\});\s*\n/); GAMES = m ? JSON.parse(m[1]).games : []; cb();
    }).catch(function () { GAMES = []; cb(); });
  }
  function pageFile() { return location.pathname.split("/").pop() || "index.html"; }
  /* 骨董屋のたな（販売版。きまりは tools/port_rewards.py）。cb には開いたたなの数をわたす */
  function openShelves(ids, cb) {
    loadData(function () {
      var s = load(), got = [];
      ids.forEach(function (id) { var e = DATA.eraOfId[id] || ""; if (!e || s.shop[e] || !DATA.cards.some(function (c) { return c.era === e; })) return; s.shop[e] = 1; got.push(e); });
      if (got.length) { save(s); toast("🏺 骨董屋（お宝カードを買う）に「" + got.join("・") + "のたな」が開いたよ！", 4000); refresh(); }
      if (cb) cb(got.length);
    });
  }
  /* 相談役の章の、最後の場面の最後の段 */
  var LAST_SCENE = {"hanbai-sim-genshi|第1章 大型動物を追う人々|[場面3]": "判断", "hanbai-sim-genshi|第2章 縄文のむら|[場面6]": "理由", "hanbai-sim-genshi|第3章 米づくりとクニ|[場面6]": "理由", "hanbai-sim-genshi|第4章 古墳と大王|[場面7]": "判断", "hanbai-sim-asuka|第1章 聖徳太子の国づくり|[場面4]": "判断", "hanbai-sim-asuka|第2章 大化の改新|[場面6]": "理由", "hanbai-sim-asuka|第3章 壬申の乱と藤原京|[場面3]": "判断", "hanbai-sim-nara|第1章 律令の国と平城京|[場面3]": "理由", "hanbai-sim-nara|第2章 聖武天皇と大仏|[場面3]": "理由", "hanbai-sim-nara|第3章 海をこえて来た僧|[場面4]": "判断", "hanbai-sim-heian|第1章 桓武天皇の立て直し|[場面3]": "理由", "hanbai-sim-heian|第2章 藤原氏の栄華|[場面5]": "理由", "hanbai-sim-heian|第3章 地方で力をつける武士|[場面2]": "理由", "hanbai-sim-heian|第4章 平清盛の栄華|[場面5]": "判断", "hanbai-sim-genpei|第1章 源頼朝と鎌倉幕府|[場面4]": "理由", "hanbai-sim-genpei|第2章 北条氏の執権政治|[場面4]": "判断", "hanbai-sim-mongol|第1章 モンゴルの襲来|[場面5]": "理由", "hanbai-sim-mongol|第2章 ゆらぐ幕府|[場面6]": "判断", "hanbai-sim-nanboku|第1章 建武の新政と二つの朝廷|[場面4]": "理由", "hanbai-sim-nanboku|第2章 足利義満の全盛期|[場面7]": "判断", "hanbai-muromachi-soudan|第1章 室町幕府のしくみ|[場面3]": "理由", "hanbai-muromachi-soudan|第2章 海をこえる船|[場面4]": "理由", "hanbai-muromachi-soudan|第3章 立ち上がる民衆|[場面7]": "理由", "hanbai-muromachi-soudan|第4章 都の大乱と戦国時代|[場面7]": "判断", "hanbai-muromachi-soudan|第5章 東山文化|[場面4]": "判断", "hanbai-sim-tenka|第1章 織田信長|[場面6]": "理由", "hanbai-sim-tenka|第2章 豊臣秀吉|[場面11]": "判断", "hanbai-sim-ieyasu|第1章 徳川家康|[場面4]": "判断", "hanbai-sim-sakoku|第1章 海外へ広がる貿易|[場面3]": "理由", "hanbai-sim-sakoku|第2章 鎖国の完成|[場面4]": "判断", "hanbai-sim-edomachi|第1章 三都と商業|[場面5]": "理由", "hanbai-sim-edomachi|第2章 街道と航路|[場面8]": "理由", "hanbai-sim-edomachi|第3章 村の名主と産業の発達|[場面9]": "判断", "hanbai-sim-edobunka|第1章 町人たちの楽しみ|[場面7]": "理由", "hanbai-sim-edobunka|第2章 新しい学問|[場面5]": "判断", "hanbai-sim-yoshimune|第1章 吉宗と幕府のお金|[場面4]": "判断", "hanbai-sim-yoshimune|第2章 人々のくらしと新しい学び|[場面5]": "判断", "hanbai-sim-tanuma|第1章 田沼意次、商業に目をつける|[場面6]": "理由", "hanbai-sim-tanuma|第2章 松平定信の引きしめ|[場面7]": "判断", "hanbai-sim-tenpo|第1章 家斉のころの江戸の町|[場面10]": "判断", "hanbai-sim-tenpo|第2章 近づく外国船|[場面5]": "理由", "hanbai-sim-tenpo|第3章 米のとれない夏|[場面3]": "判断", "hanbai-sim-tenpo|第4章 水野忠邦、幕府を立て直せ|[場面6]": "判断", "hanbai-bakumatsu-soudan|第1章 復習！ 近づく外国船|[場面5]": "理由", "hanbai-bakumatsu-soudan|第2章 黒船来航と開国|[場面7]": "理由", "hanbai-bakumatsu-soudan|第3章 尊王攘夷の嵐|[場面3]": "理由", "hanbai-bakumatsu-soudan|第4章 江戸幕府の終わり|[場面7]": "判断", "hanbai-sim-ito|第1章 新しい政府の出発|[場面3]": "理由", "hanbai-sim-ito|第2章 富国強兵|[場面3]": "理由", "hanbai-sim-ito|第3章 ゆれる政府|[場面3]": "理由", "hanbai-sim-ito|第4章 憲法と国会|[場面5]": "判断", "hanbai-sim-nisshin|第1章 条約改正と日清戦争|[場面5]": "理由", "hanbai-sim-nisshin|第2章 日露戦争|[場面4]": "理由", "hanbai-sim-nisshin|第3章 明治の終わり|[場面3]": "判断", "hanbai-sim-taisen|第1章 第一次世界大戦と日本|[場面4]": "理由", "hanbai-sim-taisen|第2章 大正デモクラシー|[場面4]": "理由", "hanbai-sim-taisen|第3章 震災と普通選挙|[場面3]": "判断", "hanbai-sim-war2|第1章 不景気から満州事変へ|[場面3]": "理由", "hanbai-sim-war2|第2章 軍部の力と日中戦争|[場面3]": "理由", "hanbai-sim-war2|第3章 太平洋戦争|[場面5]": "判断", "hanbai-sim-sengo|第1章 占領と民主化|[場面3]": "理由", "hanbai-sim-sengo|第2章 独立と国際社会への復帰|[場面4]": "判断", "hanbai-sim-sengo|第3章 高度経済成長|[場面4]": "判断"};
  /* 前にクリアした相談役の章（復習の記録に、最後の段の正解があるもの）を ["sim-tenka|第1章 織田信長", …] で */
  function clearedBefore() {
    var out = [];
    try {
      var o = JSON.parse(localStorage.getItem("hanbai-review:" + player()) || "{}") || {};
      for (var k in o) { var p = k.split("|"), h = p[0] + "|" + p[1] + "|" + ((/^\[場面\d+\]/.exec(p[2] || "") || [""])[0]); if (LAST_SCENE[h] && LAST_SCENE[h] === p[p.length - 1] && o[k].n > (o[k].miss || 0)) out.push(p[0].replace("hanbai-", "") + "|" + p[1]); }
    } catch (e) { }
    return out;
  }
  /* ステージをクリアした：その時代のたなを開け、宝箱をあける */
  function onClear(sec) {
    if (!player()) return;
    /* 販売版：ドリルは play.html?era=… の時代、相談役とゲームは sim-loader.js が残す SIM_ERAS の時代。どれか1つクリアしたら、たなを開ける（2026-12-25 木野さん） */
    openShelves(window.ERA ? [ERA] : window.SIM_ERAS || []); return;
    var file = pageFile(), gid = "", name = sec || "";
    try { if (file === "sougou.html" && typeof APP !== "undefined" && typeof S !== "undefined" && APP.stages[S.si] && APP.stages[S.si]._game) { gid = APP.stages[S.si]._game; name = APP.stages[S.si]._sec || name; } } catch (e) { }
    loadGames(function () { loadData(function () {
      var r = ""; try { r = new URLSearchParams(location.search).get("r") || ""; } catch (e) { }
      var g = null;
      GAMES.forEach(function (x) {
        if (gid ? x.id === gid : x.file.split("?")[0] === file && (!g || (r && x.file.indexOf("r=" + r) >= 0))) g = x;
      });
      if (!g) return;
      var gfile = g.file.split("?")[0];
      var era = g.era === "sim" ? SIM_ERA[g.id] : g.era;
      var field = "sougou";
      if (window.CATS && g.era !== "sim") { era = CATS.eraOf(gfile, name) || era; field = CATS.catOf(gfile, name) || "sougou"; }
      var eraName = DATA.eraOfId[era] || "";
      if (!eraName || !DATA.cards.some(function (c) { return c.era === eraName; })) return;
      var s = load(); if (s.shop[eraName]) return;
      s.shop[eraName] = 1; save(s);
      toast("🏺 骨董屋（お宝カードを買う）に「" + eraName + "のたな」が開いたよ！"); refresh();
    }); });
  }
  /* 相棒が出世したときのごほうび：見習い役人 +100・若年寄 +200・老中 +400 コイン、大老は ★3以上確定の宝箱 */
  var PROMO = [0, 100, 200, 400];
  function bonus(lv) {
    if (!player()) return;
    lv = lv || 4;
    if (lv < 4) {
      var n = PROMO[lv] || 100, s0 = load(); s0.coins += n; save(s0); coinLog("出世ボーナス", ["", "見習い役人", "若年寄", "老中"][lv] || "", n, s0.coins); refresh();
      (function wait(k) {
        if (k < 40 && document.querySelector(".bd-over,.it-over")) { setTimeout(function () { wait(k + 1); }, 400); return; }
        modal('<div style="grid-column:1/-1;text-align:center"><p style="margin:0;font-weight:900;color:#c28a00">🎉 相棒が出世した！</p><h3 style="margin:6px 0">出世ボーナス 🪙 +' + n + '</h3><p>大老まで育てると、★3以上確定の宝箱がもらえるよ。</p><button type="button" class="it-btn" data-close>OK</button></div>');
      })(0);
      return;
    }
    loadData(function () {
      var s = load(), min = window.__itForce || 3, cs = DATA.cards.filter(function (c) { return c.rarity >= min && c.rarity < 5; });
      /* 2026-12-18 木野さん：まだ持っていないカードにしぼらない（ダブりもある。ダブりは骨董屋の値段の半分がコインでもどる） */
      /* 3つの箱の中身を先に決めておく（同じカードは入れない） */
      var box = [], pool = cs.slice();
      while (box.length < 3 && pool.length) {
        var tot = 0; pool.forEach(function (c) { tot += rar(c).dropWeight; });
        var r = Math.random() * tot, k = pool.length - 1;
        for (var i = 0; i < pool.length; i++) { r -= rar(pool[i]).dropWeight; if (r < 0) { k = i; break; } }
        box.push(pool.splice(k, 1)[0]);
      }
      (function wait(n) {
        if (n < 40 && document.querySelector(".bd-over,.it-over")) { setTimeout(function () { wait(n + 1); }, 400); return; }
        chooseChest(box, { t1: "🎉 相棒が大老に出世した！", t2: "どの箱にも ★3（金）以上のカードが入っているよ", how: "大老の宝箱", title: "出世のごほうび！" });
      })(0);
    });
  }
  /* ふしぎな宝箱：骨董屋で買う。開いているたなのカードから、レア度の重み（★1 50／★2 30／★3 15／★4 5）で。被りはコインにもどる */
  var BOX_PRICE = 300;
  function buyBox() {
    loadData(function () {
      var s = load();
      var p = DATA.cards.filter(function (c) { return c.rarity < 5 && s.shop[c.era]; });
      if (!p.length || s.coins < BOX_PRICE) return;
      s.coins -= BOX_PRICE; save(s); coinLog("ふしぎな宝箱", "", -BOX_PRICE, s.coins); refresh();
      var box = [];
      for (var j = 0; j < 3; j++) {
        var tot = 0; p.forEach(function (c) { tot += rar(c).dropWeight; });
        var r = Math.random() * tot, k = p.length - 1;
        for (var i = 0; i < p.length; i++) { r -= rar(p[i]).dropWeight; if (r < 0) { k = i; break; } }
        box.push(p[k]);
      }
      chooseChest(box, { t1: "🎁 ふしぎな宝箱", t2: "★1〜★4、なにが出るかな？", how: "ふしぎな宝箱", memo: "🪙" + BOX_PRICE + " つかった", title: "ふしぎな宝箱から出た！" });
    });
  }
  /* はじめての宝箱（販売版だけ。きまりは tools/port_rewards.py） */
  var firstBusy = false;
  function firstBoxState() {
    var f = load().firstBox; if (f) return f === "due" ? "due" : "got";
    if (clearedBefore().indexOf("sim-tenka|第1章 織田信長") >= 0) return "due";
    return "yet";
  }
  function firstBoxMark(sec) {
    if (window.SIM_GAME !== "hanbai-sim-tenka" || !/^第1章/.test(sec || "") || !player()) return;
    var s = load(); if (s.firstBox) return; s.firstBox = "due"; save(s);
  }
  /* 開くものがあれば true。ほかの端末でもうもらっていないか、クラウドの記録と合わせてから開く */
  function openFirstBox() {
    if (firstBusy) return true;
    if (firstBoxState() !== "due") return false;
    firstBusy = true;
    function end() { firstBusy = false; checkSecret(); setTimeout(openWaiting, 700); }
    (window.CLOUD && CLOUD.wait ? CLOUD.wait(8000) : Promise.resolve()).then(function () { loadData(function () {
      (function wait(n) {
        if (n < 40 && document.querySelector(".bd-over,.it-over")) { setTimeout(function () { wait(n + 1); }, 400); return; }
        if (firstBoxState() !== "due") { end(); return; }
        var p = pool("azuchi").slice(), box = [];
        while (box.length < 3 && p.length) {
          var tot = 0; p.forEach(function (c) { tot += rar(c).dropWeight; });
          var r = Math.random() * tot, k = p.length - 1;
          for (var i = 0; i < p.length; i++) { r -= rar(p[i]).dropWeight; if (r < 0) { k = i; break; } }
          box.push(p.splice(k, 1)[0]);
        }
        chooseChest(box, { t1: "🎁 はじめての宝箱", t2: "第1章「織田信長」をクリアしたごほうび！ 安土・桃山のカードが出るよ", how: "はじめての宝箱", title: "はじめての宝箱から出た！", after: end,
          got: function () { var s = load(); s.firstBox = Date.now(); save(s); } });
      })(0);
    }); });
    return true;
  }
  /* 待っている集中ガチャがあれば開く（ステージ・章の終わり、ホームを開いたとき） */
  function openWaiting() {
    if (opts.preview || !player() || document.querySelector(".it-over")) return;
    if (openFirstBox()) return;
    var s = load(), w = waits(s); if (!w.length) return;
    var min = w.shift(); if (w.length) s.gachaWait = w; else delete s.gachaWait;
    save(s); focusGacha(min);
  }
  /* 集中ガチャ：開いているたながまだないときは 🪙+50 */
  function focusGacha(min) {
    /* 10分と15分の宝箱がたまっていたら、1つ目のカードを見たあとに次を開く */
    function next() { checkSecret(); setTimeout(openWaiting, 700); }
    loadData(function () {
      var s = load();
      var p = DATA.cards.filter(function (c) { return c.rarity < 5 && s.shop[c.era]; });
      if (!p.length) {
        s.coins += FOCUS_COIN; save(s); coinLog("集中ガチャ", min + "分つづけて答えた（たながまだないのでコイン）", FOCUS_COIN, s.coins); refresh();
        toast("⏱ " + min + "分集中できた！ 🪙+" + FOCUS_COIN, 3000); setTimeout(openWaiting, 3000); return;
      }
      var box = [];
      for (var j = 0; j < 3; j++) {
        var tot = 0; p.forEach(function (c) { tot += rar(c).dropWeight; });
        var r = Math.random() * tot, k = p.length - 1;
        for (var i = 0; i < p.length; i++) { r -= rar(p[i]).dropWeight; if (r < 0) { k = i; break; } }
        box.push(p[k]);
      }
      chooseChest(box, { t1: "⏱ " + min + "分 集中できた！ 集中ガチャ", t2: "たなが開いている時代のカードが出るよ（★1〜★4）", how: "集中ガチャ", memo: min + "分つづけて答えた", title: "集中ガチャから出た！", after: next });
    });
  }
  function chooseChest(box, o2) {
    o2 = o2 || {};
    addCss();
    var o = document.createElement("div"); o.className = "it-over";
    o.innerHTML = '<div class="it-chest" role="dialog" aria-modal="true" aria-label="ごほうびの宝箱">' +
      '<p class="t1">' + esc(o2.t1 || "") + '</p><h3>宝箱を ひとつ えらんでね</h3><p class="t2">' + esc(o2.t2 || "") + '</p>' +
      '<div class="row">' + box.map(function (c, i) { return '<button type="button" class="ch" data-i="' + i + '" style="animation-delay:' + (i * 0.25) + 's" aria-label="' + (i + 1) + 'ばんめの宝箱"><span class="spr" style="background-image:url(' + BASE + 'img/fx/chest.webp)"></span></button>'; }).join("") + '</div></div>';
    document.body.appendChild(o);
    var done = false;
    o.addEventListener("click", function (e) {
      var b = e.target.closest(".ch"); if (!b || done) return; done = true;
      var c = box[+b.dataset.i];
      o.querySelector(".it-chest").classList.add("picked"); b.classList.add("pick", "g" + c.rarity);
      o.querySelector("h3").textContent = ["", "🌿 木の箱だった", "🥈 銀色に光った！", "✨ 金色にかがやいた！", "🌈 虹色にかがやいた！"][c.rarity];
      o.querySelector(".t2").textContent = "";
      setTimeout(function () {
        o.remove(); if (o2.got) o2.got();
        reveal(grant(c.id, o2.how || "宝箱", o2.memo), (["", "", "", "✨ ", "🌈 "][c.rarity]) + (o2.title || "宝箱から出た！") + " ★" + c.rarity, o2.after || checkSecret);
      }, 3000);
    });
  }
  function hook() {
    if (!window.HUB || HUB.__it) return;
    var m = HUB.mark;
    HUB.mark = function (ev, o) {
      var res = m.apply(this, arguments);
      try { if (ev === "章クリア") firstBoxMark(o && o.sec); } catch (e) { }
      try { if (/クリア/.test(ev)) setTimeout(function () { onClear(o && o.sec); }, 900); } catch (e) { }
      try { if (/クリア|終了|結果/.test(ev)) setTimeout(focusNudge, 1200); } catch (e) { }
      try { if (/クリア|終了|結果|エンディング/.test(ev)) setTimeout(openWaiting, 2400); } catch (e) { }
      return res;
    };
    HUB.__it = 1;
  }
  hook(); window.addEventListener("load", hook);

  /* ---------- 操作 ---------- */
  document.addEventListener("toggle", function (e) { if (e.target.matches && e.target.matches("details.it-rule")) ruleOpen = e.target.open; }, true);
  document.addEventListener("click", function (e) {
    if (!root || !root.contains(e.target)) return;
    var b;
    if ((b = e.target.closest("[data-v]"))) { view = b.dataset.v; draw(); return; }
    if ((b = e.target.closest(".it-f [data-allflip]"))) { fAll = !fAll; draw(); return; }
    if ((b = e.target.closest("[data-mini]"))) { if (!e.target.closest("a")) b.querySelector(".in").classList.toggle("flip"); return; }
    if ((b = e.target.closest(".it-f [data-own]"))) { fOwn = fOwn ? "" : "1"; draw(); return; }
    if ((b = e.target.closest(".it-f [data-x]"))) { var g = b.parentNode.dataset.f; if (g === "era") fEra = b.dataset.x; else if (g === "sort") fSort = b.dataset.x; else fField = b.dataset.x; draw(); return; }
    if ((b = e.target.closest("[data-id]"))) { detail(b.dataset.id); return; }
    if ((b = e.target.closest("[data-boxbuy]"))) { if (!b.disabled) buyBox(); return; }
    if ((b = e.target.closest("[data-kozuchi]"))) { if (!b.disabled) buyKozuchi(); return; }
    if ((b = e.target.closest("[data-kzzoom]"))) { modal('<img src="' + KOZUCHI_IMG + '" alt="打ち出の小づち" style="grid-column:1/-1;width:100%;max-width:420px;margin:auto;display:block;border-radius:12px">'); return; }
    if ((b = e.target.closest("[data-buy]"))) { if (b.getAttribute("aria-disabled") === "true") detail(b.dataset.buy); else confirmBuy(b.dataset.buy); return; }
    if ((b = e.target.closest("[data-t]"))) {
      var t = b.dataset.t;
      if (t === "c100") addCoins(100);
      else if (t === "c1000") addCoins(1000);
      else if (t === "gacha") bonus(4);
      else if (t === "promo") bonus(2);
      else if (t === "all") { var s2 = load(); DATA.cards.forEach(function (c) { if (c.rarity < 5) s2.own[c.id] = s2.own[c.id] || 1; }); save(s2); draw(); claimSets(); checkSecret(); }
      else if (t === "open") { var s = load(); DATA.eras.forEach(function (x) { s.shop[x] = 1; }); save(s); draw(); }
      else if (t === "xp10" && window.BUDDY) BUDDY.addXp(10);
      else if (t === "xp100" && window.BUDDY) BUDDY.addXp(100);
      else if (t === "reset") { try { localStorage.removeItem(key()); } catch (x) { } draw(); }
    }
  });

  return { mount: mount, refresh: refresh, addCoins: addCoins, pairSet: pairSet, grant: grant, unlockEra: unlockEra, drawBox: drawBox,
    state: load, ready: loadData, onAnswer: onAnswer, payText: payText, earn: earn, earnAny: earnAny, rule: rule, wasWrong: wasWrong, onClear: onClear, bonus: bonus, buyBox: buyBox, firstBox: firstBoxState };
})();
