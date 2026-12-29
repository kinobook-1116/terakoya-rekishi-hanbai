/* 分野の札（ステージ・章ごと）。目次の「分野でえらぶ」と総合テストが使う。
   ゲーム側は ?cat=seiji などで開くと、その分野のステージだけを続けて遊ぶ。
   ステージ名を変えたら、ここも直す。 */
window.CATS = {
  list: [
    { id: "seiji",  name: "政治",       icon: "🏯", c: "#c0392b", d: "幕府のしくみ・改革・天下統一・倒幕" },
    { id: "keizai", name: "社会・経済", icon: "🌾", c: "#2e8b57", d: "農業・商業・交通・一揆・町のくらし" },
    { id: "bunka",  name: "文化",       icon: "🎨", c: "#8e44ad", d: "仏教・建築・絵画・文学・学問" },
    { id: "gaikou", name: "外交",       icon: "⛵", c: "#1f6fb2", d: "貿易・外国船・条約・開国" },
    { id: "chimei", name: "地名・地図", icon: "📍", c: "#b5651d", d: "できごとがおきた場所・地名を地図でさがす" },
    { id: "nanmon", name: "難問",       icon: "🔥", c: "#d35400", d: "地理・公民・時事の知識もつかう歴史の難問。挑戦したい人用（総合テスト・苦手10問にはまぜない）" },
    { id: "sougou", name: "総合",       icon: "🌏", c: "#6b5a3e", d: "分野も時代もまぜて出る仕上げのテスト" }
  ],
  flow: {"drill-genshi.html": [["狩りと採集のくらし", "🏹", 12], ["米づくりとむら", "🌾", 14], ["小さな国々と卑弥呼", "👑", 9], ["大きな墓とヤマト政権", "⛰️", 14]], "drill-asuka.html": [["仏教と聖徳太子", "🙏", 13], ["大化の改新と白村江の戦い", "⚔️", 14], ["壬申の乱と藤原京", "👑", 8]], "drill-nara.html": [["律令の国と平城京", "📜", 10], ["農民のくらしと税", "🌾", 9], ["農民の苦しみと土地のきまり", "🍚", 6], ["大仏と仏教の国づくり", "🛕", 10], ["世界とつながる奈良の文化", "🐪", 10]], "drill-heian.html": [["新しい都と東北の戦い", "⛩️", 12], ["藤原氏と荘園", "🌕", 14], ["日本らしい文化と文学", "🌸", 9], ["貴族のくらしと極楽へのねがい", "🪷", 8], ["武士のおこり", "🏹", 7], ["院政と平氏の世", "🌊", 12]], "drill-kamakura.html": [["源氏の勝利と鎌倉幕府", "🏹", 11], ["北条氏の政治と承久の乱", "⚖️", 10], ["元寇と幕府のおとろえ", "🌊", 11], ["新しい仏教", "🙏", 10], ["市のにぎわいと武士の時代の文化", "🗿", 9]], "drill-muromachi.html": [["建武の新政と南北朝", "👑", 8], ["3代将軍と日明貿易", "⛵", 12], ["産業と団結する人々", "🤝", 10], ["焼けた都と下剋上の世", "🔥", 7], ["北山文化と東山文化", "🎨", 13]], "drill-azuchi.html": [["あらそいの世と海からの客", "⚔️", 14], ["織田信長の天下統一", "🔥", 13], ["自治の町 堺と博多", "🏙️", 7], ["農民の子から天下人へ", "🏯", 8], ["天下人の時代の文化", "🦁", 9]], "drill-edo1.html": [["天下分け目と江戸幕府", "🏯", 10], ["幕府の役職と大名への決まり", "📜", 8], ["鎖国への道", "⛵", 8], ["開いていた4つの窓口", "🚪", 8], ["村のくらしと農業", "🌾", 10], ["人と荷物をはこぶ道と船", "🛶", 9], ["大きな町のにぎわいと商人", "🏪", 7], ["綱吉・白石と元禄文化", "🎭", 14]], "drill-edo2.html": [["米将軍の改革", "🍚", 7], ["田沼意次と松平定信", "🐟", 11], ["グラフを読もう（百姓一揆と打ちこわし）", "", 0], ["近づく外国船と天保の改革", "🚢", 14], ["新しい学問", "🔬", 9], ["江戸の町人の文化", "🌊", 10]], "drill-bakumatsu.html": [["外国船が来た！", "🚢", 9], ["黒船と開国", "📜", 8], ["貿易の約束と不平等な条約", "⚖️", 9], ["貿易が始まった！", "🧵", 8], ["ものの値段と人々のくらし", "💰", 7], ["グラフを読もう（開国と貿易）", "", 0], ["ゆれる幕府と反対する人々", "⚔️", 8], ["ライバルの藩が手を結ぶまで", "🤝", 8], ["江戸幕府の終わり", "🌅", 9]], "drill-meiji.html": [["新しい国づくり", "🇯🇵", 9], ["強い国づくりと西洋風のくらし", "🎩", 8], ["産業を育てる", "🏭", 14], ["「国会を開け！」の声", "🗳", 10], ["憲法と国会ができるまで", "🏛", 9], ["条約改正と日清戦争", "⚖️", 14], ["大国ロシアとの戦い", "🌊", 11], ["韓国併合と条約改正の達成", "🖋", 6], ["明治の学問と文化", "📚", 8]], "drill-taisho.html": [["ヨーロッパの大戦争と日本", "🌍", 13], ["大正デモクラシー", "🗳️", 13], ["大正のくらしと文化", "📻", 9], ["文化④（時代をまたぐ正誤問題）", "", 0]], "drill-showa1.html": [["不景気から満州へ", "📉", 9], ["日中戦争と国民のくらし", "🍚", 8], ["文化④（戦争中のくらし・時代をまたぐ正誤問題）", "", 0], ["第二次世界大戦と日本", "🌐", 6], ["太平洋戦争と終戦", "🕊️", 11]], "drill-showa2.html": [["占領と民主化", "🌱", 9], ["新しい憲法と教育", "📖", 7], ["2つに分かれた世界と日本の独立", "❄️", 14], ["国交の回復", "🤝", 10], ["豊かになるくらし", "🚄", 9]]},
  map: {
    /* ドリル（drills/register.py が書く） */
    "drill-genshi.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済のことば③（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化のことば③（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["社会・経済④（古墳時代のくらし）", "keizai"], ["時代をつなげて考えよう", "sougou"], ["🔥難問ステージ（原始・古墳）", "nanmon"]],
    "drill-asuka.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済とほかの分野のことば（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化とほかの分野のことば（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["地図でさがせ！", "chimei"], ["社会・経済④（飛鳥のくらしと土地）", "keizai"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（飛鳥）", "nanmon"], ["つながりリレー（仏教をめぐる争いから壬申の乱へ）", "sougou"]],
    "drill-nara.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済のことば③（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化のことば③（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（奈良）", "nanmon"]],
    "drill-heian.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済とほかの分野のことば（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化のことば③（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交とほかの分野のことば（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["外交④（なぜ？どうなった？）", "gaikou"], ["政治④（なぜ？どうなった？）", "seiji"], ["社会・経済④（なぜ？どうなった？）", "keizai"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（平安）", "nanmon"]],
    "drill-kamakura.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済のことば③（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化のことば③（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（鎌倉）", "nanmon"]],
    "drill-muromachi.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済のことば③（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化のことば③（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（室町）", "nanmon"], ["🔥難問ステージ②（室町）", "nanmon"]],
    "drill-azuchi.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済のことば③（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化のことば③（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["政治のことば④（信長と仏教勢力）", "seiji"], ["社会・経済のことば④（自治の町 堺と博多）", "keizai"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（安土・桃山）", "nanmon"]],
    "drill-edo1.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済のことば③（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化のことば③（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["つながりリレー（参勤交代から元禄文化へ）", "sougou"], ["🔥難問ステージ（江戸前期）", "nanmon"]],
    "drill-edo2.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済のことば③（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化のことば③（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["グラフを読もう（百姓一揆と打ちこわし）", "keizai"], ["時代をつなげて考えよう", "sougou"], ["もう一歩①（改革のしくみと学問）", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（江戸中期）", "nanmon"]],
    "drill-bakumatsu.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済とほかの分野のことば（正誤問題）", "keizai"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["社会・経済④（開国と貿易・くらし）", "keizai"], ["グラフを読もう（開国と貿易）", "keizai"], ["文化④（幕末の学問・塾・思想）", "bunka"], ["もう一歩②（開国から幕府の終わりまで）", "sougou"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（幕末）", "nanmon"]],
    "drill-meiji.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済のことば③（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化のことば③（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（明治）", "nanmon"]],
    "drill-taisho.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済のことば③（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化のことば③（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["文化④（時代をまたぐ正誤問題）", "bunka"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（大正）", "nanmon"]],
    "drill-showa1.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済のことば③（正誤問題）", "keizai"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["文化④（戦争中のくらし・時代をまたぐ正誤問題）", "bunka"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（昭和の戦前・戦中）", "nanmon"]],
    "drill-showa2.html": [["政治のことば①（説明→言葉）", "seiji"], ["政治のことば②（書いてみよう）", "seiji"], ["政治のことば③（正誤問題）", "seiji"], ["社会・経済のことば①（説明→言葉）", "keizai"], ["社会・経済のことば②（書いてみよう）", "keizai"], ["社会・経済のことば③（正誤問題）", "keizai"], ["文化のことば①（説明→言葉）", "bunka"], ["文化のことば②（書いてみよう）", "bunka"], ["文化のことば③（正誤問題）", "bunka"], ["外交のことば①（説明→言葉）", "gaikou"], ["外交のことば②（書いてみよう）", "gaikou"], ["外交のことば③（正誤問題）", "gaikou"], ["地図でさがせ！", "chimei"], ["時代をつなげて考えよう", "sougou"], ["年とできごと", "sougou"], ["🔥難問ステージ（昭和の戦後）", "nanmon"]],
    /* ドリルここまで */
    "kamakura-bunka.html": [
      ["宗派と開いた人", "bunka"], ["念仏？題目？禅？", "bunka"], ["文化の展示室", "bunka"], ["作品と人物", "bunka"],
      ["まちがいさがし", "bunka"], ["わたしはだれ？", "bunka"], ["穴うめに挑戦", "sougou"],
      ["写真で仕分け　平安？鎌倉？", "bunka"], ["写真で見よう　鎌倉文化", "bunka"]
    ],
    "muromachi-shiwake.html": [
      ["年代ならべ（1334〜1488年）", "sougou"], ["流れをつなげ（原因→結果）", "sougou"], ["北山文化？東山文化？", "bunka"],
      ["一揆を仕分けよう", "keizai"], ["日明貿易：輸出？輸入？", "gaikou"], ["室町幕府のしくみ", "seiji"],
      ["産業と民衆の言葉", "keizai"], ["なかまはずれ・まちがいさがし", "sougou"], ["わたしはだれ？", "sougou"],
      ["写真で仕分け　北山？東山？", "bunka"], ["写真で見よう　室町の文化", "bunka"]
    ],
    "azuchi.html": [
      ["信長？秀吉？", "seiji"], ["どこでおきた？", "chimei"], ["地図でさがせ！", "chimei"], ["わたしはだれ？", "sougou"],
      ["どっちが先？ 信長・秀吉・家康", "seiji"], ["流れをつなげ", "sougou"], ["安土・桃山 なるほどクイズ", "sougou"], ["書いて覚えよう", "sougou"],
      ["写真で仕分け　室町？安土桃山？", "bunka"], ["写真で見よう　桃山文化", "bunka"]
    ],
    "edo-roju.html": [
      ["改革の順番", "seiji"], ["だれの時代のできごと？", "seiji"], ["どっちが先？", "seiji"], ["流れをつなげ", "seiji"], ["政策はだれのもの？①", "seiji"],
      ["政策はだれのもの？②", "seiji"], ["どさっと仕分け！5つの政治", "seiji"], ["わたしはだれ？", "seiji"], ["用語と中身のペア", "seiji"], ["まちがいさがし", "seiji"],
      ["穴うめ・ワークに挑戦", "seiji"], ["三大ききん仕分け", "seiji"]
    ],
    "edo-shonin.html": [
      ["町の仕分け①", "keizai"], ["町の仕分け②", "keizai"], ["なかまはずれをさがせ", "keizai"], ["地図で町をさがせ", "chimei"], ["三都の仕分け", "keizai"],
      ["航路をたどれ", "chimei"], ["航路をたどれ②", "chimei"], ["船の仕分け", "keizai"], ["どの街道？", "chimei"],
      ["農業を進めたもの（農具・肥料）", "keizai"], ["産地と特産品①", "chimei"], ["産地と特産品②", "chimei"], ["ほんとはどっち？", "keizai"],
      ["写真で見よう　江戸のくらしと外交", "sougou"], ["穴うめ・ワークに挑戦", "keizai"]
    ],
    "edo-bunka.html": [
      ["元禄？化政？①", "bunka"], ["元禄？化政？②", "bunka"], ["作者と作品（元禄）", "bunka", "edo1"], ["作者と作品（化政・文芸）", "bunka"],
      ["浮世絵の部屋", "bunka"], ["ほかの時代の絵とくらべよう", "bunka"], ["学問の部屋", "bunka"], ["わたしはだれ？", "bunka"], ["まちがいさがし", "bunka"],
      ["穴うめ・作品名に挑戦", "bunka"], ["この句はだれ？", "bunka"], ["名画・名品の部屋", "bunka"], ["絵を見て　元禄？化政？", "bunka"]
    ],
    "roju-junban.html": [
      ["順番ならべ①（前半）", "seiji"], ["順番ならべ②（幕末）", "seiji", "bakumatsu"], ["役職はなに？", "seiji"], ["だれのとき？", "seiji"],
      ["どっちが先？", "seiji"], ["わたしはだれ？", "seiji"], ["ボス戦：全員ならべ", "seiji"]
    ],
    "genshi-kuni.html": [
      ["縄文？弥生？", "keizai"],
      ["どの時代のもの？", "keizai"],
      ["遺跡と場所", "chimei"],
      ["中国の歴史書と倭", "gaikou"],
      ["古い順にならべよう", "gaikou"],
      ["どっちが先？", "sougou"],
      ["流れをつなげ", "sougou"],
      ["写真で仕分け　縄文？弥生？", "bunka"],
      ["写真で見よう　原始・古墳", "bunka"],
      ["副葬品から考えよう", "sougou"],
      ["まちがいさがし・なかまはずれ", "sougou"],
      ["これはなに？だれ？", "sougou"],
      ["書いて覚えよう", "sougou"]
    ],
    "asuka-kuni.html": [
      ["だれがしたこと？", "seiji"],
      ["飛鳥文化？白鳳文化？", "bunka"],
      ["人物とキーワード", "seiji"],
      ["古い順にならべよう", "sougou"],
      ["どっちが先？", "sougou"],
      ["流れをつなげ", "sougou"],
      ["写真で見よう　飛鳥時代", "bunka"],
      ["まちがいさがし・なかまはずれ", "sougou"],
      ["わたしはだれ？", "seiji"],
      ["書いて覚えよう", "sougou"]
    ],
    "nara-miyako.html": [
      ["租？調？庸？雑徭？", "keizai"],
      ["土地のきまり", "keizai"],
      ["律令のしくみ", "seiji"],
      ["どの本のこと？", "bunka"],
      ["人物と、したこと・作品", "bunka"],
      ["どっちが先？", "sougou"],
      ["流れをつなげ", "sougou"],
      ["写真で仕分け　飛鳥？奈良？", "bunka"],
      ["写真で見よう　天平文化", "bunka"],
      ["まちがいさがし・なかまはずれ", "sougou"],
      ["わたしはだれ？", "sougou"],
      ["書いて覚えよう", "sougou"]
    ],
    "heian-emaki.html": [
      ["摂関政治？院政？", "seiji"],
      ["摂関政治？平氏？どっちも？", "seiji"],
      ["できごとと人物", "seiji"],
      ["古い順にならべよう", "sougou"],
      ["どっちが先？", "sougou"],
      ["流れをつなげ", "sougou"],
      ["天台宗？真言宗？", "bunka"],
      ["紫式部？清少納言？", "bunka"],
      ["作品・建物とつくった人", "bunka"],
      ["写真で仕分け　奈良？平安？", "bunka"],
      ["写真で見よう　国風文化", "bunka"],
      ["まちがいさがし・なかまはずれ", "sougou"],
      ["わたしはだれ？", "sougou"],
      ["書いて覚えよう", "sougou"]
    ],
    "kamakura-bushi.html": [
      ["だれがしたこと？", "seiji"],
      ["鎌倉幕府のしくみ", "seiji"],
      ["御恩？奉公？", "seiji"],
      ["文永の役？弘安の役？", "gaikou"],
      ["古い順にならべよう", "sougou"],
      ["どっちが先？", "sougou"],
      ["流れをつなげ", "sougou"],
      ["産業と民衆の言葉", "keizai"],
      ["写真で見よう　元寇", "gaikou"],
      ["まちがいさがし・なかまはずれ", "sougou"],
      ["わたしはだれ？", "sougou"],
      ["書いて覚えよう", "sougou"]
    ],
    "meiji-kindai.html": [
      ["版籍奉還？廃藩置県？", "seiji"],
      ["学制？徴兵令？地租改正？", "seiji"],
      ["近代国家への歩み", "seiji"],
      ["人物とキーワード", "seiji"],
      ["日清戦争？日露戦争？", "gaikou"],
      ["陸奥宗光？小村寿太郎？", "gaikou"],
      ["明治の文化と科学", "bunka"],
      ["どっちが先？", "sougou"],
      ["流れをつなげ", "sougou"],
      ["写真で見よう　明治", "sougou"],
      ["まちがいさがし・なかまはずれ", "sougou"],
      ["わたしはだれ？", "sougou"],
      ["書いて覚えよう", "sougou"],
      ["お雇い外国人", "bunka"]
    ],
    "taisho-demo.html": [
      ["大戦の前？中？あと？", "sougou"],
      ["同盟国？連合国？", "gaikou"],
      ["人物とキーワード", "seiji"],
      ["普通選挙法？治安維持法？", "seiji"],
      ["社会運動と団体", "keizai"],
      ["古い順にならべよう", "sougou"],
      ["どっちが先？", "sougou"],
      ["流れをつなげ", "sougou"],
      ["写真で見よう　大正", "sougou"],
      ["まちがいさがし・なかまはずれ", "sougou"],
      ["わたしはだれ？", "sougou"],
      ["書いて覚えよう", "sougou"]
    ],
    "showa1-sensou.html": [
      ["どの戦争のこと？", "gaikou"],
      ["五・一五事件？二・二六事件？", "seiji"],
      ["古い順にならべよう", "sougou"],
      ["1945年 戦争の終わり", "sougou"],
      ["戦争中のくらし", "keizai"],
      ["どっちが先？", "sougou"],
      ["流れをつなげ", "sougou"],
      ["人物とできごと", "sougou"],
      ["写真で見よう　戦争の時代", "sougou"],
      ["まちがいさがし・なかまはずれ", "sougou"],
      ["わたしはだれ？", "sougou"],
      ["書いて覚えよう", "sougou"]
    ],
    "showa2-sengo.html": [
      ["戦後の改革の仕分け", "seiji"],
      ["戦争中の教育？戦後の教育？", "seiji"],
      ["大日本帝国憲法？日本国憲法？", "seiji"],
      ["首相と条約・できごと", "gaikou"],
      ["どの国と国交？", "gaikou"],
      ["古い順にならべよう", "sougou"],
      ["どっちが先？", "sougou"],
      ["流れをつなげ", "sougou"],
      ["まちがいさがし・なかまはずれ", "sougou"],
      ["わたしはだれ？", "sougou"],
      ["書いて覚えよう", "sougou"]
    ],
    "kurofune.html": [
      ["どこの国？", "gaikou"], ["わたしはだれ？（開国まで）", "gaikou"], ["流れをつなげ①（開国まで）", "gaikou"],
      ["和親条約？修好通商条約？", "gaikou"], ["輸出品？輸入品？", "gaikou"], ["開国と貿易 まちがいさがし", "gaikou"],
      ["書いて覚えよう①（外国船〜開国）", "gaikou"], ["幕府・薩摩・長州・土佐", "seiji"], ["わたしはだれ？（倒幕）", "seiji"],
      ["流れをつなげ②（幕府がたおれるまで）", "seiji"], ["どこでおきた？", "chimei"], ["写真で見よう　幕末", "sougou"], ["なかまはずれ・幕末クイズ", "sougou"],
      ["書いて覚えよう②（幕府の滅亡）", "seiji"]
    ]
  },
  catOf: function (file, name) {
    var m = this.map[file] || [];
    for (var i = 0; i < m.length; i++) if (m[i][0] === name) return m[i][1];
    return "";
  },
  /* ステージだけ時代がちがうとき（cats.js の3つめ）。なければ "" */
  eraOf: function (file, name) {
    var m = this.map[file] || [];
    for (var i = 0; i < m.length; i++) if (m[i][0] === name) return m[i][2] || "";
    return "";
  },
  info: function (id) {
    for (var i = 0; i < this.list.length; i++) if (this.list[i].id === id) return this.list[i];
    return null;
  },
  /* ゲームの最後で呼ぶ：?cat= があれば、その分野のステージ（章）だけで始める */
  auto: function (names, start) {
    var c = "";
    try { c = new URLSearchParams(location.search).get("cat") || ""; } catch (e) {}
    if (!c) return;
    var file = decodeURIComponent(location.pathname.split("/").pop() || "");
    var self = this, plan = [];
    names.forEach(function (n, i) { if (self.catOf(file, n) === c) plan.push(i); });
    if (!plan.length) return;
    /* ふつうのゲーム：その分野のステージだけにして、ステージ一覧を出す（ほかの分野はまぜない） */
    if (typeof APP !== "undefined" && APP.stages && typeof goTitle === "function") {
      try {
        APP.stages = plan.map(function (i) { return APP.stages[i]; });
        APP.id = APP.id + "-" + c;
        var ci = self.info(c); if (ci) { APP.title = APP.title + "（" + ci.name + "）"; }
        try { G.best = JSON.parse(localStorage.getItem(HANBAI.bestKey(APP.id)) || "{}") || {}; } catch (e) { G.best = {}; }
        goTitle();
        /* ?stage= があれば、そのステージから始める */
        var sn = ""; try { sn = new URLSearchParams(location.search).get("stage") || ""; } catch (e) {}
        if (sn) { for (var k = 0; k < APP.stages.length; k++) if (APP.stages[k].name === sn) { start([k]); break; } }
        return;
      } catch (e) {}
    }
    start(plan);
  }
};
/* 問題のむずかしさ（★1〜4。2026-12-29 木野さん「ステージ選びの時の参考」「むずいって問題に星がたくさんついてたら、ま、そうだよな、ってなる」）。
   n(q,形,ステージ名)：1問の★。1＝小学校でも習う言葉、2＝中学受験で覚える言葉、3＝理由・しくみを考える／2つ以上えらぶ、書く問題は＋1、🔥難問は4、地図は2
   stage(問題の一覧)：ステージの★（1〜3、半分もある）。書く＋1は入れず、中身の点の平均で決める
   html(★, 暗い背景か)：表示。how(解き方のid)：解き方の★
   表は tools/hoshi.txt から node tools/hoshi.js が書く（言葉そのものは入れず、短い印だけ）。表だけを直接直さない */
window.HOSHI = (function () {
  var T = /*★表*/{"w5cdum3":1,"w477aoz":1,"w1m0v6ae":1,"w1jonzwo":1,"w14p2ue5":1,"w8gdksa":1,"w1f8nmfg":1,"w1gc1hq2":1,"wbze2y0":1,"wpbtoax":1,"w5nu2lh":1,"w6k5gf0":1,"wyw6ncw":1,"w1p7gf4v":1,"w1pi1t7s":1,"wulo4kr":1,"w7tcekj":1,"w1y469ph":1,"wgtjfla":1,"wruql90":1,"wy6vs8z":1,"w135vu8a":1,"wxug8u9":1,"wv0k1rc":1,"wdl41jg":1,"w16fxesr":1,"w1wj1bp8":1,"w5ww28f":1,"w117fcjo":1,"w186x3tk":1,"w1opgjfr":1,"wp3scfi":1,"w1gio153":1,"w1fe4w0e":1,"w28qm0y":1,"wilwiip":1,"w1dhjc1c":1,"w1uwbfwh":1,"wt1s17":1,"wyttnr7":1,"wisezx5":1,"wfst8nu":1,"w18tdvdl":1,"wsgrvk":1,"weuaw28":1,"wf9g724":1,"w14fh0ip":1,"wq72a87":1,"w1rzbmwu":1,"wkzhweb":1,"wmrcc41":1,"whbou5i":1,"wk2wvjq":1,"w65urcl":1,"wlzhuta":1,"wav3ci7":1,"w15kutf5":1,"we3dljl":1,"w149kisv":1,"w1ulcgrt":1,"w1fqc392":1,"w1bujue2":1,"wrmh3p6":1,"wu9u6hc":1,"w6i52rs":1,"w13hdccq":1,"w1xj9vcs":1,"w1oxdvby":1,"w1uvzqey":1,"w1cqa2f4":1,"wwhim5i":1,"wp37egs":1,"w1wthb0q":1,"w15pjebx":1,"w1xaiedw":1,"w1j14ctu":1,"wt1b24m":1,"wuhhx0v":1,"wt4v5te":1,"wg5t66w":1,"w384t5d":1,"w1tcsyqr":1,"w1sp7axh":1,"w1j0zhu5":1,"wlpdq44":1,"w1mxn2kj":1,"w1ahy38f":1,"wrjx5al":1,"wyqs1b2":1,"wjj73d2":1,"w1jpu0vy":1,"w1m7e7or":1,"wqm9pec":1,"w1p2qvi4":1,"w2xyezj":1,"w1d5a0cy":1,"wib2pxq":1,"w1lnjzem":1,"w15bxy0y":1,"w1np8bqj":1,"w39tcee":1,"w3tis8t":1,"w1tc9s73":1,"w11ql8wt":1,"wh3h8s8":1,"wiv6kyt":1,"w1nb5kse":1,"wopqxj7":1,"w71jblc":1,"w1b12nl2":1,"whxxg2q":1,"w1ojgrvv":1,"w1ioi6c1":1,"w147qnng":1,"w1i3tu40":1,"wbz3btf":1,"we8ll1k":1,"w56okl4":1,"w1ahkxxp":1,"wlypnlt":1,"wudd2d8":1,"w1ltq8mg":1,"wexr66k":1,"w18wqcur":1,"w1am50za":1,"wnevtyl":1,"w9h9qmy":1,"wig9ngj":1,"wpjde0t":1,"w7092h2":1,"w11b30bl":1,"w1m4h3ed":1,"w17d5y86":1,"wocbkgv":1,"wvi37sj":1,"wbzum28":1,"w6cbdkx":1,"woso9l8":1,"wawgttm":1,"w1ylgmur":1,"wkcf6o4":1,"w9cgv9r":1,"w1fjgybu":1,"waixsc4":1,"ww1wtct":1,"wozf8ai":1,"w1v2qqjf":1,"w56a0fe":1,"w1fg0vc5":1,"w1eao5aw":1,"wgqmesl":1,"w18xfbwa":1,"w1vatekg":1,"w1fnz904":1,"wzialzz":1,"w18ekk1f":1,"wmb5k5j":1,"w1q9sbw6":1,"w152z4ty":1,"w1tgzmyc":1,"wao0rkz":1,"w1yjp4y6":1,"w1avjxki":1,"w10jw1dk":1,"wzsrmnx":1,"w1flws99":1,"w1ty2n4l":1,"w1g3t1od":1,"woin4ya":1,"w1r470kc":1,"w1n5m5kw":1,"w1axx42s":1,"wgljt4d":1,"w17k69u2":1,"w1o7whec":1,"wbhks16":1,"w1lduprg":1,"w1xyq1jw":1,"wm2h9lw":1,"wink3h":1,"widm4xd":1,"w19zsbvx":1,"w168r0u6":1,"w1kh4uom":1,"wnj1tuj":1,"wpk1qk8":1,"wwcsrzv":1,"wvlmpi6":1,"w12q8ura":1,"w1bx54t":1,"w164dkmp":1,"wphqif6":1,"wua8ofd":1,"w12loe6g":1,"w1alg7q8":1,"w1u64m7n":1,"w1of6lmn":1,"wam3h1v":1,"w1s94i9w":1,"wka5x4t":1,"wrqnhxn":1,"w17l82qg":1,"wt6a7bt":1,"wvxgmkm":1,"w1qaipzx":1,"w1qpn0vr":1,"wbpb91a":1,"w1xbosg4":1,"w1lqrv8i":1,"w59vfdu":1,"w13vowmn":1,"wv7inyq":1,"wev0k42":1,"wkac4d2":1,"w647sb1":1,"w16p113y":1,"w1xb40qp":1,"w1pu08e2":1,"w1yk8e9q":1,"w1lu0md7":1,"w1gtypa0":1,"w1y0qolr":1,"w1e856sb":1,"w17f610k":1,"w1vt3ls8":1,"wyrm3vk":1,"wfcbae":1,"w18qjo9q":1,"w1p9fgh2":1,"whatd29":1,"we52jdx":1,"wqws8nt":1}/*★表おわり*/;
  function plain(s) { return String(s == null ? "" : s).replace(/<rt>.*?<\/rt>/g, "").replace(/<[^>]+>/g, ""); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }
  function word(w) { return T["w" + hash(plain(w).replace(/（[^）]*）$/, ""))] || 2; }
  var DEEP = /理由|なぜ|何のため|ねらい|どんな得|わかること|困ったこと|どうなった|説明として|すべて|[2-9２-９]つ(?:えら|選)|組み合わせ/;
  function n(q, type, name) {
    if (/🔥/.test(name || "")) return 4;
    if (type === "map") return 2;
    var t = T["q" + hash(plain(q.q))]; if (t) return t;
    if (type === "type" || q.choices) return Math.min(3, word(Array.isArray(q.ans) ? q.ans[0] : q.ans) + 1);
    if (type === "pick" && q.opts) return word(q.opts[q.ans]);
    return DEEP.test(plain(q.q)) ? 3 : 2;
  }
  function stage(list, name) {
    if (/🔥/.test(name || "")) return 4;
    if (!list.length) return 0;
    var a = list.reduce(function (s, x) { return s + (x[1] === "type" ? n(x[0], "type") - 1 : n(x[0], x[1])); }, 0) / list.length;
    /* 中のどの問題より★が多くはならないようにする */
    var top = Math.max.apply(null, list.map(function (x) { return x[1] === "type" ? n(x[0], "type") - 1 : n(x[0], x[1]); }));
    return Math.min(top, a <= 1.5 ? 1 : a <= 1.7 ? 1.5 : a <= 1.9 ? 2 : a <= 2.1 ? 2.5 : 3);
  }
  function html(v, dark) {
    if (!v) return ""; var f = Math.floor(v), h = v > f, on = dark ? "#ffd24a" : "#b57f00", off = dark ? "#cfe0f3" : "#b9ad97";
    return '<span class="hoshi" role="img" aria-label="むずかしさ ' + f + (h ? "つ半" : "") + '（4つのうち）" style="color:' + on + ';letter-spacing:1px;white-space:nowrap">' + "★".repeat(f) +
      (h ? '<span style="position:relative;display:inline-block;color:' + off + '">☆<b style="position:absolute;left:0;top:0;width:.5em;overflow:hidden;color:' + on + ';font-weight:inherit">★</b></span>' : "") +
      '<span style="color:' + off + '">' + "☆".repeat(4 - Math.ceil(v)) + "</span></span>";
  }
  return { hash: hash, plain: plain, n: n, stage: stage, html: html, how: function (id) { return id === "pick" ? 1 : id === "type" ? 3 : 2; } };
})();
