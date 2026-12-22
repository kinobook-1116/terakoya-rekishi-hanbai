"""tools/ の各スクリプトが使う共通の部品。"""
import re

IMG_JS = r"""window.IMGS={};window.IMG=function(n){return /^[\w-]+\.jpg$/.test(n||"")?"img/q/"+n:"";};"""

def late(eng):
    """ゲーム館ではページに直接書いてあるエンジンを、販売版ではログインのあとから読みこむ。そのときには DOMContentLoaded が
    終わっているので、「ほかのスクリプトを待つ」ところを、読みこみ役（play-loader.js・sim-loader.js）が出す合図 engine-ready に変える"""
    eng = eng.replace('document.readyState==="loading"', "!window.ENGINE_OK").replace('addEventListener("DOMContentLoaded"', 'addEventListener("engine-ready"')
    assert "DOMContentLoaded" not in eng and "document.readyState" not in eng, "読みこみを待つ書き方が変わった？"
    return eng
