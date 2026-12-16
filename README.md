# UTレベル1 独学帳

超音波探傷試験 レベル1（JIS Z 2305）を独学するための、教科書・問題集・暗記カード・計算ドリル・模擬試験のページです。
個人の独学用に作った非公式の教材で、日本非破壊検査協会が作った物ではありません。

- 開く所: https://sanyoex8.github.io/ut1/
- 記録（問題の正誤・カードの覚え具合・ドリル・模擬試験の点）は、開いた端末の中に残ります。PC とスマホでそろえる時は、ページの「記録を移す」で書き出して、もう片方で取り込みます（足し合わせ。同じ問題やカードは、あとから解いた方を残す）。
- 一度開けば、電波の無い所でも使えます（service worker の `docs/sw.js`）。iPhone は Safari の共有ボタン →「ホーム画面に追加」で、アプリのように開けます。

## 置き場の作り

- `docs/` … 公開するページ（GitHub Pages の main の `/docs`）
- `tools/` … 試験・計算の確かめ・アイコン・PDF の台本（公開のページには入らない）

## 直す時

1. `docs/` を直す。
2. `docs/sw.js` の `V` を上げる（上げないと、一度開いた端末は古い部品を使い続ける）。
3. 問題やドリルの数字を直した時は `node tools/recalc.mjs C:/dev/ut1` で、答えを別の式で計算し直す（違い 0）。
4. 試験を流して、全部 PASS を見る（Chrome とNode が要る。作業のフォルダは git の外に）。
   - `python -I -X utf8 tools/run_test.py <作業のフォルダ> 400`
   - `python -I -X utf8 tools/run_test.py <作業のフォルダ> 375`（iPhone の狭い幅）
5. コミットして push する。数分で公開の所に出る。公開の所の確かめは、Chrome を `--remote-debugging-port` で立てて `node tools/check_site.mjs <口> https://sanyoex8.github.io/ut1/ live`。

## PDF を作り直す時

`python -I -X utf8 tools/pdf/make_pdf.py <作業のフォルダ（git の外）>` で、`<作業のフォルダ>/pdf/` に `a4.pdf`（PC・印刷用）と `sp.pdf`（スマホ用）ができる（Chrome・Node と、Python の PyMuPDF・Pillow が要る。数分かかる）。
中身は `docs/` からそのまま組むので、先に `docs/` を直す。版の日付は `docs/sw.js` の `V` から取る。
ページの切れ目（見出しだけ・表の最後の1行だけが残る所など）は自動で直し、最後に FAIL が無いことを見る。
