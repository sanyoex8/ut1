// Chrome の DevTools の口につないで、組んだ頁を PDF にする（公開しない）
// 使い方: node print_pdf.mjs <port> <url> <out.pdf> <scale> [pages.json か -] [fix.json]
import fs from 'node:fs';

const [port, url, out, scale, pagesFile, fixFile] = process.argv.slice(2);
const base = `http://127.0.0.1:${port}`;
const tgt = await (await fetch(`${base}/json/new?about:blank`, {method: 'PUT'})).json();
const ws = new WebSocket(tgt.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('DevTools の口につながらない')); });
let seq = 0;
const pend = new Map();
ws.onmessage = (ev) => {
  const d = JSON.parse(ev.data);
  if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); if (d.error) p.rej(new Error(d.error.message)); else p.res(d.result); }
};
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, {res, rej}); ws.send(JSON.stringify({id, method, params})); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = async (expr) => (await send('Runtime.evaluate', {expression: expr, returnByValue: true, awaitPromise: true})).result.value;

try {
  await send('Page.enable');
  await send('Page.navigate', {url});
  const t0 = Date.now();
  while (!(await ev('window.__bookReady === true'))) {
    if (Date.now() - t0 > 120000) throw new Error('120秒たっても組み上がらない');
    await sleep(250);
  }
  if (fixFile && fixFile !== '-') console.log('改ページを入れた数', await ev(`window.__applyBreaks(${fs.readFileSync(fixFile, 'utf8')})`));
  if (pagesFile && pagesFile !== '-') console.log('目次の番号を入れた数', await ev(`window.__setPages(${fs.readFileSync(pagesFile, 'utf8')})`));
  console.log('頁の知らせ', await ev('JSON.stringify(window.__bookProblems || [])'));
  fs.writeFileSync(out + '.meta.json', await ev('JSON.stringify(window.__bookMeta || null)'));
  const foot = '<div style="width:100%;text-align:center;font-size:9px;color:#6b7c74;font-family:sans-serif;"><span class="pageNumber"></span> / <span class="totalPages"></span></div>';
  const r = await send('Page.printToPDF', {
    printBackground: true, preferCSSPageSize: true, scale: Number(scale),
    displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: foot,
    generateTaggedPDF: true, generateDocumentOutline: true
  });
  fs.writeFileSync(out, Buffer.from(r.data, 'base64'));
  console.log('書いた', out, fs.statSync(out).size, 'バイト');
} finally {
  ws.close();
  await fetch(`${base}/json/close/${tgt.id}`).catch(() => {});
}
