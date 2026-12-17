/* 問題の図。数字から描く：Aスコープの図形（選択肢にも使う）と、左右走査のグラフ */
window.UTF = (function () {
  'use strict';
  function n1(v) { return (Math.round(v * 10) / 10).toString(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }

  /* Aスコープ。o = {r: 測定範囲 mm, e: [[ビーム路程 mm, 高さ %, 幅 目盛（省くと 1.3）], …], t: 1＝垂直（送信パルスが0点） / 2＝斜角（送信パルスは0点より左）, n: [名前, …]}
     横は 50 目盛・縦は 100 %。エコーは、左の立ち上がりがビーム路程の所に来るように描く */
  function ascope(o, label) {
    var X0 = 25, W = 128, Y0 = 92, H = 80, d = W / 50, i, g = '', tick = '', t = '', p = '', nm = '';
    function X(div) { return n1(X0 + div * d); }
    function Y(pc) { return n1(Y0 - pc * H / 100); }
    for (i = 10; i < 50; i += 10) g += 'M' + X(i) + ' ' + Y(100) + 'V' + Y0;
    for (i = 20; i < 100; i += 20) g += 'M' + X0 + ' ' + Y(i) + 'H' + X(50);
    for (i = 1; i < 50; i++) tick += 'M' + X(i) + ' ' + Y0 + 'v' + (i % 5 ? 2.2 : 4);
    [0, 10, 20, 30, 40, 50].forEach(function (v) { t += '<text x="' + X(v) + '" y="' + (Y0 + 15) + '" text-anchor="middle">' + v + '</text>'; });
    [0, 50, 100].forEach(function (v) { t += '<text x="' + (X0 - 3) + '" y="' + n1(+Y(v) + 4) + '" text-anchor="end">' + v + '</text>'; });
    if (o.t === 1) p += 'M' + X(0) + ' ' + Y(0) + 'V' + Y(100) + 'L' + X(1.5) + ' ' + Y(0);
    if (o.t === 2) p += 'M' + X(0) + ' ' + Y(46) + 'L' + X(1.2) + ' ' + Y(0);
    o.e.forEach(function (e, k) {
      var x = e[0] / o.r * 50, w = e[2] || 1.3;
      if (x > 50) return;
      p += 'M' + X(x) + ' ' + Y(0) + 'L' + X(x + w * 0.22) + ' ' + Y(e[1]) + (w > 2 ? 'L' + X(x + w * 0.4) + ' ' + Y(e[1] * 0.72) + 'L' + X(x + w * 0.58) + ' ' + Y(e[1] * 0.86) : '') + 'L' + X(Math.min(50, x + w)) + ' ' + Y(0);
      if (o.n && o.n[k]) nm += '<text x="' + X(x + 0.4) + '" y="' + n1(+Y(e[1]) - 3) + '" text-anchor="middle">' + esc(o.n[k]) + '</text>';
    });
    return '<svg class="as" viewBox="0 0 164 111" role="img" aria-label="' + esc(label || 'Aスコープの図形') + '">' +
      '<rect class="bx" x="' + X0 + '" y="' + Y(100) + '" width="' + W + '" height="' + H + '"/>' +
      '<path class="gd" d="' + g + '"/><path class="tk" d="' + tick + 'M' + X0 + ' ' + Y0 + 'H' + X(50) + '"/>' +
      '<path class="ec" d="' + p + '"/>' + t + nm + '</svg>';
  }

  /* 左右走査のグラフ。o = {x: [左端, 右端], L: L線の高さ, p: [[位置 mm, 高さ %], …]} */
  function scan(o, label) {
    var A = o.x[0], B = o.x[1], k = 330 / (B - A), g = '', t = '', m;
    function X(mm) { return n1(50 + (mm - A) * k); }
    function Y(v) { return n1(180 - v * 1.6); }
    for (m = Math.ceil(A / 10) * 10; m < B; m += 10) if (m > A) g += 'M' + X(m) + ' 20V180';
    for (m = 10; m < 100; m += 10) g += 'M50 ' + Y(m) + 'H380';
    for (m = Math.ceil(A / 10) * 10; m <= B; m += 10) t += '<text x="' + X(m) + '" y="196" text-anchor="middle">' + m + '</text>';
    [0, 20, 40, 60, 80, 100].forEach(function (v) { t += '<text x="44" y="' + n1(+Y(v) + 4) + '" text-anchor="end">' + v + '</text>'; });
    var tick = '';
    for (m = A + 1; m < B; m++) tick += 'M' + X(m) + ' 180v-' + (m % 5 ? 5 : 8);
    return '<svg class="dg" viewBox="0 0 400 228" role="img" aria-label="' + esc(label || '左右走査の結果のグラフ') + '">' +
      '<text x="50" y="13" class="mut">エコー高さ（%）</text><rect class="bx" x="50" y="20" width="330" height="160"/>' +
      '<path d="' + g + '" stroke="var(--line)" stroke-width="1"/><path d="' + tick + '" stroke="var(--mut)" stroke-width="1"/>' +
      '<path class="fl" d="M50 ' + Y(o.L) + 'H380" stroke-dasharray="6 4" stroke-width="1.6"/>' +
      '<path class="pr" d="M' + o.p.map(function (q) { return X(q[0]) + ' ' + Y(q[1]); }).join('L') + '"/>' +
      '<text x="384" y="' + n1(+Y(o.L) + 4) + '" class="red">L</text><g class="mut">' + t + '</g>' +
      '<text x="380" y="222" text-anchor="end" class="mut">探触子の位置（mm）・目盛は1 mmごと</text></svg>';
  }

  /* 問題の文の下に置く図（無ければ空） */
  function stem(q, FIG) {
    if (q.fig && FIG && FIG[q.fig]) return '<figure>' + FIG[q.fig]() + '</figure>';
    if (q.sc) return '<figure class="' + (q.sc.x ? '' : 'one') + '">' + (q.sc.x ? scan(q.sc) : ascope(q.sc)) + '</figure>';
    return '';
  }
  /* 選択肢の k 番の中身。図を選ぶ問題（q.cf）は図、ほかは文 */
  function choice(q, k, fmt) {
    if (q.cf) return '<span class="cf">' + ascope(q.cf[k], String(q.c[k]).replace(/[_^]\{([^}]*)\}/g, '$1')) + '</span>';
    return '<span>' + fmt(q.c[k]) + '</span>';
  }
  return {ascope: ascope, scan: scan, stem: stem, choice: choice};
})();
