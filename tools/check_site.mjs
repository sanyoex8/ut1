// 独学帳の置き場の確かめ：開く → しまう部品（service worker）が入る → 開き直すと、しまった部品で動く → 電波なしでも開く
// 使い方: node tools/check_site.mjs <DevTools の口> <置き場の URL（/ で終わる）> <install|offline|live|close>
//   install … 開いて、部品が全部しまわれるまで見る（手元の試験の 1 段目）
//   offline … 配る側を止めた後に、しまった部品だけで開けるかを見る（手元の試験の 2 段目）
//   live    … 公開した置き場で install と同じことをして、電波なし（Chrome の offline）で開き直す
//   close   … Chrome を閉じる
const [port, base, phase] = process.argv.slice(2);
const dev = `http://127.0.0.1:${port}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('DevTools の口につながらない')); });
  let seq = 0;
  const pend = new Map(), errs = [];
  ws.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); if (d.error) p.rej(new Error(d.error.message)); else p.res(d.result); }
    else if (d.method === 'Runtime.exceptionThrown') errs.push(String(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).split('\n')[0]);
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, {res, rej}); ws.send(JSON.stringify({id, method, params})); });
  return {ws, send, errs};
}

if (phase === 'close') {
  const v = await (await fetch(`${dev}/json/version`)).json();
  const {ws, send} = await connect(v.webSocketDebuggerUrl);
  await send('Browser.close').catch(() => {});
  ws.close();
  process.exit(0);
}

const tgt = await (await fetch(`${dev}/json/new?about:blank`, {method: 'PUT'})).json();
const {ws, send, errs} = await connect(tgt.webSocketDebuggerUrl);
const ev = async (expr) => (await send('Runtime.evaluate', {expression: expr, returnByValue: true, awaitPromise: true})).result.value;
const out = [];
const ok = (name, cond, extra) => out.push(`${cond ? 'PASS' : 'FAIL'} ${name}${extra !== undefined ? ' :: ' + extra : ''}`);
async function waitFor(expr, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { if (await ev(expr)) return true; } catch (e) { /* 読み込みの途中 */ }
    await sleep(250);
  }
  return false;
}
const BOOT = "document.querySelectorAll('#toc button').length === 9 && !!document.querySelector('#scope svg') && document.title === 'UTレベル1 独学帳'";
const SWREADY = "Promise.race([navigator.serviceWorker.ready.then((r) => !!r.active && r.active.state === 'activated'), new Promise((r) => setTimeout(() => r(false), 1000))])";
const NEED = ['', 'index.html', 'data.js', 'src.js', 'fig.js', 'app.js', 'drill.js', 'mock.js', 'cards.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'].map((f) => new URL(f, base).href);

try {
  await send('Page.enable');
  await send('Runtime.enable');
  if (phase === 'install' || phase === 'live') {
    await send('Page.navigate', {url: base});
    ok('開いて組み上がる', await waitFor(BOOT, 30000));
    ok('しまう部品が動き出す', await waitFor(SWREADY, 30000));
    // 開き直す前のページに印を付けておき、印の無い（開き直した後の）ページで見る。印が無いと、開き直す前のページを見て先へ進んでしまう
    await ev('window.__ut1Old = 1');
    await send('Page.reload', {});
    ok('開き直すと、しまった部品で動く', await waitFor('!window.__ut1Old && ' + BOOT + ' && !!navigator.serviceWorker.controller', 30000));
    await waitFor("caches.has('ut1-fonts').then((h) => h && caches.open('ut1-fonts').then((c) => c.keys()).then((ks) => ks.some((k) => /fonts\\.gstatic\\.com/.test(k.url))))", 20000);
    await sleep(1000);
    const keys = await ev("caches.keys().then((ns) => Promise.all(ns.map((n) => caches.open(n).then((c) => c.keys()).then((ks) => [n, ks.map((k) => k.url)]))))");
    const main = keys.find((k) => /^ut1-\d/.test(k[0]));
    const have = main ? main[1] : [];
    const miss = NEED.filter((u) => !have.includes(u));
    ok('部品が全部しまってある', !!main && miss.length === 0, main ? `${main[0]}・${have.length} 個` + (miss.length ? '・足りない ' + miss.join(' ') : '') : keys.map((k) => k[0]).join(','));
    const font = keys.find((k) => k[0] === 'ut1-fonts');
    ok('字の形もしまってある', !!font && font[1].some((u) => /fonts\.gstatic\.com/.test(u)), font ? font[1].length + ' 個' : 'なし');
    ok('アイコンと設定', await ev("fetch('manifest.webmanifest').then((r) => r.json()).then((m) => m.display === 'standalone' && m.icons.length === 3)"));
  }
  if (phase === 'live') {
    await send('Network.enable');
    await send('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1});
    await send('Page.navigate', {url: base + '#cards'});
    ok('電波なしでも開く', await waitFor(BOOT + " && !document.querySelector('#v-cards').hidden", 30000));
    await send('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1});
  }
  if (phase === 'offline') {
    await send('Page.navigate', {url: base + '#cards'});
    ok('配る側を止めても開く', await waitFor(BOOT + " && !document.querySelector('#v-cards').hidden", 30000));
    ok('止めた後もカードが出る', await waitFor("!!document.querySelector('#kcard') && document.querySelector('#kcard').textContent.length > 20", 8000));
    await send('Page.navigate', {url: base + '#data'});
    ok('止めた後も記録を移す画面', await waitFor(BOOT + " && !document.querySelector('#v-data').hidden && /^UT1R1:/.test(document.querySelector('#xp-out').value)", 15000));
  }
  ok('ページの中のエラーなし', errs.length === 0, errs.slice(0, 3).join(' / ') || undefined);
} catch (e) {
  out.push('FAIL 確かめが途中で止まった :: ' + e.message);
} finally {
  console.log(out.join('\n'));
  ws.close();
  await fetch(`${dev}/json/close/${tgt.id}`).catch(() => {});
}
