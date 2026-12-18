# 寺子屋クエスト 歴史ドリル（販売版）

のぞみ用のゲーム館（rekishi-game）とは別のアプリ。購入した人だけが、買った時代のドリルを遊べる。

## しくみ

| 部分 | 置き場所 | 中身 |
|---|---|---|
| 画面 | このリポジトリ（GitHub Pages） | index.html（ログイン・時代えらび）、play.html＋engine.js（ドリル）。**問題は入っていない** |
| 門番 | 販売用 Apps Script（gas/hanbai.gs） | ログイン確認、名簿の確認、問題を渡す、1日の回数制限、端末2台まで |
| 購入者名簿 | Googleスプレッドシート（シート名「名簿」） | A メール / B 時代 / C 期限 / D メモ |
| 問題 | Driveの非公開フォルダ | `<時代>.json`。フォルダにある時代が「公開中」になる |

- 名簿の A に `@学校のドメイン` と書くと、その学校のアカウント全員が入れる
- B は `all`（公開中の全時代）か `genshi,azuchi` のように書く
- 回答のログは送らない。のぞみの名前など家庭の情報は入れない

## はじめの設定（木野さん）

1. **スプレッドシート**を作り、シート名を「名簿」にする。1行目は見出し（メール・時代・期限・メモ）。2行目に自分のメールと `all` を入れる
2. **Driveにフォルダ**を作る（共有しない）。問題ファイル `<時代>.json` をここに入れる
3. **Apps Script** の新しいプロジェクトに `gas/hanbai.gs` を貼る。プロジェクトの設定 → スクリプト プロパティに `CLIENT_ID`・`SHEET_ID`・`FOLDER_ID` を入れる。デプロイ → ウェブアプリ（実行：自分／アクセス：全員）。出てきたURL（…/exec）を控える
4. **Google Cloud の OAuth クライアントID**：「承認済みの JavaScript 生成元」に販売版のURL（例 `https://kinobook-1116.github.io`）を入れる
5. `config.js` に、3 のURLと 4 のクライアントIDを入れる

## 問題を載せる（時代を増やす）

1. その時代の著作権点検が済み、木野さんが確認したら、`tools/export_era.py` の `OK` に時代を足す
2. `python3 tools/export_era.py ../rekishi-game genshi` → `export/genshi.json`
3. それをDriveのフォルダに上げる（Apps Script で `clearCache` を実行すると、すぐ反映）

`export/` は git に入れない。

## ゲーム館のドリルの画面を直したとき

`python3 tools/build_play.py ../rekishi-game` で play.html・engine.js・maps.js・cats.js・tf.js を作り直す。

## まだのこと

- 支払い（売り方が決まってから。Stripe の支払いと名簿をつなぐ）
- 無料の安土桃山シミュレーション（改善が終わってから入れる）
- 特定商取引法の表記ページ
- 進み具合のクラウド保存（いまは端末ごと）
