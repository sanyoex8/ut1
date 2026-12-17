# PDF版を2つ（A4・スマホ用）作り、ページの切れ目を直し、中身を確かめ、見本の頁を絵に並べる
# 使い方: python -I -X utf8 make_pdf.py <作業のフォルダ（git の外）>   → <作業のフォルダ>/pdf/a4.pdf と sp.pdf
# 印のある組み（pass=1・印は CSS の ::before／::after）で見出し・前置きの短い文・表の行・囲みの頁を数え、
#   ① ページの境に「見出しだけ」「前置きの1行だけ」「表の見出しの行だけ」「表の最後の1行だけ」が残る所
#      → そのまとまりの頭で改ページ（bb）
#   ② 囲みや小さい表が次のページへ押し出されて、ページの下が4分の1より白い所 → その囲み・表を割って詰める（sp）
# を、章などの区切り（もとから改ページする所）ごとに、いちばん前の1か所ずつ直して組み直す。直す所が無くなるまで。
# 最後に印なしで組み、目次に頁の番号を入れる。印のある組みと最後の組みが全ページ同じ字の並びかも確かめる
import json, pathlib, re, shutil, socket, subprocess, sys, time, urllib.request
import fitz
from PIL import Image, ImageDraw

sys.stdout.reconfigure(encoding='utf-8')
S = pathlib.Path(sys.argv[1]).resolve()
tools = pathlib.Path(__file__).resolve().parent
docs, base, out = tools.parents[1] / 'docs', S / 'book', S / 'pdf'
out.mkdir(parents=True, exist_ok=True)
chrome = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
_s = socket.socket(); _s.bind(('127.0.0.1', 0)); PORT = _s.getsockname()[1]; _s.close()
VARS = [('a4', 0.85), ('sp', 0.98)]
MAXIT = 24
GAP = 0.25
MK = re.compile(r'@@MK:?([\w-]+)@@')

subprocess.run([sys.executable, '-I', '-X', 'utf8', str(tools / 'build_book.py'), str(docs), str(base)], check=True)
prof = out / 'prof'
if prof.exists():
    shutil.rmtree(prof)
proc = subprocess.Popen([chrome, '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
                         '--remote-debugging-port=%d' % PORT, '--user-data-dir=' + str(prof), 'about:blank'],
                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def node(*args):
    r = subprocess.run(['node', str(tools / 'print_pdf.mjs'), str(PORT)] + [str(a) for a in args], capture_output=True, timeout=600)
    txt = (r.stdout + r.stderr).decode('utf-8', 'replace').strip()
    bad = re.search(r'頁の知らせ (\[.+\])', txt)
    if r.returncode != 0 or (bad and bad.group(1) != '[]'):
        print(txt)
        raise SystemExit('PDF にできなかった')
    return txt


def marks(path, margin):
    """印の頁と高さ。表の見出しの行は次のページにも繰り返されるので、最初に出た所をとる。
    ページの頭から始まる物の印は、前のページのいちばん下に出ることがある（Chrome の abspos の置き場）ので、次のページの頭として読む"""
    doc = fitz.open(path)
    H = doc[0].rect.height
    top, bot = margin[0] * 72 / 25.4, H - margin[2] * 72 / 25.4
    n = doc.page_count
    pos, moved = {}, []

    def put(m, p, y):
        if y > bot - 3 and p < n:
            moved.append(m)
            p, y = p + 1, top
        pos.setdefault(m, (p, y))
    for i, pg in enumerate(doc):
        for b in pg.get_text('dict')['blocks']:
            for ln in b.get('lines', []):
                for s in ln['spans']:
                    if '@@MK' in s['text']:
                        for m in MK.findall(s['text']):
                            put(m, i + 1, s['bbox'][1])
        for m in MK.findall(pg.get_text()):
            put(m, i + 1, 0.0)
    doc.close()
    return pos, n, sorted(set(moved))


def sizes(path):
    """字の大きさ（pt）の多い順。刷るときに縮んだかを見る"""
    from collections import Counter
    doc = fitz.open(path)
    c = Counter()
    for pg in doc:
        for b in pg.get_text('dict')['blocks']:
            for ln in b.get('lines', []):
                for s in ln['spans']:
                    if s['size'] > 3 and not MK.search(s['text']):
                        c[round(s['size'], 2)] += len(s['text'])
    doc.close()
    return [k for k, _ in c.most_common(3)]


def detect(flow, pos, v):
    """ページの境の困り。fixes は試す順の直し（スマホ用は、後ろの表や囲みを割って詰めるのを先に試し、だめなら改ページ）"""
    def at(i):
        return None if i is None else pos.get('b%d' % i)
    spl = {x[0] for x in flow['spl']}
    probs = []
    for b in flow['blocks']:
        a, n = at(b['i']), at(b.get('n'))
        if a and n and n[0] > a[0]:
            fx = [('bb', b['g'])]
            if v == 'sp' and b.get('n') in spl:
                fx.insert(0, ('sp', b['n']))
            probs.append(dict(s=b['s'], at=a, kind='見出しだけ' if b['k'] == 'h' else '前置きの1行だけ', fixes=fx, t=b.get('t', '')))
    for t in flow['tables']:
        h, r1, r2 = at(t['h']), at(t['r1']), at(t['r2'])
        if h and r1 and (r1[0] > h[0] or (t['nb'] >= 4 and r2 and r2[0] > h[0])):
            probs.append(dict(s=t['s'], at=h, kind='表の見出しの行だけ', fixes=[('bb', t['g'])], t=t['t']))
        if v == 'sp' and t.get('kl'):
            continue  # スマホ用の暗記カードは1枚ずつの札なので、最後の1枚だけが次のページでもよい
        l2, l = at(t['rl2']), at(t['rl'])
        if t['nb'] >= 4 and l2 and l and l[0] > l2[0]:
            probs.append(dict(s=t['s'], at=l2, kind='表の最後の1行だけ', fixes=[('bb', t['rl2'])], t=t['t']))
    return probs


def page_gaps(path, starts, margin):
    """ページの下の白の割合（章などの区切りの前の頁と最後の頁は数えない）"""
    doc = fitz.open(path)
    H = doc[0].rect.height
    top, bot = margin[0] * 72 / 25.4, H - margin[2] * 72 / 25.4
    res = {}
    for i, pg in enumerate(doc):
        n = i + 1
        if n == doc.page_count or (n + 1) in starts:
            continue
        ys = [b[3] for b in pg.get_text('blocks') if b[3] < bot - 1 and MK.sub('', b[4]).strip()]
        for d in pg.get_drawings():
            r = d['rect']
            if r.height > (bot - top) * 0.8 or r.y1 >= bot - 1:
                continue
            if d.get('fill') == (1.0, 1.0, 1.0) and not d.get('color'):
                continue
            ys.append(r.y1)
        if ys:
            res[n] = (bot - max(ys)) / (bot - top)
    doc.close()
    return res, top


def gap_probs(flow, pos, gapd, top, ends):
    spl = {x[0]: (x[1], x[2]) for x in flow['spl']}
    bypage = {}
    for k, (p, y) in pos.items():
        if k.startswith('b'):
            bypage.setdefault(p, []).append((y, int(k[1:])))
    lead = {b['i'] for b in flow['blocks']}  # 見出しと前置きの短い文（これの後ろの囲みが押し出しの元のことがある）
    probs = []
    for n, g in gapd.items():
        if g <= GAP or not bypage.get(n + 1):
            continue
        if n + 1 in ends:
            continue  # 次のページが章などの区切りの前の最後のページなら、割っても白い所が次のページへ移るだけ（ページは減らない）
        for y, i in sorted(bypage[n + 1]):
            if y > top + 60:
                break
            if i in spl:
                probs.append(dict(s=spl[i][0], at=(n, 1e6), kind='押し出されて下が白い（割って詰める）', fixes=[('sp', i)],
                                  t='%dページの下 白%d%%・%s' % (n, round(g * 100), spl[i][1])))
                break
            if i not in lead:
                break
    return probs


def page_texts(path, toc_end):
    doc = fitz.open(path)
    res = []
    for i, pg in enumerate(doc):
        s = MK.sub('', pg.get_text())
        s = re.sub(r'\d+ / \d+\s*$', '', s.strip())
        s = re.sub(r'\s+', '', s)
        res.append(re.sub(r'\d+', '#', s) if i + 1 < toc_end else s)
    doc.close()
    return res


results = {}
try:
    for _ in range(150):
        try:
            urllib.request.urlopen('http://127.0.0.1:%d/json/version' % PORT, timeout=1).read()
            break
        except Exception:
            time.sleep(0.2)
    url = (base / '_book.html').as_uri()
    for v, sc in VARS:
        print('==== ' + v, flush=True)
        fixes, log = {'bb': [], 'sp': []}, []
        fj = out / ('%s_fix.json' % v)
        p1 = out / ('%s_pass1.pdf' % v)
        for it in range(MAXIT + 1):
            fj.write_text(json.dumps(fixes), encoding='utf-8')
            node(url + '?v=%s&pass=1' % v, p1, sc, '-', fj)
            meta = json.loads(pathlib.Path(str(p1) + '.meta.json').read_text(encoding='utf-8'))
            pos, n1, moved = marks(p1, meta['margin'])
            starts = {pos[r][0] for r in meta['refs'] if r in pos} | {2}
            gapd, top = page_gaps(p1, starts, meta['margin'])
            ends = {x - 1 for x in starts} | {n1}
            probs = detect(meta['flow'], pos, v) + gap_probs(meta['flow'], pos, gapd, top, ends)
            probs.sort(key=lambda p: (p['at'][0], p['at'][1]))
            new, seen = [], set()
            for p in probs:
                if p['s'] in seen:
                    continue
                cand = [f for f in p['fixes'] if f[1] is not None and f[1] not in fixes[f[0]]]
                if not cand:
                    continue  # 試せる直しを全部入れても残る所（最後の確かめで FAIL になる）
                p['fix'] = cand[0]
                seen.add(p['s'])
                new.append(p)
            print('  %d回目: %dページ・境の困り %dか所・今回直す %d' % (it + 1, n1, len(probs), len(new)), flush=True)
            if not new or it == MAXIT:
                break
            for p in new:
                fixes[p['fix'][0]].append(p['fix'][1])
                log.append(p)
        found = sum(1 for k in pos if k.startswith('b'))
        print('  印が見つかった数 %d / %d（スマホ用の暗記カードの見出しの行などは見えないので出ない）' % (found, meta['flow']['nb']))
        print('  前のページのいちばん下に出て、次のページの頭として読んだ印', moved[:12])
        pages = {r: pos[r][0] for r in meta['refs'] if r in pos}
        pj = out / ('%s_pages.json' % v)
        pj.write_text(json.dumps(pages, ensure_ascii=False), encoding='utf-8')
        fin = out / ('%s.pdf' % v)
        node(url + '?v=%s' % v, fin, sc, pj, fj)
        results[v] = dict(fin=fin, p1=p1, pages=pages, n1=n1, left=detect(meta['flow'], pos, v), log=log, fixes=fixes, pos=pos)
finally:
    proc.terminate()
    try:
        proc.wait(15)
    except Exception:
        proc.kill()


def norm(t):
    t = re.sub(r'[_^]\{([^}]*)\}', r'\1', t)
    return re.sub(r'\s+', '', t)


def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + ('' if extra == '' else ' :: ' + str(extra)))


def sheet(fin, picks, cols, tile_w, name):
    doc = fitz.open(fin)
    ims = []
    for p in picks:
        if not p or p > doc.page_count:
            continue
        pg = doc[p - 1]
        z = tile_w / pg.rect.width
        pix = pg.get_pixmap(matrix=fitz.Matrix(z, z))
        ims.append((p, Image.frombytes('RGB', (pix.width, pix.height), pix.samples)))
    doc.close()
    if not ims:
        return
    th = max(im.height for _, im in ims)
    rows = (len(ims) + cols - 1) // cols
    cv = Image.new('RGB', (cols * (tile_w + 12) + 12, rows * (th + 30) + 12), (110, 110, 110))
    dr = ImageDraw.Draw(cv)
    for k, (p, im) in enumerate(ims):
        x, y = 12 + (k % cols) * (tile_w + 12), 12 + (k // cols) * (th + 30)
        cv.paste(im, (x, y + 18))
        dr.text((x, y + 2), 'p.%d' % p, fill=(255, 255, 255))
    cv.save(out / name)


for v, R in results.items():
    fin, pages, n1 = R['fin'], R['pages'], R['n1']
    meta = json.loads(pathlib.Path(str(fin) + '.meta.json').read_text(encoding='utf-8'))
    doc = fitz.open(fin)
    print('---- 確かめ ' + v)
    ok('ページ数が印のある組みと同じ', doc.page_count == n1, '%d / %d' % (doc.page_count, n1))
    s1, s2 = sizes(R['p1']), sizes(fin)
    ok('印のある組みと最後の組みで字の大きさが同じ（印で縮んでいない）', s1 == s2, '%s / %s' % (s1, s2))
    sc = dict(VARS)[v]
    print('本文の字 %.2fpx（決めた 16px の %.3f 倍）' % (s2[0] / 0.75 / sc, s2[0] / 0.75 / sc / 16))
    ta, tb = page_texts(R['p1'], pages.get('p-guide', 3)), page_texts(fin, pages.get('p-guide', 3))
    diff = [i + 1 for i in range(min(len(ta), len(tb))) if ta[i] != tb[i]]
    ok('印のある組みと最後の組みが全ページ同じ字の並び（目次の番号がずれない）', not diff and len(ta) == len(tb), diff[:6])
    miss = [r for r in meta['refs'] if r not in pages]
    ok('目次の行き先が全部見つかる', not miss, miss or len(meta['refs']))
    full = ''.join(pg.get_text() for pg in doc)
    flat = norm(full)
    ok('見えない印が残っていない', '@@MK' not in full)
    ids_missing = [i for i in meta['ids'] if full.count(i) < 2]
    ok('問題の番号が問題と解答の両方に', not ids_missing, ids_missing[:5] or len(meta['ids']))
    # 1問の文と選択肢、1問の答えと解説は、それぞれ1つのページに収まっているか（ページより長い問題は途中で割れる）
    ptx = [norm(pg.get_text()) for pg in doc]
    split = []
    for qid, cs, ex_ in meta['qa']:
        ps = [k for k, t in enumerate(ptx) if qid in t]
        if not ps or any(norm(c) not in ptx[ps[0]] for c in cs):
            split.append('%s の選択肢（%s ページ）' % (qid, ps[0] + 1 if ps else '?'))
        if len(ps) < 2 or norm(ex_) not in ptx[ps[-1]]:
            split.append('%s の解説（%s ページ）' % (qid, ps[-1] + 1 if ps else '?'))
    ok('問題と選択肢・答えと解説が、それぞれ1ページに収まる', not split, split[:10] or len(meta['qa']))
    nt = meta['flow']['notes']
    apart = [(x['t'], R['pos'].get('b%d' % x['r']), R['pos'].get('b%d' % x['n'])) for x in nt
             if (R['pos'].get('b%d' % x['r']) or (0,))[0] != (R['pos'].get('b%d' % x['n']) or (-1,))[0]]
    ok('表のすぐ下の注が、表の最後の行と同じページにある', nt and not apart, apart or len(nt))
    ok('図を選ぶ問題の図が全部あり、どの解説にも根拠がある', meta['figs'] == meta['svgs'] and meta['refsN'] == len(meta['ids']), '図 %d / %d・根拠 %d / %d' % (meta['svgs'], meta['figs'], meta['refsN'], len(meta['ids'])))
    card_missing = [c for c in meta['cards'] if norm(c) not in flat]
    ok('暗記カードが全部ある', not card_missing, card_missing[:3] or len(meta['cards']))
    dm = [a for x in meta['drill'] for a in x if a not in full]
    ok('ドリルの答えが全部ある', not dm, dm[:5] or sum(len(x) for x in meta['drill']))
    W, H = doc[0].rect.width, doc[0].rect.height
    mside = meta['margin'][1] * 72 / 25.4
    mbot = meta['margin'][2] * 72 / 25.4
    over, blank = [], []
    for i, pg in enumerate(doc):
        has = False
        for b in pg.get_text('dict')['blocks']:
            for ln in b.get('lines', []):
                for s in ln['spans']:
                    if not s['text'].strip() or s['bbox'][1] > H - mbot:
                        continue
                    has = True
                    if s['bbox'][2] > W - mside + 2 or s['bbox'][0] < mside - 2:
                        over.append((i + 1, s['text'][:16], round(s['bbox'][0], 1), round(s['bbox'][2], 1)))
        if not has:
            blank.append(i + 1)
    ok('字が左右の余白へはみ出さない', not over, over[:6])
    ok('白紙のページが無い', not blank, blank[:10])
    toc = doc.get_toc()
    ok('しおり（目次の枠）がある', len(toc) >= 10, len(toc))
    left = R['left']
    ok('ページの境に見出しだけ・前置きの1行だけ・表の見出しの行だけ・表の最後の1行だけが残らない', not left,
       [(p['kind'], p['at'][0], p['t']) for p in left][:8])
    ex = [i + 1 for i, pg in enumerate(doc) if '0.707' in pg.get_text() and '1.732' in pg.get_text()]
    print('ページ数 %d・%.2f MB・紙 %s mm' % (doc.page_count, fin.stat().st_size / 1e6, [round(x * 25.4 / 72) for x in (W, H)]))
    doc.close()
    print('直した所 %dか所（改ページ %d・割って詰める %d）' % (len(R['log']), len(R['fixes']['bb']), len(R['fixes']['sp'])))
    for p in R['log']:
        print('  ・%s → %s（直す前の %d ページ）%s' % (p['kind'], '改ページ' if p['fix'][0] == 'bb' else '割って詰める', p['at'][0], p['t']))
    starts = set(pages.values()) | {2}
    G, _ = page_gaps(fin, starts, meta['margin'])
    big = sorted((n, g) for n, g in G.items() if g > GAP)
    d2 = fitz.open(fin)
    print('ページの下が4分の1より白いページ（章などの区切りの前を除く） %dページ' % len(big))
    for n, g in big:
        print('  ・%d ページ 白 %d%%／次のページの頭: %s' % (n, round(g * 100), d2[n].get_text().strip().replace('\n', ' ')[:22]))
    d2.close()
    fixpages = []
    for kind in ('bb', 'sp'):
        for f in R['fixes'][kind]:
            p = R['pos'].get('b%d' % f)
            if p:
                fixpages += [p[0] - 1, p[0]] if kind == 'bb' else [p[0], p[0] + 1]
    if ex:
        fixpages = [ex[0] - 1, ex[0]] + fixpages
    seen, picks = set(), []
    for p in fixpages:
        if p not in seen:
            seen.add(p)
            picks.append(p)
    print('直した所の前後の絵のページ', picks[:24], '／0.707 の表のページ', ex[:3])
    cols, tw = (4, 330) if v == 'a4' else (6, 250)
    sheet(fin, picks[:24], cols, tw, 'sheet_fix_%s.png' % v)
    sheet(fin, [n for n, _ in big][:18], cols, tw, 'sheet_gap_%s.png' % v)
print('見本の絵', sorted(p.name for p in out.glob('sheet_*.png')))
