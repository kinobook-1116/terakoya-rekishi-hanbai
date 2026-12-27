/* ホームの「📢 お知らせ」（2026-12-27 木野さん）。ホームに一番新しい1本の題だけを1行で出し、おすと #news で全部読める。
   - 足し方：NEWS の一番上に1つ書き、index.html の news.js?v= を上げる。やめるときは、その1つを消す（0本ならホームの行も出ない）
   - 出す：新しい問題やゲーム、メンテナンス・不具合、料金のこと、みんながつまずく使い方。出さない：小さな文言や見た目の直し
   - id はほかと重ならない名前（読んだかどうかの印に使う。あとで変えると、また「新着」が付く）
   - title は [ひとかたまりの言葉, …]（せまい画面では、このかたまりの間で行が変わる）
   - body は HTML。go は [ボタンの文字, 行き先]（なくてもよい） */
(function () {
  var NEWS = [
    {
      id: "coin-kottouya", date: "2026-12-27",
      title: ["コインがたまったら「<ruby>骨<rt>こっ</rt></ruby><ruby>董<rt>とう</rt></ruby>屋」へ！", "お宝カードが買えます"],
      body: "<p>クイズに1回目で正解するとたまる🪙コインは、お宝カードを買うのに使えます。</p>" +
        "<ol><li>下のメニューの「🎴 お宝カード」をおす</li><li>「🏺 <ruby>骨<rt>こっ</rt></ruby><ruby>董<rt>とう</rt></ruby>屋（お宝カードを買う）」をおす</li><li>ほしいカードをえらんで、コインで買う</li></ol>" +
        "<p>買えるのは、たなが開いている時代のカードです。ドリルや相談役で、ステージか章を1つクリアすると、その時代のたなが開きます。</p>",
      go: ["🎴 お宝カードを開く", "#item"]
    }
  ];

  var KEY = "hanbai-news"; /* 読んだお知らせの id。端末ごと（クラウドには送らない） */
  function seen() { try { return JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (e) { return []; } }
  function day(d) { var p = d.split("-"); return +p[0] + "年" + +p[1] + "月" + +p[2] + "日"; }
  function title(n) { return n.title.map(function (t) { return "<span>" + t + "</span>"; }).join(""); }
  var css = ".nw-line{position:relative;display:flex;align-items:center;gap:10px;background:#fff;border:2px solid var(--line);border-radius:14px;padding:10px 14px;margin-bottom:18px;text-decoration:none;color:inherit;font-size:15px;font-weight:700;line-height:1.5}" +
    ".nw-line[hidden]{display:none}.nw-t{flex:1;min-width:0}.nw-t span,.nw-i h3 span{display:inline-block}.nw-go{color:var(--sub);font-size:13px;font-weight:500;white-space:nowrap}" +
    ".nw-new{position:absolute;top:-10px;right:12px;background:#1d3557;color:#fff;border-radius:99px;padding:2px 8px;font-size:12px;font-weight:800;white-space:nowrap}@media(max-width:560px){.nw-go span{display:none}}" +
    ".nw-i{border-top:1px solid var(--line);padding:16px 0}.nw-i h3{font-size:18px;line-height:1.5;margin:0 0 8px}.nw-i p{margin:0 0 10px}.nw-i ol{margin:0 0 10px;padding-left:1.5em}.nw-i li{margin:4px 0}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ホームの1行。一番新しいものを読んでいなければ「新着」を付ける */
  function line() {
    var el = document.getElementById("newsline"), n = NEWS[0]; el.hidden = !n; if (!n) return;
    el.innerHTML = '<span aria-label="お知らせ">📢</span><span class="nw-t">' + title(n) + "</span>" +
      (seen().indexOf(n.id) < 0 ? '<span class="nw-new">新着</span>' : "") + '<span class="nw-go"><span>読む </span>▶</span>';
  }
  function page() {
    document.getElementById("newsview").innerHTML = '<p style="margin:0 0 10px"><a href="#home">← ホーム</a></p><h2>📢 お知らせ</h2>' + (NEWS.map(function (n) {
      return '<article class="nw-i"><p class="small" style="margin:0">' + day(n.date) + "</p><h3>" + title(n) + "</h3>" + n.body + (n.go ? '<a class="sp-btn" href="' + n.go[1] + '">' + n.go[0] + "</a>" : "") + "</article>";
    }).join("") || '<p class="small">いま、お知らせはありません。</p>');
    try { localStorage.setItem(KEY, JSON.stringify(NEWS.map(function (n) { return n.id; }))); } catch (e) { }
    line();
  }
  window.NEWS = { line: line, page: page };
})();
