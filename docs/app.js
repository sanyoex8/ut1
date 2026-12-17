/* UTレベル1 独学帳：テキスト・問題集・到達度の画面・間をあけた復習・記録の保存 */
(function () {
  'use strict';
  var Q = window.UTQ || [], UTR = window.UTR, UTF = window.UTF;
  var CH = {1: '序論', 2: '超音波の性質', 3: '音場ときずのエコー・dB', 4: '探傷装置と探触子', 5: '試験片と探傷の準備', 6: '垂直探傷', 7: '斜角探傷', 8: '記録と資格'};
  var KEY = 'ut1-study-v1';
  var S = (function () {
    try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); return (s && typeof s === 'object') ? s : {}; } catch (e) { return {}; }
  })();
  S.h = S.h || {}; S.d = S.d || {}; S.m = S.m || []; S.k = S.k || {}; S.kn = S.kn || null;
  function store() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 保存できない環境でも動かす */ } }
  function save() { store(); }

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function fmt(t) { return esc(t).replace(/_\{([^}]*)\}/g, '<sub>$1</sub>').replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>'); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function order() { return shuffle([0, 1, 2, 3]); }

  /* 間をあけた復習：正解するたびに 1日 → 3日 → 1週 → 2週 → 1か月 あけて、もう一度出す */
  var INT = [0, 1, 3, 7, 14, 30];
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function today() { return ymd(new Date()); }
  function addDays(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return ymd(d); }
  function md(s) { var p = String(s).split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); return (+p[1]) + '/' + (+p[2]) + '（' + '日月火水木金土'.charAt(d.getDay()) + '）'; }
  function after(n) { return n <= 0 ? '今日' : n === 1 ? '明日' : n === 7 ? '1週間後' : n === 14 ? '2週間後' : n === 30 ? '1か月後' : n + '日後'; }
  function qDue(h) { return !!h && (!h.due || h.due <= today()); }
  function dueQs() { return Q.filter(function (q) { return qDue(S.h[q.id]); }); }
  function nextDue(map) {
    var t = today(), best = null, n = 0;
    Object.keys(map || {}).forEach(function (k) {
      var d = map[k] && map[k].due; if (!d || d <= t) return;
      if (!best || d < best) { best = d; n = 1; } else if (d === best) n++;
    });
    return best ? {d: best, n: n} : null;
  }
  function record(id, ok) {
    var h = S.h[id] || {n: 0, c: 0, l: 0}, b = typeof h.b === 'number' ? h.b : 0;
    h.n++; if (ok) h.c++; h.l = ok ? 1 : 0; h.t = Date.now();
    h.b = ok ? Math.min(b + 1, 5) : 0;
    h.due = addDays(ok ? INT[h.b] : 1);
    S.h[id] = h;
    return h;
  }
  function chStat(c) {
    var qs = Q.filter(function (q) { return q.ch === c; }), done = 0, ok = 0;
    qs.forEach(function (q) { var h = S.h[q.id]; if (h) { done++; if (h.l === 1) ok++; } });
    return {n: qs.length, done: done, ok: ok, p: qs.length ? ok / qs.length : 0};
  }

  /* 問題の図 */
  var FIG = {
    /* 斜角探触子の断面。振動子は斜めの面、吸音材は超音波の進む前の側（左）。向きは、くさびの中の道を計算して決めた */
    probe: function () {
      return '<svg class="dg" viewBox="0 0 400 180" role="img" aria-label="斜角探触子の断面の図">' +
        '<path class="st" d="M60 150H340V174H60z" opacity=".6"/>' +
        '<path class="ln" d="M60 150H340"/>' +
        '<text x="66" y="168">試験体</text>' +
        '<path class="bx" style="stroke:var(--mut)" d="M268 150L268 122.5 195.5 65 130.5 150z"/>' +
        '<path class="st" d="M195.5 65L195.5 32.5 113 32.5 113 150 130.5 150z"/>' +
        '<path d="M252 102.4L218.7 76" stroke="var(--pri)" stroke-width="11"/>' +
        '<path class="ln" d="M302 60L235.3 89.2M302 128H222M98 60H150" stroke-width="1.2"/>' +
        '<text x="308" y="65">［1］</text>' +
        '<text x="308" y="133">［2］</text>' +
        '<text x="60" y="65">［3］</text>' +
        '</svg>';
    },
    scan1: function () {
      function X(mm) { return (50 + (mm - 110) * 4.125).toFixed(1); }
      function Y(p) { return (180 - p * 1.6).toFixed(1); }
      var pts = [[118, 0], [122.5, 5], [127, 15], [132, 30], [137.5, 60], [142, 72], [147, 78], [152, 76], [157, 70], [162.5, 60], [167, 30], [172, 15], [177.5, 5], [182, 0]];
      var g = '', lab = '', yl = '', m;
      for (m = 115; m < 190; m += 5) g += 'M' + X(m) + ' 20V180';
      for (m = 10; m < 100; m += 10) g += 'M50 ' + Y(m) + 'H380';
      for (m = 110; m <= 190; m += 10) lab += '<text x="' + X(m) + '" y="196">' + m + '</text>';
      [0, 20, 40, 60, 80, 100].forEach(function (p) { yl += '<text x="44" y="' + (180 - p * 1.6 + 4).toFixed(1) + '">' + p + '</text>'; });
      return '<svg class="dg" viewBox="0 0 400 228" role="img" aria-label="左右走査の結果のグラフ">' +
        '<text x="50" y="13" class="mut">エコー高さ（%）</text>' +
        '<rect class="bx" x="50" y="20" width="330" height="160"/>' +
        '<path d="' + g + '" stroke="var(--line)" stroke-width="1"/>' +
        '<path d="M50 177H380" stroke="var(--mut)" stroke-width="6" stroke-dasharray="1 3.125"/>' +
        '<path class="fl" d="M50 ' + Y(30) + 'H380" stroke-dasharray="6 4" stroke-width="1.6"/>' +
        '<path class="ln" d="M50 ' + Y(60) + 'H380" stroke-dasharray="6 4" stroke-width="1"/>' +
        '<path class="pr" d="M' + pts.map(function (p) { return X(p[0]) + ' ' + Y(p[1]); }).join('L') + '"/>' +
        '<text x="384" y="' + (180 - 30 * 1.6 + 4) + '" class="red">L</text><text x="384" y="' + (180 - 60 * 1.6 + 4) + '" class="mut">M</text>' +
        '<g class="mut" text-anchor="end">' + yl + '</g>' +
        '<g class="mut" text-anchor="middle">' + lab + '</g>' +
        '<text x="380" y="222" text-anchor="end" class="mut">探触子の位置（mm）・目盛は1 mmごと</text></svg>';
    },
    scan2: function () {
      function X(w) { return (50 + w * 2.64).toFixed(1); }
      function Y(p) { return (140 - p * 1.2).toFixed(1); }
      function U(mm) { return (50 + (mm - 30) * 5.5).toFixed(1); }
      function V(p) { return (334 - p * 1.3).toFixed(1); }
      var H = [[0, 100], [25, 100], [50, 80], [75, 64], [100, 51], [125, 41]];
      var pts = [[33, 0], [37, 10], [41, 20], [44, 30], [47, 40], [50, 53], [53, 64], [57, 70], [61, 64], [64, 53], [67, 40], [70, 30], [73, 20], [77, 10], [81, 0]];
      var a = '', b = '', t = '', m;
      function line(k) { return 'M' + H.map(function (p) { return X(p[0]) + ' ' + Y(p[1] * k); }).join('L'); }
      for (m = 10; m < 100; m += 10) { a += 'M50 ' + Y(m) + 'H380'; b += 'M50 ' + V(m) + 'H380'; }
      for (m = 25; m < 125; m += 25) a += 'M' + X(m) + ' 20V140';
      for (m = 35; m < 90; m += 5) b += 'M' + U(m) + ' 204V334';
      [0, 20, 40, 60, 80, 100].forEach(function (p) { t += '<text x="44" y="' + (+Y(p) + 4) + '">' + p + '</text><text x="44" y="' + (+V(p) + 4) + '">' + p + '</text>'; });
      return '<svg class="dg" viewBox="0 0 400 376" role="img" aria-label="エコー高さ区分線の図と、左右走査の結果のグラフ">' +
        '<text x="50" y="13">エコー高さ区分線（%）</text>' +
        '<rect class="bx" x="50" y="20" width="330" height="120"/><path d="' + a + '" stroke="var(--line)" stroke-width="1"/>' +
        '<path class="pr" d="' + line(1) + '"/><path class="pr" d="' + line(0.5) + '" stroke-dasharray="7 4"/><path class="pr" d="' + line(0.25) + '" stroke-dasharray="2 4"/>' +
        '<text x="384" y="' + (+Y(41) + 4) + '">H</text><text x="384" y="' + (+Y(20.5) + 3) + '">M</text><text x="384" y="' + (+Y(10.25) + 7) + '">L</text>' +
        '<g class="mut" text-anchor="middle">' + [0, 25, 50, 75, 100, 125].map(function (w) { return '<text x="' + X(w) + '" y="156">' + w + '</text>'; }).join('') + '</g>' +
        '<text x="380" y="174" text-anchor="end" class="mut">ビーム路程（mm）</text>' +
        '<text x="50" y="197">左右走査の結果：エコー高さ（%）</text>' +
        '<rect class="bx" x="50" y="204" width="330" height="130"/><path d="' + b + '" stroke="var(--line)" stroke-width="1"/>' +
        '<path d="M50 331H380" stroke="var(--mut)" stroke-width="6" stroke-dasharray="1 4.5"/>' +
        '<path class="pr" d="M' + pts.map(function (p) { return U(p[0]) + ' ' + V(p[1]); }).join('L') + '"/>' +
        '<g class="mut" text-anchor="end">' + t + '</g>' +
        '<g class="mut" text-anchor="middle">' + [30, 40, 50, 60, 70, 80, 90].map(function (x) { return '<text x="' + U(x) + '" y="350">' + x + '</text>'; }).join('') + '</g>' +
        '<text x="380" y="370" text-anchor="end" class="mut">探触子の位置（mm）・目盛は1 mmごと</text></svg>';
    }
  };

  /* 上の画面：章ごとの到達度をエコーで描く */
  function drawScope() {
    var el = $('#scope'); if (!el) return;
    var W = Math.max(280, el.clientWidth), H = el.clientHeight || 220;
    var L = 12, R = W - 12, T = 24, B = H - 30, PH = B - T, LA = 56;
    var tx = L + 12, ex0 = L + 44, ex1 = R - LA, n = 8, step = (ex1 - ex0) / n;
    var seed = 11;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var pts = [[L, B]], x = L;
    function grass(to) { while (x + 5 < to) { x += 5; pts.push([x, B - rnd() * 3.5]); } }
    function pulse(cx, h) { pts.push([cx - 5, B], [cx - 2, B - h * 0.55], [cx, B - h], [cx + 2, B - h * 0.4], [cx + 4, B - h * 0.1], [cx + 6, B]); x = cx + 6; }
    grass(tx - 5); pulse(tx, PH + 8);
    var grid = '', i, labels = '', hits = '', gy = B - 0.7 * PH;
    for (i = 1; i < 10; i++) grid += 'M' + (L + (R - L) * i / 10).toFixed(1) + ' ' + T + 'V' + B;
    for (i = 1; i < 5; i++) grid += 'M' + L + ' ' + (T + PH * i / 5).toFixed(1) + 'H' + R;
    for (var c = 1; c <= n; c++) {
      var st = chStat(c), cx = ex0 + step * (c - 0.5), h = Math.max(3, st.p * PH), pass = st.p >= 0.7;
      grass(cx - 5); pulse(cx, h);
      labels += '<text x="' + cx.toFixed(1) + '" y="' + (B + 18) + '" fill="#8fb59f" font-size="12" text-anchor="middle">' + c + '</text>';
      labels += '<text x="' + cx.toFixed(1) + '" y="' + (B - h - 7).toFixed(1) + '" fill="' + (pass ? '#c8f43c' : '#a9c4b5') + '" font-size="11" font-weight="700" text-anchor="middle">' + (st.done ? Math.round(st.p * 100) + '%' : '－') + '</text>';
      hits += '<rect data-ch="' + c + '" x="' + (cx - step / 2).toFixed(1) + '" y="' + T + '" width="' + step.toFixed(1) + '" height="' + (PH + 28) + '" fill="transparent" style="cursor:pointer"><title>第' + c + '章 ' + CH[c] + '：' + st.ok + ' / ' + st.n + ' 問（最後の答えが正解）</title></rect>';
    }
    grass(R); pts.push([R, B]);
    var d = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">' +
      '<path d="' + grid + '" stroke="#1a3326" stroke-width="1" fill="none"/>' +
      '<path d="M' + L + ' ' + B + 'H' + R + '" stroke="#2c5240" stroke-width="1"/>' +
      '<path d="M' + (ex0 - 14) + ' ' + gy.toFixed(1) + 'H' + R + '" stroke="#ffc34d" stroke-width="2.5"/>' +
      '<path d="M' + (ex0 - 14) + ' ' + (gy - 5).toFixed(1) + 'v10M' + R + ' ' + (gy - 5).toFixed(1) + 'v10" stroke="#ffc34d" stroke-width="2"/>' +
      '<text x="' + (R - 4) + '" y="' + (gy - 8).toFixed(1) + '" fill="#ffc34d" font-size="11" text-anchor="end">ゲート</text>' +
      '<text x="' + (R - 4) + '" y="' + (gy + 17).toFixed(1) + '" fill="#ffc34d" font-size="13" font-weight="700" text-anchor="end">70 %</text>' +
      '<path d="' + d + '" stroke="#c8f43c" stroke-width="1.6" fill="none" stroke-linejoin="round"/>' +
      '<text x="' + tx + '" y="' + (B + 18) + '" fill="#8fb59f" font-size="12" text-anchor="middle">T</text>' +
      labels + hits + '</svg>';
  }

  function drawDays() {
    var el = $('#days'); if (!el) return;
    var now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    function left(y, m, d) { return Math.round((new Date(y, m - 1, d) - t0) / 86400000); }
    function item(v, t, warn) { return '<div class="day"><b' + (warn ? ' class="w"' : '') + '>' + v + '</b><span>' + t + '</span></div>'; }
    var a = left(2027, 1, 21), b = left(2027, 3, 21);
    var done = Q.filter(function (q) { return S.h[q.id]; }).length;
    var dq = dueQs().length, kc = UT.cardsToday ? UT.cardsToday() : 0;
    el.innerHTML = (a > 0 ? item(a + '日', '申請（1月下旬〜）まで', a <= 30) : item('申請', '申請の時期（締切を確かめる）', true)) +
      (b > 0 ? item(b + '日', '一次試験（3月下旬）まで', b <= 30) : '') +
      item(String(dq + kc), '今日の復習（問題' + dq + '・カード' + kc + '）', false) +
      item(done + '／' + Q.length, '解いた問題', false);
  }

  /* 画面の切り替え */
  var VIEWS = ['text', 'quiz', 'cards', 'drill', 'mock', 'guide', 'data', 'src'], cur = null, booted = false;
  function toTop() {
    var hd = $('header'); if (!hd) return;
    var y = hd.getBoundingClientRect().bottom + window.pageYOffset;
    if (window.pageYOffset > y) window.scrollTo(0, y);
  }
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; toTop(); }
  function route() {
    var h = (location.hash || '').replace(/^#/, ''), parts = h.split('/'), v = parts[0];
    if (VIEWS.indexOf(v) < 0) v = 'text';
    var changed = v !== cur; cur = v;
    VIEWS.forEach(function (nm) { var el = $('#v-' + nm); if (el) el.hidden = nm !== v; });
    $$('#tabs a').forEach(function (a) { if (a.getAttribute('href') === '#' + v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (v === 'text') { var c = parseInt(parts[1], 10); showChap(c >= 1 && c <= 9 ? c : (S.ch || 1)); }
    if (changed && UT.onView[v]) UT.onView[v]();
    if (changed && booted) toTop();
  }
  function showChap(n) {
    if (S.ch !== n) { S.ch = n; store(); }
    $$('.chap').forEach(function (a) { a.hidden = a.id !== 'ch' + n; });
    $$('#toc button').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-ch') === n); });
  }
  function buildToc() {
    var ol = $('#toc'); if (!ol) return;
    ol.innerHTML = $$('.chap').map(function (a) {
      var n = +a.id.slice(2);
      return '<li><button type="button" data-ch="' + n + '"><span class="n">' + n + '</span><span>' + esc(a.getAttribute('data-title')) + '</span><span class="pc" data-pc="' + n + '"></span></button></li>';
    }).join('');
    ol.addEventListener('click', function (e) { var b = e.target.closest('button[data-ch]'); if (b) go('#text/' + b.getAttribute('data-ch')); });
  }
  function updToc() {
    $$('#toc [data-pc]').forEach(function (s) { var st = chStat(+s.getAttribute('data-pc')); s.textContent = st.done ? Math.round(st.p * 100) + '%' : ''; });
  }
  function updAll() { drawScope(); drawDays(); updToc(); if (!qz) quizIntro(); }

  /* 問題集 */
  var qz = null;
  function pick(f) {
    var l = Q.filter(function (q) { return (!f.ch || q.ch === +f.ch) && (!f.p || q.p === f.p); });
    if (f.m === 'new') l = l.filter(function (q) { return !S.h[q.id]; });
    if (f.m === 'ng') l = l.filter(function (q) { var h = S.h[q.id]; return h && h.l === 0; });
    if (f.m === 'due') l = l.filter(function (q) { return qDue(S.h[q.id]); });
    return f.m === 'all' ? l : shuffle(l);
  }
  function dueMsg() {
    var nd = nextDue(S.h);
    return '今日の復習はありません。' + (nd ? '次は ' + md(nd.d) + 'に ' + nd.n + '問出ます。' : '問題を解くと、間をあけてここに出てきます。');
  }
  function startQuiz(f) {
    f = {ch: f.ch || '', p: f.p || '', m: f.m || 'all'};
    $('#qf-ch').value = f.ch; $('#qf-p').value = f.p; $('#qf-m').value = f.m;
    var l = pick(f);
    if (!l.length) {
      qz = null;
      $('#quiz').innerHTML = '<div class="card"><p>' + (f.m === 'ng' ? 'この条件で、前回まちがえた問題はありません。' : f.m === 'new' ? 'この条件の問題は、すべて一度は解いています。' : f.m === 'due' ? dueMsg() : 'この条件に合う問題はありません。') + '</p></div>';
      return;
    }
    qz = {list: l, i: 0, ok: 0, wrong: [], f: f};
    renderQ();
  }
  function renderQ() {
    var q = qz.list[qz.i]; qz.ord = order(); qz.answered = false;
    var h = '<div class="card"><div class="qh"><span>' + (q.p === 'G' ? '一般' : '専門') + '・第' + q.ch + '章・' + q.id + '</span><span class="stat">' + (qz.i + 1) + ' / ' + qz.list.length + '　正解 ' + qz.ok + '</span></div>';
    h += '<div class="qt">' + fmt(q.q) + '</div>';
    h += UTF.stem(q, FIG);
    h += '<div class="chs' + (q.cf ? ' fig4' : '') + '">' + qz.ord.map(function (k, j) { return '<button type="button" class="ch" data-k="' + k + '"><span class="k">' + (j + 1) + '</span>' + UTF.choice(q, k, fmt) + '</button>'; }).join('') + '</div><div id="qex"></div></div>';
    $('#quiz').innerHTML = h;
    var card = $('#quiz .card');
    if (card && card.offsetParent && card.getBoundingClientRect().top < 60) window.scrollTo(0, card.getBoundingClientRect().top + window.pageYOffset - 70);
  }
  function answer(k) {
    if (!qz || qz.answered || qz.fin) return;
    qz.answered = true;
    var q = qz.list[qz.i], ok = k === q.a;
    var h = record(q.id, ok); save();
    if (ok) qz.ok++; else qz.wrong.push(q);
    $$('#quiz .ch').forEach(function (b) {
      var bk = +b.getAttribute('data-k');
      if (bk === q.a) b.classList.add('ok'); else if (bk === k) b.classList.add('ng');
      b.disabled = true;
    });
    var last = qz.i >= qz.list.length - 1;
    var nx = ok ? '次にこの問題が「今日の復習」に出るのは ' + after(INT[h.b]) + '（' + md(h.due) + '）。' : '明日の「今日の復習」にもう一度出ます。';
    $('#qex').innerHTML = '<div class="ex" role="status"><b class="' + (ok ? '' : 'ng') + '">' + (ok ? '正解' : '不正解（正解は ' + (qz.ord.indexOf(q.a) + 1) + '）') + '</b>　' + fmt(q.e) + UTR.html(q) + '<p class="note nx">' + nx + '</p></div>' +
      '<div class="nav2"><button class="btn" type="button" data-act="next">' + (last ? '結果を見る' : '次の問題') + '</button>' +
      '<button class="btn g" type="button" data-act="text" data-ch="' + q.ch + '">テキストの第' + q.ch + '章を読む</button></div>';
    var nb = $('#qex [data-act=next]'); if (nb) nb.focus({preventScroll: true});
    drawScope(); drawDays(); updToc();
  }
  function next() { if (qz.i >= qz.list.length - 1) finish(); else { qz.i++; renderQ(); } }
  function finish() {
    qz.fin = true;
    var n = qz.list.length, p = Math.round(qz.ok / n * 100), cls = qz.ok / n >= 0.7 ? 'pass' : 'fail';
    var h = '<div class="card"><h3 style="margin-top:0">結果</h3><div class="res"><div><span class="note">正解</span><b class="' + cls + '">' + qz.ok + ' / ' + n + '</b></div><div><span class="note">正答率</span><b class="' + cls + '">' + p + ' %</b></div></div>';
    if (qz.wrong.length) {
      h += '<p>まちがえた問題：' + qz.wrong.map(function (q) { return q.id; }).join('、') + '</p><div class="nav2"><button class="btn" type="button" data-act="retry">まちがえた問題だけ解き直す</button><button class="btn g" type="button" data-act="again">同じ条件でもう一度</button></div>';
    } else {
      h += '<p>全問正解です。</p><div class="nav2"><button class="btn g" type="button" data-act="again">同じ条件でもう一度</button></div>';
    }
    $('#quiz').innerHTML = h + '</div>';
    toTop();
  }
  function quizIntro() {
    var box = $('#quiz'); if (!box) return;
    var dq = dueQs().length, nd = nextDue(S.h);
    var top = '<div class="card due"><p><b>今日の復習 ' + dq + '問</b>　' +
      (dq ? '前に解いた問題のうち、間をあけて今日もう一度解く問題です。' : nd ? '次は ' + md(nd.d) + 'に ' + nd.n + '問。' : 'まだありません。問題を解くと、ここに出てきます。') + '</p>' +
      (dq ? '<div class="nav2"><button class="btn" type="button" data-act="due">今日の復習を始める</button></div>' : '') + '</div>';
    var rows = [1, 2, 3, 4, 5, 6, 7, 8].map(function (c) {
      var s = chStat(c);
      return '<tr><td>第' + c + '章 ' + esc(CH[c]) + '</td><td class="r">' + s.n + '</td><td class="r">' + s.done + '</td><td class="r">' + (s.done ? Math.round(s.p * 100) + ' %' : '－') + '</td></tr>';
    }).join('');
    box.innerHTML = top + '<div class="scroll" style="max-width:760px"><table><tr><th>章</th><th class="r">問題</th><th class="r">解いた</th><th class="r">到達度</th></tr>' + rows + '</table></div>' +
      '<p class="note">到達度＝その章の問題のうち、最後に解いたときに正解だった割合。どの章も70 %を超えるまで、「まだ解いていない問題」と「前回まちがえた問題」で回してください。正解した問題も 1日→3日→1週→2週→1か月 と間をあけて「今日の復習」に出てきます。忘れかけた頃にもう一度解くと、長く覚えていられます。</p>';
  }
  function quizSetup() {
    var sel = $('#qf-ch'); if (!sel) return;
    sel.innerHTML = '<option value="">全部の章</option>' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (c) { return '<option value="' + c + '">第' + c + '章 ' + esc(CH[c]) + '</option>'; }).join('');
    $('#qf-go').addEventListener('click', function () { startQuiz({ch: sel.value, p: $('#qf-p').value, m: $('#qf-m').value}); });
    $('#quiz').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.classList.contains('ch')) { answer(+b.getAttribute('data-k')); return; }
      var a = b.getAttribute('data-act');
      if (a === 'next') next();
      else if (a === 'retry') { qz = {list: shuffle(qz.wrong), i: 0, ok: 0, wrong: [], f: qz.f}; renderQ(); }
      else if (a === 'again') startQuiz(qz.f);
      else if (a === 'due') startQuiz({ch: '', p: '', m: 'due'});
      else if (a === 'text') go('#text/' + b.getAttribute('data-ch'));
    });
    document.addEventListener('keydown', function (e) {
      if (cur !== 'quiz' || !qz || qz.fin || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target; if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
      if (/^[1-4]$/.test(e.key) && !qz.answered) { answer(qz.ord[+e.key - 1]); e.preventDefault(); }
      else if ((e.key === 'Enter' || e.key === 'ArrowRight') && qz.answered) { next(); e.preventDefault(); }
    });
    quizIntro();
  }

  /* 記録を移す：この端末の記録を文字にして、ほかの端末（PC とスマホ）で取り込む。
     取り込みは足し合わせ（同じ問題・カードは、あとから解いた方を残す）なので、消える記録はない */
  function newer(a, b) {
    if (!a) return b; if (!b) return a;
    var ta = +a.t || 0, tb = +b.t || 0;
    if (ta !== tb) return ta > tb ? a : b;
    return (+a.n || 0) >= (+b.n || 0) ? a : b;
  }
  function mergeMap(a, b) {
    var o = {}, k, has = Object.prototype.hasOwnProperty;
    a = (a && typeof a === 'object') ? a : {}; b = (b && typeof b === 'object') ? b : {};
    for (k in a) if (has.call(a, k)) o[k] = a[k];
    for (k in b) if (has.call(b, k)) o[k] = newer(o[k], b[k]);
    return o;
  }
  function mergeKn(a, b) {
    if (!a || !a.d) return (b && b.d) ? b : null;
    if (!b || !b.d) return a;
    if (a.d !== b.d) return a.d > b.d ? a : b;
    return {d: a.d, n: Math.max(+a.n || 0, +b.n || 0)};
  }
  function merged(R) {
    R = (R && typeof R === 'object') ? R : {};
    var seen = {}, m = [];
    (Array.isArray(S.m) ? S.m : []).concat(Array.isArray(R.m) ? R.m : []).forEach(function (x) { if (x && x.t && !seen[x.t]) { seen[x.t] = 1; m.push(x); } });
    m.sort(function (x, y) { return x.t - y.t; });
    return {v: 1, h: mergeMap(S.h, R.h), k: mergeMap(S.k, R.k), d: mergeMap(S.d, R.d), m: m.slice(-30), kn: mergeKn(S.kn, R.kn)};
  }
  function body() { return {v: 1, h: S.h, k: S.k, d: S.d, m: S.m, kn: S.kn || null}; }
  function norm(R) { return {v: 1, h: R.h || {}, k: R.k || {}, d: R.d || {}, m: Array.isArray(R.m) ? R.m : [], kn: R.kn || null}; }
  function canon(o) {
    if (Array.isArray(o)) return '[' + o.map(canon).join(',') + ']';
    if (o && typeof o === 'object') return '{' + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(o[k]); }).join(',') + '}';
    return JSON.stringify(o === undefined ? null : o);
  }
  function refresh() { updAll(); if (UT.onSync) UT.onSync(); }
  var XP = 'UT1R1';
  function b64e(s) { var b = new TextEncoder().encode(s), x = ''; for (var i = 0; i < b.length; i++) x += String.fromCharCode(b[i]); return btoa(x); }
  function b64d(s) { var x = atob(s), b = new Uint8Array(x.length); for (var i = 0; i < x.length; i++) b[i] = x.charCodeAt(i); return new TextDecoder('utf-8', {fatal: true}).decode(b); }
  function sum(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function encode(o) { var j = JSON.stringify(o); return XP + ':' + sum(j) + ':' + b64e(j); }
  function exportCode() { return encode(body()); }
  var BAD = '記録の文字が途中で切れているか、変わっています。① で写した文字を、もう一度全部貼ってください。';
  function parseCode(t) {
    var raw = String(t || ''), m = /^UT1R1:([0-9a-z]+):([A-Za-z0-9+\/]+={0,2})$/.exec(raw.replace(/\s+/g, ''));
    if (!m) return {err: raw.trim() ? '記録の文字の形ではありません。① の「記録の文字を写す」で写した文字を、そのまま全部貼ってください。' : '記録の文字を貼ってから押してください。'};
    var j, R;
    try { j = b64d(m[2]); } catch (e) { return {err: BAD}; }
    if (sum(j) !== m[1]) return {err: BAD};
    try { R = JSON.parse(j); } catch (e) { return {err: BAD}; }
    if (!R || typeof R !== 'object' || R.v !== 1) return {err: 'この版では読めない記録です。'};
    return {rec: norm(R)};
  }
  function counts(o) { return {h: Object.keys(o.h || {}).length, k: Object.keys(o.k || {}).length, d: Object.keys(o.d || {}).length, m: (o.m || []).length}; }
  function cntText(c) { return '問題 ' + c.h + ' 問・カード ' + c.k + ' 枚・ドリル ' + c.d + ' 種・模擬試験 ' + c.m + ' 回'; }
  function importRec(R) {
    var before = canon(body()), m = merged(R);
    S.h = m.h; S.k = m.k; S.d = m.d; S.m = m.m; S.kn = m.kn; store();
    var changed = canon(body()) !== before;
    if (changed) refresh();
    return changed;
  }
  function xferView() {
    var n = $('#xp-n'), o = $('#xp-out');
    if (n) n.textContent = 'この端末の記録：' + cntText(counts(body()));
    if (o) o.value = exportCode();
  }
  function xferInit() {
    var cp = $('#xp-copy'), fl = $('#xp-file'), gi = $('#im-go'), fi = $('#im-file');
    function st(sel, t, bad) { var e = $(sel); if (e) { e.textContent = t; e.classList.toggle('ng', !!bad); } }
    if (cp) cp.addEventListener('click', function () {
      var t = exportCode(), o = $('#xp-out'), fin = false;
      if (o) o.value = t;
      var done = '写しました。もう片方の端末の ② に貼ってください。', hand = '上の枠の文字を全部選んで写してください。';
      function say(m, bad) { if (!fin) { fin = true; st('#xp-st', m, bad); } }
      function byHand() {
        if (fin) return;
        var ok = false;
        try { if (o) { o.focus(); o.select(); o.setSelectionRange(0, t.length); ok = document.execCommand('copy'); } } catch (e) { ok = false; }
        say(ok ? done : hand, !ok);
      }
      /* 写す処理の返事が来ない端末もあるので、1.5 秒で手で選ぶ形に切り替える */
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () { say(done); }, byHand);
        setTimeout(byHand, 1500);
      } else byHand();
    });
    if (fl) fl.addEventListener('click', function () {
      var nm = 'ut1-kiroku-' + today() + '.txt', u = URL.createObjectURL(new Blob([exportCode() + '\n'], {type: 'text/plain'})), a = document.createElement('a');
      a.href = u; a.download = nm; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      st('#xp-st', 'ファイル「' + nm + '」を保存しました。もう片方の端末の ② で選んでください。');
    });
    function take(t) {
      var r = parseCode(t);
      if (r.err) { st('#im-st', r.err, true); return; }
      var changed = importRec(r.rec);
      st('#im-st', (changed ? '取り込みました。' : 'この端末の記録と同じでした（変わった所はありません）。') + 'この端末の記録：' + cntText(counts(body())));
      xferView();
    }
    if (gi) gi.addEventListener('click', function () { var i = $('#im-in'); take(i ? i.value : ''); });
    if (fi) fi.addEventListener('change', function () {
      var f = fi.files && fi.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { take(String(rd.result || '')); fi.value = ''; };
      rd.onerror = function () { st('#im-st', 'ファイルを読めませんでした。', true); fi.value = ''; };
      rd.readAsText(f);
    });
    UT.onView.data = xferView;
    UT.xfer = {exportCode: exportCode, encode: encode, parseCode: parseCode, importRec: importRec, counts: counts};
  }

  /* 電波が無くても開けるように、ページの部品を端末にしまう（sw.js）。しまえない時も、ページはそのまま使える */
  function swInit() {
    if (!('serviceWorker' in navigator)) return;
    var h = location.hostname;
    if (location.protocol !== 'https:' && h !== 'localhost' && h !== '127.0.0.1') return;
    navigator.serviceWorker.register('sw.js').catch(function () { /* 登録できなくても動かす */ });
  }

  var UT = window.UT = {
    Q: Q, S: S, CH: CH, save: save, record: record, fmt: fmt, esc: esc, shuffle: shuffle, order: order,
    FIG: FIG, chStat: chStat, updAll: updAll, $: $, $$: $$, go: go, toTop: toTop, startQuiz: startQuiz, onView: {},
    INT: INT, today: today, addDays: addDays, md: md, after: after, nextDue: nextDue, view: function () { return cur; }, pendingCh: 0
  };

  function boot() {
    buildToc(); quizSetup(); drawDays(); xferInit();
    var ch = $('#chapters');
    if (ch) ch.addEventListener('click', function (e) {
      var b = e.target.closest('[data-quiz],[data-next],[data-cards]'); if (!b) return;
      if (b.hasAttribute('data-quiz')) { go('#quiz'); startQuiz({ch: b.getAttribute('data-quiz'), p: '', m: 'all'}); }
      else if (b.hasAttribute('data-cards')) { UT.pendingCh = +b.getAttribute('data-cards'); go('#cards'); }
      else go('#text/' + b.getAttribute('data-next'));
    });
    var sc = $('#scope');
    if (sc) sc.addEventListener('click', function (e) { var r = e.target.closest('[data-ch]'); if (r) go('#text/' + r.getAttribute('data-ch')); });
    window.addEventListener('hashchange', route);
    route();
    drawScope(); updToc();
    if (sc && 'ResizeObserver' in window) new ResizeObserver(function () { drawScope(); }).observe(sc);
    else window.addEventListener('resize', drawScope);
    booted = true;
    if (document.readyState === 'complete') swInit(); else window.addEventListener('load', swInit);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();
