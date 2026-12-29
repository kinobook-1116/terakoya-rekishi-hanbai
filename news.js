/* ホームの「📢 お知らせ」（2026-12-27 木野さん）。ホームには1本の題だけを出し、おすと #news で全部読める。
   - ホームに出すのは、まだ読んでいないもののうち一番上の1本（読むと次の1本に変わる）。全部読んだら、一番上の1本を「新着」なしで出す
   - 足し方：NEWS の一番上に1つ書き、index.html の news.js?v= を上げる。やめるときは、その1つを消す（0本ならホームの行も出ない）
   - 出す：新しい問題やゲーム、メンテナンス・不具合、料金のこと、みんながつまずく使い方。出さない：小さな文言や見た目の直し
   - id はほかと重ならない名前（読んだかどうかの印に使う。あとで変えると、また「新着」が付く）
   - title は [ひとかたまりの言葉, …]（せまい画面では、このかたまりの間で行が変わる）
   - from・until（なくてもよい）：この日から・この日まで（日本時間）だけ出す
   - body は HTML。go は [ボタンの文字, 行き先]（なくてもよい）。行き先が #tangochou なら単語帳を開く */
(function () {
  var NEWS = [
    {
      id: "hoshi", date: "2026-12-30",
      title: ["問題に、むずかしさの", "★がつきました"],
      body: "<p>ステージの一覧と問題の画面に、★が出るようになりました。</p>" +
        "<table style=\"margin:0 0 12px\"><thead><tr><th>★の数</th><th>どんな問題？</th></tr></thead><tbody>" +
        "<tr><td style=\"white-space:nowrap;color:#b57f00;letter-spacing:1px\"><span role=\"img\" aria-label=\"★1\">★<span style=\"color:#b9ad97\">☆☆☆</span></span></td><td>小学校でも習う言葉</td></tr>" +
        "<tr><td style=\"white-space:nowrap;color:#b57f00;letter-spacing:1px\"><span role=\"img\" aria-label=\"★2\">★★<span style=\"color:#b9ad97\">☆☆</span></span></td><td>中学受験で覚える言葉、地図の問題</td></tr>" +
        "<tr><td style=\"white-space:nowrap;color:#b57f00;letter-spacing:1px\"><span role=\"img\" aria-label=\"★3\">★★★<span style=\"color:#b9ad97\">☆</span></span></td><td>理由を考える問題、2つ以上えらぶ問題</td></tr>" +
        "<tr><td style=\"white-space:nowrap;color:#b57f00;letter-spacing:1px\"><span role=\"img\" aria-label=\"★4\">★★★★<span style=\"color:#b9ad97\"></span></span></td><td>難問🔥</td></tr></tbody></table>" +
        "<p>言葉を書いて答える問題は、えらぶ問題より★が1つ多くなります（★3つまで）。ステージの★は、中の問題の平均で、半分の★もあります。</p>" +
        "<p>はじめての時代は、★の少ないステージから始めるのがおすすめ。むずかしくて解けなかったら、★の数を見てみよう。「★が多いんだから、そうだよな」で大丈夫！</p>"
    },
    {
      id: "juken-40", date: "2026-12-29", from: "2026-12-29", until: "2027-01-03",
      title: ["🌸 受験応援プラン", "全時代が40日間500円", "（1月3日まで受付）"],
      body: "<p>入試本番までの追いこみに、全時代の問題・相談役・ゲームを40日間使えるプランです。</p>" +
        "<ul><li>通常は1か月500円のところ、今だけ40日間500円（税込）です</li><li>1回払いです。自動更新はなく、期間が終わると自動で止まります</li><li>いつ申し込んでも、申し込んだ日のあと40日間使えます</li><li>受付は、1月3日までです</li></ul>" +
        "<p>このプランが始まる前に月額を申し込んだ方は、次のお支払いを2月10日まで延ばします。手続きはいりません。</p>" +
        "<p>お申し込みは、おうちの人といっしょに見てください。</p>",
      go: ["おうちの人へ：申し込みのご案内", "#plan"]
    },
    {
      id: "coin-kottouya", date: "2026-12-27",
      title: ["コインがたまったら「<ruby>骨<rt>こっ</rt></ruby><ruby>董<rt>とう</rt></ruby>屋」へ！", "お宝カードが買えます"],
      body: "<p>クイズに1回目で正解するとたまる🪙コインは、お宝カードを買うのに使えます。</p>" +
        "<ol><li>下のメニューの「🎴 お宝カード」をおす</li><li>「🏺 <ruby>骨<rt>こっ</rt></ruby><ruby>董<rt>とう</rt></ruby>屋（お宝カードを買う）」をおす</li><li>ほしいカードをえらんで、コインで買う</li></ol>" +
        "<p>買えるのは、たなが開いている時代のカードです。各時代の問題や相談役で、ステージか章を1つクリアすると、その時代のたなが開きます。</p>",
      go: ["🎴 お宝カードを開く", "#item"]
    },
    {
      id: "fukushuu", date: "2026-12-27",
      title: ["間違えた問題は「復習」へ！", "といてコインがもらえます"],
      body: "<p>各時代の問題や相談役で、1回目に間違えた問題は「復習」に集まります。</p>" +
        "<ol><li>下のメニューの「🔁 復習」をおす</li><li>集まった問題を、もう一度とく</li><li>1回目で正解すると、復習から消える</li></ol>" +
        "<p>復習で正解しても、🪙コインがもらえます。前の日までに間違えた問題を思い出せたときは、おまけのコインも付きます。</p>",
      go: ["🔁 復習を開く", "play.html?review=1"]
    },
    {
      id: "tangochou", date: "2026-12-27",
      title: ["覚えたい言葉は「単語帳」へ！", "☆をおすと入ります"],
      body: "<p>問題に答えたあと、解説の下に出る「☆ 覚える言葉に入れる」をおすと、その言葉が単語帳に入ります。</p>" +
        "<ol><li>下のメニューの「📖 単語帳」をおす</li><li>「ブックマーク」で、入れた言葉と説明を見直す</li><li>「▶ この言葉の問題をとく」をおすと、その言葉の問題だけをとける</li></ol>" +
        "<p>「辞書」では、入れていない言葉も、言葉や読みでさがせます。</p>",
      go: ["📖 単語帳を開く", "#tangochou"]
    }
  ];

  var TODAY = new Date(Date.now() + 324e5).toISOString().slice(0, 10); /* 日本時間のきょう */
  NEWS = NEWS.filter(function (n) { return !(n.from > TODAY) && !(n.until < TODAY); });

  var KEY = "hanbai-news"; /* 読んだお知らせの id。端末ごと（クラウドには送らない） */
  function seen() { try { return JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (e) { return []; } }
  function isNew(n) { return seen().indexOf(n.id) < 0; }
  function read(id) { var a = seen(); if (a.indexOf(id) >= 0) return; a.push(id); try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { } }
  function day(d) { var p = d.split("-"); return +p[0] + "年" + +p[1] + "月" + +p[2] + "日"; }
  function title(n) { return n.title.map(function (t) { return "<span>" + t + "</span>"; }).join(""); }
  var css = ".nw-line{position:relative;display:flex;align-items:center;gap:10px;background:#fff;border:2px solid var(--line);border-radius:14px;padding:10px 14px;margin-bottom:18px;text-decoration:none;color:inherit;font-size:15px;font-weight:700;line-height:1.5}" +
    ".nw-line[hidden]{display:none}.nw-t{flex:1;min-width:0}.nw-t span,.nw-i h3 span{display:inline-block}.nw-go{color:var(--sub);font-size:13px;font-weight:500;white-space:nowrap}" +
    ".nw-line .nw-new{position:absolute;top:-10px;right:12px}.nw-new{background:#1d3557;color:#fff;border-radius:99px;padding:2px 8px;font-size:12px;font-weight:800;white-space:nowrap}@media(max-width:560px){.nw-go span{display:none}}" +
    ".nw-i{border-top:1px solid var(--line);padding:14px 0}.nw-i summary{cursor:pointer;list-style:none;position:relative;padding-right:26px}.nw-i summary::-webkit-details-marker{display:none}.nw-i summary::after{content:\"▼\";position:absolute;right:2px;top:50%;margin-top:-8px;font-size:13px;line-height:1;color:var(--sub)}.nw-i[open] summary::after{content:\"▲\"}.nw-i h3{font-size:17px;line-height:1.5;margin:0}.nw-i[open] h3{margin-bottom:8px}.nw-i p{margin:0 0 10px}.nw-i ol,.nw-i ul{margin:0 0 10px;padding-left:1.5em}.nw-i li{margin:4px 0}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function top() { return NEWS.filter(isNew)[0] || NEWS[0]; }
  /* ホームの1行 */
  function line() {
    var el = document.getElementById("newsline"), n = top(); el.hidden = !n; if (!n) return;
    el.innerHTML = '<span aria-label="お知らせ">📢</span><span class="nw-t">' + title(n) + "</span>" +
      (isNew(n) ? '<span class="nw-new">新着</span>' : "") + '<span class="nw-go"><span>読む </span>▶</span>';
  }
  /* お知らせの画面。ホームに出ていた1本を開いておく。ほかは題をおすと開き、開いたら読んだことにする */
  function page() {
    var v = document.getElementById("newsview"), t = top();
    v.innerHTML = '<p style="margin:0 0 10px"><a href="#home">← ホーム</a></p><h2>📢 お知らせ</h2>' + (NEWS.map(function (n) {
      return '<details class="nw-i" data-id="' + n.id + '"' + (n === t ? " open" : "") + '><summary><span class="small">' + day(n.date) + (isNew(n) && n !== t ? ' <span class="nw-new">新着</span>' : "") + "</span><h3>" + title(n) + "</h3></summary>" +
        n.body + (n.go ? '<a class="sp-btn" href="' + n.go[1] + '">' + n.go[0] + "</a>" : "") + "</details>";
    }).join("") || '<p class="small">いま、お知らせはありません。</p>');
    v.querySelectorAll("details").forEach(function (d) {
      d.addEventListener("toggle", function () { if (!d.open) return; read(d.dataset.id); var b = d.querySelector(".nw-new"); if (b) b.remove(); line(); });
    });
    var bm = v.querySelector('a[href="#tangochou"]'); if (bm) bm.onclick = function (e) { e.preventDefault(); HUBKIT.open("bm"); };
    if (t) read(t.id);
    line();
  }
  window.NEWS = { line: line, page: page };
})();
