/* 言葉ごとに「どの時代に何問あるか」の表 kotoba-hyou.js を作る（tools/port_kotoba.py が呼ぶ）。数え方は画面と同じ kotoba.js を使う。
     node tools/kotoba_hyou.js ../rekishi-game
   入れる言葉：辞書・お宝カードの「関連問題」の言葉・ドリルの答え・「覚える言葉」の表。1問もない言葉は入れない */
const fs = require("fs"), path = require("path"), vm = require("vm");
const src = path.resolve(process.argv[2] || "../rekishi-game"), root = path.dirname(__dirname);
const rd = f => fs.readFileSync(f, "utf8");
const g = { console, URLSearchParams, location: { search: "" }, HUBKIT: { lists: () => ({ all: {} }) } }; g.window = g; g.TQ = () => "";
/* 記録の key を作るところだけが使う。数には関係しない */
g.document = { createElement: () => ({ set innerHTML(t) { this.textContent = t; }, textContent: "" }) };
vm.createContext(g);
["cats.js", "junban-all.js", "kinds.js", "kotoba.js"].forEach(f => vm.runInContext(rd(path.join(root, f)), g));
vm.runInContext(rd(path.join(src, "glossary.js")), g);
const ERAS = g.JUNBAN_ALL.eras;
const apps = ERAS.map(e => { const a = JSON.parse(/\nconst APP = (\{.*?\});\n/s.exec(rd(path.join(src, `drill-${e}.html`)))[1]); a.id = "hanbai-drill-" + e; return [e, a]; });
const words = new Set(), base = w => String(w || "").replace(/（[^）]*）$/, "").trim(), add = w => { w = base(w); if (w && w.length <= 40) words.add(w); };
g.GLOSSARY.forEach(x => add(x.w));
JSON.parse(rd(path.join(src, "data", "cards.json"))).cards.forEach(c => add(c.quizWord));
apps.forEach(([, a]) => a.stages.forEach(s => (s.qs || []).forEach(q => { if (s.type === "pick") add(q.opts && q.opts[q.ans]); if (s.type === "type") add(q.ans && q.ans[0]); })));
const ob = /var OBOE = \/\*表\*\/(\{.*?\})\/\*/.exec(rd(path.join(src, "hubkit.js")));
if (!ob) throw new Error("hubkit.js の OBOE が見つからない");
JSON.parse(ob[1]).r.forEach(x => x[2].forEach(add));
const T = {}; let first = apps, n = 0;
for (const w of [...words].sort()) {
  const r = g.KOTOBA._count(w, first); first = null;
  const f = n => ERAS.map((e, i) => n[e] ? String.fromCharCode(97 + i) + n[e] : "").join(""), c = f(r.n) + (f(r.o) ? "/" + f(r.o) : ""); if (!c) continue;
  T[w] = [c, r.y === undefined || r.y === 9999 ? null : r.y, r.name === w ? 0 : r.name, r.rel.join("|")]; while (!T[w][T[w].length - 1] && T[w].length > 1) T[w].pop(); n++;
}
fs.writeFileSync(path.join(root, "kotoba-hyou.js"), `/* tools/kotoba_hyou.js が作る。直接直さない。言葉ごとの、時代別の問題の数（問題文は入らない）
   表の1行：[時代の番号（a＝原始・古墳…）と数。「/」のうしろは、その言葉をそのまま答える問題, その言葉の年, 本当の名前, 説明に出てくる言葉] */
window.KOTOBA_HYOU = (function () {
  var E = ${JSON.stringify(ERAS)}, T = {
${Object.keys(T).map(w => JSON.stringify(w) + ":" + JSON.stringify(T[w])).join(",\n")}
};
  function get(w) {
    w = String(w || "").replace(/（[^）]*）$/, "").trim(); if (!Object.prototype.hasOwnProperty.call(T, w)) return null;
    var r = T[w], p = r[0].split("/"), f = function (t) { var n = {}; (t || "").replace(/([a-z])(\\d+)/g, function (m, a, c) { n[E[a.charCodeAt(0) - 97]] = +c; }); return n; };
    return { name: r[2] || w, y: r[1] == null ? undefined : r[1], rel: r[3] ? r[3].split("|") : [], n: f(p[0]), o: f(p[1]) };
  }
  /* 遊べる時代（ホームで受けとった GAS の返事）。まだわからないときは null */
  function owned() {
    try { var c = JSON.parse(sessionStorage.getItem("hanbai-info") || "null"), u = JSON.parse(localStorage.getItem("hanbai-user") || "null") || {};
      return c && c.email === u.email ? (c.owned || []).filter(function (e) { return (c.published || []).indexOf(e) >= 0; }) : null; } catch (e) { return null; }
  }
  /* 遊べる時代にある、その言葉の問題の数。遊べる時代がわからないときは、全時代の数 */
  function sum(n, own) { return E.reduce(function (a, e) { return a + (n[e] && (!own || own.indexOf(e) >= 0) ? n[e] : 0); }, 0); }
  /* その言葉をそのまま答える問題は、ちがう角度の問題が3問より少ないときだけ足す（kotoba.js の wordAngle と同じ決まり） */
  function count(w, own) { var h = get(w); if (own === undefined) own = owned(); if (!h) return 0; var a = sum(h.n, own), b = sum(h.o, own); return a >= 3 ? a : a ? a + Math.min(b, 1) : b; }
  /* 問題を受けとる時代 */
  function eras(w, own) { var h = get(w); if (!h) return []; var few = sum(h.n, own) < 3; return E.filter(function (e) { return (h.n[e] || few && h.o[e]) && (!own || own.indexOf(e) >= 0); }); }
  return { eras: eras, get: get, owned: owned, count: count };
})();
`);
console.log(`kotoba.js / kinds.js / kotoba-hyou.js を作りました（${n}語）`);
