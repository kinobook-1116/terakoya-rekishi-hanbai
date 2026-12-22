/* 販売版：進み具合のクラウド保存（2026-12-22）
   同じGoogleログインなら、別の端末でも続きから遊べるように、販売用GAS（gas/hanbai.gs の cload・csave）に置く。
   - 送るのは遊ぶのに要るものだけ：相棒・コインとカード・復習の記録・単語帳の☆・ステージのベスト。
     メールアドレスは中身に入れない。集中タイムなど、その端末だけのもの（ONLY）も送らない
   - 端末の localStorage が正本のまま。通信できなくても遊べて、あとで合わせる
   - 2台で別々に進めても消えないように、前に合わせたとき（base）からの増減を足し合わせる。
     コイン・カードの枚数・相棒の経験値は足し算、復習は新しい方、ベストは高い方
   - 送ったのに返事が来なかったときに二重に足さないよう、送った時の姿（pend）を番号つきで残す
   - 古いGAS（cload を知らない）のときは何もしない。画面は前と同じに動く */
window.CLOUD = (function () {
  var V = 1, EVERY = 60000, PULL_GAP = 120000;

  /* ---------- 小さい道具 ---------- */
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { localStorage.setItem(k, v); }
  function J(s, d) { try { return JSON.parse(s) || d; } catch (e) { return d; } }
  function jget(k, d) { return J(get(k) || "null", d); }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  /* キーの順番によらない文字列（同じ中身かどうかをくらべる） */
  function stable(x) {
    if (x === undefined) return "null";
    if (!x || typeof x !== "object") return JSON.stringify(x);
    if (Array.isArray(x)) return "[" + x.map(stable).join(",") + "]";
    return "{" + Object.keys(x).filter(function (k) { return x[k] !== undefined; }).sort().map(function (k) { return JSON.stringify(k) + ":" + stable(x[k]); }).join(",") + "}";
  }
  function hash(s) {
    var a = 5381, b = 52711;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36);
  }
  function rid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }

  /* ---------- まとめ方：b＝前に合わせた姿、l＝この端末、r＝クラウド ---------- */
  function keys(a, b) { var o = {}; Object.keys(a || {}).concat(Object.keys(b || {})).forEach(function (k) { o[k] = 1; }); return Object.keys(o); }
  function add(b, l, r) { return Math.max(0, (r || 0) + (l || 0) - (b || 0)); }
  /* 片方だけが変えたら変えた方。両方が変えたらクラウド */
  function pick(b, l, r) { return stable(l) !== stable(b) && (stable(r) === stable(b) || r === undefined) ? l : r; }
  function union(l, r, f) {
    var o = {}; l = l || {}; r = r || {};
    keys(l, r).forEach(function (k) { o[k] = !has(l, k) ? r[k] : !has(r, k) ? l[k] : f(l[k], r[k]); }); return o;
  }
  function min(a, b) { return Math.min(a, b); }
  function max(a, b) { return Math.max(a, b); }
  function dnum(d) { var p = String(d || "").split("-"); return p.length === 3 ? p[0] * 10000 + p[1] * 100 + +p[2] : 0; }
  /* {date, …}：新しい日の方。同じ日なら f でまとめる */
  function byDate(l, r, f) { if (!l || !r) return l || r; var a = dnum(l.date), b = dnum(r.date); return a > b ? l : b > a ? r : f(l, r); }
  function mDay(l, r) { return byDate(l, r, function (a, b) { return { date: a.date, keys: union(a.keys, b.keys, function (x, y) { return typeof x === "number" && typeof y === "number" ? max(x, y) : y; }) }; }); }
  function mStart(l, r) { return byDate(l, r, function (a, b) { return a.start <= b.start ? a : b; }); }

  var IT = { coins: 1, own: 1, at: 1, shop: 1, sets: 1, setPay: 1, recall: 1, miss: 1, day: 1, boost: 1, kozuchi: 1, focusGacha: 1, ledger: 1, focus: 1, gachaWait: 1 };
  function mItems(b, l, r) {
    if (!l || !r) return l || r || null; /* 片方にしかないなら、それをそのまま */
    b = b || {};
    var o = {}, bo = b.own || {}, lo = l.own || {}, ro = r.own || {}, bm = b.miss || {}, lm = l.miss || {}, rm = r.miss || {};
    o.coins = add(b.coins, l.coins, r.coins);
    o.own = {}; keys(lo, ro).forEach(function (k) { var n = add(bo[k], lo[k], ro[k]); if (n) o.own[k] = n; });
    o.at = union(l.at, r.at, min); o.shop = union(l.shop, r.shop, max);
    o.sets = union(l.sets, r.sets, min); o.setPay = union(l.setPay, r.setPay, max);
    o.recall = union(l.recall, r.recall, max);
    /* miss：正解すると消える。前に合わせたときにあって片方にないものは、消えたもの */
    o.miss = {}; keys(lm, rm).forEach(function (k) { if (o.recall[k]) return; if (has(lm, k) && has(rm, k)) o.miss[k] = min(lm[k], rm[k]); else if (!bm[hash(k)]) o.miss[k] = has(lm, k) ? lm[k] : rm[k]; });
    var x;
    if ((x = mDay(l.day, r.day))) o.day = x;
    if ((x = mStart(l.boost, r.boost))) o.boost = x;
    if ((x = mStart(l.kozuchi, r.kozuchi))) o.kozuchi = x;
    if ((x = dnum(l.focusGacha) > dnum(r.focusGacha) ? l.focusGacha : r.focusGacha)) o.focusGacha = x;
    if (l.ledger || r.ledger) o.ledger = max(l.ledger || 0, r.ledger || 0);
    rest(o, b.x, l, r, IT);
    return o;
  }
  function rest(o, bx, l, r, known) { bx = bx || {}; keys(l, r).forEach(function (k) { if (known[k]) return; var v = pick(bx[k], l[k], r[k]); if (v !== undefined) o[k] = v; }); }

  var BD = { pets: 1, day: 1, choosing: 1, evo: 1 };
  function mBuddy(b, l, r) {
    if (!l || !r) return l || r || null;
    b = b || {};
    var o = {}, bp = b.pets || {}, lp = l.pets || {}, rp = r.pets || {};
    o.pets = {}; keys(lp, rp).forEach(function (k) {
      var B = bp[k] || {}, L = lp[k], R = rp[k];
      if (!L || !R) { o.pets[k] = L || R; return; }
      var p = { xp: add(B.xp, L.xp, R.xp) }; rest(p, B, L, R, { xp: 1, lv: 1 }); o.pets[k] = p;
    });
    var d = mDay(l.day, r.day); if (d) o.day = d;
    rest(o, b.x, l, r, BD);
    return o;
  }
  function mReview(l, r) {
    if (!l && !r) return null;
    var o = union(l, r, function (a, b) { return (a.at || 0) > (b.at || 0) || ((a.at || 0) === (b.at || 0) && (a.n || 0) > (b.n || 0)) ? a : b; });
    var ks = Object.keys(o);
    if (ks.length > 3000) { ks.sort(function (a, b) { return (o[a].at || 0) - (o[b].at || 0); }); ks.slice(0, ks.length - 3000).forEach(function (k) { delete o[k]; }); }
    return o;
  }
  /* 単語帳：言葉ごとに。前に合わせたときのままの言葉が片方にないなら、☆を外したもの */
  function mBm(b, l, r) {
    if (!l || !r) return l || r || null;
    b = b || {}; var lo = {}, ro = {}, out = [];
    (l || []).forEach(function (e) { lo[e.w] = e; }); (r || []).forEach(function (e) { ro[e.w] = e; });
    keys(lo, ro).forEach(function (w) {
      var L = lo[w], R = ro[w], one = L || R;
      if (L && R) out.push((L.at || 0) > (R.at || 0) ? L : R);
      else if (b[hash(w)] !== (one.at || 0)) out.push(one);
    });
    return out.sort(function (a, c) { return (c.at || 0) - (a.at || 0) || (a.w < c.w ? -1 : 1); }).slice(0, 1000);
  }
  function merge(b, l, r) {
    b = b || {}; l = l || {}; r = r || {}; var o = { v: V }, x;
    if ((x = mItems(b.items, l.items, r.items))) o.items = x;
    if ((x = mBuddy(b.buddy, l.buddy, r.buddy))) o.buddy = x;
    if ((x = mReview(l.review, r.review))) o.review = x;
    if ((x = mBm(b.bm, l.bm, r.bm))) o.bm = x;
    if (l.best || r.best) o.best = union(l.best, r.best, function (p, q) { return union(p, q, max); });
    return o;
  }
  /* base に要る分だけを小さく残す（localStorage をふさがないように） */
  function slim(d) {
    var o = {}, h;
    function other(s, known) { var x = {}; Object.keys(s).forEach(function (k) { if (!known[k]) x[k] = s[k]; }); return x; }
    if (d.items) { h = {}; Object.keys(d.items.miss || {}).forEach(function (k) { h[hash(k)] = 1; }); o.items = { coins: d.items.coins || 0, own: d.items.own || {}, miss: h, x: other(d.items, IT) }; }
    if (d.buddy) o.buddy = { pets: d.buddy.pets || {}, x: other(d.buddy, BD) };
    if (d.bm) { o.bm = {}; d.bm.forEach(function (e) { o.bm[hash(e.w)] = e.at || 0; }); }
    return JSON.parse(JSON.stringify(o));
  }

  /* ---------- 端末の記録を読む・書く ---------- */
  /* この端末だけのもの：集中タイム、開くのを待っている宝箱・出世のお知らせ（送ると2台で1回ずつもらえてしまう）、相棒をえらんでいるとちゅう */
  var ONLY = { items: ["focus", "gachaWait"], buddy: ["evo", "choosing"] };
  function email() { return (jget("hanbai-user", {}) || {}).email || ""; }
  function bestKeys(u) { var a = [], p = "hanbai-best:" + u + ":"; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(p) === 0) a.push(k); } return a; }
  function readLocal(u) {
    var o = { v: V }, x;
    if ((x = jget("hanbai-items:" + u, null))) { ONLY.items.forEach(function (k) { delete x[k]; }); o.items = x; }
    if ((x = jget("hanbai-buddy:" + u, null))) { ONLY.buddy.forEach(function (k) { delete x[k]; }); o.buddy = x; }
    if ((x = jget("hanbai-review:" + u, null))) o.review = x;
    if ((x = jget("hanbai-bm:" + u, null))) o.bm = x;
    bestKeys(u).forEach(function (k) { (o.best = o.best || {})[k.slice(("hanbai-best:" + u + ":").length)] = jget(k, {}); });
    return o;
  }
  function put(k, v) { var s = JSON.stringify(v); if (get(k) !== s) set(k, s); }
  function writeLocal(u, d) {
    ["items", "buddy"].forEach(function (n) {
      if (!d[n]) return;
      var x = Object.assign({}, d[n]), old = jget("hanbai-" + n + ":" + u, null) || {};
      ONLY[n].forEach(function (k) { delete x[k]; if (old[k]) x[k] = old[k]; });
      put("hanbai-" + n + ":" + u, x);
    });
    if (d.review) put("hanbai-review:" + u, d.review);
    if (d.bm) put("hanbai-bm:" + u, d.bm);
    Object.keys(d.best || {}).forEach(function (k) { put("hanbai-best:" + u + ":" + k, d.best[k]); });
  }
  function clearLocal(u) { ["items", "buddy", "review", "bm"].forEach(function (k) { localStorage.removeItem("hanbai-" + k + ":" + u); }); bestKeys(u).forEach(function (k) { localStorage.removeItem(k); }); }

  /* ---------- 合わせた記録（人ごと） {rev, base, h, wipe, pend:[{id,t,L}]} ---------- */
  function mkey(u) { return "hanbai-cloud:" + u; }
  function meta(u) { var m = jget(mkey(u), {}); m.pend = m.pend || []; return m; }
  function device() { var d = get("hanbai-dev"); if (!d) { d = rid(); set("hanbai-dev", d); } return d; }

  /* クラウドの姿 doc={rev,last,wipe,data} を、この端末に取りこむ */
  function absorb(u, doc) {
    var m = meta(u), rev = doc.rev || "";
    if (m.rev === rev) { /* 前に合わせたときのまま。10分より前に送ったものは、もうとどかない */
      var old = Date.now() - 600000; m.pend = m.pend.filter(function (p) { return p.t > old; }); set(mkey(u), JSON.stringify(m)); return false;
    }
    var R = doc.data || {}, base = m.base, reset = !!(m.rev && doc.wipe && doc.wipe !== m.wipe);
    if (R.v > V) throw new Error("newer"); /* 新しい画面で保存されたもの。古い画面ではさわらない */
    if (!rev) base = null; /* クラウドのファイルがなくなった：この端末の分をまるごと送り直す */
    m.pend.forEach(function (p) { if (p.id === doc.last) base = p.L; });
    var before = readLocal(u), now;
    if (reset) { clearLocal(u); now = merge(null, {}, R); } /* ほかの端末で「記録を消す」をした */
    else now = merge(base, before, R);
    var after = Object.assign({}, m, { rev: rev, base: slim(R), h: hash(stable(R)), wipe: doc.wipe || "", pend: [] });
    set(mkey(u), JSON.stringify(after)); 
    try { writeLocal(u, now); } catch (e) { /* 入りきらないとき：元にもどす */ try { writeLocal(u, before); set(mkey(u), JSON.stringify(m)); } catch (x) { } throw e; }
    if (stable(before) !== stable(readLocal(u))) redraw(u);
    return true;
  }
  function redraw(u) {
    try { window.dispatchEvent(new StorageEvent("storage", { key: "hanbai-items:" + u })); } catch (e) { }
    if (!ready && document.getElementById("eras")) return; /* ホームのはじめの1回は、ページの方がこれから描く（index.html の rewards） */
    try { if (window.BUDDY) BUDDY.refresh(); } catch (e) { }
    try { if (window.ITEMS) ITEMS.refresh(); } catch (e) { }
    try { if (window.NAV) NAV.refreshPet(); } catch (e) { }
  }

  /* ---------- 送る形：ちぢめる（使えないブラウザはそのまま。GAS がのばして返す） ---------- */
  var GZ = typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined";
  function pack(s) {
    if (!GZ) return Promise.resolve(s);
    return new Response(new Blob([s]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer().then(function (b) {
      var a = new Uint8Array(b), t = ""; for (var i = 0; i < a.length; i += 8192) t += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return "gz:" + btoa(t);
    });
  }
  function unpack(s) {
    if (!s) return Promise.resolve({});
    if (s.slice(0, 3) !== "gz:") return Promise.resolve(JSON.parse(s));
    var t = atob(s.slice(3)), a = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i);
    return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text().then(JSON.parse);
  }

  /* ---------- 通信 ---------- */
  var state = "", subs = [], off = ss("hanbai-cloud-off") === "1", ready = false, failT = 0;
  function setState(s) { state = s; subs.forEach(function (f) { try { f(s); } catch (e) { } }); }
  function usable() { return !off && window.HANBAI && HANBAI.ready() && HANBAI.loggedIn() && !!email(); }
  function ask(op, d, keep) { return HANBAI.raw(op, Object.assign({ dev: device(), raw: GZ ? 0 : 1 }, d), keep); }
  /* 返事を見る。続けてよければ true */
  function good(j) {
    if (j && j.ok) return true;
    var e = j && j.err;
    if (e === "op") { off = true; ss("hanbai-cloud-off", "1"); setState("off"); } /* 古いGAS：このタブではもう聞かない */
    else setState(e === "login" ? "login" : "error");
    return false;
  }
  function take(u, j) { return unpack(j.data).then(function (d) { if (email() !== u) return false; absorb(u, { rev: j.rev, last: j.last, wipe: j.wipe, data: d }); return true; }); }

  function pull(u) {
    var m = meta(u);
    return ask("cload", { rev: m.rev || "" }).then(function (j) {
      if (!good(j)) return false;
      ss("hanbai-cloud-at", u + "|" + Date.now());
      if (j.same) { absorb(u, { rev: m.rev }); return true; }
      return take(u, j);
    });
  }
  function dirty(u) { var s = stable(readLocal(u)), m = meta(u); return s !== stable({ v: V }) && hash(s) !== m.h ? s : ""; }
  /* 送る前に、送る姿を番号つきで残す */
  function book(u, s) {
    var m = meta(u), p = { id: rid(), t: Date.now(), L: slim(JSON.parse(s)) };
    m.pend = m.pend.concat([p]); set(mkey(u), JSON.stringify(m)); return { id: p.id, rev: m.rev || "" };
  }
  function push(u, left) {
    var s = dirty(u); if (!s) { setState("saved"); return Promise.resolve(true); }
    var full = meta(u).pend.length >= 6;
    return (full ? pull(u) : Promise.resolve(true)).then(function (ok) {
      if (!ok || meta(u).pend.length >= 6) { if (ok) setState("error"); return false; }
      s = dirty(u); if (!s) { setState("saved"); return true; }
      setState("saving");
      return pack(s).then(function (z) {
        var b = book(u, s);
        return ask("csave", { rev: b.rev, id: b.id, data: z }).then(function (j) {
          if (j && j.err === "conflict") return take(u, j).then(function (ok2) { return ok2 && left > 0 ? push(u, left - 1) : (setState("error"), false); });
          if (!good(j)) return false;
          if (email() !== u) return false;
          absorb(u, { rev: j.rev, last: b.id, wipe: j.wipe, data: JSON.parse(s) });
          setState("saved"); return true;
        });
      });
    });
  }
  /* 同じブラウザの別のタブと同時に動かないようにする */
  var busy = null;
  function locked(f) {
    if (busy) return busy;
    var run = function () { return Promise.resolve().then(f).catch(function () { setState("error"); return false; }); };
    busy = (navigator.locks && navigator.locks.request ? navigator.locks.request("hanbai-cloud", run) : run());
    var end = function (r) { busy = null; failT = r === false ? Date.now() : 0; return r; };
    return (busy = busy.then(end, function () { return end(false); }));
  }
  function sync(force) {
    if (!usable()) return Promise.resolve(false);
    var u = email();
    return locked(function () {
      var at = (ss("hanbai-cloud-at") || "").split("|"), fresh = at[0] === u && Date.now() - at[1] < PULL_GAP;
      if (!force && fresh) return push(u, 3);
      if (!state) setState("loading");
      return pull(u).then(function (ok) { return ok ? push(u, 3) : false; });
    });
  }
  /* ページを閉じる・ほかのアプリに移るとき。小さければ閉じたあとも送りつづけられる形で。とどかなくても、次に開いたときに合わせる */
  function leave() {
    if (!usable() || busy || !meta(email()).rev) return;
    try {
      var u = email(), s = dirty(u); if (!s || meta(u).pend.length >= 6) return;
      var small = new Blob([s]).size < 50000, b;
      if (small) { b = book(u, s); ask("csave", { rev: b.rev, id: b.id, data: s }, true).then(function (j) { if (j && j.ok && email() === u) absorb(u, { rev: j.rev, last: b.id, wipe: j.wipe, data: JSON.parse(s) }); }).catch(function () { }); }
      else sync();
    } catch (e) { }
  }

  var first = null;
  /* ページのはじめに1回。ログインした直後にも呼ぶ */
  function start() {
    return (first = sync());
  }
  /* 画面を描くまでに待つのは ms まで（通信が遅くても遊べるように） */
  function wait(ms) { return Promise.race([first || start(), new Promise(function (ok) { setTimeout(ok, ms); })]).then(function () { ready = true; }); }
  /* クラウドとこの端末の記録を消す */
  function wipe() {
    if (!usable()) return Promise.resolve(false);
    var u = email();
    return (busy || Promise.resolve()).then(function () { return locked(function () {
      return ask("cwipe", {}).then(function (j) {
        if (!good(j)) return false;
        clearLocal(u); set(mkey(u), JSON.stringify({ rev: j.rev, wipe: j.wipe, h: hash(stable({})), base: {}, pend: [] }));
        setState("saved"); redraw(u); return true;
      });
    }); });
  }

  if (window.HANBAI && window.document) {
    setInterval(function () { if (document.visibilityState === "visible" && Date.now() - failT > EVERY * 2 && usable() && dirty(email())) sync(); }, EVERY);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") leave(); else if (usable()) sync(); });
    window.addEventListener("pagehide", leave);
    if (usable()) start();
  }
  return { start: start, wait: wait, sync: sync, wipe: wipe, state: function () { return state; }, on: function (f) { subs.push(f); }, off: function () { return off; },
    _t: { merge: merge, slim: slim, stable: stable, hash: hash } };
})();
