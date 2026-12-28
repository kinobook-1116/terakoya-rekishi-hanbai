"""tools/ の各スクリプトが使う共通の部品。"""
import re

IMG_JS = r"""window.IMGS={};window.IMG=function(n){return /^[\w-]+\.jpg$/.test(n||"")?"img/q/"+n:"";};"""

def late(eng):
    """ゲーム館ではページに直接書いてあるエンジンを、販売版ではログインのあとから読みこむ。そのときには DOMContentLoaded が
    終わっているので、「ほかのスクリプトを待つ」ところを、読みこみ役（play-loader.js・sim-loader.js）が出す合図 engine-ready に変える"""
    eng = eng.replace('document.readyState==="loading"', "!window.ENGINE_OK").replace('addEventListener("DOMContentLoaded"', 'addEventListener("engine-ready"')
    assert "DOMContentLoaded" not in eng and "document.readyState" not in eng, "読みこみを待つ書き方が変わった？"
    return eng

ICON_OLD = '<link rel="icon" href="favicon.svg" type="image/svg+xml">'
ICON_HEAD = """<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="icon" href="icon-512.png" sizes="512x512" type="image/png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta property="og:site_name" content="寺子屋クエスト">
<meta property="og:title" content="寺子屋クエスト">
<meta property="og:description" content="「なぜ？」から学ぶ、中学受験の歴史アプリ">
<meta property="og:type" content="website">
<meta property="og:image" content="https://terakoya-quest.com/ogp.png?v=2">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">"""

def icons(head):
    """ゲーム館の <head> のアイコンの行を、販売版のアイコンと、リンクを貼ったときに出る絵と名前に替える"""
    assert head.count(ICON_OLD) == 1, "アイコンの行が変わった？"
    head = head.replace('<meta name="robots" content="noindex">', "")  # ゲーム館だけの「検索に出さない」の印は持ちこまない
    return head.replace(ICON_OLD, ICON_HEAD)
