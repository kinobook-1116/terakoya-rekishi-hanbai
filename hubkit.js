/* tools/port_rewards.py が作る（もとはゲーム館の hubkit.js）。直接直さない */
/* 歴史ゲーム館の共通道具：復習の記録とブックマーク（辞書）
   - buddy.js の onAnswer から HUBKIT.onAnswer(r) が呼ばれる（全ゲーム共通）
   - 記録はこの端末の localStorage（プレイヤーごと）
     hub-review:<名前>  … 問題ごとの成績 {key: {g,t,sec,q,step,c,n,miss,fn,fmiss,lastFirst,at}}
     hub-bm:<名前>      … ブックマーク [{w,n,t,sec,at}]
   - どのページにも左下に📖ボタン。☆は答えのあとの説明の横に出る */
window.HUBKIT = (function () {
  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function player() { try { return (JSON.parse(ls("hanbai-user") || "null") || {}).email || ""; } catch (e) { return ""; } }
  function jget(k, d) { try { return JSON.parse(ls(k) || "null") || d; } catch (e) { return d; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function key(r) { return [r.game, r.sec, r.q, r.step || ""].join("|"); }

  /* ---------- ことばの辞書（glossary.js をあとから読む） ---------- */
  var GL = null;
  function loadGl(cb) {
    if (GL) { cb && cb(); return; }
    if (document.getElementById("hk-gl")) { if (cb) setTimeout(function () { loadGl(cb); }, 200); return; }
    /* 社会（歴史）の glossary.js と、国語（品詞）の glossary-kokugo.js をあわせて使う */
    var n = 0, done = function () { if (++n < 2) return; GL = (window.GLOSSARY || []).concat(window.GLOSSARY_KOKUGO || []); cb && cb(); };
    var mk = document.createElement("i"); mk.id = "hk-gl"; mk.hidden = true; document.head.appendChild(mk);
    var got = function (w) { window.GLOSSARY = w || []; window.GLOSSARY_KOKUGO = []; done(); done(); };
    var c0 = null; try { c0 = JSON.parse(sessionStorage.getItem("hanbai-gl") || "null"); } catch (e) { }
    if (c0) got(c0);
    else if (window.HANBAI && HANBAI.ready() && HANBAI.loggedIn()) HANBAI.call("glossary").then(function (j) { var w = (j && j.ok && j.words) || []; try { sessionStorage.setItem("hanbai-gl", JSON.stringify(w)); } catch (e) { } got(w); }).catch(function () { got([]); });
    else got([]);
    if (0) [].forEach(function (f, i) {
      if (i === 0 && window.GLOSSARY) { done(); return; }
      var sc = document.createElement("script"); if (!i) sc.id = "hk-gl"; sc.src = f;
      sc.onload = done; sc.onerror = done; document.head.appendChild(sc);
    });
  }
  function norm(t) { return String(t || "").replace(/[\s　「」『』（）()]/g, ""); }
  /* 言葉そのもの、または言葉の中にふくまれるいちばん長い見出し語をさがす */
  function lookup(t) {
    if (!GL || !t) return null;
    var n = norm(t), best = null;
    for (var i = 0; i < GL.length; i++) {
      var raw = String(GL[i].w), alt = (raw.match(/（([^）]*)）/) || [])[1], w = norm(raw.replace(/（[^）]*）/g, ""));
      if (w === n || (alt && norm(alt) === n)) return GL[i];
      if (w.length >= 2 && n.indexOf(w) >= 0 && (!best || w.length > norm(best.w).length)) best = GL[i];
    }
    return best;
  }

  /* ---------- 復習の記録 ---------- */
  var COOL = 60 * 60 * 1000;
  function revKey() { return "hanbai-review:" + player(); }
  /* 相談役の場面を別の相談役・章へ移したとき、前の記録（正答率・復習）の key も新しい場所に付けかえる（2026-12-24 源平→平安と鎌倉） */
  var MOVED = [
    ["sim-genpei|第1章 平清盛の栄華|", "sim-heian|第4章 平清盛の栄華|"],
    ["sim-genpei|第2章 源頼朝と鎌倉幕府|", "sim-genpei|第1章 源頼朝と鎌倉幕府|"],
    ["sim-genpei|第3章 北条氏の執権政治|", "sim-genpei|第2章 北条氏の執権政治|"],
    ["sim-heian|第2章 藤原氏の栄華|[場面4] 1053年", "sim-heian|第2章 藤原氏の栄華|[場面5] 1053年"],
    ["sim-nanboku|第1章 建武の新政と二つの朝廷|[場面2] 1336年「武士の政治を取りもどすため兵をあげ、京都をおさえた。後醍醐天皇とは、どう向き合おうか？」尊氏「後醍醐天皇は京都をぬけ出し、別の朝廷を開いたそうじゃ。どこへ兵を向けようか？ 地図の●からえらぼう」", "sim-nanboku|第1章 建武の新政と二つの朝廷|[場面2] 1336年「武士の政治を取りもどすため兵をあげ、京都をおさえた。後醍醐天皇とは、どう向き合おうか？」尊氏「後醍醐天皇は京都をぬけ出し、別の朝廷を開いたそうじゃ。それはどこじゃ？ 地図の●からえらぼう」"],
    /* 南北朝と室町の相談役のかぶりをなくして、時代で分けた（2026-12-24 木野さん） */
    ["sim-nanboku|第1章 建武の新政と二つの朝廷|[場面2] 1336年「", "sim-nanboku|第1章 建武の新政と二つの朝廷|[場面3] 1336年「"],
    ["sim-nanboku|第1章 建武の新政と二つの朝廷|[場面3] 1338年「", "sim-nanboku|第1章 建武の新政と二つの朝廷|[場面4] 1338年「"],
    ["sim-nanboku|第2章 足利義満の全盛期|[場面1] 1392年「", "sim-nanboku|第2章 足利義満の全盛期|[場面2] 1392年「"],
    ["sim-nanboku|第2章 足利義満の全盛期|[場面2] 1404年「明の皇帝の使い", "sim-nanboku|第2章 足利義満の全盛期|[場面5] 1404年「明の皇帝の使い"],
    ["muromachi-soudan|第2章 室町幕府のしくみ|[場面3]", "muromachi-soudan|第1章 室町幕府のしくみ|[場面1]"],
    ["muromachi-soudan|第2章 室町幕府のしくみ|[場面4]", "muromachi-soudan|第1章 室町幕府のしくみ|[場面2]"],
    ["muromachi-soudan|第2章 室町幕府のしくみ|[場面5]", "muromachi-soudan|第1章 室町幕府のしくみ|[場面3]"],
    ["muromachi-soudan|第3章 海をこえる船|[場面1]", "muromachi-soudan|第2章 海をこえる船|[場面1]"],
    ["muromachi-soudan|第3章 海をこえる船|[場面4]", "muromachi-soudan|第2章 海をこえる船|[場面2]"],
    ["muromachi-soudan|第3章 海をこえる船|[場面5]", "muromachi-soudan|第2章 海をこえる船|[場面3]"],
    ["muromachi-soudan|第3章 海をこえる船|[場面6]", "muromachi-soudan|第2章 海をこえる船|[場面4]"],
    ["muromachi-soudan|第4章 立ち上がる民衆|", "muromachi-soudan|第3章 立ち上がる民衆|"],
    ["muromachi-soudan|第5章 応仁の乱と戦国時代|", "muromachi-soudan|第4章 応仁の乱と戦国時代|"],
    ["muromachi-soudan|第6章 室町の文化|[場面3]", "muromachi-soudan|第5章 東山文化|[場面1]"],
    ["muromachi-soudan|第6章 室町の文化|[場面4]", "muromachi-soudan|第5章 東山文化|[場面2]"],
    ["muromachi-soudan|第6章 室町の文化|[場面5]", "muromachi-soudan|第5章 東山文化|[場面3]"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面2] 1400年ごろ「用水の分け方や、山の木の切り方…。村には決めなければならないことがたくさんある。どうやって…」", "muromachi-soudan|第3章 立ち上がる民衆|[場面2] 1400年ごろ「作物がふえて、わしら農民も力をつけてきた。荘園の持ち主や地頭の言いなりはもういやじゃ。用水…」"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面3] 1428年「土倉や酒屋に借りたお金が返せん…。高い利子で、くらしはもう限界じゃ。どうする？」", "muromachi-soudan|第3章 立ち上がる民衆|[場面3] 1428年「市で銭を使うくらしが広まり、年貢やくらしのために、土倉や酒屋からお金を借りる者がふえた。じ…」"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面4] 1485年「応仁の乱が終わっても、守護の畠山氏は家の中で争いをやめぬ。山城の国は荒れるばかり。農村に住…」", "muromachi-soudan|第3章 立ち上がる民衆|[場面4] 1485年「応仁の乱が終わっても、守護大名の畠山氏は、あとつぎをめぐって同じ一族どうしで争いをやめぬ。…」"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面6] 1400年代「商売をしていると、ほかの者に勝手に同じ商売をされたり、関所で通行料をとられたりしてこまる。…」", "muromachi-soudan|第3章 立ち上がる民衆|[場面6] 1400年代「村で余った作物や特産物が市に出回り、商売をする者がふえた。じゃが、勝手に同じ商売をされたり…」"],
    ["muromachi-soudan|第4章 応仁の乱と戦国時代|[場面3] 1526年「家来や農民をしっかりまとめて、強い国をつくりたい。何をすればよいかのう？」", "muromachi-soudan|第4章 応仁の乱と戦国時代|[場面3] 1526年「応仁の乱のあと、幕府の命令はもうあてにならぬ。となりの大名に負けぬよう、家来や農民をしっか…」"],
    ["muromachi-soudan|第1章 室町幕府のしくみ|[場面1] 1300年代「幕府のお金の出し入れ（財政）は、どの役所にまかせましょうか？」どう助言する？", "muromachi-soudan|第1章 室町幕府のしくみ|[場面1] 1300年代「幕府のしくみをととのえましょう。まずは、お金の出し入れ（財政）を受けもつ役所からです。」財政を受けもつ、この役所を何という？"],
    ["muromachi-soudan|第5章 東山文化|[場面2] 1400年代後半「わたしは中国（明）にわたって絵を学んできた。墨のこい・うすいだけで山や川をえがく絵を、日本…」どう助言する？", "muromachi-soudan|第5章 東山文化|[場面2] 1400年代後半「わたしは中国（明）にわたって絵を学んできた。墨のこい・うすいだけで山や川をえがく絵を、日本…」この絵を何という？"],
    ["muromachi-soudan|第5章 東山文化|[場面3] 1400年代後半「『一寸法師』や『浦島太郎』など、絵の入った楽しい物語が人気じゃ。こういう物語を何という？」どう助言する？", "muromachi-soudan|第5章 東山文化|[場面3] 1400年代後半「『一寸法師』や『浦島太郎』など、絵の入った楽しい物語が、町の人々に人気じゃ。」このような物語を何という？"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面6] 1400年代「村で余った作物や特産物が市に出回り、商売をする者がふえた。じゃが、勝手に同じ商売をされたり…」どう助言する？", "muromachi-soudan|第3章 立ち上がる民衆|[場面6] 1400年代「村で余った作物や特産物が市に出回り、商売をする者がふえた。じゃが、勝手に同じ商売をされたり…」同じ商売の仲間で集まり、寺社や公家に守ってもらおう。この組合を何という？"],
    ["muromachi-soudan|第4章 応仁の乱と戦国時代|[場面3] 1526年「応仁の乱のあと、幕府の命令はもうあてにならぬ。となりの大名に負けぬよう、家来や農民をしっか…」どう助言する？", "muromachi-soudan|第4章 応仁の乱と戦国時代|[場面3] 1526年「応仁の乱のあと、幕府の命令はもうあてにならぬ。となりの大名に負けぬよう、家来や農民をしっか…」自分の国だけで使う、きびしい法律をつくろう。このような法律を何という？"],
    ["bakumatsu-soudan|第1章 北からの来航者|[場面3] 1800年ごろ「外国船にそなえるには、正確な日本地図がいる。だれに測量をまかせればよいかのう？」どう助言する？", "bakumatsu-soudan|第1章 北からの来航者|[場面3] 1800年ごろ「外国船にそなえるには、正確な日本地図がいる。50歳をすぎてから江戸で天文学を学んだ者が、蝦…」この人物はだれ？"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面7] 1550年ごろ「わしらの港町は、南蛮貿易などの海外との取り引きでおおいに栄えておる。もうけた力で、町を戦乱…」大商人「わしらの港町は、大阪湾に面し、都にも近い。のちには鉄砲の産地にもなる町じゃ。どこじゃ？ 地図の●からえらぼう」", "muromachi-soudan|第3章 立ち上がる民衆|[場面7] 1550年ごろ「わしらの港町は、南蛮貿易などの海外との取り引きでおおいに栄えておる。もうけた力で、町を戦乱…」大商人「わしらの港町は、都に近く、南蛮貿易で栄え、のちには鉄砲の産地にもなる。どこじゃ？ 地図の●からえらぼう」"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面1] 1300年代「米をかりとったあとの田で、麦もつくりたいとは、昔から思っておった。じゃが、続けてつくると土…」長老「こうして、同じ田畑で1年に米と麦のように、2種類の作物をつくることを何という？」", "muromachi-soudan|第3章 立ち上がる民衆|[場面1] 1300年代「米をかりとったあとの田で、麦もつくりたいとは、昔から思っておった。じゃが、続けてつくると土…」長老「こうして、同じ田畑で、1年のうちに、米のあとに麦をつくることを何という？」"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面3] 1428年「市で銭を使うくらしが広まり、年貢やくらしのために、土倉や酒屋からお金を借りる者がふえた。じ…」", "muromachi-soudan|第3章 立ち上がる民衆|[場面3] 1428年（正長元年）「馬の背に荷物をのせて、近江の坂本から都へ運ぶのが、わしらの仕事じゃ。じゃが、土倉や酒屋から…」"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面3] 1428年（正長元年）「馬の背に荷物をのせて、近江の坂本から都へ運ぶのが、わしらの仕事じゃ。じゃが、土倉や酒屋から…」農民「借金の取り消し（徳政）を求める一揆を、何という？」", "muromachi-soudan|第3章 立ち上がる民衆|[場面3] 1428年（正長元年）「馬の背に荷物をのせて、近江の坂本から都へ運ぶのが、わしらの仕事じゃ。じゃが、土倉や酒屋から…」馬借「このように、借金の取り消しを求める一揆を、一般的に何という？」"],
    ["muromachi-soudan|第4章 応仁の乱と戦国時代|[場面1] 1467年「わたしのあとつぎをめぐる争いに、有力な守護大名の細川氏と山名氏の対立が結びついてしまった……」", "muromachi-soudan|第4章 応仁の乱と戦国時代|[場面1] 1467年（応仁元年）「わたしのあとつぎをめぐる争いに、有力な守護大名の細川氏と山名氏の対立が結びついてしまった……」"],
    ["bakumatsu-soudan|第3章 黒船来航と開国|[場面4] 1858年「アメリカ総領事のハリスが『貿易を始める条約を結べ』とせまっておる。だが天皇（朝廷）は反対じ…」", "bakumatsu-soudan|第3章 黒船来航と開国|[場面4] 1858年（安政5年）「アメリカ総領事のハリスが『貿易を始める条約を結べ』とせまっておる。だが天皇（朝廷）は反対じ…」"],
    ["bakumatsu-soudan|第4章 尊王攘夷の嵐|[場面1] 1858年「許可なしで条約を結んだと、尊王攘夷を唱える大名や志士がさわいでおる。わしはどうすればよい？」", "bakumatsu-soudan|第4章 尊王攘夷の嵐|[場面1] 1858年（安政5年）「許可なしで条約を結んだと、尊王攘夷を唱える大名や志士がさわいでおる。わしはどうすればよい？」"],
    ["edo2-soudan|第5章 享保の改革|[場面1] 1716年〜「武士たちのくらしがぜいたくになり、気持ちもたるんでおる。どうすればよい？」", "edo2-soudan|第5章 享保の改革|[場面1] 1716年（享保元年）〜「武士たちのくらしがぜいたくになり、気持ちもたるんでおる。どうすればよい？」"],
    ["edo2-soudan|第5章 享保の改革|[場面2] 1716年〜「幕府の蔵に米が足りぬ。大名たちに少し助けてもらいたいのだが、ただ『よこせ』では不満が出よう…」", "edo2-soudan|第5章 享保の改革|[場面2] 1716年（享保元年）〜「幕府の蔵に米が足りぬ。大名たちに少し助けてもらいたいのだが、ただ『よこせ』では不満が出よう…」"],
    ["edo2-soudan|第5章 享保の改革|[場面3] 1716年〜「幕府の収入の中心は年貢じゃ。年貢をもっと増やすには、どうすればよい？」", "edo2-soudan|第5章 享保の改革|[場面3] 1716年（享保元年）〜「幕府の収入の中心は年貢じゃ。年貢をもっと増やすには、どうすればよい？」"],
    ["edo2-soudan|第5章 享保の改革|[場面4] 1721年「町人や百姓が何に困っているのか、直接知りたいのう。」", "edo2-soudan|第5章 享保の改革|[場面4] 1721年（享保6年）「町人や百姓が何に困っているのか、直接知りたいのう。」"],
    ["edo2-soudan|第5章 享保の改革|[場面6] 1732年〜「享保の大ききんが起きてしまった…。荒れた土地でも育ち、ききんのときの食べ物になる作物を研究…」", "edo2-soudan|第5章 享保の改革|[場面6] 1732年（享保17年）〜「享保の大ききんが起きてしまった…。荒れた土地でも育ち、ききんのときの食べ物になる作物を研究…」"],
    ["edo2-soudan|第6章 田沼意次の政治|[場面4] 1782〜1787年「たいへんだ！米を買い占めた大商人の店や家が、町の貧しい人々に集団でこわされた。上様に報告せ…」", "edo2-soudan|第6章 田沼意次の政治|[場面4] 1782〜1787年（天明2〜7年）「たいへんだ！米を買い占めた大商人の店や家が、町の貧しい人々に集団でこわされた。上様に報告せ…」"],
    ["edo2-soudan|第7章 寛政の改革|[場面2] 1790年「江戸に流れこんだ農民が多く、村が荒れておる。どうすればよいかのう？」", "edo2-soudan|第7章 寛政の改革|[場面2] 1790年（寛政2年）「江戸に流れこんだ農民が多く、村が荒れておる。どうすればよいかのう？」"],
    ["edo2-soudan|第7章 寛政の改革|[場面3] 1790年「武士の心をひきしめたい。幕府の学校では、どの学問を正しい学問（正学）とすべきかのう？」", "edo2-soudan|第7章 寛政の改革|[場面3] 1790年（寛政2年）「武士の心をひきしめたい。幕府の学校では、どの学問を正しい学問（正学）とすべきかのう？」"],
    ["edo2-soudan|第10章 天保のききんと天保の改革|[場面1] 1837年「大阪で反乱じゃ！天保の大ききんで人々が苦しむなか、『救民』の旗をかかげて反乱を起こした者が…」", "edo2-soudan|第10章 天保のききんと天保の改革|[場面1] 1837年（天保8年）「大阪で反乱じゃ！天保の大ききんで人々が苦しむなか、『救民』の旗をかかげて反乱を起こした者が…」"],
    ["edo2-soudan|第10章 天保のききんと天保の改革|[場面2] 1837年「乱は半日でしずまったというのに、幕府も大名もひどく動揺しておる。なぜじゃ？」", "edo2-soudan|第10章 天保のききんと天保の改革|[場面2] 1837年（天保8年）「乱は半日でしずまったというのに、幕府も大名もひどく動揺しておる。なぜじゃ？」"],
    ["edo2-soudan|第10章 天保のききんと天保の改革|[場面3] 1841年〜「農村が荒れて、年貢が入ってこぬ。江戸に出かせぎに来ている農民が多すぎるのじゃ。」", "edo2-soudan|第10章 天保のききんと天保の改革|[場面3] 1841年（天保12年）〜「農村が荒れて、年貢が入ってこぬ。江戸に出かせぎに来ている農民が多すぎるのじゃ。」"],
    ["edo2-soudan|第10章 天保のききんと天保の改革|[場面4] 1841年〜「ききんで物の値段が上がり、人々の生活が苦しい。どうすればよい？」", "edo2-soudan|第10章 天保のききんと天保の改革|[場面4] 1841年（天保12年）〜「ききんで物の値段が上がり、人々の生活が苦しい。どうすればよい？」"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面6] 1400年代「遣明船に積む荷物を用意しております。日本から明へ持っていく品は、何がよいでしょう？…」油売り「ところで、お金を貸す金融業者として力をもったのは？」", "muromachi-soudan|第3章 立ち上がる民衆|[場面6] 1400年代「遣明船に積む荷物を用意しております。日本から明へ持っていく品は、何がよいでしょう？…」油売り「ところで、お金を貸す金融業者として力をもったのは、だれじゃ？ 2つえらぼう」"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面7] 1550年ごろ「わしらの港町は、南蛮貿易などの海外との取り引きでおおいに栄えておる。もうけた力で、町を戦乱…」大商人「わしらの港町は、都に近く、南蛮貿易で栄え、のちには鉄砲の産地にもなる。どこじゃ？ 地図の●からえらぼう」", "muromachi-soudan|第3章 立ち上がる民衆|[場面7] 1550年ごろ「わしらの港町は、南蛮貿易などの海外との取り引きでおおいに栄えておる。もうけた力で、町を戦乱…」大商人「このように、有力な商人たちが自分たちで町を治めた港町を、地図の●から2つえらぼう」"],
    ["muromachi-soudan|第4章 応仁の乱と戦国時代|[場面1] 1467年（応仁元年）「わたしのあとつぎをめぐる争いに、有力な守護大名の細川氏と山名氏の対立が結びついてしまった……」このあと、どうなった？|判断", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面1] 1467年「わたしのあとつぎをめぐる争いに、有力な守護大名の細川氏と山名氏の対立が結びついてしまった……」義政「この戦いは、このあと、どうなったと思う？」|理由"],
    ["muromachi-soudan|第4章 応仁の乱と戦国時代|[場面1] 1467年（応仁元年）「わたしのあとつぎをめぐる争いに、有力な守護大名の細川氏と山名氏の対立が結びついてしまった……」義政「戦いで京都は焼け野原になり、公家や僧は、地方の大名をたよって都をはなれた。その結果、どうなったと思う？」|理由", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面2] 1470年ごろ「都の戦いで、屋敷も焼けてしまった…。わたしのような公家や、寺を失った僧の多くが、地方の大名…」その結果、どうなった？|判断"],
    ["muromachi-soudan|第4章 応仁の乱と戦国時代|[場面2]", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面3]"],
    ["muromachi-soudan|第4章 応仁の乱と戦国時代|[場面3]", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面4]"],
    ["muromachi-soudan|第4章 応仁の乱と戦国時代|[場面4]", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面5]"],
    ["muromachi-soudan|第4章 応仁の乱と戦国時代|[場面5]", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面6]"],
    ["muromachi-soudan|第3章 立ち上がる民衆|[場面4] 1485年「応仁の乱が終わっても、守護大名の畠山氏は、あとつぎをめぐって同じ一族どうしで争いをやめぬ。…」", "muromachi-soudan|第3章 立ち上がる民衆|[場面4] 1485年「都の大きな戦が終わっても、守護大名の畠山氏は、あとつぎをめぐって同じ一族どうしで争いをやめ…」"],
    ["muromachi-soudan|第4章 都の大乱と戦国時代|[場面4] 1526年「応仁の乱のあと、幕府の命令はもうあてにならぬ。となりの大名に負けぬよう、家来や農民をしっか…」自分の国だけで使う、きびしい法律をつくろう。このような法律を何という？", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面4] 1526年「応仁の乱のあと、幕府の命令はもうあてにならぬ。となりの大名に負けぬよう、家来や農民をしっか…」戦国大名が、自分の国だけで使うためにつくった法律を、一般的に何という？"],
    ["muromachi-soudan|第4章 都の大乱と戦国時代|[場面4] 1526年「応仁の乱のあと、幕府の命令はもうあてにならぬ。となりの大名に負けぬよう、家来や農民をしっか…」", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面4] 1500年代「応仁の乱のあと、幕府の命令はもうあてにならぬ。となりの大名に負けぬよう、家来や農民をしっか…」"],
    ["muromachi-soudan|第4章 都の大乱と戦国時代|[場面4] 1500年代「応仁の乱のあと、幕府の命令はもうあてにならぬ。となりの大名に負けぬよう、家来や農民をしっか…」今川氏「家来どうしのけんかは、どうさばくのがよいと思う？」", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面4] 1500年代「応仁の乱のあと、幕府の命令はもうあてにならぬ。となりの大名に負けぬよう、家来や農民をしっか…」戦国大名「家来どうしのけんかは、どうさばくのがよいと思う？」"],
    ["muromachi-soudan|第4章 都の大乱と戦国時代|[場面4] 1500年代「応仁の乱のあと、幕府の命令はもうあてにならぬ。となりの大名に負けぬよう、家来や農民をしっか…」戦国大名「家来どうしのけんかは、どうさばくのがよいと思う？」", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面4] 1500年代「応仁の乱のあと、幕府の命令はもうあてにならぬ。となりの大名に負けぬよう、家来や農民をしっか…」戦国大名「いまは、争いがおきれば、自分の力で決着をつけるのが当たり前の世じゃ。じゃが、それでは家来どうしの仕返しがつづき、国がまとまらぬ。どうやって決着をつけさせるべきか？」"],
    ["muromachi-soudan|第4章 都の大乱と戦国時代|[場面6] 1560年ごろ「", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面7] 1560年ごろ「"],
    ["muromachi-soudan|第4章 都の大乱と戦国時代|[場面7] 1560年ごろ「戦国大名には、守護大名から戦国大名になった者と、国人から戦国大名になった者がおる。国人から…」地図係「戦国時代は、何をきっかけに始まり、何で終わったとされる？」|理由", "muromachi-soudan|第4章 都の大乱と戦国時代|[場面7] 戦国時代のまとめ「長くつづいた戦国の世を、一つの絵図にまとめておる。はじめと終わりを、はっきり書いておきたい…」戦国時代は、何をきっかけに始まり、何で終わったとされる？|判断"],
    ["muromachi-soudan|第5章 東山文化|[場面1] 1482年ごろ「応仁の乱で世の中はすっかり荒れてしまった…。わたしは京都の東山に、静かな山荘を建てたい。ど…」義政「書院造は、今の日本の何のもとになったと思う？」|理由", "muromachi-soudan|第5章 東山文化|[場面1] 1482年ごろ「応仁の乱で世の中はすっかり荒れてしまった…。わたしは京都の東山に、静かな山荘を建てたい。ど…」義政「書院造に見られるものを、3つえらぼう」|理由"],
    ["muromachi-soudan|第5章 東山文化|[場面1] 1482年ごろ「応仁の乱で世の中はすっかり荒れてしまった…。わたしは京都の東山に、静かな山荘を建てたい。ど…」義政「書院造の部屋は、平安時代の寝殿造とは、ずいぶんちがうのじゃ。書院造の部屋にあるものを、3つえらぼう」|理由", "muromachi-soudan|第5章 東山文化|[場面1] 1482年ごろ「応仁の乱で世の中はすっかり荒れてしまった…。わたしは京都の東山に、静かな山荘を建てたい。ど…」義政「書院造に見られるものを、3つえらぼう」|理由"],
    ["muromachi-soudan|第5章 東山文化|[場面2] 1400年代後半「わたしは中国（明）にわたって絵を学んできた。墨のこい・うすいだけで山や川をえがく絵を、日本…」この絵を何という？|判断", "muromachi-soudan|第5章 東山文化|[場面2] 1400年代後半「わたしは明にわたって絵を学び、日本にもどって、自分の画風を大成させた。」雪舟「このように、墨のこい・うすいだけで山や川をえがく絵を、一般的に何という？」|理由"],
    ["muromachi-soudan|第5章 東山文化|[場面2] 1400年代後半「わたしは中国（明）にわたって絵を学んできた。墨のこい・うすいだけで山や川をえがく絵を、日本…」雪舟「わたしの代表作はどれだと思う？」|理由", "muromachi-soudan|第5章 東山文化|[場面2] 1400年代後半「わたしは明にわたって絵を学び、日本にもどって、自分の画風を大成させた。」わたしのかいた絵は、どれじゃ？|判断"],
    /* 天下統一の相談役の家康の分を、江戸前期の「徳川家康の相談役」に分けた（2026-12-24 木野さん） */
    ["sim-tenka|第3章 徳川家康|[場面1] ", "sim-tenka|第2章 豊臣秀吉|[場面10] "],
    ["sim-tenka|第3章 徳川家康|[場面2] ", "sim-ieyasu|第1章 徳川家康|[場面1] "],
    ["sim-tenka|第3章 徳川家康|[場面3] ", "sim-ieyasu|第1章 徳川家康|[場面2] "],
    ["sim-tenka|第3章 徳川家康|[場面4] ", "sim-ieyasu|第1章 徳川家康|[場面3] "],
    /* 元寇の相談役のはじめに「北条時宗」の問題を足した（2026-12-24）。年まで書いて、くり返し付けかえないようにする */
    ["sim-mongol|第2章 ゆらぐ幕府|[場面3] 1333年「幕府をたおそうとして失敗し、隠岐に流されてしまった。だが、御家人たちの不満は高まっている。…」", "sim-mongol|第2章 ゆらぐ幕府|[場面4] 1333年「徳政令からというもの、御家人たちの幕府への不満は、いっそうつのっておる。わしは幕府をたおそ…」"],
    ["sim-mongol|第2章 ゆらぐ幕府|[場面4] 1333年「幕府をたおそうとして失敗し、隠岐に流されてしまった。だが、御家人たちの不満は高まっている。…」", "sim-mongol|第2章 ゆらぐ幕府|[場面4] 1333年「徳政令からというもの、御家人たちの幕府への不満は、いっそうつのっておる。わしは幕府をたおそ…」"],
    ["sim-mongol|第2章 ゆらぐ幕府|[場面4] 1333年「天皇のよびかけ", "sim-mongol|第2章 ゆらぐ幕府|[場面5] 1333年「天皇のよびかけ"],
    ["sim-mongol|第1章 モンゴルの襲来|[場面1] 1268年「中国", "sim-mongol|第1章 モンゴルの襲来|[場面2] 1268年「中国"],
    ["sim-mongol|第1章 モンゴルの襲来|[場面2] 1274年「", "sim-mongol|第1章 モンゴルの襲来|[場面3] 1274年「"],
    ["sim-mongol|第1章 モンゴルの襲来|[場面3] 1276年「", "sim-mongol|第1章 モンゴルの襲来|[場面4] 1276年「"],
    ["sim-mongol|第1章 モンゴルの襲来|[場面4] 1281年「", "sim-mongol|第1章 モンゴルの襲来|[場面5] 1281年「"]
  ];
  MOVED = MOVED.map(function (m) { return ["hanbai-" + m[0], "hanbai-" + m[1]]; }); /* 販売版 */
  function loadRev() {
    var o = jget(revKey(), {}), hit = false;
    Object.keys(o).forEach(function (k) {
      if (!/^hanbai-(sim-|muromachi-soudan\||bakumatsu-soudan\||edo2-soudan\|)/.test(k)) return;
      /* 上から順に全部あてはめる（2回移した問題も、1回で今の場所へ） */
      var nk = k; MOVED.forEach(function (m) { if (nk.indexOf(m[0]) === 0) nk = m[1] + nk.slice(m[0].length); });
      if (nk !== k) {
        var x = o[k], p = nk.split("|");
        delete o[k]; hit = true;
        if (x && typeof x === "object") { x.g = p[0]; x.sec = p[1]; x.q = p[2]; if (p[0] === "hanbai-sim-heian") x.t = "平安の相談役 ～桓武天皇から平清盛へ～"; else if (p[0] === "hanbai-sim-genpei") x.t = "鎌倉幕府の相談役 ～源頼朝から北条泰時へ～"; else if (p[0] === "hanbai-sim-ieyasu") x.t = "徳川家康の相談役 ～関ヶ原から大阪の陣へ～"; }
        if (!o[nk] || (o[nk].at || 0) < ((x || {}).at || 0)) o[nk] = x;
      }
    });
    if (hit) saveRev(o);
    return o;
  }
  /* 書きかえてもう出なくなった問題を、復習の一覧から外す（成績の数は残す） */
  function retire(keys) { var o = loadRev(), n = 0; keys.forEach(function (k) { if (o[k] && o[k].lastFirst === "×") { o[k].lastFirst = "-"; n++; } }); if (n) saveRev(o);
    try { var bk = "hanbai-buddy:" + player(), b = JSON.parse(ls(bk) || "null"), d = 0; if (b && b.missed) { keys.forEach(function (k) { if (b.missed[k]) { delete b.missed[k]; d++; } }); if (d) ls(bk, JSON.stringify(b)); } } catch (e) {}
    return n; }
  function saveRev(o) {
    var ks = Object.keys(o);
    if (ks.length > 3000) { ks.sort(function (a, b) { return (o[a].at || 0) - (o[b].at || 0); }); ks.slice(0, ks.length - 3000).forEach(function (k) { delete o[k]; }); }
    ls(revKey(), JSON.stringify(o));
  }
  var recent = [];
  /* 覚える言葉にするもの：仕分けは仕分けた言葉（グループ名は説明に）、ペアは「左 ― 右」、ほかは正解 */
  /* ブックマークは「用語」だけ。答えが文のときは、その中の辞書の言葉が1つだけなら、その言葉にする */
  function isTerm(t) { t = String(t || ""); return t.length >= 1 && t.length <= 16 && !/[。、！？\s―]/.test(t); }
  function wordsIn(t) {
    if (!GL) return [];
    var n = norm(t), out = [];
    GL.forEach(function (g) { var w = norm(g.w); if (w.length >= 2 && n.indexOf(w) >= 0) out.push(g); });
    return out.filter(function (g) { return !out.some(function (h) { return h !== g && norm(h.w).length > norm(g.w).length && norm(h.w).indexOf(norm(g.w)) >= 0; }); });
  }
  /* 辞書とぴったり同じ言葉だけ */
  function exact(t) {
    if (!GL || !t) return null; var n = norm(t);
    return GL.filter(function (g) { var raw = String(g.w), alt = (raw.match(/（([^）]*)）/) || [])[1]; return norm(raw.replace(/（[^）]*）/g, "")) === n || (alt && norm(alt) === n); })[0] || null;
  }
  /* 「覚える言葉」に入れる言葉。文・まちがいさがしの答え・「藤原」のような部分だけの言葉は入れない（2026-12-22 Museの報告） */
  function termOf(r) {
    if (!r.correct || r.kind === "正誤" || r.kind === "仕分け" || r.kind === "ペア") return null;
    var q = String(r.q || ""), a = String(r.correct).replace(/^[『「]|[』」]$/g, ""), g;
    if (/まちがっている|まちがい|誤って|誤り|正しくない|なかまはずれ|あてはまらない|ふくまれない|ちがうもの|でないもの|でないのは|ではないもの/.test(q)) return null;
    /* 「＿＿の乱」のように空欄のうしろ（前）に続きがあるときは、つなげた形にする */
    var m = /(大正|倭の)?＿＿((の?[一-龥]{1,3}い?|の?[一-龥]{4}|・アナトミア)(?=[。、（）』」\s]|$|と))?/.exec(q);
    if (r.kind === "記述" && m && (m[1] || m[2])) {
      var f = (m[1] || "") + a + (m[2] || ""); g = exact(f);
      return { w: f, pre: "", g: g };
    }
    if ((g = exact(a))) return { w: a, pre: "", g: g };
    if (r.kind === "記述" && isTerm(a)) return { w: a, pre: "", g: null };
    var ws = wordsIn(a);
    if (ws.length === 1 && a.length <= norm(ws[0].w).length + 12) return { w: ws[0].w, pre: "", g: ws[0] };
    if (!ws.length && isTerm(a) && a.length >= 2 && a.length <= 9 && !/[をがはにで]|[0-9０-９約]|[るたうくすむい]$|から|まで|ため|どおり/.test(a)) return { w: a, pre: "", g: null };
    return null;
  }
  function baseTerm(r) {
    if (r.kind === "仕分け") { var it = String(r.q).replace(/^[^：]*：/, ""); return { w: it, pre: "【" + r.correct + "】" }; }
    if (r.kind === "ペア") return { w: r.q + " ― " + r.correct, pre: "" };
    return { w: r.correct, pre: "" };
  }
  /* ---------- 問題ごとの正答率（一度でもまちがえた問題だけ、問題の画面に出す） ----------
     HUBKIT.qrate({sec, q, step, game}) … 問題を出すときに1回だけ呼ぶ。HUB.log に渡すのと同じ sec・q・step を渡す。
       これまでの「1回目の答え」の正解数 / 出題数を、まちがえたことがあれば html で返す（なければ ""）。
       呼んだ問題は「新しく出した」と覚えておき、次の答えを1回目として数える
       （同じページで同じ問題をもう一度出したときも、出題回数に入るように） */
  var shown = {}, lastGame = "", pend4 = {};
  function hstrip(s) {
    if (s === undefined || s === null) return "";
    var d = document.createElement("div"); d.innerHTML = String(s);
    return (d.textContent || "").replace(/\s+/g, " ").trim().slice(0, 400);
  }
  function pageGame() { return lastGame || (location.pathname.split("/").pop() || "").replace(/\.html?$/, ""); }
  function qkey(o) { return [o.game || pageGame(), hstrip(o.sec), hstrip(o.q), o.step || ""].join("|"); }
  function qstat(o) {
    var x = loadRev()[qkey(o)];
    if (!x || !x.miss || !x.fn) return null;
    return { n: x.fn, ok: Math.max(0, x.fn - x.fmiss), miss: x.miss, h: x.h || [] };
  }
  function qrate(o) {
    o = o || {}; if (!player()) return "";
    var k = qkey(o), st = qstat(o); shown[k] = 1;
    addCss();
    var cn = o.mini ? "" : coinTag(k, o.kind);
    if (!st) return cn ? '<div class="hk-qline">' + cn + '</div>' : "";
    var pct = Math.round(st.ok / st.n * 100), cls = pct >= 80 ? "hi" : pct >= 50 ? "mid" : "lo";
    /* 直近5回の1回目（左が古く、右はしが最新）：🔴ヒントなしで正解　🔵4択にして正解　❌まちがい */
    var hm = st.h.map(function (c) { return { o: "🔴", b: "🔵", x: "❌" }[c] || ""; }).filter(Boolean).join("→");
    var ht = "直近記録 " + st.h.length + "回（左が古い→右が最新）　🔴ヒントなしで正解　🔵4択にして正解　❌まちがい";
    if (o.mini) return ' <span class="hk-qrate mini ' + cls + '" title="この問題の正答率（これまで ' + st.n + '回中 ' + st.ok + '回正解）' + (hm ? "　" + ht : "") + '">📊' + pct + '%' + (hm ? '<i class="hk-hist">' + hm + '</i>' : "") + '</span>';
    /* 1行におさめる（2026-12-20 木野さん）。タップで「N回中 M回正解」を出す */
    return '<div class="hk-qline">' + cn + '<span class="hk-qrate ' + cls + '" role="button" title="タップで回数を見る" onclick="this.classList.toggle(\'open\')">📊 正答率 <b>' + pct + '%</b>' + (hm ? '<i class="hk-hist">直近記録 ' + hm + '</i>' : "") + '<span class="hk-qn">（' + st.n + '回中 ' + st.ok + '回正解）</span></span></div>';
  }
  /* 稼げる問題の目印（items.js の ITEMS.earn）。1回目で正解するとコインがもらえるか、きょうはもうもらったか */
  var EARN = {
    coin: ["on", "🪙 1回目で正解すると "],
    recall: ["on rc", "🪙✨ 思い出せたら "],
    done: ["off", "✔ きょうの コインはもらったよ（れんしゅう）"],
    used: ["off", "✔ きょうは おしまい（れんしゅう）"],
    review: ["off rv", "🔁 まちがえた問題：コインは「復習」でもらえるよ"],
    page: ["off", "🔁 れんしゅう（コインはなし）"]
  };
  function earnOf(k) { try { return window.ITEMS && ITEMS.earn ? ITEMS.earn(k) : ""; } catch (e) { return ""; } }
  /* 金額は、いまの倍率をかけて実際にもらえる額（items.js の ITEMS.payText。2026-12-22 木野さん）。
     ならべかえ・流れは組を完答したときにまとめて入るので「1つにつき」 */
  function coinTag(k, kind) {
    var w = earnOf(k), e = EARN[w]; if (!e) return "";
    var t = e[1];
    if (w === "coin" || w === "recall") {
      if (/：\d+番目$|^流れ「/.test(k.split("|")[2] || "")) t = "🪙 ぜんぶ1回で ならべると 1つにつき ";
      var pt = ""; try { pt = ITEMS.payText(kind || "", w === "recall"); } catch (x) { }
      t += pt ? '<b data-pay="' + (kind || "") + "|" + (w === "recall" ? 1 : 0) + '">' + pt + '</b>' : "コイン";
    }
    return '<span class="hk-earn ' + e[0] + '">' + t + '</span>';
  }
  /* ステージやリストの横に出す小さい目印。keysList は問題ごとの key の配列の配列（1問が段階に分かれるときのため） */
  function earnCount(keysList) {
    var n = 0, rc = 0, rv = 0, all = 0;
    (keysList || []).forEach(function (ks) {
      all++;
      var e = ""; try { e = window.ITEMS && ITEMS.earnAny ? ITEMS.earnAny(ks) : ""; } catch (x) { }
      if (e === "coin" || e === "recall") n++; if (e === "recall") rc++; if (e === "review") rv++;
    });
    return { n: n, recall: rc, rv: rv, all: all, on: !!(player() && window.ITEMS && ITEMS.earn) };
  }
  /* ホームのステージカードにも目印を出す（2026-12-14 木野さん）。
     ゲームのHTMLを読んで、記録係の GAME と const APP を取り出し、ステージの問題の key を作る（drills/template.html の stageKeys と同じ形） */
  var apps = {};
  function cutObj(code, k) {
    var d = 0;
    for (var p = k; p < code.length; p++) {
      var c = code[p];
      if (c === '"' || c === "'" || c === "`") { p++; while (p < code.length && code[p] !== c) { if (code[p] === "\\") p++; p++; } continue; }
      if (c === "/" && code[p + 1] === "/") { while (p < code.length && code[p] !== "\n") p++; continue; }
      if (c === "/" && code[p + 1] === "*") { p = code.indexOf("*/", p + 2) + 1; continue; }
      if (c === "{" || c === "[") d++;
      if (c === "}" || c === "]") { d--; if (d === 0) return code.slice(k, p + 1); }
    }
    return "";
  }
  function loadApp(file) {
    if (!apps[file]) apps[file] = fetch(file, { cache: "no-cache" }).then(function (r) { return r.text(); }).then(function (txt) {
      var gm = /var GAME = "([^"]+)"/.exec(txt), i = txt.indexOf("const APP");
      if (!gm || i < 0) return null;
      var A = (new Function("return (" + cutObj(txt, txt.indexOf("{", i)) + ")"))();
      return { game: gm[1], stages: A.stages || [], flow: A.flow };
    }).catch(function () { return null; });
    return apps[file];
  }
  function stageKeys(game, st) {
    var K = function (q, step) { return [game, hstrip(st._sec || st.name), hstrip(q), step || ""].join("|"); };
    var ask = st.ask || "";
    if (st.type === "sort") return st.items.map(function (it) { return [K((st.ask || "どのグループ？") + "：" + (it[0] || it[4]))]; });
    if (st.type === "match") return st.pairs.map(function (it) { return [K(it[0])]; });
    if (st.type === "order" && st.qs) return [].concat.apply([], st.qs.map(function (q) { return q.items.map(function (x, i) { return [K((st.ask || "古い順") + "「" + q.items.map(function (y) { return y[0]; }).join("／") + "」：" + (i + 1) + "番目")]; }); }));
    if (st.type === "order") return st.items.map(function (x, i) { return [K((st.ask || "古い順") + "：" + (i + 1) + "番目")]; });
    if (st.type === "map") return st.qs.filter(function (q) { return !q.off; }).map(function (q) { return [K(q.q)]; });
    if (st.type === "pick") return st.qs.map(function (q) {
      var t = q.q || ask, dup = st.qs.filter(function (x) { return (x.q || ask) === t; }).length > 1;
      return [K(t + (dup ? "（" + q.opts.join("／") + "）" : "") + (q.img ? "［画像：" + q.img + "］" : ""))];
    });
    if (st.type === "flow") return st.qs.map(function (q) { return q.items.map(function (x, n) { return K("流れ「" + q.items.join("→") + "」の" + (n + 1) + "番目"); }); });
    if (st.type === "type") return st.qs.map(function (q) { return [K((q.cloze || q.q || st.q || ask) + (q.hints && q.hints[0] ? "（ヒント1：" + q.hints[0] + "）" : ""), "記述")]; });
    if (st.type === "tf") return st.qs.map(function (q) { return [K(q.q + "（" + q.opts.slice().sort().join("／").slice(0, 160) + "）")]; });
    return [];
  }
  /* 話の流れのステージ（A.flow、nagare.js）：いま出る方の問題（えらぶ／書く）の key。「分野：seiji」ならその分野ぜんぶ */
  function flowKeys(A, name) {
    var o = loadRev(), c = /^分野：/.test(name) ? name.slice(3) : "", out = [];
    function k(p) { var st = A.stages[p[0]]; return stageKeys(A.game, Object.assign({}, st, { qs: [st.qs[p[1]]] }))[0]; }
    A.flow.forEach(function (f) { if (!f.src || (!c && f.name !== name)) return; f.src.forEach(function (d) {
      if (c && d.c !== c) return; if (d.r) return out.push(k(d.r)); if (!d.p || !d.t) return out.push(k(d.p || d.t));
      var a = k(d.p), b = k(d.t), x = o[a[0]]; out.push((x && x.fn > x.fmiss) || o[b[0]] ? b : a); }); });
    return out;
  }
  /* root の中の [data-earn="ファイル|ステージ名"] に目印を入れる */
  function fillEarn(root) {
    if (!player() || !window.ITEMS || !ITEMS.earn) return;
    (root || document).querySelectorAll("[data-earn]").forEach(function (el) {
      var v = el.getAttribute("data-earn"), i = v.indexOf("|"), file = v.slice(0, i), name = v.slice(i + 1);
      loadApp(file).then(function (A) {
        if (!A) return;
        var st = A.stages.filter(function (x) { return x.name === name; })[0];
        var ks = st ? stageKeys(A.game, st) : A.flow ? flowKeys(A, name) : []; if (!ks.length) return;
        el.innerHTML = el.hasAttribute("data-only") ? (earnCount(ks).n ? earnBadge(ks) : "") : earnBadge(ks);
      });
    });
  }
  /* ---------- 理科・国語のページ（const APP がないページ）の問題の key ----------
     理科（rika-src/common/game.js）：sec は単元名、q は問題文。まとめの単元はそれより前の単元の問題もまぜる
     品詞（hinshi-src/game.js）：探せ・当てろ・仲間外れ（sec は「名詞・探せ」など）と、品詞分類表の道（段階ごと） */
  function rikaUnits(gid, QS) {
    var K = function (sec, q) { return [gid, hstrip(sec), hstrip(q), ""].join("|"); };
    return (QS || []).map(function (Q) {
      var all = Q.qs.slice();
      if (Q.mix) QS.forEach(function (x) { if (x.n < Q.n && !x.mix) x.qs.forEach(function (q) { if (!q.tf) all.push(q); }); });
      return { n: Q.n, keys: all.map(function (q) { return [K(Q.t, q.k || q.q)]; }) };
    });
  }
  var H_ORDER = ["名詞", "動詞", "形容詞", "形容動詞", "副詞", "連体詞", "接続詞", "感動詞", "助詞", "助動詞"];
  var H_NEAR = { "名詞": ["副詞", "形容動詞", "動詞", "連体詞"], "動詞": ["名詞", "形容詞", "助動詞", "連体詞"], "形容詞": ["形容動詞", "助動詞", "連体詞", "動詞"], "形容動詞": ["形容詞", "名詞", "連体詞", "副詞"], "副詞": ["連体詞", "形容詞", "形容動詞", "接続詞"], "連体詞": ["形容詞", "副詞", "動詞", "名詞"], "接続詞": ["副詞", "助詞", "感動詞", "名詞"], "感動詞": ["副詞", "接続詞", "名詞", "助詞"], "助動詞": ["助詞", "形容詞", "動詞", "形容動詞"], "助詞": ["助動詞", "接続詞", "名詞", "副詞"] };
  var H_ROUTE = { "動詞": ["自立語", "活用がある", "y"], "形容詞": ["自立語", "活用がある", "y"], "形容動詞": ["自立語", "活用がある", "y"], "名詞": ["自立語", "活用がない", 1], "副詞": ["自立語", "活用がない", 3], "連体詞": ["自立語", "活用がない", 3], "接続詞": ["自立語", "活用がない", 2], "感動詞": ["自立語", "活用がない", 2], "助動詞": ["付属語"], "助詞": ["付属語"] };
  function hinshiSteps(h) {
    var r = H_ROUTE[h], out = ["自立語か付属語か", "活用があるか"];
    if (r[0] === "自立語") {
      if (r[2] === "y") out.push("言い切りの形");
      else { out.push("主語になれるか"); if (r[2] >= 2) out.push("文の中での役目"); if (r[2] >= 3) out.push("何を修飾するか"); }
    }
    out.push("何詞か"); return out;
  }
  function hinshiUnits(WORDS, DRILL) {
    var G = "hinshi-quest", K = function (sec, q, step) { return [G, hstrip(sec), hstrip(q), step || ""].join("|"); };
    var plainS = function (x) { return String(x).replace(/\{(.+?)\}/g, "［$1］"); };
    var tp = function (t) { return t.map(function (x) { return x[0]; }).join(""); };
    var sotoQ = function (it) { return it.ask + "：" + it.ss.map(plainS).join("／"); };
    var out = {}, corpus = (DRILL && DRILL.corpus) || [];
    H_ORDER.forEach(function (h) {
      out[h + "|sagase"] = corpus.filter(function (t) { return t.some(function (x) { return x[1] === h; }); }).map(function (t) { return [K(h + "・探せ", tp(t) + "（" + h + "を探す）")]; });
      var at = ((DRILL.ate || {})[h] || []).map(function (it) { return [K(h + "・当てろ", it.ask + "：" + plainS(it.s))]; });
      corpus.forEach(function (t) { t.forEach(function (x, i) {
        if (x[1] === h || (H_NEAR[h] || []).indexOf(x[1]) >= 0) at.push([K(h + "・当てろ", "何詞：" + t.map(function (y, j) { return j === i ? "［" + y[0] + "］" : y[0]; }).join(""))]);
      }); });
      out[h + "|ateru"] = at;
      out[h + "|soto"] = ((DRILL.soto || {})[h] || []).map(function (it) { return [K(h + "・仲間外れ", sotoQ(it))]; });
    });
    out["全部|soto"] = []; H_ORDER.forEach(function (h) { ((DRILL.soto || {})[h] || []).forEach(function (it) { out["全部|soto"].push([K("総まとめ・仲間外れ", sotoQ(it))]); }); });
    out.road = []; Object.keys(WORDS || {}).forEach(function (h) { if (!H_ROUTE[h]) return; WORDS[h].forEach(function (w) {
      var q = w[1] + "（" + String(w[0]).replace(/[{}]/g, "") + "）";
      out.road.push(hinshiSteps(h).map(function (st) { return K("品詞分類表の道", q, st); }));
    }); });
    return out;
  }
  /* ページの window.名前= の値を読む（ホームから理科・国語のページの問題を数えるため） */
  var pages = {};
  function loadVars(file, names) {
    if (!pages[file]) pages[file] = fetch(file, { cache: "no-cache" }).then(function (r) { return r.text(); }).catch(function () { return ""; });
    return pages[file].then(function (txt) {
      var o = {};
      names.forEach(function (n) {
        var m = new RegExp("window\\." + n + "\\s*=\\s*").exec(txt); if (!m) return;
        try { o[n] = (new Function("return (" + cutObj(txt, m.index + m[0].length) + ")"))(); } catch (e) { }
      });
      return o;
    });
  }
  /* 理科・国語のページ全体で、きょうまだもらえる問題の数（Promise） */
  function pageEarn(file) {
    if (!player() || !window.ITEMS || !ITEMS.earn) return Promise.resolve(0);
    return loadVars(file, ["UNIT", "QUESTS", "WORDS", "DRILL"]).then(function (o) {
      var lists = [];
      if (o.DRILL) { var u = hinshiUnits(o.WORDS, o.DRILL); Object.keys(u).forEach(function (k) { lists = lists.concat(u[k]); }); }
      else if (o.QUESTS && o.UNIT) rikaUnits(o.UNIT.id, o.QUESTS).forEach(function (x) { lists = lists.concat(x.keys); });
      return earnCount(lists).n;
    });
  }
  /* ステージの組 [[ファイル, ステージ名], …] のうち、きょうまだコインがもらえる問題の数（Promise） */
  function earnFor(list) {
    if (!player() || !window.ITEMS || !ITEMS.earn) return Promise.resolve(0);
    var files = {}; (list || []).forEach(function (x) { files[x[0]] = 1; });
    return Promise.all(Object.keys(files).map(loadApp)).then(function () {
      return Promise.all((list || []).map(function (x) {
        return loadApp(x[0]).then(function (A) {
          if (!A) return 0;
          var st = A.stages.filter(function (y) { return y.name === x[1]; })[0];
          return st ? earnCount(stageKeys(A.game, st)).n : 0;
        });
      }));
    }).then(function (ns) { return ns.reduce(function (a, b) { return a + b; }, 0); });
  }
  function earnBadge(keysList, long) {
    var c = earnCount(keysList); if (!c.on || !c.all) return "";
    addCss();
    if (!c.n && c.rv) return '<span class="hk-earn rv sm">🔁 まちがえた問題は 復習でコイン</span>';
    if (!c.n) return '<span class="hk-earn off sm">' + (long ? "✔ きょうはコインなし（れんしゅう）" : "✔ きょうは おしまい") + '</span>';
    return '<span class="hk-earn on sm">🪙 あと ' + c.n + (c.n === c.all ? "" : "/" + c.all) + '問' + (c.recall ? " ✨" + c.recall : "") + '</span>';
  }
  function onAnswer(r) {
    if (r && r.game) lastGame = r.game;
    if (!r || r.ev !== "回答" || (r.ok !== "○" && r.ok !== "×") || !player()) return;
    var o = loadRev(), k = key(r), x = o[k] || { g: r.game, t: r.title, sec: r.sec, q: r.q, step: r.step || "", n: 0, miss: 0, fn: 0, fmiss: 0 };
    x.c = r.correct; x.t = r.title; x.n++; if (r.ok === "×") x.miss++;
    var first = r.tryNo === 1 || shown[k]; delete shown[k];
    /* 直近5回のしるし（2026-12-20 木野さん）："o"=ヒントなしで正解🔴（用語のヒントは見てもよい）
       "b"=書けずに「わからない」→4択で1回目に正解🔵　"x"=まちがい❌
       記述の「わからない」はまず❌で入れ、つづく4択の1回目が正解なら🔵に直す */
    var is4 = r.step === "4択で再挑戦", p4 = is4 ? [r.game, r.sec, r.q, "記述"].join("|") : k;
    if (pend4[p4] && (is4 || r.kind !== "記述")) {
      var y = p4 === k ? x : o[p4];
      if (y && y.h && y.h.length && r.ok === "○") y.h[y.h.length - 1] = "b";
      delete pend4[p4];
    } else if (first && !is4) {
      x.h = (x.h || []).concat(r.ok === "○" ? "o" : "x").slice(-5);
      if (r.ok === "×" && r.kind === "記述" && r.ans === "（わからない）") pend4[k] = 1; else delete pend4[k];
    }
    if (first) {
      x.fn++; if (r.ok === "×") x.fmiss++;
      /* 2回続けて1回目でまちがえたら、1時間は復習で選べない（ひと休み） */
      if (r.ok === "×" && x.lastFirst === "×") x.cool = Date.now(); else if (r.ok === "○") delete x.cool;
      x.lastFirst = r.ok;
    }
    x.at = Date.now();
    o[k] = x; saveRev(o);
    setTimeout(revCoin, 50);
    var tm = termOf(r);
    if (tm) {
      recent = recent.filter(function (a) { return a.w !== tm.w; });
      recent.unshift({ w: tm.w, n: tm.pre, t: r.title, sec: r.sec, q: r.q });
      recent = recent.slice(0, 12);
      setTimeout(function () { addStar(r, tm, r.ok !== "○"); }, 80);
    }
  }
  /* まちがえた問題：さいごの1回目がまちがい。まちがえやすい：1回目で2回以上まちがえた */
  function lists() {
    var o = loadRev(), wrong = [], hard = [];
    Object.keys(o).forEach(function (k) {
      var x = o[k]; x.key = k;
      if (x.lastFirst === "×") wrong.push(x);
      if (x.fmiss >= 2 || (x.miss >= 3)) hard.push(x);
    });
    /* 相棒の「1回目でまちがえた」記録（前からある分）も入れる */
    try {
      var b = JSON.parse(ls("hanbai-buddy:" + player()) || "null");
      if (b && b.missed) Object.keys(b.missed).forEach(function (k) {
        if (o[k] || MOVED.some(function (m) { return k.indexOf(m[0]) === 0; })) return;
        var p = k.split("|");
        wrong.push({ key: k, g: p[0], sec: p[1], q: p[2], step: p[3] || "", t: "", fmiss: 1, miss: 1, at: Number(b.missed[k]) || 0, old: true });
      });
    } catch (e) {}
    wrong.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    var now = Date.now();
    [wrong, hard].forEach(function (l) { l.forEach(function (x) { x.rest = x.cool && now - x.cool < COOL ? Math.ceil((COOL - (now - x.cool)) / 60000) : 0; }); });
    hard.sort(function (a, b) { return (b.fmiss - a.fmiss) || (b.miss - a.miss); });
    return { wrong: wrong, hard: hard, all: o };
  }

  /* ---------- ブックマーク ---------- */
  function bmKey() { return "hanbai-bm:" + player(); }
  function loadBm() { return jget(bmKey(), []); }
  function saveBm(a) { ls(bmKey(), JSON.stringify(a.slice(0, 1000))); }
  function hasBm(w) { return loadBm().some(function (b) { return b.w === w; }); }
  function addBm(e) {
    if (!player()) { alert("目次で「だれがあそぶ？」をえらんでから使ってね"); return false; }
    var a = loadBm().filter(function (b) { return b.w !== e.w; });
    e.at = Date.now(); a.unshift(e); saveBm(a);
    try { if (window.HUB && HUB.mark) HUB.mark("ブックマーク", { sec: e.sec, q: e.w, note: e.n }); } catch (x) {}
    return true;
  }
  function delBm(w) { saveBm(loadBm().filter(function (b) { return b.w !== w; })); }

  function textOf(el) { if (!el) return ""; var c = el.cloneNode(true); c.querySelectorAll && c.querySelectorAll("rt").forEach(function (x) { x.remove(); }); return (c.textContent || "").replace(/\s+/g, " ").trim(); }
  /* 答えのあとの説明の横に☆をつける */
  function addStar(r, tm, wrongCase) {
    var box = null, cands = document.querySelectorAll("#fb .fb, #res .result, .fb.good, .fb.bad, .result");
    if (cands.length) box = cands[cands.length - 1];
    if (!box || box.querySelector(".hk-star")) return;
    /* まちがいの直後で正解が出ていないときは出さない。書き直し・再チャレンジができる間も出さない（☆に答えの言葉が出て、書き写しになるため。2026-12-21 Museの報告） */
    if (wrongCase && (!/正解は|こたえ|答え/.test(textOf(box)) || /再チャレンジ|書き直して|もう一度|こたえなおす|まきもどして/.test(textOf(box)))) return;
    var n = tm.g ? tm.g.d : tm.pre + (textOf(box.querySelector(".n")) || textOf(box).replace(/^[^\s]*\s*/, "").slice(0, 140));
    var b = document.createElement("button");
    b.type = "button"; b.className = "hk-star";
    function draw() { var on = hasBm(tm.w); b.classList.toggle("on", on); b.textContent = (on ? "★ 覚える言葉に入れた：" : "☆ 覚える言葉に入れる：") + tm.w; }
    draw();
    b.onclick = function (ev) {
      ev.stopPropagation();
      if (hasBm(tm.w)) delBm(tm.w); else addBm({ w: tm.w, n: n, t: r.title, sec: r.sec, q: r.q });
      draw(); badge();
    };
    box.appendChild(b);
  }

  /* ---------- 📖 ボタンと辞書パネル ---------- */
  var css = ".hk-qline{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 2px}.hk-qline .hk-qrate{margin:0}.hk-earn{display:inline-block;padding:3px 10px;border-radius:999px;font-size:13px;font-weight:800;border:1.5px solid}.hk-earn.on{background:#fff6d6;color:#6b4e00;border-color:#e2bf55}.hk-earn.rc{background:#fff0c2;border-color:#d9a521}.hk-earn.rv{background:#eef3fa;color:#35557f;border-color:#b9cbe3}.hk-earn.off{background:#f1efeb;color:#8a8175;border-color:#dcd6cc;font-weight:700}.hk-earn.sm{font-size:12px;padding:1px 8px;white-space:nowrap}.hk-qrate{display:inline-block;margin:6px 0 2px;padding:3px 10px;border-radius:999px;font-size:13px;font-weight:700;background:#fdecea;color:#a23b2a;border:1.5px solid #f0b8ad}.hk-qrate b{font-size:15px;margin:0 2px}.hk-qrate span{font-weight:600;font-size:12px;opacity:.85}.hk-qrate.mini{margin:0 0 0 4px;padding:0 6px;font-size:11px;vertical-align:middle;white-space:nowrap}.hk-qrate.mid{background:#fff4dc;color:#8a5a00;border-color:#efd28f}.hk-qrate.hi{background:#e6f4ea;color:#2d6a3e;border-color:#aed8b9}.hk-qrate .hk-hist{font-style:normal;font-weight:700;margin-left:8px;white-space:nowrap}.hk-qrate .hk-qn{display:none}.hk-qrate.open .hk-qn{display:inline}.hk-qrate[role=button]{cursor:pointer;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;-webkit-user-select:none;user-select:none}.hk-qrate[role=button].open{white-space:normal;overflow:visible}.hk-qrate.mini .hk-hist{font-size:10px;margin-left:3px;padding-left:3px;letter-spacing:0}" +
    "mark.km{background:linear-gradient(transparent 45%,#ffe45c 45%);color:inherit;font-weight:700;padding:0 1px;-webkit-box-decoration-break:clone;box-decoration-break:clone}ruby{display:inline-block;position:relative;padding-top:.5em;line-height:1;vertical-align:baseline;text-indent:0;white-space:nowrap}rt{position:absolute;top:0;left:50%;transform:translateX(-50%) scale(.42);transform-origin:50% 0;display:block;font-size:1em;line-height:1.2;font-weight:700;color:inherit;opacity:.8;letter-spacing:0;text-align:center;white-space:nowrap}.hk-bar,.hk-bar *{box-sizing:border-box}.hk-bar{position:fixed;left:0;right:0;bottom:0;z-index:9100;display:flex;justify-content:space-around;background:#fffdf7;border-top:2px solid #e6d9bf;padding:6px 4px calc(12px + env(safe-area-inset-bottom));box-shadow:0 -4px 14px rgba(0,0,0,.08)}" +
    ".hk-bar button{flex:1;max-width:150px;display:flex;flex-direction:column;align-items:center;gap:2px;background:none;border:0;border-radius:12px;padding:4px 2px;font:800 12px/1.2 'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif;color:#6f6151;cursor:pointer}" +
    ".hk-bar button .i{position:relative;font-size:24px;line-height:28px;height:28px;display:block}" +
    ".hk-bar button .i.pet img{height:30px;width:auto;margin-top:-2px}" +
    ".hk-bar button .i .hk-rc{position:absolute;right:-14px;top:-6px;font-style:normal;font-size:15px}.hk-bar button .i b{position:absolute;right:-12px;top:-4px;min-width:18px;height:18px;border-radius:9px;background:#d9a521;color:#2a2118;font:900 11px/18px sans-serif;padding:0 4px}" +
    ".hk-bar button{white-space:nowrap;min-width:0}.hk-bar .sm{font-size:10px;letter-spacing:-.03em}" +
    ".hk-bar button.on{color:#1d3557;background:#e8eef5}" +
    "body.hk-has-bar{padding-bottom:calc(104px + env(safe-area-inset-bottom))}body.hk-has-bar .btn,body.hk-has-bar button{scroll-margin-bottom:calc(110px + env(safe-area-inset-bottom))}" +
    /* ボタンの最後の行に「紀）」「中）」だけが落ちないように行の長さをそろえる。言葉の途中で行を分けない（対応するブラウザだけ。2026-12-21 Museの報告） */
    "body{word-break:auto-phrase}h1,h2,.lead,button,.btn,.opt,.stagebtn,.tile{text-wrap:balance;word-break:auto-phrase}.q,.fb,.result,.hk-star{text-wrap:pretty;word-break:auto-phrase}" +
    ".hk-fab{position:fixed;left:14px;bottom:14px;z-index:9000;width:58px;height:58px;border-radius:50%;border:3px solid #fff;background:#1d3557;color:#fff;font-size:28px;line-height:1;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}" +
    ".hk-fab b{position:absolute;right:-6px;top:-6px;min-width:22px;height:22px;border-radius:11px;background:#d9a521;color:#2a2118;font:900 12px/22px sans-serif;padding:0 5px}" +
    ".hk-star{display:block;margin-top:8px;font:800 14px/1.3 'Zen Maru Gothic',sans-serif;padding:7px 12px;border-radius:99px;border:2px solid #d9a521;background:#fffbea;color:#6b4e00;cursor:pointer;text-align:left}" +
    ".hk-star.on{background:#d9a521;color:#2a2118}" +
    ".hk-over{position:fixed;inset:0;z-index:9600;background:rgba(10,20,35,.45);display:flex;justify-content:flex-start}" +
    ".hk-pan{width:min(440px,100%);height:100%;background:#fffdf7;color:#2a2118;display:flex;flex-direction:column;font:500 15px/1.6 'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif;box-shadow:4px 0 24px rgba(0,0,0,.3)}" +
    ".hk-pan header{background:#1d3557;color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}" +
    ".hk-pan header h2{margin:0;font:800 20px/1.2 'Shippori Mincho B1',serif;flex:1}" +
    ".hk-pan header button{font-size:22px;background:none;border:0;color:#fff;cursor:pointer}" +
    ".hk-tabs{display:flex;gap:6px;padding:10px 12px 0}" +
    ".hk-subj,.hk-unit{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}.hk-subj button,.hk-unit button{font:800 14px/1 inherit;font-family:inherit;padding:9px 14px;border-radius:99px;border:2px solid #e6d9bf;background:#fffdf7;color:#2a2118;cursor:pointer}" +
    ".hk-subj button{font-size:15px;padding:10px 18px}.hk-subj button.on{background:#1d3557;color:#fff;border-color:#1d3557}.hk-unit button.on{background:#d9a521;border-color:#d9a521;color:#2a2118}.hk-unit button:disabled{opacity:.4;cursor:default}" +
    ".hk-tabs button{flex:1;font:800 14px/1 inherit;font-family:inherit;padding:10px 6px;border-radius:10px 10px 0 0;border:2px solid #e6d9bf;border-bottom:0;background:#f3ead9;color:#6f6151;cursor:pointer}" +
    ".hk-tabs button.on{background:#fffdf7;color:#1d3557}" +
    ".hk-body{flex:1;overflow:auto;padding:12px 14px 30px;border-top:2px solid #e6d9bf}" +
    ".hk-body input{width:100%;font:600 17px/1 inherit;font-family:inherit;padding:12px;border-radius:12px;border:2px solid #e6d9bf;margin-bottom:10px}" +
    ".hk-it{border:2px solid #e6d9bf;border-radius:14px;padding:10px 12px;margin:0 0 10px;background:#fff}" +
    ".hk-it table{border-collapse:collapse;font-size:12.5px;line-height:1.5;margin-top:4px}.hk-it th,.hk-it td{border:1px solid #d9cbb0;padding:2px 5px;text-align:left;vertical-align:top}.hk-it th{background:#f3ead8}" +
    ".hk-it .w{font:900 18px/1.3 inherit;font-family:inherit;display:flex;gap:8px;align-items:flex-start}" +
    ".hk-it .w span{flex:1}" +
    ".hk-it .w button{border:0;background:none;font-size:20px;cursor:pointer;color:#d9a521;padding:0}" +
    ".hk-it .n{color:#4a3f33;font-size:14.5px;margin-top:4px}" +
    ".hk-it .src{color:#8a7c69;font-size:12.5px;margin-top:4px}" +
    ".hk-go{display:inline-block;margin-top:6px;font-weight:800;font-size:13.5px;color:#1d3557;background:#e8eef5;border-radius:99px;padding:4px 12px;text-decoration:none}" +
    ".hk-empty{color:#6f6151;padding:10px 4px}" +
    "@media (prefers-color-scheme:dark){.hk-bar,.hk-bar *{box-sizing:border-box}.hk-bar{background:#1d2c3e;border-color:#2f425a}.hk-bar button{color:#b9ad9a}.hk-bar button.on{color:#9fc3ea;background:#14202e}.hk-pan{background:#1d2c3e;color:#f3ead9}.hk-it{background:#14202e;border-color:#2f425a}.hk-it .n{color:#d8ccb8}.hk-tabs button{background:#14202e;border-color:#2f425a}.hk-tabs button.on{background:#1d2c3e;color:#9fc3ea}.hk-body{border-color:#2f425a}.hk-body input{background:#14202e;color:#f3ead9;border-color:#2f425a}}";
  function addCss() { if (document.getElementById("hk-css")) return; var s = document.createElement("style"); s.id = "hk-css"; s.textContent = css; document.head.appendChild(s); }
  var bar, bmBtn;
  /* 復習ボタンの🪙：復習で解けばきょうコインがもらえる問題があるとき（2026-12-14 木野さん：まちがえた問題は復習で稼ぐ） */
  function revCount() {
    if (!player() || !window.ITEMS || !ITEMS.earn) return 0;
    var L = lists(), seen = {}, n = 0;
    L.wrong.concat(L.hard).forEach(function (x) {
      if (x.rest || seen[x.key]) return; seen[x.key] = 1;
      var e = ITEMS.earn(x.key, "復習"); if (e === "coin" || e === "recall") n++;
    });
    return n;
  }
  function revCoin() {
    if (!bar) return; var el = bar.querySelector(".hk-rc"); if (!el) return;
    var n = 0; try { n = revCount(); } catch (e) { }
    el.hidden = !n; el.title = n ? "復習で、きょうコインがもらえる問題 " + n + "問" : "";
  }
  function badge() { if (!bmBtn) return; var n = loadBm().length, b = bmBtn.querySelector("b"); if (b) b.textContent = n ? n : ""; b && (b.style.display = n ? "" : "none"); }
  function petIcon() {
    try {
      var s = JSON.parse(ls("hanbai-buddy:" + player()) || "null");
      if (s && s.cur && s.pets && s.pets[s.cur]) {
        var xp = s.pets[s.cur].xp || 0, TH = [0, 100, 300, 700, 1500], lv = 0;
        for (var i = 0; i < TH.length; i++) if (xp >= TH[i]) lv = i;
        return '<img src="img/buddy/' + s.cur + '_' + (lv + 1) + '.webp" alt="">';
      }
    } catch (e) {}
    return "🐾";
  }
  var IS_HUB = /(^|\/)(index\.html)?$/.test(location.pathname);
  function go(v) {
    if (IS_HUB) { if (location.hash !== "#" + v) location.hash = v; else window.dispatchEvent(new HashChangeEvent("hashchange")); }
    else { if (v === "home" && window.HUBRET) HUBRET.setRet(); location.href = "index.html#" + v; }
  }
  function barActive(v) { if (!bar) return; bar.querySelectorAll("[data-k]").forEach(function (b) { b.classList.toggle("on", b.dataset.k === v); }); }
  function mountFab() {
    addCss(); return; /* 販売版：メニューは nav.js */
    if (bar) return;
    bar = document.createElement("nav");
    bar.className = "hk-bar"; bar.setAttribute("aria-label", "寺子屋クエストのメニュー");
    bar.innerHTML =
      '<button type="button" data-k="home"><span class="i">🏠</span>ホーム</button>' +
      '<button type="button" data-k="review"><span class="i">🔁<i class="hk-rc" hidden>🪙</i></span>復習</button>' +
      '<button type="button" data-k="bm"><span class="i">📖<b></b></span>単語帳</button>' +
      '<button type="button" data-k="buddy"><span class="i pet">' + petIcon() + '</span>相棒</button>' +
      '<button type="button" data-k="item"><span class="i">🎴</span>お宝カード</button>';
    bar.onclick = function (e) {
      var b = e.target.closest("[data-k]"); if (!b) return;
      var k = b.dataset.k;
      if (k === "bm") { open("bm"); return; }
      if (k === "review") { location.href = "sougou.html?mode=review"; return; }
      go(k);
    };
    document.body.appendChild(bar);
    document.body.classList.add("hk-has-bar");
    bmBtn = bar.querySelector('[data-k="bm"]');
    badge(); revCoin();
    if (/sougou\.html/.test(location.pathname) && /mode=review/.test(location.search)) barActive("review");
    else if (IS_HUB) barActive((location.hash || "#home").slice(1));
  }
  var tab = "bm", query = "";
  /* 教科 → 単元のタブ（2026-12-09）。データがない単元はグレー */
  var SUBJ = [{ id: "shakai", n: "社会", u: [["rekishi", "歴史"]] }];
  var dsel = jget("hk-dsel", { s: "shakai", u: "rekishi" });
  function subjOf(e) { return e.s || "shakai"; }
  function unitOf(e) { return e.u || "rekishi"; }
  function inSel(e) { return subjOf(e) === dsel.s && unitOf(e) === dsel.u; }
  function subjBar() {
    var sj = SUBJ.filter(function (x) { return x.id === dsel.s; })[0] || SUBJ[1];
    return '<div class="hk-subj">' + SUBJ.map(function (x) { return '<button type="button" data-s="' + x.id + '" class="' + (x.id === sj.id ? "on" : "") + '">' + x.n + '</button>'; }).join("") + '</div>' +
      '<div class="hk-unit">' + sj.u.map(function (u) { return u[0] ? '<button type="button" data-u="' + u[0] + '" class="' + (u[0] === dsel.u ? "on" : "") + '">' + u[1] + '</button>' : '<button type="button" disabled>' + u[1] + '</button>'; }).join("") + '</div>';
  }
  function open(t) {
    if (t) tab = t;
    var o = document.createElement("div"); o.className = "hk-over";
    o.innerHTML = '<div class="hk-pan" role="dialog" aria-label="単語帳"><header><h2>📖 単語帳</h2><button type="button" aria-label="とじる">✕</button></header>' +
      '<div class="hk-tabs"><button type="button" data-t="bm">ブックマーク</button><button type="button" data-t="dict">辞書</button><button type="button" data-t="recent">さっきの答え</button></div><div class="hk-body"></div></div>';
    document.body.appendChild(o);
    o.addEventListener("click", function (e) { if (e.target === o) o.remove(); });
    o.querySelector("header button").onclick = function () { o.remove(); };
    o.querySelector(".hk-tabs").onclick = function (e) { var b = e.target.closest("[data-t]"); if (b) { tab = b.dataset.t; body.innerHTML = ""; draw(); } };
    var body = o.querySelector(".hk-body");
    function item(e, on) {
      var g = lookup(e.w); if (g) e = { w: e.w, n: g.d, x: g.x, o: g.o, t: e.t || "", sec: e.sec || "", q: e.q, r: g.r, en: g.en, s: g.s };
      return '<div class="hk-it"><div class="w"><span>' + esc(e.w) + (e.r ? '<small style="font-weight:700;font-size:12px;color:#8a7c69;margin-left:6px">' + esc(e.r) + '</small>' : '') + '</span><button type="button" data-w="' + esc(e.w) + '" aria-label="' + (on ? "はずす" : "入れる") + '">' + (on ? "★" : "☆") + '</button></div>' +
        (e.n ? '<div class="n">' + esc(e.n) + '</div>' : "") +
        (e.x ? '<div class="n" style="overflow-x:auto">💡' + esc(e.x).replace(/&lt;(\/?)(table|tr|th|td)&gt;/g, "<$1$2>") + '</div>' : "") +
        
        '<div class="src">' + esc([e.en, e.t, e.sec].filter(Boolean).join("｜")) + (e.q && e.q !== e.w ? '<br>問題：' + esc(e.q) : "") + '</div></div>';
    }
    function draw() {
      o.querySelectorAll(".hk-tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.t === tab); });
      if (!player()) { body.innerHTML = '<p class="hk-empty">目次で「だれがあそぶ？」をえらぶと使えるよ。</p>'; return; }
      var withSearch = tab === "bm" || tab === "dict";
      if (withSearch && !body.querySelector("input")) {
        body.innerHTML = '<div class="hk-sel"></div><input type="search" autocomplete="off"><div class="hk-res"></div>';
        body.querySelector(".hk-sel").addEventListener("click", function (e) {
          var b = e.target.closest("button"); if (!b || b.disabled) return;
          if (b.dataset.s) { dsel.s = b.dataset.s; var sj = SUBJ.filter(function (x) { return x.id === dsel.s; })[0]; var f = sj.u.filter(function (u) { return u[0]; })[0]; dsel.u = f ? f[0] : ""; }
          if (b.dataset.u) dsel.u = b.dataset.u;
          ls("hk-dsel", JSON.stringify(dsel)); draw();
        });
        var inp = body.querySelector("input"), comp = false;
        inp.value = query;
        inp.addEventListener("compositionstart", function () { comp = true; });
        inp.addEventListener("compositionend", function () { comp = false; query = inp.value; results(); });
        inp.addEventListener("input", function (e) { if (comp || e.isComposing) return; query = inp.value; results(); });
      }
      if (!withSearch) body.innerHTML = '<div class="hk-res"></div>';
      var selEl = body.querySelector(".hk-sel"); if (selEl) selEl.innerHTML = subjBar();
      var inpEl = body.querySelector("input");
      if (inpEl) { inpEl.placeholder = dsel.s === "kokugo" ? "🔍 言葉や読みでさがす（例：どうし）" : tab === "bm" ? "🔍 言葉をさがす（例：検地）" : "🔍 言葉や読みでさがす（例：けんち）"; inpEl.hidden = !dsel.u; }
      results();
    }
    function results() {
      var res = body.querySelector(".hk-res"); if (!res) return;
      if ((tab === "bm" || tab === "dict") && !dsel.u) { res.innerHTML = '<p class="hk-empty">この教科の言葉は、いまじゅんびしているところだよ。</p>'; return; }
      if (tab === "bm") {
        var a = loadBm().filter(function (b) { var g = lookup(b.w); return inSel(g || b); }), qq = query.trim();
        var hit = qq ? a.filter(function (b) { var g = lookup(b.w); return (b.w + " " + (b.n || "") + " " + (b.t || "") + (g ? " " + g.r + " " + g.d : "")).indexOf(qq) >= 0; }) : a;
        res.innerHTML = a.length ? (hit.length ? hit.map(function (b) { return item(b, true); }).join("") : '<p class="hk-empty">見つからなかったよ。</p>')
            : '<p class="hk-empty">まだ入っていないよ。問題に答えたあとに出る「☆ 覚える言葉に入れる」をおすと、ここにたまっていくよ。</p>';
      } else if (tab === "dict") {
        if (!GL) { res.innerHTML = '<p class="hk-empty">読みこみ中…</p>'; loadGl(results); return; }
        var GLS = GL.filter(inSel), small = GLS.length <= 60;
        var q2 = query.trim(), list = q2 ? GLS.filter(function (g) { return (g.w + " " + g.r + " " + g.d).indexOf(q2) >= 0; }) : (small ? GLS.slice() : []);
        list.sort(function (x, y) { var p = function (g) { return g.w.indexOf(q2) === 0 || g.r.indexOf(q2) === 0 ? 0 : (g.w + g.r).indexOf(q2) >= 0 ? 1 : 2; }; return p(x) - p(y); });
        res.innerHTML = q2 || small ? (list.length ? list.slice(0, 60).map(function (g) { return item({ w: g.w, t: "", sec: "" }, hasBm(g.w)); }).join("") : '<p class="hk-empty">見つからなかったよ。</p>')
            : '<p class="hk-empty">' + GLS.length + 'この言葉が入っているよ。言葉か読みを入れてさがしてね。☆をおすとブックマークに入るよ。</p>';
      } else {
        res.innerHTML = recent.length ? '<p class="hk-empty">このページで答えた問題の正解だよ。☆をおすとブックマークに入るよ。</p>' + recent.map(function (e) { return item(e, hasBm(e.w)); }).join("")
          : '<p class="hk-empty">このページで答えると、正解の言葉がここにならぶよ。</p>';
      }
      res.querySelectorAll("button[data-w]").forEach(function (btn) {
        btn.onclick = function () {
          var w = btn.dataset.w;
          if (hasBm(w)) delBm(w);
          else {
            var e = recent.filter(function (x) { return x.w === w; })[0], g = lookup(w);
            if (e) addBm({ w: e.w, n: g ? g.d : (e.n || ""), t: e.t, sec: e.sec, q: e.q });
            else if (g) addBm({ w: g.w, n: g.d, t: "辞書から", sec: "", q: "" });
          }
          results(); badge();
        };
      });
    }
    draw();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountFab); else mountFab();
  loadGl();

  /* ---------- 記述：正解の言葉をふくんでいるが別のもの（hit() のゆるい判定で正解にしない。2026-12-22 Museの報告「後白河上皇で白河上皇が正解になる」） ----------
     左＝正解、右＝正解にしない入力（どちらも norm() のあとの形）。確かめ方：全問の正解×辞書の全語で当たる組を出す */
  var NOHITS = [
    [/^白河(上皇|天皇|法皇|院)$/, /後白河/], [/^日本国憲法$/, /大日本|帝国/], [/^国分寺$/, /尼/], [/^国分尼寺$/, /^国分寺$/],
    [/^朝鮮$/, /侵略|出兵|通信使|総督府|戦争|特需|人民/], [/^貴族$/, /院/], [/^古事記$/, /伝$/], [/^財閥$/, /解体/], [/^古墳$/, /時代/],
    [/^藤原$/, /^藤原(?!京)/], [/^藤原氏$/, /奥州/], [/^日蓮$/, /宗/], [/^元寇$/, /防塁/], [/^労働組合$/, /法/], [/^蘭学$/, /事始/],
    [/^大阪$/, /陣|万博|万国/], [/^下関$/, /条約/], [/^奈良$/, /時代|仏教/], [/^大和$/, /政権|朝廷/], [/^浄土$/, /宗/], [/^守護$/, /大名/], [/^東大寺$/, /南大門|正倉院/]
  ];
  /* 正解の一部だけ・名字だけ・名前だけで書いたとき（「東条」「総動員法」「秀吉」）。まちがいにも正解にも数えず、最後まで書いてもらう。
     「天皇」「条約」のようにどの答えにもつく言葉と、それだけで別の用語になる言葉はふつうに判定する（2026-12-22 Museの報告） */
  var GENERIC = /^(天皇|上皇|皇子|皇后|太子|将軍|大将軍|大名|幕府|朝廷|貴族|武士|農民|百姓|戦争|戦い|条約|改革|事件|運動|貿易|文化|時代|土器|石器|古墳|遺跡|貝塚|憲法|法律|法令|宣言|革命|一揆|仏教|物語|日記|政治|内閣|会議|同盟|連盟|制度|工業|工場|銀行|学校|航路|街道|城|寺|都|銅山|製鉄所|景気|特需|裁判|日本|中国|朝鮮|アメリカ|ロシア|ソ連|イギリス|フランス|経済|社会|世界|第一次|第二次|国際|大戦|世界大戦|平和|独立|使節団|藤原|源|平|北条|徳川|足利)$/;
  /* 昔のよび名を書いたときは、まちがいにせず「今の教科書では？」と書き直してもらう（2026-12-24 木野さん「北支事変」）。答え→昔のよび名 */
  var OLDNAME = { "日中戦争": /^(北支|支那|日支|日華)事変$|^日華戦争$/, "太平洋戦争": /^大東亜戦争$/ };
  var NEARMSG = "👍 おしい！ そこまでは合っているよ。<b>とちゅうを略さず、全部</b>書いてみよう<span class='small'>（まちがいには数えないよ）</span>";
  var SMALL = "ぁぃぅぇぉっゃゅょゎ", BIG = "あいうえおつやゆよわ";
  function big(t) { return t.replace(/[ぁぃぅぇぉっゃゅょゎ]/g, function (c) { return BIG[SMALL.indexOf(c)]; }); }
  function kata(c) { return String.fromCharCode(c.charCodeAt(0) + 0x60); }
  function sizeMiss(list, v, norm) {
    list = list || []; var bv = big(v);
    if (list.some(function (a) { return norm(a) === v; })) return "";
    for (var i = 0; i < list.length; i++) {
      var n = norm(list[i]); if (n === v || big(n) !== bv) continue;
      for (var k = 0; k < n.length && n[k] === v[k];) k++;
      var now = v[k], ok = n[k]; if (String(list[i]).indexOf(kata(ok)) >= 0) { now = kata(now); ok = kata(ok); }
      return SMALL.indexOf(v[k]) >= 0 ? "👍 おしい！ 小さい「" + now + "」ではなく、<b>大きい「" + ok + "」</b>だよ。もう一度書いてみよう<span class='small'>（まちがいには数えないよ）</span>"
        : "👍 おしい！ 大きい「" + now + "」ではなく、<b>小さい「" + ok + "」</b>だよ。もう一度書いてみよう<span class='small'>（まちがいには数えないよ）</span>";
    }
    return "";
  }
  /* 記述の答えの「別の言い方」。もとの表は tools/kotoba/iikata.txt（ここは check.js --write が書く。直接直さない）。~＝まちがいに数えず書き直し（2026-12-24 木野さん「金閣寺」） */
  var IIKATA = {
    /*IIKATA*/
    "お雇い外国人": "御雇外国人",
    "かな文字": "~平仮名とかたかな|かな|仮名",
    "てつはう": "~てっぽう|~鉄炮",
    "ウィルソン": "ウッドロー・ウィルソン",
    "キリシタン大名": "~キリスト教大名",
    "キリスト教": "~キリシタン|カトリック|耶蘇教",
    "サンフランシスコ": "?サンフランシスコ講和会議=おしい！ 「サンフランシスコ講和会議」は、結ばれた条約や会議の名前。よく知っているね！ ここで聞いているのは、<b>開かれた都市の名前</b>だよ|?サンフランシスコ講和条約=おしい！ 「サンフランシスコ講和条約」は、結ばれた条約や会議の名前。よく知っているね！ ここで聞いているのは、<b>開かれた都市の名前</b>だよ",
    "サンフランシスコ平和条約": "対日平和条約",
    "シーボルト": "フィリップ・シーボルト",
    "ターヘル": "ターヘル・アナトミア",
    "ドイツ": "ドイツ帝国",
    "ポツダム宣言": "?カイロ宣言=おしい！ 「カイロ宣言」は、1943年に、日本の領土などについて出された宣言。よく知っているね！ ここで聞いているのは、<b>1945年に、日本に降伏をもとめた宣言</b>だよ|?玉音放送=おしい！ 「玉音放送」は、天皇がラジオで終戦を伝えた放送。よく知っているね！ ここで聞いているのは、<b>日本が受け入れた宣言</b>だよ|ポツダムの宣言",
    "マッカーサー": "マッカーサー元帥",
    "マルコ=ポーロ": "~マルコ",
    "モース": "エドワード・モース",
    "ワカタケル大王": "?江田船山古墳=おしい！ 「江田船山古墳」は、鉄剣や鉄刀が見つかった古墳の名前。よく知っているね！ ここで聞いているのは、<b>そこに名がきざまれた大王</b>だよ|?稲荷山古墳=おしい！ 「稲荷山古墳」は、鉄剣や鉄刀が見つかった古墳の名前。よく知っているね！ ここで聞いているのは、<b>そこに名がきざまれた大王</b>だよ|獲加多支鹵大王|雄略天皇",
    "三・一独立運動": "三・一運動|三一運動",
    "三世一身の法": "三世一身の令",
    "上げ米の制": "上げ米の制度",
    "下剋上": "?戦国大名=おしい！ 「戦国大名」は、そうやって国をうばった大名のよび名。よく知っているね！ ここで聞いているのは、<b>下の者が上の者をたおすこと</b>だよ",
    "下関": "~赤間関|下関条約",
    "下関条約": "?日清戦争=おしい！ 「日清戦争」は、戦争の名前。よく知っているね！ ここで聞いているのは、<b>戦争のあとに結んだ条約</b>だよ|下関講和条約",
    "中大兄皇子": "~天智天皇=👀 よく知っているね、同じ人だよ。ここで聞いているのは、天皇になる<b>前</b>の名前",
    "中山道": "中仙道",
    "中継貿易": "?日明貿易=おしい！ 「日明貿易」は、日本と明との貿易の名前。よく知っているね！ ここで聞いているのは、<b>ほかの国の品を運んで売る貿易の、一般的なよび名</b>だよ",
    "中臣鎌足": "藤原鎌足",
    "中華人民共和国": "~中国",
    "二・二六事件": "?5・15事件=おしい！ 「5・15事件」は、1932年に、海軍の青年将校らが犬養毅首相を暗殺した事件。よく知っているね！ ここで聞いているのは、<b>1936年の、陸軍の青年将校らの事件</b>だよ|?五・一五事件=おしい！ 「五・一五事件」は、1932年に、海軍の青年将校らが犬養毅首相を暗殺した事件。よく知っているね！ ここで聞いているのは、<b>1936年の、陸軍の青年将校らの事件</b>だよ",
    "五王": "倭の五王",
    "享保の改革": "?徳川吉宗=おしい！ 「徳川吉宗」は、改革をした人や、そのころの元号。よく知っているね！ ここで聞いているのは、<b>改革の名前（○○の改革）</b>だよ",
    "人形浄瑠璃": "~文楽",
    "伊能忠敬": "?伊能図=おしい！ 「伊能図」は、つくられた地図の名前。よく知っているね！ ここで聞いているのは、<b>それをつくった人</b>だよ|?大日本沿海輿地全図=おしい！ 「大日本沿海輿地全図」は、つくられた地図の名前。よく知っているね！ ここで聞いているのは、<b>それをつくった人</b>だよ",
    "似絵": "似せ絵",
    "儒学": "~儒教",
    "儒教": "~儒学",
    "元": "元国|元朝",
    "元寇": "モンゴル襲来|元の襲来",
    "元明天皇": "元明女帝",
    "光明皇后": "光明子",
    "入鉄砲に出女": "入り鉄砲と出女|入鉄砲と出女",
    "公地公民": "?大化の改新=おしい！ 「大化の改新」は、改革全体の名前。よく知っているね！ ここで聞いているのは、<b>土地と人々を国のものとする方針のよび名</b>だよ|?改新の詔=おしい！ 「改新の詔」は、この方針を示した命令の名前。よく知っているね！ ここで聞いているのは、<b>土地と人々を国のものとする方針のよび名</b>だよ|?班田収授の法=おしい！ 「班田収授の法」は、人々に口分田をあたえるしくみ。よく知っているね！ ここで聞いているのは、<b>そのもとになる方針のよび名</b>だよ|?班田収授法=おしい！ 「班田収授法」は、人々に口分田をあたえるしくみ。よく知っているね！ ここで聞いているのは、<b>そのもとになる方針のよび名</b>だよ|公地公民の制|公地公民制",
    "六波羅探題": "?京都守護=おしい！ 「京都守護」は、承久の乱より前に、京都におかれていた役職。よく知っているね！ ここで聞いているのは、<b>承久の乱のあとにおかれた役所</b>だよ",
    "内閣制度": "内閣制",
    "出島": "長崎の出島",
    "出雲の阿国": "お国",
    "分国法": "?今川仮名目録=おしい！ 『今川仮名目録』は、今川氏がつくった法律の名前じゃ。よく知っておるな！ わしが聞いておるのは、このような法律を<b>一般的に何とよぶか</b>じゃ|?信玄家法=おしい！ 『信玄家法』は、武田氏がつくった法律の名前じゃ。よく知っておるな！ わしが聞いておるのは、このような法律を<b>一般的に何とよぶか</b>じゃ|?塵芥集=おしい！ 『塵芥集』は、伊達氏がつくった法律の名前じゃ。よく知っておるな！ わしが聞いておるのは、このような法律を<b>一般的に何とよぶか</b>じゃ|?朝倉孝景条々=おしい！ 『朝倉孝景条々』は、朝倉氏がつくった法律の名前じゃ。よく知っておるな！ わしが聞いておるのは、このような法律を<b>一般的に何とよぶか</b>じゃ|?朝倉敏景十七カ条=おしい！ 『朝倉敏景十七カ条』は、朝倉氏がつくった法律の名前じゃ。よく知っておるな！ わしが聞いておるのは、このような法律を<b>一般的に何とよぶか</b>じゃ|?朝倉敏景十七箇条=おしい！ 『朝倉敏景十七箇条』は、朝倉氏がつくった法律の名前じゃ。よく知っておるな！ わしが聞いておるのは、このような法律を<b>一般的に何とよぶか</b>じゃ|?甲州法度=おしい！ 『甲州法度』は、武田氏がつくった法律の名前じゃ。よく知っておるな！ わしが聞いておるのは、このような法律を<b>一般的に何とよぶか</b>じゃ|?甲州法度之次第=おしい！ 『甲州法度之次第』は、武田氏がつくった法律の名前じゃ。よく知っておるな！ わしが聞いておるのは、このような法律を<b>一般的に何とよぶか</b>じゃ|家法",
    "前方後円墳": "?仁徳天皇陵=おしい！ 「仁徳天皇陵」は、古墳の一つの名前。よく知っているね！ ここで聞いているのは、<b>この形の古墳の、一般的なよび名</b>だよ|?大仙古墳=おしい！ 「大仙古墳」は、古墳の一つの名前。よく知っているね！ ここで聞いているのは、<b>この形の古墳の、一般的なよび名</b>だよ|?大仙陵古墳=おしい！ 「大仙陵古墳」は、古墳の一つの名前。よく知っているね！ ここで聞いているのは、<b>この形の古墳の、一般的なよび名</b>だよ|?大山古墳=おしい！ 「大山古墳」は、古墳の一つの名前。よく知っているね！ ここで聞いているのは、<b>この形の古墳の、一般的なよび名</b>だよ|?箸墓古墳=おしい！ 「箸墓古墳」は、古墳の一つの名前。よく知っているね！ ここで聞いているのは、<b>この形の古墳の、一般的なよび名</b>だよ|前方後円古墳",
    "労働基準法": "労基法",
    "勘合": "?日明貿易=おしい！ 「日明貿易」は、貿易の名前。よく知っているね！ ここで聞いているのは、<b>貿易に使った合い札の名前</b>だよ",
    "勘合貿易": "~日明貿易",
    "北前船": "?西回り航路=おしい！ 「西回り航路」は、船が通った道のよび名。よく知っているね！ ここで聞いているのは、<b>船のよび名</b>だよ|?西廻り航路=おしい！ 「西廻り航路」は、船が通った道のよび名。よく知っているね！ ここで聞いているのは、<b>船のよび名</b>だよ",
    "北山文化": "?金閣=おしい！ 「金閣」は、この文化を代表する建物。よく知っているね！ ここで聞いているのは、<b>文化のよび名</b>だよ|?鹿苑寺金閣=おしい！ 「鹿苑寺金閣」は、この文化を代表する建物。よく知っているね！ ここで聞いているのは、<b>文化のよび名</b>だよ",
    "北条政子": "平政子",
    "北条氏": "?北条政子=おしい！ 「北条政子」は、その一族の人の名前。よく知っているね！ ここで聞いているのは、<b>一族のよび名（○○氏）</b>だよ|?北条時政=おしい！ 「北条時政」は、その一族の人の名前。よく知っているね！ ここで聞いているのは、<b>一族のよび名（○○氏）</b>だよ|?政子=おしい！ 「政子」は、その一族の人の名前。よく知っているね！ ここで聞いているのは、<b>一族のよび名（○○氏）</b>だよ|?時政=おしい！ 「時政」は、その一族の人の名前。よく知っているね！ ここで聞いているのは、<b>一族のよび名（○○氏）</b>だよ|北条家",
    "千歯こき": "千歯こぎ",
    "南無妙法蓮華経": "~題目",
    "南無阿弥陀仏": "~念仏",
    "原子爆弾": "原爆",
    "厳島神社": "宮島の厳島神社",
    "口分田": "~班田",
    "古事記伝": "?古事記=おしい！ 「古事記」は、宣長が研究した、奈良時代の歴史書。よく知っているね！ ここで聞いているのは、<b>宣長が書いた本</b>だよ",
    "古今和歌集": "古今集",
    "台場": "品川台場",
    "吉田松陰": "?松下村塾=おしい！ 「松下村塾」は、塾の名前。よく知っているね！ ここで聞いているのは、<b>塾で教えていた人</b>だよ",
    "和同開珎": "~和同開宝",
    "唐": "唐王朝",
    "唐招提寺": "?鑑真=おしい！ 「鑑真」は、寺を開いた人の名前。よく知っているね！ ここで聞いているのは、<b>寺の名前</b>だよ",
    "商品作物": "?四木三草=おしい！ 「四木三草」は、とくに大切にされた7種類の作物をまとめたよび名。よく知っているね！ ここで聞いているのは、<b>売るためにつくる作物全体のよび名</b>だよ|?紅花=おしい！ 「紅花」は、そういう作物の一つ。よく知っているね！ ここで聞いているのは、<b>売るためにつくる作物をまとめたよび名</b>だよ|?綿=おしい！ 「綿」は、そういう作物の一つ。よく知っているね！ ここで聞いているのは、<b>売るためにつくる作物をまとめたよび名</b>だよ|?綿花=おしい！ 「綿花」は、そういう作物の一つ。よく知っているね！ ここで聞いているのは、<b>売るためにつくる作物をまとめたよび名</b>だよ|?茶=おしい！ 「茶」は、そういう作物の一つ。よく知っているね！ ここで聞いているのは、<b>売るためにつくる作物をまとめたよび名</b>だよ|?菜種=おしい！ 「菜種」は、そういう作物の一つ。よく知っているね！ ここで聞いているのは、<b>売るためにつくる作物をまとめたよび名</b>だよ|?藍=おしい！ 「藍」は、そういう作物の一つ。よく知っているね！ ここで聞いているのは、<b>売るためにつくる作物をまとめたよび名</b>だよ",
    "問丸": "~問屋",
    "問屋制家内工業": "問屋制手工業",
    "国分寺": "?東大寺=おしい！ 「東大寺」は、都におかれた、国分寺の中心の寺。よく知っているね！ ここで聞いているのは、<b>国ごとに建てた寺のよび名</b>だよ|~国分寺と国分尼寺|~国分寺・国分尼寺",
    "国家総動員法": "?大政翼賛会=おしい！ 「大政翼賛会」は、政党をなくしてつくられた組織。よく知っているね！ ここで聞いているのは、<b>人や物を戦争に使えるようにした法律</b>だよ|~国家総動員令",
    "国際連盟": "国連（国際連盟）",
    "国風文化": "?枕草子=おしい！ 「枕草子」は、そのころに生まれた作品の名前。よく知っているね！ ここで聞いているのは、<b>文化のよび名</b>だよ|?源氏物語=おしい！ 「源氏物語」は、そのころに生まれた作品の名前。よく知っているね！ ここで聞いているのは、<b>文化のよび名</b>だよ",
    "土一揆": "~徳政一揆",
    "土偶": "?縄文のビーナス=おしい！ 「縄文のビーナス」は、土の人形の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう人形をまとめたよび名</b>だよ|?遮光器土偶=おしい！ 「遮光器土偶」は、土の人形の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう人形をまとめたよび名</b>だよ",
    "地券": "?地租=おしい！ 「地租」は、土地にかかる税の名前。よく知っているね！ ここで聞いているのは、<b>土地の持ち主にわたした証明書</b>だよ|地券証",
    "坂上田村麻呂": "?征夷大将軍=おしい！ 「征夷大将軍」は、のちにあたえられる地位の名前。よく知っているね！ ここで聞いているのは、<b>まかせる人の名前</b>だよ|坂上田村麿",
    "城下町": "?仙台=おしい！ 「仙台」は、町の名前の一つ。よく知っているね！ ここで聞いているのは、<b>お城を中心に発達した町の、一般的なよび名</b>だよ|?名古屋=おしい！ 「名古屋」は、町の名前の一つ。よく知っているね！ ここで聞いているのは、<b>お城を中心に発達した町の、一般的なよび名</b>だよ|?姫路=おしい！ 「姫路」は、町の名前の一つ。よく知っているね！ ここで聞いているのは、<b>お城を中心に発達した町の、一般的なよび名</b>だよ|?金沢=おしい！ 「金沢」は、町の名前の一つ。よく知っているね！ ここで聞いているのは、<b>お城を中心に発達した町の、一般的なよび名</b>だよ",
    "基本的人権の尊重": "基本的人権の保障",
    "壬申の乱": "?大海人皇子=おしい！ 「大海人皇子」は、争いに勝った人の名前。よく知っているね！ ここで聞いているのは、<b>争いのよび名</b>だよ|?天武天皇=おしい！ 「天武天皇」は、争いに勝った人の名前。よく知っているね！ ここで聞いているのは、<b>争いのよび名</b>だよ",
    "大仏": "奈良の大仏|東大寺の大仏|盧舎那仏",
    "大化": "~大化の改新",
    "大和絵": "倭絵",
    "大宝律令": "?飛鳥浄御原令=おしい！ 「飛鳥浄御原令」は、それより前につくられたきまり。よく知っているね！ ここで聞いているのは、<b>701年に完成した法律</b>だよ|~大宝令",
    "大戦景気": "?成金=おしい！ 「成金」は、好景気で急にお金持ちになった人のよび名。よく知っているね！ ここで聞いているのは、<b>好景気のよび名</b>だよ|第一次大戦景気",
    "大王": "?ワカタケル=おしい！ 「ワカタケル」は、その地位についた人の名前。よく知っているね！ ここで聞いているのは、<b>地位のよび名</b>だよ|?ワカタケル大王=おしい！ 「ワカタケル大王」は、その地位についた人の名前。よく知っているね！ ここで聞いているのは、<b>地位のよび名</b>だよ|?雄略天皇=おしい！ 「雄略天皇」は、その地位についた人の名前。よく知っているね！ ここで聞いているのは、<b>地位のよび名</b>だよ",
    "天台宗": "?延暦寺=おしい！ 「延暦寺」は、最澄が開いた寺のこと。よく知っているね！ ここで聞いているのは、<b>宗派の名前</b>だよ|?比叡山=おしい！ 「比叡山」は、最澄が開いた寺のこと。よく知っているね！ ここで聞いているのは、<b>宗派の名前</b>だよ|?比叡山延暦寺=おしい！ 「比叡山延暦寺」は、最澄が開いた寺のこと。よく知っているね！ ここで聞いているのは、<b>宗派の名前</b>だよ",
    "天明のききん": "?浅間山の噴火=おしい！ 「浅間山の噴火」は、ききんをひどくした災害。よく知っているね！ ここで聞いているのは、<b>ききんの名前</b>だよ|?浅間山の大噴火=おしい！ 「浅間山の大噴火」は、ききんをひどくした災害。よく知っているね！ ここで聞いているのは、<b>ききんの名前</b>だよ",
    "天智天皇": "~中大兄皇子=👀 よく知っているね、同じ人だよ。ここで聞いているのは、天皇になった<b>あと</b>の名前",
    "天武天皇": "~大海人皇子=👀 よく知っているね、同じ人だよ。ここで聞いているのは、天皇になった<b>あと</b>の名前",
    "太政大臣": "~だじょう大臣",
    "太陽暦": "グレゴリオ暦|新暦",
    "奉公": "ご奉公|御奉公",
    "奥の細道": "?松尾芭蕉=おしい！ 「松尾芭蕉」は、書いた人の名前。よく知っているね！ ここで聞いているのは、<b>本の題名</b>だよ",
    "奥州道中": "?五街道=おしい！ 「五街道」は、江戸を出発する5つの街道をまとめたよび名。よく知っているね！ ここで聞いているのは、<b>その中の一つの街道の名前</b>だよ",
    "奴国": "倭の奴国",
    "姓": "?氏姓制度=おしい！ 「氏姓制度」は、しくみ全体の名前。よく知っているね！ ここで聞いているのは、<b>大王があたえる称号のよび名</b>だよ|?臣=おしい！ 「臣」は、称号の一つ。よく知っているね！ ここで聞いているのは、<b>それらの称号をまとめたよび名</b>だよ|?連=おしい！ 「連」は、称号の一つ。よく知っているね！ ここで聞いているのは、<b>それらの称号をまとめたよび名</b>だよ",
    "学童疎開": "学童集団疎開",
    "守護大名": "?守護=おしい！ 「守護」は、幕府が任命した役職の名前。よく知っているね！ ここで聞いているのは、<b>国を自分の領地のように支配するようになった守護のよび名</b>だよ",
    "宋": "~南宋|宋王朝",
    "宋銭": "宋の銅銭",
    "官営工場": "官営模範工場",
    "宣教師": "キリスト教の宣教師",
    "宿場町": "宿場",
    "寛政の改革": "?松平定信=おしい！ 「松平定信」は、改革をした人や、そのころの元号。よく知っているね！ ここで聞いているのは、<b>改革の名前（○○の改革）</b>だよ",
    "将軍のおひざもと": "将軍のお膝元|将軍の御膝元",
    "尊王攘夷運動": "~尊王攘夷論",
    "屯田兵": "?開拓使=おしい！ 「開拓使」は、北海道の開拓を進めた役所。よく知っているね！ ここで聞いているのは、<b>開拓をしながら守りにもついた人々</b>だよ|屯田兵制度",
    "島原・天草一揆": "?天草四郎=おしい！ 「天草四郎」は、一揆の中心になった人の名前。よく知っているね！ ここで聞いているのは、<b>一揆のよび名</b>だよ|天草の乱|天草・島原一揆",
    "工場制手工業": "工場制手工業（マニュファクチュア）",
    "帝国議会": "~国会",
    "幕領": "幕府の直轄地|幕府領",
    "干鰯": "?金肥=おしい！ 「金肥」は、お金で買う肥料をまとめたよび名。よく知っているね！ ここで聞いているのは、<b>いわしを干した肥料</b>だよ",
    "平和主義": "?9条=おしい！ 「9条」は、それを定めた条文。よく知っているね！ ここで聞いているのは、<b>基本原則のよび名</b>だよ|?憲法9条=おしい！ 「憲法9条」は、それを定めた条文。よく知っているね！ ここで聞いているのは、<b>基本原則のよび名</b>だよ|?憲法第9条=おしい！ 「憲法第9条」は、それを定めた条文。よく知っているね！ ここで聞いているのは、<b>基本原則のよび名</b>だよ|?第9条=おしい！ 「第9条」は、それを定めた条文。よく知っているね！ ここで聞いているのは、<b>基本原則のよび名</b>だよ|~戦争放棄|平和主義（戦争放棄）",
    "平城京": "~平城宮",
    "平将門の乱": "~平将門|~承平・天慶の乱|将門の乱|承平の乱",
    "平民宰相": "?原敬=おしい！ 「原敬」は、その首相の名前。よく知っているね！ ここで聞いているのは、<b>人々がつけたよび名</b>だよ|~平民首相",
    "座": "?大山崎油座=おしい！ 「大山崎油座」は、座の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう組合の、一般的なよび名</b>だよ|?油座=おしい！ 「油座」は、座の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう組合の、一般的なよび名</b>だよ|?麹座=おしい！ 「麹座」は、座の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう組合の、一般的なよび名</b>だよ|~同業組合|座（同業組合）",
    "座禅": "坐禅",
    "延暦寺": "~比叡山",
    "建武の新政": "?後醍醐天皇=おしい！ 「後醍醐天皇」は、政治を始めた人の名前。よく知っているね！ ここで聞いているのは、<b>政治のよび名</b>だよ",
    "建長寺船": "?天竜寺船=おしい！ 「天竜寺船」は、室町幕府が元に送った船。よく知っているね！ ここで聞いているのは、<b>鎌倉幕府が送った船</b>だよ|建長寺造営料唐船",
    "弓矢": "~弓",
    "弘安の役": "?元寇=おしい！ 「元寇」は、2度の攻撃をまとめたよび名。よく知っているね！ ここで聞いているのは、<b>その2度目の戦いの名前</b>だよ|?蒙古襲来=おしい！ 「蒙古襲来」は、2度の攻撃をまとめたよび名。よく知っているね！ ここで聞いているのは、<b>その2度目の戦いの名前</b>だよ|弘安の戦い",
    "征夷大将軍": "~大将軍",
    "後鳥羽上皇": "~後鳥羽天皇|後鳥羽法皇|後鳥羽院",
    "御伽草子": "?ものぐさ太郎=おしい！ 「ものぐさ太郎」は、物語の題名の一つ。よく知っているね！ ここで聞いているのは、<b>そういう物語をまとめたよび名</b>だよ|?一寸法師=おしい！ 「一寸法師」は、物語の題名の一つ。よく知っているね！ ここで聞いているのは、<b>そういう物語をまとめたよび名</b>だよ|?浦島太郎=おしい！ 「浦島太郎」は、物語の題名の一つ。よく知っているね！ ここで聞いているのは、<b>そういう物語をまとめたよび名</b>だよ|御伽草紙",
    "徳政一揆": "?徳政令=おしい！ 「徳政令」は、幕府が出した、借金を取り消す命令の名前。よく知っているね！ ここで聞いているのは、<b>それを求める一揆のほう</b>だよ|?正長の土一揆=おしい！ 『正長の土一揆』は、この1428年のできごとの名前じゃ。よく知っておるな！ わしが聞いておるのは、借金の取り消しを求める一揆を、<b>一般的に何とよぶか</b>じゃ|?永仁の徳政令=おしい！ 「永仁の徳政令」は、幕府が出した、借金を取り消す命令の名前。よく知っているね！ ここで聞いているのは、<b>それを求める一揆のほう</b>だよ",
    "惣": "?寄り合い=おしい！ 「寄り合い」は、村の人々が集まって開く相談の会。よく知っているね！ ここで聞いているのは、<b>自治的な村そのもの</b>だよ|?寄合=おしい！ 「寄合」は、村の人々が集まって開く相談の会。よく知っているね！ ここで聞いているのは、<b>自治的な村そのもの</b>だよ|?村掟=おしい！ 「村掟」は、村の人々が決めたきまり。よく知っているね！ ここで聞いているのは、<b>自治的な村そのもの</b>だよ",
    "慶長の役": "慶長の戦い",
    "戊辰戦争": "?五稜郭の戦い=おしい！ 「五稜郭の戦い」は、戦争の最後の戦い。よく知っているね！ ここで聞いているのは、<b>1年半つづいた戦争全体の名前</b>だよ|?函館戦争=おしい！ 「函館戦争」は、戦争の最後の戦い。よく知っているね！ ここで聞いているのは、<b>1年半つづいた戦争全体の名前</b>だよ|?箱館戦争=おしい！ 「箱館戦争」は、戦争の最後の戦い。よく知っているね！ ここで聞いているのは、<b>1年半つづいた戦争全体の名前</b>だよ|?鳥羽・伏見の戦い=おしい！ 「鳥羽・伏見の戦い」は、戦争の始まりになった、最初の戦い。よく知っているね！ ここで聞いているのは、<b>1年半つづいた戦争全体の名前</b>だよ|?鳥羽伏見の戦い=おしい！ 「鳥羽伏見の戦い」は、戦争の始まりになった、最初の戦い。よく知っているね！ ここで聞いているのは、<b>1年半つづいた戦争全体の名前</b>だよ|戊辰の戦い",
    "戸籍": "~庚午年籍",
    "打製石器": "?ナイフ形石器=おしい！ 「ナイフ形石器」は、種類の一つ。よく知っているね！ ここで聞いているのは、<b>石を打ちかいてつくった石器をまとめたよび名</b>だよ|?黒曜石=おしい！ 「黒曜石」は、材料になる石の名前。よく知っているね！ ここで聞いているのは、<b>石を打ちかいてつくった道具のよび名</b>だよ|?黒耀石=おしい！ 「黒耀石」は、材料になる石の名前。よく知っているね！ ここで聞いているのは、<b>石を打ちかいてつくった道具のよび名</b>だよ",
    "承久の乱": "?後鳥羽上皇=おしい！ 「後鳥羽上皇」は、兵をあげた人の名前。よく知っているね！ ここで聞いているのは、<b>戦いのよび名</b>だよ",
    "推古天皇": "推古女帝",
    "教育基本法": "~教育法",
    "文永の役": "?元寇=おしい！ 「元寇」は、2度の攻撃をまとめたよび名。よく知っているね！ ここで聞いているのは、<b>その最初の戦いの名前</b>だよ|?蒙古襲来=おしい！ 「蒙古襲来」は、2度の攻撃をまとめたよび名。よく知っているね！ ここで聞いているのは、<b>その最初の戦いの名前</b>だよ|文永の戦い",
    "新古今和歌集": "新古今集",
    "日ソ中立条約": "~日ソ不可侵条約",
    "日ソ共同宣言": "?日ソ不可侵条約=おしい！ 「日ソ不可侵条約」は、第二次世界大戦中の1941年に結んだ条約。よく知っているね！ ここで聞いているのは、<b>戦後に国交を回復した宣言</b>だよ|~日ソ共同声明",
    "日中平和友好条約": "~日中友好条約",
    "日中戦争": "?盧溝橋事件=おしい！ 「盧溝橋事件」は、戦争のきっかけになった事件。よく知っているね！ ここで聞いているのは、<b>そこから始まった戦争の名前</b>だよ",
    "日朝修好条規": "~日朝修好条約|江華島条約",
    "日本国憲法": "~新憲法",
    "日本橋": "江戸日本橋",
    "日本海海戦": "?日露戦争=おしい！ 「日露戦争」は、戦争全体の名前。よく知っているね！ ここで聞いているのは、<b>その中の、海での戦い</b>だよ|~日本海戦",
    "日米修好通商条約": "~日米通商条約",
    "日米安全保障条約": "~日米安保|安保条約",
    "日韓基本条約": "日韓条約",
    "明": "明国",
    "明智光秀": "?本能寺の変=おしい！ 「本能寺の変」は、できごとの名前。よく知っているね！ ここで聞いているのは、<b>うらぎった家臣の名前</b>だよ|惟任光秀",
    "普通選挙法": "普通選挙制|普選法|男子普通選挙法",
    "有機水銀": "?水俣病=おしい！ 「水俣病」は、病気の名前。よく知っているね！ ここで聞いているのは、<b>原因になった物質</b>だよ",
    "朝鮮": "李朝|李氏朝鮮",
    "朝鮮戦争": "~朝鮮動乱",
    "木戸孝允": "桂小五郎",
    "本能寺": "~本能寺の変",
    "本能寺の変": "~本能寺",
    "朱印状": "?朱印船=おしい！ 「朱印船」は、証明書をもった船や、その貿易のよび名。よく知っているね！ ここで聞いているのは、<b>証明書の名前</b>だよ|?朱印船貿易=おしい！ 「朱印船貿易」は、証明書をもった船や、その貿易のよび名。よく知っているね！ ここで聞いているのは、<b>証明書の名前</b>だよ",
    "朱子学": "?寛政異学の禁=おしい！ 「寛政異学の禁」は、朱子学のほかを禁じた命令の名前。よく知っているね！ ここで聞いているのは、<b>正しいとした学問の名前</b>だよ|~儒学",
    "李舜臣": "イ・スンシン",
    "村方三役": "地方三役|村役人",
    "東大寺": "?大仏=おしい！ 「大仏」は、寺にまつられている仏像。よく知っているね！ ここで聞いているのは、<b>寺の名前</b>だよ|?盧舎那仏=おしい！ 「盧舎那仏」は、寺にまつられている仏像。よく知っているね！ ここで聞いているのは、<b>寺の名前</b>だよ|~大仏殿",
    "東海道": "?五街道=おしい！ 「五街道」は、江戸を出発する5つの街道をまとめたよび名。よく知っているね！ ここで聞いているのは、<b>その中の一つの街道の名前</b>だよ",
    "東海道五十三次": "東海道五拾三次",
    "柳条湖事件": "柳条溝事件",
    "校倉造": "?正倉院=おしい！ 「正倉院」は、倉の名前。よく知っているね！ ここで聞いているのは、<b>三角の木材を組む建て方のよび名</b>だよ",
    "桜田門外の変": "桜田門の変",
    "極東国際軍事裁判": "極東軍事裁判",
    "歌川広重": "安藤広重",
    "正倉院": "?校倉造=おしい！ 「校倉造」は、倉の建て方のよび名。よく知っているね！ ここで聞いているのは、<b>倉の名前</b>だよ|東大寺正倉院|正倉院正倉",
    "正長の土一揆": "正長の徳政一揆",
    "武士団": "~武士",
    "氏": "?中臣氏=おしい！ 「中臣氏」は、一族の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう集団の、一般的なよび名</b>だよ|?大伴氏=おしい！ 「大伴氏」は、一族の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう集団の、一般的なよび名</b>だよ|?氏姓制度=おしい！ 「氏姓制度」は、しくみ全体の名前。よく知っているね！ ここで聞いているのは、<b>一族の集団のよび名</b>だよ|?物部氏=おしい！ 「物部氏」は、一族の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう集団の、一般的なよび名</b>だよ|?蘇我氏=おしい！ 「蘇我氏」は、一族の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう集団の、一般的なよび名</b>だよ",
    "氏姓制度": "氏姓制",
    "民本主義": "?大正デモクラシー=おしい！ 「大正デモクラシー」は、民主主義を求める、大正時代の動き全体のよび名。よく知っているね！ ここで聞いているのは、<b>吉野作造がとなえた考え</b>だよ",
    "水墨画": "?四季山水図=おしい！ 「四季山水図」は、雪舟の作品の名前。よく知っているね！ ここで聞いているのは、<b>そういう絵の、一般的なよび名</b>だよ|?天橋立図=おしい！ 「天橋立図」は、雪舟の作品の名前。よく知っているね！ ここで聞いているのは、<b>そういう絵の、一般的なよび名</b>だよ|?秋冬山水図=おしい！ 「秋冬山水図」は、雪舟の作品の名前。よく知っているね！ ここで聞いているのは、<b>そういう絵の、一般的なよび名</b>だよ",
    "沖縄県": "~沖縄",
    "治安維持法": "?普通選挙法=おしい！ 「普通選挙法」は、同じ年にできた、選挙についての法律。よく知っているね！ ここで聞いているのは、<b>運動を取りしまる法律</b>だよ|~治安維持令",
    "法隆寺": "斑鳩寺",
    "浄土教": "浄土信仰",
    "清": "清国",
    "渡来人": "?東漢氏=おしい！ 「東漢氏」は、その中の一族の名前。よく知っているね！ ここで聞いているのは、<b>そういう人々をまとめたよび名</b>だよ|?秦氏=おしい！ 「秦氏」は、その中の一族の名前。よく知っているね！ ここで聞いているのは、<b>そういう人々をまとめたよび名</b>だよ|?西文氏=おしい！ 「西文氏」は、その中の一族の名前。よく知っているね！ ここで聞いているのは、<b>そういう人々をまとめたよび名</b>だよ|帰化人",
    "満州事変": "?柳条湖事件=おしい！ 「柳条湖事件」は、きっかけになった、鉄道の爆破事件。よく知っているね！ ここで聞いているのは、<b>そこから広がった一連のできごと</b>だよ|?満州国=おしい！ 「満州国」は、日本軍が占領してつくらせた国。よく知っているね！ ここで聞いているのは、<b>できごとのよび名</b>だよ",
    "満州国": "~満州",
    "特需景気": "?高度経済成長=おしい！ 「高度経済成長」は、そのあと、1973年ごろまでつづいた成長のよび名。よく知っているね！ ここで聞いているのは、<b>朝鮮戦争をきっかけにした好景気</b>だよ|朝鮮戦争特需|特需",
    "狂言": "~能狂言",
    "独占禁止法": "独禁法",
    "班田収授の法": "?口分田=おしい！ 「口分田」は、人々にあたえられた田の名前。よく知っているね！ ここで聞いているのは、<b>田をあたえるしくみの名前</b>だよ|班田収授|班田収授の制度",
    "琉球王国": "琉球国",
    "環濠集落": "?吉野ヶ里=おしい！ 「吉野ヶ里」は、遺跡の一つの名前。よく知っているね！ ここで聞いているのは、<b>堀でかこんだむらの、一般的なよび名</b>だよ|?吉野ヶ里遺跡=おしい！ 「吉野ヶ里遺跡」は、遺跡の一つの名前。よく知っているね！ ここで聞いているのは、<b>堀でかこんだむらの、一般的なよび名</b>だよ|?板付遺跡=おしい！ 「板付遺跡」は、遺跡の一つの名前。よく知っているね！ ここで聞いているのは、<b>堀でかこんだむらの、一般的なよび名</b>だよ",
    "生糸": "~絹糸",
    "田げた": "田下駄",
    "甲午農民戦争": "甲午農民の乱",
    "町衆": "~町人",
    "白河上皇": "~白河天皇|白河法皇|白河院",
    "百姓一揆": "~農民一揆",
    "盧溝橋": "蘆溝橋",
    "盧溝橋事件": "蘆溝橋事件",
    "真珠湾": "パールハーバー",
    "真珠湾攻撃": "パールハーバー攻撃|真珠湾奇襲",
    "石包丁": "石包丁（いしぼうちょう）",
    "石見銀山": "大森銀山",
    "禅宗": "禅",
    "竹取物語": "~かぐや姫の物語",
    "管領": "?斯波=おしい！ 「斯波」は、その役職についた一族の名前。よく知っているね！ ここで聞いているのは、<b>役職の名前</b>だよ|?斯波氏=おしい！ 「斯波氏」は、その役職についた一族の名前。よく知っているね！ ここで聞いているのは、<b>役職の名前</b>だよ|?畠山=おしい！ 「畠山」は、その役職についた一族の名前。よく知っているね！ ここで聞いているのは、<b>役職の名前</b>だよ|?畠山氏=おしい！ 「畠山氏」は、その役職についた一族の名前。よく知っているね！ ここで聞いているのは、<b>役職の名前</b>だよ|?細川=おしい！ 「細川」は、その役職についた一族の名前。よく知っているね！ ここで聞いているのは、<b>役職の名前</b>だよ|?細川氏=おしい！ 「細川氏」は、その役職についた一族の名前。よく知っているね！ ここで聞いているのは、<b>役職の名前</b>だよ",
    "絵踏": "~踏み絵=👀 おしい！ それはふませる<b>絵や像のほう</b>の名前だよ。ふませる<b>行い</b>の名前を書いてみよう|~踏絵=👀 おしい！ それはふませる<b>絵や像のほう</b>の名前だよ。ふませる<b>行い</b>の名前を書いてみよう",
    "縄文土器": "?火炎土器=おしい！ 「火炎土器」は、種類の一つ。よく知っているね！ ここで聞いているのは、<b>この時代の土器をまとめたよび名</b>だよ|?火炎型土器=おしい！ 「火炎型土器」は、種類の一つ。よく知っているね！ ここで聞いているのは、<b>この時代の土器をまとめたよび名</b>だよ|?火焔土器=おしい！ 「火焔土器」は、種類の一つ。よく知っているね！ ここで聞いているのは、<b>この時代の土器をまとめたよび名</b>だよ|?火焔型土器=おしい！ 「火焔型土器」は、種類の一つ。よく知っているね！ ここで聞いているのは、<b>この時代の土器をまとめたよび名</b>だよ|土器|縄文式土器",
    "老中": "~大老",
    "聖武天皇": "~聖武上皇",
    "能": "?花伝書=おしい！ 「花伝書」は、世阿弥が書いた本の名前。よく知っているね！ ここで聞いているのは、<b>芸能の名前</b>だよ|?風姿花伝=おしい！ 「風姿花伝」は、世阿弥が書いた本の名前。よく知っているね！ ここで聞いているのは、<b>芸能の名前</b>だよ",
    "自由民権運動": "?民撰議院設立=おしい！ 「民撰議院設立」は、国会を開くよう求めた意見書の名前。よく知っているね！ ここで聞いているのは、<b>運動のよび名</b>だよ|?民撰議院設立の建白書=おしい！ 「民撰議院設立の建白書」は、国会を開くよう求めた意見書の名前。よく知っているね！ ここで聞いているのは、<b>運動のよび名</b>だよ|?民撰議院設立建白書=おしい！ 「民撰議院設立建白書」は、国会を開くよう求めた意見書の名前。よく知っているね！ ここで聞いているのは、<b>運動のよび名</b>だよ|?立憲改進党=おしい！ 「立憲改進党」は、その中でつくられた政党の名前。よく知っているね！ ここで聞いているのは、<b>運動のよび名</b>だよ|?自由党=おしい！ 「自由党」は、その中でつくられた政党の名前。よく知っているね！ ここで聞いているのは、<b>運動のよび名</b>だよ",
    "花の御所": "室町御所|室町殿",
    "茶の湯": "侘茶",
    "茶道": "侘び茶|侘茶",
    "菅原道真": "菅原道眞",
    "落書": "~落とし文|~落首|二条河原の落書|二条河原落書",
    "薩英戦争": "薩英の戦い",
    "薩長同盟": "薩長盟約",
    "藤原京": "~藤原宮",
    "藤原氏": "~藤原|藤原家",
    "藤原純友の乱": "~承平・天慶の乱|天慶の乱|純友の乱",
    "藩校": "藩学",
    "蘇我氏": "蘇我家",
    "蘭学": "?解体新書=おしい！ 「解体新書」は、そこから生まれた本の名前。よく知っているね！ ここで聞いているのは、<b>学問のよび名</b>だよ",
    "蛮社の獄": "~蛮社の獄事件",
    "行基": "行基菩薩",
    "西南戦争": "西南の役|西南の戦い",
    "観阿弥・世阿弥": "世阿弥・観阿弥",
    "解体新書": "?ターヘルアナトミア=おしい！ 「ターヘルアナトミア」は、もとになったオランダ語の医学書。よく知っているね！ ここで聞いているのは、<b>日本語に訳して出版した本</b>だよ|?ターヘル・アナトミア=おしい！ 「ターヘル・アナトミア」は、もとになったオランダ語の医学書。よく知っているね！ ここで聞いているのは、<b>日本語に訳して出版した本</b>だよ",
    "解放令": "えた・ひにん等の称廃止令",
    "護憲運動": "憲政擁護運動",
    "豪族": "地方豪族",
    "貝塚": "?加曽利貝塚=おしい！ 「加曽利貝塚」は、遺跡の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう場所の、一般的なよび名</b>だよ|?大森貝塚=おしい！ 「大森貝塚」は、遺跡の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう場所の、一般的なよび名</b>だよ",
    "貴族": "~公家",
    "足尾銅山": "?足尾鉱毒事件=おしい！ 「足尾鉱毒事件」は、事件の名前。よく知っているね！ ここで聞いているのは、<b>銅山の名前</b>だよ|~足尾銅山鉱毒事件",
    "連歌": "?和歌=おしい！ 「和歌」は、1人でよむ歌。よく知っているね！ ここで聞いているのは、<b>何人かでよみつなぐ遊び</b>だよ|?短歌=おしい！ 「短歌」は、1人でよむ歌。よく知っているね！ ここで聞いているのは、<b>何人かでよみつなぐ遊び</b>だよ",
    "遣唐使": "?菅原道真=おしい！ 「菅原道真」は、停止を進めた人の名前。よく知っているね！ ここで聞いているのは、<b>唐への使いのよび名</b>だよ",
    "邪馬台国": "?倭=おしい！ 「倭」は、中国が日本をよんだ名。よく知っているね！ ここで聞いているのは、<b>卑弥呼が治めた国の名前</b>だよ|?倭国=おしい！ 「倭国」は、中国が日本をよんだ名。よく知っているね！ ここで聞いているのは、<b>卑弥呼が治めた国の名前</b>だよ|邪馬壱国",
    "金剛力士": "仁王",
    "金剛力士像": "~仁王像|東大寺南大門金剛力士像|金剛力士",
    "金印": "漢委奴国王の金印|漢委奴国王印",
    "金沢文庫": "かなざわ文庫",
    "金閣": "鹿苑寺|鹿苑寺金閣",
    "銀閣": "慈照寺",
    "鎌倉仏教": "~新仏教",
    "長安": "唐の長安|長安城",
    "長篠": "長篠・設楽原の戦い",
    "関所": "?新居関所=おしい！ 「新居関所」は、施設の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう施設の、一般的なよび名</b>だよ|?碓氷=おしい！ 「碓氷」は、施設の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう施設の、一般的なよび名</b>だよ|?碓氷の関所=おしい！ 「碓氷の関所」は、施設の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう施設の、一般的なよび名</b>だよ|?碓氷関所=おしい！ 「碓氷関所」は、施設の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう施設の、一般的なよび名</b>だよ|?箱根=おしい！ 「箱根」は、施設の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう施設の、一般的なよび名</b>だよ|?箱根の関所=おしい！ 「箱根の関所」は、施設の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう施設の、一般的なよび名</b>だよ|?箱根関所=おしい！ 「箱根関所」は、施設の一つの名前。よく知っているね！ ここで聞いているのは、<b>そういう施設の、一般的なよび名</b>だよ|~関",
    "関東大震災": "関東大地震",
    "関東管領": "?上杉=おしい！ 「上杉」は、その役についた一族の名前。よく知っているね！ ここで聞いているのは、<b>役職の名前</b>だよ|?上杉氏=おしい！ 「上杉氏」は、その役についた一族の名前。よく知っているね！ ここで聞いているのは、<b>役職の名前</b>だよ|?管領=おしい！ 「管領」は、京都で将軍を助ける役職。よく知っているね！ ここで聞いているのは、<b>鎌倉のほうの役職</b>だよ",
    "関東軍": "~日本軍",
    "関税自主権": "?治外法権=おしい！ 「治外法権」は、外国人の裁判についての権利。よく知っているね！ ここで聞いているのは、<b>税についての権利</b>だよ|関税の自主権利",
    "阿倍仲麻呂": "安倍仲麻呂|阿倍仲麿",
    "障壁画": "障屏画",
    "青銅器": "?銅剣=おしい！ 「銅剣」は、その中の一つ。よく知っているね！ ここで聞いているのは、<b>それらをまとめたよび名</b>だよ|?銅矛=おしい！ 「銅矛」は、その中の一つ。よく知っているね！ ここで聞いているのは、<b>それらをまとめたよび名</b>だよ|?銅鏡=おしい！ 「銅鏡」は、その中の一つ。よく知っているね！ ここで聞いているのは、<b>それらをまとめたよび名</b>だよ|?銅鐸=おしい！ 「銅鐸」は、その中の一つ。よく知っているね！ ここで聞いているのは、<b>それらをまとめたよび名</b>だよ",
    "韓国併合": "日韓併合",
    "領事裁判権": "?ノルマントン号事件=おしい！ 「ノルマントン号事件」は、きっかけになった事件の名前。よく知っているね！ ここで聞いているのは、<b>改めるべき権利の名前</b>だよ|?不平等条約=おしい！ 「不平等条約」は、そうした不利なきまりをふくむ条約のよび名。よく知っているね！ ここで聞いているのは、<b>改めるべき権利の名前</b>だよ|領事裁判権の承認",
    "飛脚": "町飛脚",
    "高度経済成長": "高度成長",
    "高麗": "高麗国",
    "魏志倭人伝": "三国志魏書東夷伝倭人条"
    /*IIKATA-END*/
  };
  function iikata(ans, near) {
    return (IIKATA[(ans || [])[0]] || "").split("|").filter(function (x) { return x && x[0] !== "?" && (x[0] === "~") === near; });
  }
  /* 別の言い方（鹿苑寺→金閣）と、穴うめの空欄の前後の言葉まで書いた答え（桶狭間＋の戦い）を、正解の言葉になおして返す。ちがえばそのまま返す */
  /* 惜しい答え（できごとの名前と種類の名前など）：不正解のまま、何がちがうかをひとこと言う（iikata.txt の「?」） */
  window.HUBWHY = function (ans, v, norm) {
    var m = "", n = norm(v || ""), w = String(v || "").trim();
    (IIKATA[(ans || [])[0]] || "").split("|").forEach(function (x) { if (x[0] !== "?") return; var i = x.indexOf("="), k = x.slice(1, i); if (k === w || (!m && norm(k) === n)) m = x.slice(i + 1); });
    return m;
  };
  window.HUBSAME = function (ans, v, norm, cloze) {
    if (!v || !ans || !ans.length) return v;
    if (iikata(ans, false).some(function (x) { return norm(x) === v; })) return norm(ans[0]);
    var m = /^([\s\S]*?)＿+([\s\S]*)$/.exec(String(cloze || "").replace(/<[^>]*>/g, "").replace(/👉[\s\S]*$/, ""));
    if (!m) return v;
    var a = norm(m[1]), b = norm(m[2]);
    return ans.some(function (x) {
      var n = norm(x), i = v.indexOf(n);
      if (i < 0 || v === n) return false;
      var p = v.slice(0, i), q = v.slice(i + n.length);
      return a.slice(a.length - p.length) === p && b.slice(0, q.length) === q;
    }) ? norm(ans[0]) : v;
      };
  /* 正解になる別の言い方でも、問題文に出ている言葉をそのまま写したとき（「弘法大師」とよばれた僧は？）は、書き直してもらう（2026-12-24） */
  window.HUBCOPY = function (ans, raw, text) {
    function t(x) { return String(x || "").normalize("NFKC").replace(/<[^>]*>/g, "").replace(/[\s「」『』()・、。]/g, ""); }
    var v = t(raw), a = t((ans || [])[0]);
    if (v.length < 2 || !a || v.indexOf(a) >= 0 || a.indexOf(v) >= 0 || t(text).indexOf(v) < 0) return "";
    return "👀 それは<b>問題文に出ている言葉</b>だよ。<b>ほかの言い方</b>で書いてみよう<span class='small'>（まちがいには数えないよ）</span>";
  };
  window.HUBNEAR = function (ans, v, norm, kana) {
    window.HUBNEARMSG = NEARMSG;
    if ((ans || [])[0] === "平等院鳳凰堂" && /^(平等院|びょうどういん)$/.test(v)) { window.HUBNEARMSG = "👀 おしい！ それは<b>お寺の名前</b>だよ。<b>建物の名前</b>まで書いてみよう<span class='small'>（まちがいには数えないよ）</span>"; return true; }
    /* 封建制度は、御恩と奉公で結ばれた社会のしくみの名前。知っていて書いた答えなので、まちがいに数えない（2026-12-24 木野さん） */
    if ((ans || [])[0] === "御恩と奉公" && /^(封建(制度?|社会|関係|的?主従関係)?|ほうけん(せいど|せい|しゃかい)?)$/.test(v)) { window.HUBNEARMSG = "📜 よく知っていますね！ 土地をなかだちにした主従関係の<b>社会のしくみ</b>を、封建制度といいます。では、その中で<b>将軍があたえるもの</b>と、<b>御家人がつくすこと</b>は？ 『○○と○○』と書いてみよう<span class='small'>（まちがいには数えないよ）</span>"; return true; }
    /* 「時宗」だけだと、宗派の時宗と同じ字になって辞書の言葉としてまちがいになる。名字から書き直してもらう */
    if ((ans || [])[0] === "北条時宗" && /^(時宗|ときむね)$/.test(v)) { window.HUBNEARMSG = "👍 おしい！ そこまでは合っているよ。<b>名字から全部</b>書いてみよう<span class='small'>（まちがいには数えないよ）</span>"; return true; }
    /* 御恩・奉公を1つずつ聞く問題で「御恩と奉公」と書いたとき */
    if (/^(御恩|奉公)$/.test((ans || [])[0]) && /^(御?恩と?奉公|ご恩と?奉公|ごおんと?ほうこう)$/.test(v)) { window.HUBNEARMSG = "👀 2つとも知っているね！ ここで聞いているのは、そのうちの<b>どちらか1つ</b>だよ<span class='small'>（まちがいには数えないよ）</span>"; return true; }
    var ii = iikata(ans, true).filter(function (x) { return norm(x.slice(1).split("=")[0]) === v; })[0];
    if (ii) { window.HUBNEARMSG = (ii.split("=")[1] || "👀 おしい！ 近い言葉だよ。<b>教科書に出てくる言い方</b>を思い出して、もう一度書いてみよう") + "<span class='small'>（まちがいには数えないよ）</span>"; return true; }
    var old = (ans || []).filter(function (a) { return OLDNAME[a] && OLDNAME[a].test(v); })[0];
    if (old) { window.HUBNEARMSG = "📜 よく知っているね！ それは<b>昔のよび名</b>だよ。<b>今の教科書</b>では何とよぶ？ もう一度書いてみよう<span class='small'>（まちがいには数えないよ）</span>"; return true; }
    /* 小さい字と大きい字だけのちがい（ポッダム宣言）。入試では×なので、正解にはせず、まちがいにも数えない（2026-12-24 木野さん） */
    var sz = v ? sizeMiss(ans, v, norm) || sizeMiss(kana, v, norm) : "";
    if (sz) { window.HUBNEARMSG = sz; return true; }
    if (!v || v.length < 2 || GENERIC.test(v) || !/[ァ-ヶ㐀-鿿]/.test(v)) return false;
    if (GL && GL.some(function (g) { return norm(String(g.w).replace(/（.*?）/g, "")) === v; })) return false;
    return (ans || []).some(function (a) { var n = norm(a); return n.length > v.length && n.indexOf(v) >= 0 && v.length * 4 >= n.length; });
  };
  window.HUBNEARMSG = NEARMSG;
  /* 形の似た漢字の書きまちがい。まちがいに数えるが、どの字がちがうかだけ教える（正しい字は書かない。2026-12-24 木野さん「檀は誤答」） */
  window.HUBKANJI = function (ans, v) {
    return /檀/.test(v || "") && (ans || []).some(function (a) { return /壇/.test(a); }) ? "✍️ おしい！ 「檀」の字がちょっとちがうよ" : "";
  };
  window.NOHIT = function (a, v) { return NOHITS.some(function (p) { return p[0].test(a) && p[1].test(v); }); };

  /* ---------- 「次へ」などをダブルタップしたとき、2回目のタップで次の問題の選択肢をえらんでしまわないようにする（2026-12-22） ---------- */
  (function () {
    var last = null, at = 0, px = 0, py = 0;
    document.addEventListener("click", function (e) {
      if (!e.isTrusted) return;
      /* 時代・分野・長さなど、えらぶとすぐ画面を書きかえるボタンは対象にしない（続けて押すと2回目が効かなかった。2026-12-22 Museの報告） */
      if (e.target.closest && e.target.closest("[aria-pressed],.chip,.tile")) { last = null; return; }
      var now = Date.now();
      if (last && (!last.isConnected || (last === e.target && /^こたえる/.test((last.textContent || "").trim()))) && now - at < 350 && Math.abs(e.clientX - px) < 30 && Math.abs(e.clientY - py) < 30) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      last = e.target; at = now; px = e.clientX; py = e.clientY;
    }, true);
  })();

  /* ---------- 記述で英語・ローマ字で書いたとき（2026-12-22 木野さん「今回は、にして」）
     正解にもまちがいにもしない（記録もしない）。「今回は日本語で書こう」と出して、そのまま書き直してもらう */
  (function () {
    function latin(v) { v = String(v || "").trim(); /* GHQ のように、英字の略称そのものが正解のものは止めない */ if (/^(ghq|nato|un|eu|ec|pko|npt|ilo|oecd|wto|imf|ngo|sdgs|gatt|gdp|gnp)$/i.test(v.normalize("NFKC"))) return false; return /[A-Za-zＡ-Ｚａ-ｚ]/.test(v) && !/[぀-ヿ㐀-鿿々〆]/.test(v); }
    function box(inp) { var c = inp.closest(".card") || inp.parentNode; return c; }
    function note(inp) {
      var id = "hkEng", d = document.getElementById(id);
      if (d) d.remove();
      d = document.createElement("div"); d.id = id;
      d.style.cssText = "margin:10px 0;padding:10px 14px;border-radius:14px;border:2px solid #3a5a8c;background:#eef3fb;font-weight:700;line-height:1.6";
      d.innerHTML = "🔤 英語（ローマ字）で書いたね。今回は<b>日本語</b>で書こう！<br><span style=\"font-weight:500;font-size:.92em\">まちがいには数えないよ。上の欄に日本語で書き直してね。</span>";
      inp.insertAdjacentElement("afterend", d);
      try { inp.focus(); inp.select(); } catch (e) { }
    }
    function check(inp, e) {
      if (!inp || !latin(inp.value)) { var o = document.getElementById("hkEng"); if (o) o.remove(); return false; }
      e.preventDefault(); e.stopImmediatePropagation(); note(inp); return true;
    }
    document.addEventListener("keydown", function (e) {
      var t = e.target;
      if (e.key !== "Enter" || e.isComposing || !t || t.id !== "ansIn") return;
      check(t, e);
    }, true);
    document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest("button"); if (!b) return;
      var tx = b.textContent || ""; if (tx.indexOf("こたえる") < 0 || tx.indexOf("✍") < 0) return;
      var inp = document.getElementById("ansIn"); if (!inp || inp.disabled || inp.readOnly) return;
      check(inp, e);
    }, true);
  })();

  /* ---------- ふりがな：小学校で習わない漢字をふくむ言葉に（furigana.js をあとから読む） ---------- */
  var FU = null, FRE = null, fuBusy = false;
  function loadFuri() {
    if (window.FURIGANA) { setFuri(); return; }
    var sc = document.createElement("script"); sc.src = (document.querySelector('script[src*="hubkit.js"]') || {}).src.replace(/hubkit\.js(\?v=(\d+))?.*$/, function (m, q, v) { return "furigana.js?v=" + (v || "1"); });
    sc.onload = setFuri; document.head.appendChild(sc);
  }
  function setFuri() {
    FU = window.FURIGANA || {}; if (/sim-mongol/.test(location.search)) { FU["時宗"] = "ときむね"; FU["元の土地"] = "げんのとち"; }   /* 元寇の相談役の「時宗」は北条時宗のこと（宗派の時宗ではない） */
    var ks = Object.keys(FU).sort(function (a, b) { return b.length - a.length; });
    if (!ks.length) return;
    FRE = new RegExp(ks.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"), "g");
    rubyAll();
    new MutationObserver(function () { if (!fuBusy) { clearTimeout(window.__fuT); window.__fuT = setTimeout(rubyAll, 30); } }).observe(document.body, { childList: true, subtree: true });
  }
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, RUBY: 1, RT: 1, OPTION: 1, SELECT: 1 };
  function rubyAll() {
    if (!FRE) return; fuBusy = true;
    var roots = document.querySelectorAll("#app, #game, main, .wrap");
    var seen = [];
    roots.forEach(function (r) { if (seen.some(function (x) { return x.contains(r); })) return; seen.push(r); walk(r);
      /* 問題データの中にはじめから書いてある <ruby> も、よみの幅に合わせて左右をあける */
      r.querySelectorAll("ruby:not([data-f])").forEach(function (rb) { rb.setAttribute("data-f", "1"); fuNew.push(rb); }); });
    if (!fuRaf && fuNew.length) fuRaf = requestAnimationFrame(fuFit);
    fuBusy = false;
  }
  function walk(el) {
    if (!el || SKIP[el.nodeName] || (el.namespaceURI && el.namespaceURI.indexOf("svg") >= 0) || (el.classList && (el.classList.contains("hk-drawer") || el.classList.contains("hk-bar")))) return;
    for (var n = el.firstChild; n; ) {
      var nx = n.nextSibling;
      if (n.nodeType === 3) { var mm = n.nodeValue.match(FRE); if (mm && mm.some(function (x) { return FU[x]; })) rubyText(n); FRE.lastIndex = 0; }
      else if (n.nodeType === 1) walk(n);
      n = nx;
    }
  }
  /* 「御恩と奉公」「壇ノ浦の戦い」のように、間にひらがなが入る言葉は、漢字のところだけに分けてふりがなをつける（2026-12-24 木野さん「『と』はいらないよ」）。
     戦・法・制など、だれでも読める部分にはつけない。返すのは [文字, よみ] の並び */
  var EASYSEG = /^(土地|戦|法|制|航路|教科書)$/, segMemo = {};
  function hira(t) { return t.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); }); }
  function rubySegs(w, y) {
    if (segMemo[w]) return segMemo[w];
    var out = [[w, y]];
    if (/[㐀-鿿々][ぁ-んァ-ヶ]+[㐀-鿿々]/.test(w)) {
      var ps = w.match(/[ぁ-んァ-ヶ]+|[^ぁ-んァ-ヶ]+/g);
      var m = y.match(new RegExp("^" + ps.map(function (p) { return /^[ぁ-んァ-ヶ]/.test(p) ? hira(p) : "(.+?)"; }).join("") + "$")), i = 1;
      if (m) out = ps.map(function (p) { if (/^[ぁ-んァ-ヶ]/.test(p)) return [p, ""]; var r = m[i++]; return [p, EASYSEG.test(p) ? "" : r]; });
    }
    return (segMemo[w] = out);
  }
  function rubyText(t) {
    var s = t.nodeValue, frag = document.createDocumentFragment(), last = 0, m;
    FRE.lastIndex = 0;
    while ((m = FRE.exec(s))) {
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      /* よみが空の言葉は、短い言葉のふりがなに引っかからないためのよけ（外国人 が「国人＝こくじん」にならない。2026-12-22） */
      if (!FU[m[0]]) { frag.appendChild(document.createTextNode(m[0])); last = m.index + m[0].length; continue; }
      rubySegs(m[0], FU[m[0]]).forEach(function (g) {
        if (!g[1]) { frag.appendChild(document.createTextNode(g[0])); return; }
        var rb = document.createElement("ruby"); rb.textContent = g[0]; rb.setAttribute("data-f", "1");
        var rt = document.createElement("rt"); rt.textContent = g[1]; rb.appendChild(rt); frag.appendChild(rb);
        /* よみが漢字より長いときは、そのぶん左右をあけて、となりの字やよみと重ならないようにする（2026-12-20） */
        var ex = g[1].length * 0.5 - g[0].length; if (ex > 0) rb.style.padding = "0.5em " + (ex / 2 + 0.05).toFixed(2) + "em 0";
        fuNew.push(rb);
      });
      last = m.index + m[0].length;
    }
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    /* 親が flex・grid だと、文字と ruby がばらばらの箱に分かれて行がずれる → 1つの span にまとめる */
    var pd = getComputedStyle(t.parentNode).display;
    if (/flex|grid/.test(pd)) { var sp = document.createElement("span"); sp.appendChild(frag); frag = sp; }
    t.parentNode.replaceChild(frag, t);
    if (!fuRaf && fuNew.length) fuRaf = requestAnimationFrame(fuFit);
  }
  /* よみは本文と同じ字の大きさで置き、CSS の scale(.42) で小さく見せる。font-size:.42em だと、ブラウザの「最小フォントサイズ」で
     大きいままになり、とじた「詳しく」の中などで漢字に重なった（2026-12-23 木野さん「ふりがなは小さいフォントサイズに統一して」） */
  /* よみの実際の幅を測って、漢字より広いぶんだけ左右をあける（文字数での見つもりでは、ブラウザの最小フォントサイズなどで
     よみが大きくなったときに、となりのよみや字と重なった。2026-12-22 木野さん「白村江と朝鮮のふりがながぶつかる」） */
  var fuNew = [], fuRaf = 0;
  var fuRO = window.ResizeObserver && new ResizeObserver(function (es) {
    es.forEach(function (e) { if (e.target.getBoundingClientRect().width) { fuRO.unobserve(e.target); fuNew.push(e.target); } });
    if (!fuRaf && fuNew.length) fuRaf = requestAnimationFrame(fuFit);
  });
  function fuFit() {
    fuRaf = 0; var list = fuNew; fuNew = [];
    list.forEach(function (rb) {
      var rt = rb.querySelector("rt"); if (!rt || !rb.isConnected) return;
      rb.style.paddingLeft = rb.style.paddingRight = "0px"; rt.style.transform = "";
      var bw = rb.getBoundingClientRect().width;
      /* まだ見えていない（とじた中など）ときは、大きさがついたときに測り直す */
      if (!bw) { rb.style.paddingLeft = rb.style.paddingRight = ""; if (fuRO) fuRO.observe(rb); return; }
      /* よみが漢字より長いときは、少し横に詰める（7割まで）。それでもはみ出すぶんだけ左右をあける */
      var w = rt.getBoundingClientRect().width;
      if (w > bw) { var sx = Math.max(.7, bw / w); w *= sx; rt.style.transform = "translateX(-50%) scale(" + (.42 * sx).toFixed(3) + ",.42)"; }
      var pad = w > bw ? (w - bw) / 2 + .5 : 0;
      rb.style.paddingLeft = rb.style.paddingRight = pad.toFixed(1) + "px";
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", loadFuri); else setTimeout(loadFuri, 0);
  return { retire: retire, loadApp: loadApp, qrate: qrate, qstat: qstat, earnCount: earnCount, earnBadge: earnBadge, stageKeys: stageKeys, fillEarn: fillEarn, earnFor: earnFor, rikaUnits: rikaUnits, hinshiUnits: hinshiUnits, pageEarn: pageEarn, addCss: addCss, revCount: revCount, onAnswer: onAnswer, lists: lists, open: open, loadBm: loadBm, badge: badge, key: key, barActive: barActive };
})();

/* 地図でさがせ：1問ごとに出す●をえらぶ（2026-12-07 木野さんの指摘から）
   ・同じ都道府県の点は、いっしょに出さない（山崎と京都、大阪城と堺など。県の中の位置までは問わない）
   ・日本の点どうしは35km以上はなれたものだけ。地図の上で70（900はばの座標）より近い●もいっしょに出さない（スマホでタップしにくい。2026-12-20）
   ・海外の点は地域（朝鮮・中国・満州・ロシア・台湾）がちがうものだけ。白村江・新羅は「朝鮮半島」とわかれば十分（木野さん）
     問題文で地域がわかってしまう問題（遣唐使が向かった都、清の貿易港）は same:true にして、同じ地域の点も400km以上はなれていれば出す
   ・答えに近い順に、条件に合う点を4つまで出す（遠い点ばかりで簡単すぎないように）
   ・答えが2つある問題（長崎・平戸）は、どちらか1つだけ出す
   点は [x, y, 名前, ラベルの向き, 都道府県（海外は空）, 経度, 緯度, 海外の地域]。経度がない古い地図は全部の点を出す */
window.mapEntries = function (q, M) {
  var P = M.pts, all = Object.keys(P);
  /* q.show：出す●を問題ごとに決めておく（近畿の奈良・大阪・大津・神戸など。2026-12-23 木野さん） */
  if (q.show) return q.show.filter(function (id) { return P[id]; }).map(function (id) { return [id, P[id]]; });
  if (!all.length || P[all[0]][5] == null) return all.map(function (id) { return [id, P[id]]; });
  function km(a, b) {
    var x = P[a], y = P[b], r = Math.PI / 180, la = (x[6] + y[6]) / 2 * r;
    var dx = (x[5] - y[5]) * Math.cos(la), dy = x[6] - y[6];
    return Math.sqrt(dx * dx + dy * dy) * 111;
  }
  function apart(a, b) {
    /* 画面の上で近すぎる●はいっしょに出さない（スマホ幅で指がとどくように。2026-12-20） */
    if (Math.sqrt(Math.pow(P[a][0] - P[b][0], 2) + Math.pow(P[a][1] - P[b][1], 2)) < 70) return false;
    var pa = P[a][4], pb = P[b][4];
    if (pa && pb) return pa !== pb && km(a, b) >= 35;
    if (pa || pb) return true;
    var ra = P[a][7], rb = P[b][7];
    if (ra && rb && ra !== rb) return true;
    return !!q.same && km(a, b) >= 400;
  }
  var ans = (q.ans || []).filter(function (a) { return P[a]; });
  if (!ans.length) return all.map(function (id) { return [id, P[id]]; });
  var a0 = ans[Math.floor(Math.random() * ans.length)];
  var pool = all.filter(function (id) { return ans.indexOf(id) < 0; })
    .map(function (id) { return [id, km(a0, id) * (0.75 + Math.random() * 0.5)]; })
    .sort(function (x, y) { return x[1] - y[1]; });
  var pick = [a0];
  for (var i = 0; i < pool.length && pick.length < 5; i++) {
    var id = pool[i][0];
    if (pick.every(function (c) { return apart(c, id); })) pick.push(id);
  }
  return pick.map(function (id) { return [id, P[id]]; });
};

/* 「説明→言葉」「書いてみよう」の画面の問題文：説明のあとに「だれ？」「何という？」と聞く（q.k、drills/kikikata.txt。2026-12-23 木野さん）。
   記録の key はもとの問題文（q.q・q.cloze）のままなので、正答率は続く */
window.QTX = function (q, t) {
  if (!q.k) return t;
  return (q.cloze ? q.cloze.replace(/<br>👉 答え：＿＿$/, "") : q.q.replace(/^この説明にあてはまる言葉は？　/, "")) + '<span class="ask">' + q.k + "</span>";
};

/* ===== ホームはカラムの形（2026-12-23 木野さん「Finderのカラムみたいに」） =====
   index.html?shin=0 で開くと、このタブのあいだだけ前の形（時代と分野のタイル）になる（?shin=1 でもどす）。index.html が window.SHIN を見る */
(function () {
  var q = new URLSearchParams(location.search); window.SHIN = true;
  try { if (q.has("shin")) sessionStorage.setItem("hub-shin", q.get("shin") === "0" ? "0" : "1");
    window.SHIN = sessionStorage.getItem("hub-shin") !== "0"; } catch (e) {}
})();

/* ===== ホームで選んだ道をそのまま戻る（2026-12-14 木野さん） =====
   ホームのステージカード（?stage= つき）から入ったときは、
   ↩️・「ステージ一覧にもどる」・「タイトルにもどる」でゲーム内の一覧ではなくホームの同じ場所に戻す。
   ゲーム内の一覧から入ったとき（?stage= なし）は今までどおり。
   ホームへ戻るとき sessionStorage "hub-ret" に今のページ（file?search）を入れ、ホームはそのカードまでスクロールする。 */
(function () {
  var IS_HUB = /(^|\/)(index\.html)?$/.test(location.pathname);
  function here() { return decodeURIComponent(location.pathname.split("/").pop() || "") + location.search; }
  function setRet() { try { sessionStorage.setItem("hub-ret", here()); } catch (e) {} }
  function goHome() {
    var m = /[?&]ret=(drill-[a-z0-9]+\.html)(&|$)/.exec(location.search); /* ドリルの「解き方で選ぶ」から来たときは、ドリルの一覧にもどる */
    if (m) { location.href = m[1]; return; }
    setRet(); location.href = "index.html#home"; }
  window.HUBRET = { goHome: goHome, setRet: setRet };
  if (IS_HUB) {
    /* ホーム：戻ってきたら、さっきのカードを画面のまん中に出して光らせる */
    var ret = ""; try { ret = sessionStorage.getItem("hub-ret") || ""; sessionStorage.removeItem("hub-ret"); } catch (e) {}
    if (!ret) return;
    var norm = function (h) {
      try { var u = new URL(h, location.href); var p = new URLSearchParams(u.search), a = [];
        p.forEach(function (v, k) { if (k !== "v") a.push(k + "=" + v); }); a.sort();
        return decodeURIComponent(u.pathname.split("/").pop() || "") + "?" + a.join("&"); } catch (e) { return h; }
    };
    var want = norm(ret);
    var find = function () {
      var cs = document.querySelectorAll("a.card[href],a.crow[href]");
      for (var i = 0; i < cs.length; i++) if (norm(cs[i].getAttribute("href")) === want) return cs[i];
      return null;
    };
    var tries = 0, show = function () {
      if ((location.hash || "#home") !== "#home") return;
      var el = find(); if (!el) { if (window.SHIN && tries++ < 25) setTimeout(show, 120); return; } /* カラムの中身はあとから出る */
      el.scrollIntoView({ block: "center" });
      el.style.transition = "box-shadow .3s";
      el.style.boxShadow = "0 0 0 4px #e9b949";
      setTimeout(function () { el.style.boxShadow = ""; }, 1800);
    };
    /* index の showView が先頭へスクロールするので、そのあとに動かす */
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(show, 0); });
    else setTimeout(show, 0);
    return;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="index.html"]');
    if (a) setRet();
  }, true);
  var stage = ""; try { stage = new URLSearchParams(location.search).get("stage") || ""; } catch (e) {}
  if (!stage) return;
  /* ページの最初の処理（?stage= のステージを始める）が終わってから、goTitle をすりかえる */
  function hook() {
    var started = false; try { started = !!S; } catch (e) {}
    if (!started || typeof window.goTitle !== "function") return;
    window.goTitle = goHome;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hook);
  else hook();
  document.addEventListener("engine-ready", function () { setTimeout(hook, 0); }); /* 販売版 */
})();

/* ---------- 版番号：画面の上に小さく出す（更新が届いたかを見るため） ----------
   tools/bump.sh が書く hubkit.js?v=YYYYMMDDhhmm（日本時間）を読む。
   ページが古いまま残っていれば古い番号が出るので、そのページの本当の版がわかる */
(function () {
  var s = document.currentScript || document.querySelector('script[src*="hubkit.js"]');
  var m = s && /[?&]v=(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(s.getAttribute("src") || "");
  if (!m) return;
  var txt = "ver." + (+m[2]) + "/" + (+m[3]) + " " + m[4] + ":" + m[5];
  function put() {
    if (document.getElementById("hk-ver")) return;
    var sp = document.createElement("span");
    sp.id = "hk-ver"; sp.textContent = txt;
    sp.title = "このページの版（更新した日時）";
    var back = document.getElementById("hub-back"), band = document.querySelector("header.band");
    if (back) {
      sp.style.cssText = "float:right;font:400 11px/15px sans-serif;opacity:.65;letter-spacing:0";
      back.appendChild(sp);
    } else if (band) {
      if (getComputedStyle(band).position === "static") band.style.position = "relative";
      sp.style.cssText = "position:absolute;top:6px;right:10px;font:400 11px/1 sans-serif;opacity:.55;pointer-events:none";
      band.appendChild(sp);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", put);
  else put();
})();

/* ---------- 地図の大きさ：縦長の画面でも横長の画面でも、地図の形のまま枠に入れる ----------
   svg に max-height をつけると、横長の画面で枠の左右に余白ができ（地図が小さく真ん中に寄る）、
   overflow:visible だと余白に枠の外の陸地まで見えて、見えている県と当たり判定がずれて見えた（2026-12-21 Museの報告）。
   かわりに、枠（.mapbox）の幅を「画面の高さ−260px（最低300px）」×地図の横縦比までにして、svg は枠いっぱい */
(function () {
  var st = document.createElement("style");
  st.textContent = ".pfmap .pf{stroke:#7d6f5a!important;stroke-width:2.2!important;stroke-linejoin:round}.mapbox{max-width:calc(max(300px,100vh - 260px) * var(--hk-r,1));margin-left:auto!important;margin-right:auto!important}.mapbox svg{max-height:none!important;overflow:hidden!important}";
  (document.head || document.documentElement).appendChild(st);
  function fit(root) {
    var list = (root.querySelectorAll ? root.querySelectorAll(".mapbox > svg[viewBox]") : []);
    for (var i = 0; i < list.length; i++) {
      var vb = (list[i].getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
      if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) list[i].parentNode.style.setProperty("--hk-r", (vb[2] / vb[3]).toFixed(4));
    }
  }
  function start() {
    fit(document);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
        var n = ms[i].addedNodes[j]; if (n.nodeType === 1 && (n.querySelector && (n.matches(".mapbox,.mapbox *") || n.querySelector(".mapbox")))) { fit(n.closest && n.closest(".mapbox") ? n.closest(".mapbox").parentNode : n); }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
