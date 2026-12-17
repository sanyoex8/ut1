# PDF版の元になる頁（_book.html）を、公開版の docs/index.html から組む
# 使い方: python -I -X utf8 build_book.py <docs のフォルダ> <組む先のフォルダ（git の外）>
# 本文の章と受験案内は index.html からそのまま写し、問題・カード・ドリルは book.js が同じデータから並べる
import pathlib, re, shutil, sys

sys.stdout.reconfigure(encoding='utf-8')
docs, dst = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]).resolve()
here = pathlib.Path(__file__).resolve().parent
dst.mkdir(parents=True, exist_ok=True)
src = (docs / 'index.html').read_bytes().decode('utf-8').replace('\r\n', '\n')


def one(pattern, flags=0, text=None):
    m = re.findall(pattern, src if text is None else text, flags)
    if len(m) != 1:
        sys.exit('当たりが %d か所: %s' % (len(m), pattern[:50]))
    return m[0]


style = one(r'<style>.*?</style>', re.S)
fonts = one(r'<link href="https://fonts\.googleapis\.com[^>]*>')
y, mo, d = one(r"var V = 'ut1-(\d{4})-(\d\d)-(\d\d)[a-z]*'", 0, (docs / 'sw.js').read_text(encoding='utf-8'))
ver = '%s年%d月%d日' % (y, int(mo), int(d))
i = src.index('<article class="chap" id="ch1"')
j = src.rindex('</article>') + len('</article>')
chapters = src[i:j]
g0 = src.index('<section class="view" id="v-guide" hidden>')
g1 = src.index('</section>', g0)
guide = src[g0 + len('<section class="view" id="v-guide" hidden>'):g1]
guide = guide.replace('このページの', 'この独学帳の')
s0 = src.index('<section class="view" id="v-src" hidden>')
source = src[s0 + len('<section class="view" id="v-src" hidden>'):src.index('</section>', s0)]
for cut in ('<h2>もとにした資料</h2>', '<p><a class="btn" href="#quiz">問題集へ</a></p>'):
    assert source.count(cut) == 1, cut
    source = source.replace(cut, '')

# 章の中の Web 版の中への飛び先（#text/3 など）は、PDF の中の章へ向け直す
body = []
for name, part in (('受験案内', guide), ('章', chapters), ('もとにした資料', source)):
    part = re.sub(r'href="#text/(\d)"', r'href="#ch\1"', part)
    part = part.replace('href="#guide"', 'href="#p-guide"').replace('href="#src"', 'href="#p-src"')
    left = sorted(set(re.findall(r'href="#[^"]*"', part)) - {'href="#ch%d"' % k for k in range(1, 10)} - {'href="#p-guide"', 'href="#p-src"'})
    print('%sの中に残った、PDF に無い飛び先:' % name, left if left else 'なし')
    body.append(part)
guide, chapters, source = body

for f in ('data.js', 'src.js', 'fig.js', 'app.js', 'cards.js', 'drill.js'):
    shutil.copyfile(docs / f, dst / f)
shutil.copyfile(here / 'book.js', dst / 'book.js')
css = (here / 'book.css').read_text(encoding='utf-8')
html = ('<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>UTレベル1 独学帳</title>'
        '<link rel="preconnect" href="https://fonts.googleapis.com">' + fonts + style + '<style>' + css + '</style></head><body>'
        '<main class="book" id="book">'
        '<section class="cover" id="cover" data-ver="' + ver + '"></section>'
        '<section class="part" id="p-toc"></section>'
        '<section class="part" id="p-guide"><h1 class="pt">受験案内と計画</h1>' + guide + '</section>'
        '<div id="chapters">' + chapters + '</div>'
        '<div id="p-quiz"></div><div id="p-cards"></div><div id="p-drill"></div>'
        '<section class="part" id="p-src"><h1 class="pt">もとにした資料</h1>' + source + '</section>'
        '</main>'
        '<script src="data.js"></script><script src="src.js"></script><script src="fig.js"></script><script src="app.js"></script><script src="cards.js"></script><script src="drill.js"></script>'
        '<script src="book.js"></script></body></html>')
(dst / '_book.html').write_text(html, encoding='utf-8')
print('組んだ: _book.html %d 字・%s の版' % (len(html), ver))
