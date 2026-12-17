# 独学帳の試験：docs を手元で配り（http）、自己試験・スマホの幅・電波なし（しまった部品だけで開く）を流す
# 使い方: python -I -X utf8 tools/run_test.py <作業のフォルダ（git の外）> [幅 px＝400。iPhone の狭い物は 375]
import ctypes, functools, http.server, pathlib, re, shutil, socket, subprocess, sys, threading, time, urllib.request

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(__file__).resolve().parent.parent
work = pathlib.Path(sys.argv[1]).resolve()
W = int(sys.argv[2]) if len(sys.argv) > 2 else 400
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
work.mkdir(parents=True, exist_ok=True)


def prof_dir(name):
    """Chrome の作業の場所を作り直して返す。service worker がしまう物の道は深いので、
    作業のフォルダが深いと Windows の 260 字を超えて、しまえなくなる（Entry already exists）。短い形（8.3）で渡す"""
    p = work / name
    if p.exists():
        shutil.rmtree(p)
    p.mkdir(parents=True)
    b = ctypes.create_unicode_buffer(32768)
    return b.value if ctypes.windll.kernel32.GetShortPathNameW(str(p), b, 32768) else str(p)

# 試験用の写し（docs は汚さない）
site = work / 'site'
if site.exists():
    shutil.rmtree(site)
shutil.copytree(ROOT / 'docs', site)
shutil.copy(ROOT / 'tools' / 'selftest.js', site / 'selftest.js')
src = (site / 'index.html').read_text(encoding='utf-8')
assert src.count('</body>') == 1
(site / '_test.html').write_text(src.replace('</body>', '<script src="selftest.js"></script>\n</body>'), encoding='utf-8')
(site / '_preview.html').write_text(src, encoding='utf-8')


def frames_page(views, heights, check):
    fr = ''.join('<iframe src="_preview.html%s" width="%d" height="%d" style="border:1px solid #999;margin:0 16px 16px 0;vertical-align:top"></iframe>'
                 % (h, W, heights[i]) for i, h in enumerate(views))
    js = '''<script>
window.addEventListener('load', function () {
  setTimeout(function () {
    var f = document.querySelectorAll('iframe'), res = [];
    window.scrollTo(0, 0);
    if (!%s) return;
    var names = %s;
    for (var i = 0; i < f.length; i++) {
      try {
        var e = f[i].contentWindow.document.documentElement, w = e.scrollWidth, v = e.clientWidth;
        var cut = Array.prototype.filter.call(f[i].contentWindow.document.querySelectorAll('.scroll,.f,table'), function (t) { return t.offsetParent && t.scrollWidth > t.clientWidth + 1; });
        res.push((w <= v && !cut.length ? 'PASS ' : 'FAIL ') + '%dpxで横にはみ出さない ' + names[i] + ' :: ' + w + ' / ' + v + (cut.length ? '・枠の中ではみ出す表や式 ' + cut.length + '（' + cut.map(function (t) { return t.textContent.trim().slice(0, 14) + ' ' + t.scrollWidth + '/' + t.clientWidth; }).join('、') + '）' : ''));
      } catch (e) { res.push('FAIL 読めない ' + names[i] + ' :: ' + e.message); }
    }
    var pre = document.createElement('pre'); pre.textContent = '@@BEGIN\\n' + res.join('\\n') + '\\n@@END'; document.body.appendChild(pre);
  }, 1200);
});
</script>''' % ('true' if check else 'false', repr(views).replace("'", '"'), W)
    return '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#888">' + fr + js + '</body></html>'


(site / '_mobile_shot.html').write_text(frames_page(['#src', '#quiz', '#text/6'], [1700, 1700, 1700], False), encoding='utf-8')
views = ['#text/%d' % i for i in range(1, 10)] + ['#cards', '#quiz', '#guide', '#drill', '#mock', '#data', '#src']
(site / '_mobile_check.html').write_text(frames_page(views, [1400] * len(views), True), encoding='utf-8')


# 手元で配る（.js と .webmanifest の型を決めておく。Windows の登録に任せると text/plain になることがある）
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript',
                      '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.html': 'text/html; charset=utf-8'}

    def log_message(self, fmt, *a):
        s = fmt % a
        if ' 404 ' in s or s.startswith('code 404'):
            MISSING.append(s)


class Srv(http.server.ThreadingHTTPServer):
    def handle_error(self, request, client_address):
        # 試験の Chrome が途中で切った接続（無いファイルの知らせを返す途中など）は雑音なので出さない
        if isinstance(sys.exc_info()[1], (ConnectionAbortedError, ConnectionResetError, BrokenPipeError)):
            return
        super().handle_error(request, client_address)


MISSING = []
srv = Srv(('127.0.0.1', 0), functools.partial(H, directory=str(site)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/' % srv.server_address[1]


def free_port():
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    p = s.getsockname()[1]
    s.close()
    return p


def dump(page, prof_name, budget=20000, size='1280,1000'):
    prof = prof_dir(prof_name)
    cmd = [CHROME, '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
           '--user-data-dir=' + prof, '--window-size=' + size, '--virtual-time-budget=%d' % budget, '--dump-dom', BASE + page]
    r = subprocess.run(cmd, timeout=180, capture_output=True)
    dom = r.stdout.decode('utf-8', 'replace').replace('\r\n', '\n')
    m = re.search(r'@@BEGIN\n(.*?)\n@@END', dom, re.S)
    return m.group(1) if m else 'FAIL テストの出力が見つからない（rc=%d, dom %d 文字）' % (r.returncode, len(dom))


results = []
for title, page, prof, budget in [('自己テスト', '_test.html', 'prof_test', 30000), ('スマホの幅 %dpx' % W, '_mobile_check.html', 'prof_mob', 10000)]:
    print('--- ' + title + ' ---')
    res = dump(page, prof, budget)
    print(res)
    results.append(res)

# 写真（もとにした資料・問題集・本文の第6章）
png = work / ('mobile_%d.png' % W)
if png.exists():
    png.unlink()
prof = prof_dir('prof_shot')
subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
                '--user-data-dir=' + prof, '--window-size=%d,1720' % (W * 3 + 70), '--virtual-time-budget=8000',
                '--screenshot=' + str(png), BASE + '_mobile_shot.html'], timeout=180, capture_output=True)
print('写真', png, png.exists())

# 電波なし：しまう部品を入れてから、配る側を止めて開き直す（同じ Chrome・同じ作業の場所）
print('--- 電波なし（しまった部品だけで開く） ---')
port = free_port()
prof = prof_dir('prof_sw')
ch = subprocess.Popen([CHROME, '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
                       '--remote-debugging-port=%d' % port, '--user-data-dir=' + prof, 'about:blank'],
                      stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    for _ in range(100):
        try:
            urllib.request.urlopen('http://127.0.0.1:%d/json/version' % port, timeout=1)
            break
        except Exception:
            time.sleep(0.2)
    node = ['node', str(ROOT / 'tools' / 'check_site.mjs'), str(port), BASE]
    r1 = subprocess.run(node + ['install'], capture_output=True, timeout=300).stdout.decode('utf-8', 'replace').strip()
    print(r1)
    srv.shutdown()
    srv.server_close()
    try:
        urllib.request.urlopen(BASE, timeout=2)
        print('FAIL 配る側が止まっていない')
    except Exception:
        print('（配る側を止めた）')
    r2 = subprocess.run(node + ['offline'], capture_output=True, timeout=300).stdout.decode('utf-8', 'replace').strip()
    print(r2)
    results += [r1, r2]
finally:
    subprocess.run(['node', str(ROOT / 'tools' / 'check_site.mjs'), str(port), BASE, 'close'], capture_output=True, timeout=60)
    try:
        ch.wait(timeout=30)
    except subprocess.TimeoutExpired:
        ch.kill()

lines = '\n'.join(results).splitlines()
npass = sum(1 for x in lines if x.startswith('PASS'))
nfail = sum(1 for x in lines if x.startswith('FAIL'))
other = [x for x in lines if x and not x.startswith(('PASS', 'FAIL', 'エラーなし'))]
print('配る側の 404（無いファイルを取りに来た）:', sorted(set(MISSING)) or 'なし')
print('=== 合計 PASS %d / FAIL %d%s' % (npass, nfail, ('・ほかの行 %d（エラーの知らせ）' % len(other)) if other else ''))
