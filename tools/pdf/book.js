/* PDF版の組み立て：Web版と同じデータから、表紙・目次・問題集（解答と解説）・暗記カード・計算ドリルを1冊に並べる（公開しない）
   ?v=a4 か ?v=sp で紙の大きさを選ぶ。?pass=1 のときは、目次の番号を数えるための見えない印を各部の頭に入れる */
(function () {
  'use strict';
  var problems = window.__bookProblems = [];
  window.addEventListener('error', function (e) {
    if (/book\.js/.test(String(e.filename || ''))) problems.push('book.js: ' + e.message + ' @' + e.lineno);
  });
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  function build() {
    var U = window.UT, Q = window.UTQ || [], C = window.UTC || [], T = window.UTDrillTypes || [];
    if (!U) { problems.push('UT が読めない'); return; }
    var esc = U.esc, fmt = U.fmt, FIG = U.FIG || {}, F = window.UTF, R = window.UTR;
    var qp = new URLSearchParams(location.search);
    var V = qp.get('v') === 'sp' ? 'sp' : 'a4', PASS1 = qp.get('pass') === '1';
    var Z = {a4: {w: 210, h: 297, m: [14, 15, 16], sc: 0.85, label: 'A4（PC・印刷用）'},
             sp: {w: 108, h: 192, m: [7, 6, 11], sc: 0.98, label: 'スマホ用'}}[V];
    var st = document.createElement('style');
    st.textContent = '@page{size:' + Z.w + 'mm ' + Z.h + 'mm;margin:' + Z.m[0] + 'mm ' + Z.m[1] + 'mm ' + Z.m[2] + 'mm}' +
      ':root{--ph:' + ((Z.h - Z.m[0] - Z.m[2]) / Z.sc - 2).toFixed(1) + 'mm}';
    document.head.appendChild(st);
    document.documentElement.classList.add(V);
    if (PASS1) document.documentElement.classList.add('pass1');
    document.title = 'UTレベル1 独学帳（' + Z.label + '）';

    function art(n) { return document.getElementById('ch' + n); }
    function title(n) { var a = art(n); return a ? a.getAttribute('data-title') : '第' + n + '章'; }
    function tag(n) { var a = art(n), t = a && a.querySelector('.tag'); return t ? t.outerHTML : ''; }
    function fx(v, d) { return window.UTDrillFx(v, d).replace(/^-/, '−'); }
    /* 上下2つのグラフの図は、A4 では左右に並べる（同じ絵を上と下に切って見せる）。ページの下に大きな白い所を作らないため */
    function figHtml(k) {
      var s = FIG[k](), m = s.match(/viewBox="0 0 400 (\d+)"/), cut = {scan2: 182}[k];
      if (V !== 'a4' || !cut || !m) return s;
      return s.replace(m[0], 'viewBox="0 0 400 ' + cut + '"') + s.replace(m[0], 'viewBox="0 ' + cut + ' 400 ' + (m[1] - cut) + '"');
    }
    var chaps = $$('.chap'), NCH = chaps.length, n;

    /* テキスト：章を全部出し、頭に印 */
    chaps.forEach(function (a) { a.hidden = false; a.setAttribute('data-mk', a.id); });
    $('#p-guide').setAttribute('data-mk', 'p-guide');
    $('#p-src').setAttribute('data-mk', 'p-src');

    /* 表紙 */
    var VER = $('#cover').getAttribute('data-ver') || '';
    function scopeSvg() {
      var hs = [78, 86, 74, 83, 76, 90, 81, 79], L = 24, R = 392, B = 172, TP = 14;
      function Y(p) { return B - (B - TP) * p / 100; }
      var step = (R - L - 52 - 74) / 7, xs = hs.map(function (h, i) { return L + 52 + i * step; });
      var grid = '', i, x;
      for (i = 0; i <= 10; i++) grid += 'M' + (L + (R - L) * i / 10).toFixed(1) + ' ' + TP + 'V' + B;
      for (i = 0; i <= 5; i++) grid += 'M' + L + ' ' + Y(i * 20).toFixed(1) + 'H' + R;
      var peaks = [[L + 12, 100, 3.2]].concat(xs.map(function (px, k) { return [px, hs[k], 4.2]; }));
      var pts = [];
      for (x = L; x <= R; x += 0.75) {
        var y = 1.6 + Math.sin(x * 1.9) * 0.9 + Math.sin(x * 0.61 + 1.3) * 0.7;
        peaks.forEach(function (p) {
          var dx = x - p[0];
          if (Math.abs(dx) < p[2]) y = Math.max(y, p[1] * (1 - Math.abs(dx) / p[2]));
          else if (dx > 0 && dx < p[2] * 5) y += Math.sin(dx * 2.2) * 3 * Math.exp(-dx / p[2]);
        });
        pts.push(x.toFixed(2) + ',' + Y(Math.max(0, Math.min(100, y))).toFixed(1));
      }
      var gy = Y(70), gx = L + 34;
      return '<svg viewBox="0 0 400 192" role="img" aria-label="第1〜8章のエコーがすべて70 %のゲートを超えた探傷器の画面">' +
        '<path d="' + grid + '" stroke="#1a3326" stroke-width="1" fill="none"/>' +
        '<path d="M' + gx + ' ' + gy.toFixed(1) + 'H' + R + 'M' + gx + ' ' + (gy - 5).toFixed(1) + 'v10M' + R + ' ' + (gy - 5).toFixed(1) + 'v10" stroke="#ffc34d" stroke-width="2" fill="none"/>' +
        '<text x="' + (R - 2) + '" y="' + (gy - 9).toFixed(1) + '" text-anchor="end" fill="#ffc34d" font-size="11" font-weight="700">ゲート 70 %</text>' +
        '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#c8f43c" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<g fill="#8fb3a0" font-size="10.5" text-anchor="middle"><text x="' + (L + 12) + '" y="' + (B + 14) + '">T</text>' +
        xs.map(function (px, k) { return '<text x="' + px.toFixed(1) + '" y="' + (B + 14) + '">' + (k + 1) + '</text>'; }).join('') + '</g></svg>';
    }
    $('#cover').innerHTML =
      '<div class="cv-kind">超音波探傷試験 レベル1（JIS Z 2305）</div>' +
      '<h1 class="cv-title">UTレベル1<br>独学帳</h1>' +
      '<p class="cv-sub">教科書・問題集・暗記カード・計算ドリル</p>' +
      '<div class="cv-scope">' + scopeSvg() + '</div>' +
      '<p class="cv-cap">第1〜8章のエコーを、すべて 70 % のゲートの上へ。一次試験は、一般と専門のそれぞれで 70 % 以上が合格です。</p>' +
      '<dl class="cv-meta"><div><dt>受ける試験</dt><dd>2027年春期（一次試験は3月下旬）</dd></div>' +
      '<div><dt>この版</dt><dd>' + esc(VER) + '（この日のWeb版と同じ中身）</dd></div>' +
      '<div><dt>Web版</dt><dd>sanyoex8.github.io/ut1</dd></div>' +
      '<div><dt>このPDF</dt><dd>' + esc(Z.label) + '</dd></div></dl>';

    /* 問題集：章ごとに問題 → 次のページから解答と解説 */
    var qchs = [];
    for (n = 1; n <= NCH; n++) if (Q.some(function (q) { return q.ch === n; })) qchs.push(n);
    var hq = '';
    qchs.forEach(function (c, k) {
      var list = Q.filter(function (q) { return q.ch === c; });
      hq += '<section class="qset" id="q' + c + '" data-mk="q' + c + '">' +
        (k === 0 ? '<h1 class="pt">問題集</h1><p class="lead">本試験と同じ「正しいものを一つ選べ」の四択、' + Q.length + '問です。各章の問題のすぐ後のページに、解答と解説があります。解説の下の「根拠」は、もとにした協会の類題や JIS の箇条です。問題の番号の横の G101 などは Web 版の番号です。</p>' : '') +
        '<div class="sh">' + tag(c) + '<h2>第' + c + '章　' + esc(title(c)) + '</h2><span class="cnt">' + list.length + '問</span></div>';
      list.forEach(function (q, i) {
        hq += '<div class="q' + (q.fig ? ' fg ' + q.fig : q.sc ? ' fg ' + (q.sc.x ? 'scan1' : 'one') : q.cf ? ' cf4' : '') + '"><div class="qn"><b>問' + (i + 1) + '</b><span class="id">' + esc(q.id) + (q.calc ? '・計算' : '') + '</span></div>' +
          '<div class="qx">' + fmt(q.q) + '</div>' +
          (q.fig && FIG[q.fig] ? '<figure>' + figHtml(q.fig) + '</figure>' : F.stem(q, FIG)) +
          '<ol class="cs">' + q.c.map(function (t, k) { return '<li>' + F.choice(q, k, fmt) + '</li>'; }).join('') + '</ol></div>';
      });
      hq += '</section><section class="aset" id="a' + c + '" data-mk="a' + c + '">' +
        '<div class="sh"><h2>第' + c + '章　解答と解説</h2></div>' +
        '<div class="keyrow">' + list.map(function (q, i) { return '<span>問' + (i + 1) + ' <b>' + (q.a + 1) + '</b></span>'; }).join('') + '</div>';
      list.forEach(function (q, i) {
        hq += '<div class="an"><div class="qn"><b>問' + (i + 1) + '</b><span class="id">' + esc(q.id) + '</span><span class="ok">正解 ' + (q.a + 1) + '</span></div>' +
          '<p class="ac">' + fmt(q.c[q.a]) + '</p><p class="ae">' + fmt(q.e) + '</p>' + R.html(q) + '</div>';
      });
      hq += '</section>';
    });
    $('#p-quiz').innerHTML = hq;

    /* 暗記カード：章ごとの表（スマホでは問い・答え・覚え方を縦に並べる） */
    var hc = '<section class="part" id="p-cards" data-mk="p-cards"><h1 class="pt">暗記カード</h1>' +
      '<p class="lead">' + C.length + '枚。問いを読んだら、答えを口に出すか頭の中で言ってから、' + (V === 'sp' ? '下' : '右') + 'の答えを見ます。Web 版では、覚えていたカードが 1日→3日→1週→2週→1か月 と間をあけて出てきます。</p>';
    for (n = 1; n <= NCH; n++) {
      var cs = C.filter(function (c) { return c.ch === n; });
      if (!cs.length) continue;
      hc += '<h2 class="ksh">第' + n + '章　' + esc(title(n)) + '<span class="cnt">' + cs.length + '枚</span></h2>' +
        '<table class="kl"><thead><tr><th>問い</th><th>答え</th><th>覚え方</th></tr></thead><tbody>' +
        cs.map(function (c) {
          return '<tr><td data-l="問い">' + fmt(c.f) + '</td><td data-l="答え">' + fmt(c.b) + '</td>' +
            '<td data-l="覚え方"' + (c.m ? '' : ' class="nm"') + '>' + (c.m ? fmt(c.m) : '') + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    $('#p-cards').outerHTML = hc + '</section>';

    /* 計算ドリル：決まった種（たね）で毎回同じ問題を作る */
    var seed = 20261203, orig = Math.random;
    Math.random = function () { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
    var D;
    try {
      D = T.map(function (t) {
        var ps = [], seen = {}, k;
        for (k = 0; k < 40 && ps.length < 3; k++) { var p = t.g(); if (!seen[p.q]) { seen[p.q] = 1; ps.push(p); } }
        if (ps.length < 3) problems.push('ドリルの問題が3つできない: ' + t.k);
        return {t: t, ps: ps};
      });
    } finally { Math.random = orig; }
    var hd = '<section class="dset" id="d-q" data-mk="d-q"><h1 class="pt">計算ドリル</h1>' +
      '<p class="lead">' + T.length + '種類を3問ずつ。本番は関数電卓を持ち込めます（プログラム電卓は不可）。答えと解き方は、この後のページにあります。</p>';
    D.forEach(function (x, i) {
      hd += '<div class="dt"><h3><span class="dn">' + (i + 1) + '</span>' + fmt(x.t.n) + '</h3><ol class="dq">' +
        x.ps.map(function (p) { return '<li>' + fmt(p.q) + '<span class="blank">答え　＿＿＿＿＿＿ ' + esc(p.u) + '</span></li>'; }).join('') + '</ol></div>';
    });
    hd += '</section><section class="dset" id="d-a" data-mk="d-a"><h1 class="pt">計算ドリルの答えと解き方</h1>';
    D.forEach(function (x, i) {
      hd += '<div class="dt"><h3><span class="dn">' + (i + 1) + '</span>' + fmt(x.t.n) + '</h3><ol class="da">' +
        x.ps.map(function (p) { return '<li><b>' + fx(p.a, p.d) + ' ' + esc(p.u) + '</b><div class="work">' + fmt(p.w) + '</div></li>'; }).join('') + '</ol></div>';
    });
    $('#p-drill').innerHTML = hd + '</section>';

    /* 目次（番号は2回目に入れる。1回目は同じ幅の 000 で場所をとる） */
    function pg(ref) { return '<span class="pg" data-ref="' + ref + '">000</span>'; }
    function one(t, ref) { return '<li><a class="row" href="#' + ref + '"><span class="tt">' + t + '</span><span class="dots"></span>' + pg(ref) + '</a></li>'; }
    function two(t, a, b, la, lb) { return '<li><span class="tt">' + t + '</span><span class="dots"></span><a class="pp" href="#' + a + '">' + la + ' ' + pg(a) + '</a><a class="pp" href="#' + b + '">' + lb + ' ' + pg(b) + '</a></li>'; }
    var toc = '<h1 class="pt">目次</h1><ol class="toc2">' +
      '<li class="grp">はじめに</li>' + one('受験案内と、3月までの計画', 'p-guide') +
      '<li class="grp">テキスト</li>';
    for (n = 1; n <= NCH; n++) toc += one(tag(n) + '第' + n + '章　' + esc(title(n)), 'ch' + n);
    toc += '<li class="grp">問題集（' + Q.length + '問）</li>';
    qchs.forEach(function (c) {
      var cnt = Q.filter(function (q) { return q.ch === c; }).length;
      toc += two('第' + c + '章　' + esc(title(c)) + '<span class="cnt">' + cnt + '問</span>', 'q' + c, 'a' + c, '問題', '解答');
    });
    toc += '<li class="grp">暗記カードと計算ドリル</li>' + one('暗記カード（' + C.length + '枚）', 'p-cards') +
      two('計算ドリル（' + T.length + '種類×3問）', 'd-q', 'd-a', '問題', '答え') +
      '<li class="grp">資料</li>' + one('もとにした資料（協会の類題と JIS の一覧）', 'p-src') + '</ol>' +
      '<div class="key use"><b>この本の使い方</b><ul>' +
      '<li>テキストの各章には、覚えるための「覚え方」と、よく出るところの「出題のツボ」を入れてあります。</li>' +
      '<li>問題集は、各章の問題のすぐ後のページに「解答と解説」があります。先に正解の一覧、その後に1問ずつの解説です。</li>' +
      '<li>暗記カードは、答えをかくして言えるかを確かめます（' + (V === 'sp' ? '問いを読んで答えを言ってから、下の答えを見る' : '右の2列を紙でかくす') + '）。</li>' +
      '<li>計算ドリルは' + T.length + '種類を3問ずつ。関数電卓で解き、答えと解き方は、その後のページで確かめます。</li>' +
      '<li>採点、間をあけて出る「今日の復習」、時間を計る模擬試験は、Web 版（sanyoex8.github.io/ut1）で使えます。</li></ul></div>';
    $('#p-toc').innerHTML = toc;

    /* 確かめに使う一覧 */
    var refs = ['p-guide'];
    for (n = 1; n <= NCH; n++) refs.push('ch' + n);
    qchs.forEach(function (c) { refs.push('q' + c, 'a' + c); });
    refs.push('p-cards', 'd-q', 'd-a', 'p-src');
    var flow = flowPrep(V, PASS1);
    /* grid や flex の箱にじかに入れた字は、下付きなどの要素をはさむと別々のマスに割れる（選択肢の C₁ で起きた）。組むたびに数える */
    $$('#book *').forEach(function (e) {
      var d = getComputedStyle(e).display;
      if (!/(grid|flex)$/.test(d)) return;
      var runs = 0, last = '';
      Array.prototype.forEach.call(e.childNodes, function (c) {
        if (c.nodeType === 3 && c.textContent.trim()) { if (last === 'e') runs++; last = 't'; if (!runs) runs = 1; }
        else if (c.nodeType === 1 && getComputedStyle(c).position !== 'absolute') last = 'e';
      });
      if (runs >= 2) problems.push('grid／flex の中で字が割れる: ' + e.tagName.toLowerCase() + '.' + e.className + ' ' + e.textContent.replace(/\s+/g, ' ').trim().slice(0, 30));
    });
    window.__bookMeta = {
      v: V, refs: refs, flow: flow, ids: Q.map(function (q) { return q.id; }),
      qa: Q.map(function (q) { return [q.id, q.cf ? [] : q.c, q.e]; }),
      figs: Q.filter(function (q) { return q.cf; }).length * 4, svgs: $$('.q.cf4 .cs svg.as').length, refsN: $$('.an .ref').length,
      cards: C.map(function (c) { return c.f; }),
      drill: D.map(function (x) { return x.ps.map(function (p) { return fx(p.a, p.d); }); }),
      types: T.length, size: [Z.w, Z.h], margin: Z.m
    };
    window.__setPages = function (m) {
      var miss = [];
      $$('.pg[data-ref]').forEach(function (s) { var r = s.getAttribute('data-ref'); if (m[r]) s.textContent = String(m[r]); else miss.push(r); });
      if (miss.length) problems.push('目次の番号が無い: ' + miss.join(','));
      return $$('.pg[data-ref]').length - miss.length;
    };
  }

  /* ページの切れ目の下ごしらえ
     ① 表の見出しの行を thead に（ページをまたいだら次のページにも見出しの行が出る）
     ② 体の行が6行までの表は割らない
     ③ 見出し・前置きの短い文・表の行に番号（data-b）を付け、pass=1 のときは見えない印を入れる。
        印の頁を PDF から数えて「見出しだけ」「表の見出しの行だけ」「前置きの1行だけ」がページの下に残る所を見つけ、
        そのまとまりの頭で改ページする（__applyBreaks）。番号は毎回同じ順で付くので、直しは次の組みにも当たる */
  function flowPrep(V, PASS1) {
    var SECSEL = '#cover,#p-toc,#p-guide,.chap,.qset,.aset,#p-cards,.dset,#p-src';
    var SEC = $$(SECSEL);
    function secOf(e) { return SEC.indexOf(e.closest(SECSEL)); }
    function arr(x) { return Array.prototype.slice.call(x); }

    /* 暗記カードの表は div.klw で包む（印を表の外の頭に付けるため。どちらの組みでも同じに包むので、組みは変わらない） */
    $$('#book table.kl').forEach(function (t) { var w = document.createElement('div'); w.className = 'klw'; t.parentNode.insertBefore(w, t); w.appendChild(t); });
    $$('#book table').forEach(function (t) {
      if (t.tHead || !t.rows.length) return;
      var r = t.rows[0], cells = arr(r.cells);
      if (cells.some(function (c) { return c.tagName === 'TH'; }) && cells.every(function (c) { return c.tagName === 'TH' || !c.textContent.trim(); }))
        t.createTHead().appendChild(r);
    });
    function bodyRows(t) { var b = []; arr(t.tBodies).forEach(function (x) { b = b.concat(arr(x.rows)); }); return b; }
    function wrapOf(t) { return t.closest('.scroll') || t.closest('.klw') || t; }
    $$('#book table').forEach(function (t) {
      if (V === 'sp' && t.classList.contains('kl')) return;
      if (bodyRows(t).length <= 6) { t.style.breakInside = 'avoid'; var w = wrapOf(t); if (w !== t) w.style.breakInside = 'avoid'; }
    });

    var HS = 'h1,h2,h3,h4,.sh,.toc2 li.grp';
    var BS = HS + ',p,ul,ol,dl,figure,.scroll,.klw,.key,.mem,.hot,.plan,.q,.an,.keyrow,.dt,.toc2 li';
    /* 前置きの短い文の行き先。覚え方（.mem）と出題のツボ（.hot）は、前の文とは別のまとまりなので入れない */
    var TGT = '.scroll,.klw,figure,ul,ol,dl,.key,.plan';
    var SPL = '.scroll,.klw,.key,.mem,.hot';
    var list = $$(BS).filter(function (e) {
      if (!e.closest('#book') || e.closest('#cover') || e.closest('.nav2')) return false;
      return !(e.matches('h2,h3,h4') && e.parentElement && e.parentElement.classList.contains('sh'));
    });
    /* 番号は data-b。印（PDF の中の見えない字）は CSS の ::before／::after で出す（data-mk）。
       中身に要素を足すと :first-child などの当たりが変わって組みがずれるので、要素は足さない */
    var id = 0, ids = new Map();
    function give(e) {
      if (!e) return null;
      if (!ids.has(e)) {
        e.setAttribute('data-b', id);
        var host = e.tagName === 'TR' ? e.cells[0] : e;
        if (host) host.setAttribute('data-mk', 'b' + id);
        ids.set(e, id); id++;
      }
      return ids.get(e);
    }
    list.forEach(give);
    function isH(e) { return e.matches(HS); }
    /* 表のすぐ下の注（※ など）は表のもの。次の図や箇条の前置きには数えない */
    function shortLead(e) { return !!e && e.tagName === 'P' && !e.matches('.scroll + .note') && e.textContent.replace(/\s+/g, '').length <= 100; }
    function grpStart(e, lead) {
      var s = e, p, k = 0;
      if (lead && shortLead(p = s.previousElementSibling) && ids.has(p)) s = p;
      while (k++ < 3 && (p = s.previousElementSibling) && ids.has(p) && isH(p)) s = p;
      return s;
    }
    function txt(e) { return e.textContent.replace(/\s+/g, ' ').trim().slice(0, 28); }

    var blocks = [];
    list.forEach(function (e, i) {
      var o = null;
      if (isH(e)) {
        o = {k: 'h', i: ids.get(e), s: secOf(e), g: ids.get(grpStart(e, false)), t: txt(e)};
        for (var j = i + 1; j < list.length; j++) if (!e.contains(list[j])) { o.n = ids.get(list[j]); break; }
      } else if (shortLead(e)) {
        var nx = e.nextElementSibling;
        if (nx && ids.has(nx) && nx.matches(TGT)) o = {k: 'l', i: ids.get(e), s: secOf(e), n: ids.get(nx), g: ids.get(grpStart(e, false)), t: txt(e)};
      }
      if (o) blocks.push(o);
    });
    var tables = [];
    $$('#book table').forEach(function (t) {
      if (t.closest('#cover')) return;
      var w = wrapOf(t), b = bodyRows(t);
      tables.push({w: give(w), s: secOf(t), g: give(grpStart(w, true)), nb: b.length, t: txt(t.rows[0] || t), kl: t.classList.contains('kl'),
        h: give(t.tHead && t.tHead.rows[0]), r1: give(b[0]), r2: give(b[1]),
        rl2: b.length >= 2 ? give(b[b.length - 2]) : null, rl: give(b[b.length - 1])});
    });
    var notes = $$('#book .scroll + .note').map(function (e) { var b = bodyRows(e.previousElementSibling.querySelector('table')); return {n: give(e), r: give(b[b.length - 1]), t: txt(e)}; });
    /* 割ってよい物（囲み・表）で、いまは割らない物。押し出されてページの下が大きく白くなったら割る */
    var spl = [];
    list.forEach(function (e) { if (e.matches(SPL) && getComputedStyle(e).breakInside === 'avoid') spl.push([ids.get(e), secOf(e), txt(e)]); });

    window.__applyBreaks = function (f) {
      var n = 0;
      function el(i) { var e = document.querySelector('[data-b="' + i + '"]'); if (!e) problems.push('直しの行き先が無い: ' + i); return e; }
      ((f && f.bb) || []).forEach(function (i) { var e = el(i); if (e) { e.style.breakBefore = 'page'; n++; } });
      ((f && f.sp) || []).forEach(function (i) {
        var e = el(i); if (!e) return;
        e.style.breakInside = 'auto';
        arr(e.querySelectorAll('table')).forEach(function (t) { t.style.breakInside = 'auto'; });
        n++;
      });
      void document.body.offsetHeight;
      return n;
    };
    return {blocks: blocks, tables: tables, spl: spl, notes: notes, nsec: SEC.length, nb: id};
  }

  window.addEventListener('load', function () {
    try { build(); } catch (e) { problems.push('組み立てで止まった: ' + e.message); }
    void document.body.offsetHeight;
    document.fonts.ready.then(function () {
      setTimeout(function () { void document.body.offsetHeight; document.fonts.ready.then(function () { window.__bookReady = true; }); }, 400);
    });
  });
})();
