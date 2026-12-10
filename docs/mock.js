/* 模擬試験：一般・専門をそれぞれ70 %以上で合格ライン */
(function () {
  'use strict';
  var U = window.UT; if (!U) return;
  var $ = U.$, box = $('#mock'), KEY = 'ut1-mock-v1';
  if (!box) return;
  var MODES = {
    full: {g: 40, s: 30, min: 120, n: '本番形式（一般40問・専門30問・120分）'},
    half: {g: 20, s: 15, min: 60, n: 'ハーフ（一般20問・専門15問・60分）'}
  };
  var M = null, timer = null, confirming = false;

  function byId(id) { for (var i = 0; i < U.Q.length; i++) if (U.Q[i].id === id) return U.Q[i]; return null; }
  function store() { try { if (M) localStorage.setItem(KEY, JSON.stringify(M)); else localStorage.removeItem(KEY); } catch (e) { /* 保存できなくても続ける */ } }
  function restore() {
    try {
      var m = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (m && m.ids && m.ids.length && m.ids.every(byId) && m.ord && m.ans && m.ord.length === m.ids.length && m.ans.length === m.ids.length) return m;
    } catch (e) { /* 壊れた控えは使わない */ }
    return null;
  }
  function count(p) { return U.Q.filter(function (q) { return q.p === p; }).length; }
  function sortQ(a, b) { return a.ch - b.ch || (a.id < b.id ? -1 : 1); }
  function left() { return Math.max(0, Math.round((M.end - Date.now()) / 1000)); }
  function mmss(t) { var m = Math.floor(t / 60), s = t % 60; return m + ':' + (s < 10 ? '0' : '') + s; }

  function start(mode) {
    var md = MODES[mode] || MODES.full;
    var g = U.shuffle(U.Q.filter(function (q) { return q.p === 'G'; })).slice(0, md.g).sort(sortQ);
    var s = U.shuffle(U.Q.filter(function (q) { return q.p === 'S'; })).slice(0, md.s).sort(sortQ);
    var list = g.concat(s);
    M = {mode: mode, ids: list.map(function (q) { return q.id; }), ord: list.map(function () { return U.order(); }),
      ans: list.map(function () { return -1; }), i: 0, ng: g.length, end: Date.now() + md.min * 60000};
    confirming = false; store(); tick(); render(); U.toTop();
  }
  function tick() {
    clearInterval(timer);
    timer = setInterval(function () {
      if (!M) { clearInterval(timer); return; }
      var t = left(), el = $('#mk-time');
      if (el) { el.textContent = mmss(t); el.classList.toggle('fail', t < 600); }
      if (t <= 0) grade(true);
    }, 1000);
  }

  function render() {
    var q = byId(M.ids[M.i]), isG = M.i < M.ng;
    var no = isG ? M.i + 1 : M.i - M.ng + 1, tot = isG ? M.ng : M.ids.length - M.ng;
    var answered = M.ans.filter(function (a) { return a >= 0; }).length, ord = M.ord[M.i];
    var h = '<div class="mbar"><div><span class="note">残り時間</span> <span class="timer' + (left() < 600 ? ' fail' : '') + '" id="mk-time">' + mmss(left()) + '</span></div>' +
      '<div class="stat">回答 ' + answered + ' / ' + M.ids.length + '</div><button class="btn g" type="button" data-mk="end">採点する</button></div>';
    if (confirming) {
      var un = M.ids.length - answered;
      h += '<div class="card" style="margin-bottom:12px"><p><b>' + (un ? '未回答が ' + un + ' 問あります。' : 'すべて回答しました。') + '採点しますか？</b></p>' +
        '<div class="nav2"><button class="btn" type="button" data-mk="grade">採点する</button><button class="btn g" type="button" data-mk="back">問題に戻る</button></div></div>';
    }
    h += '<div class="card"><div class="qh"><span>' + (isG ? '一般' : '専門') + ' ' + no + ' / ' + tot + '</span><span>第' + q.ch + '章</span></div><div class="qt">' + U.fmt(q.q) + '</div>';
    if (q.fig && U.FIG[q.fig]) h += '<figure>' + U.FIG[q.fig]() + '</figure>';
    h += '<div class="chs">' + ord.map(function (k, j) {
      var on = M.ans[M.i] === k;
      return '<button type="button" class="ch' + (on ? ' sel' : '') + '" data-k="' + k + '" aria-pressed="' + on + '"><span class="k">' + (j + 1) + '</span><span>' + U.fmt(q.c[k]) + '</span></button>';
    }).join('') + '</div>';
    h += '<div class="nav2"><button class="btn g" type="button" data-mk="prev"' + (M.i === 0 ? ' disabled' : '') + '>前へ</button>' +
      '<button class="btn" type="button" data-mk="next"' + (M.i === M.ids.length - 1 ? ' disabled' : '') + '>次へ</button></div>' +
      '<p class="note">選んだ答えをもう一度押すと取り消せます。キーボードなら 1〜4 で選択、← → で移動。</p></div>';
    h += '<div style="max-width:760px">' + cells(0, M.ng, '一般') + cells(M.ng, M.ids.length, '専門') + '</div>';
    box.innerHTML = h;
  }
  function cells(a, b, label) {
    var s = '<div class="note" style="margin-top:14px">' + label + '</div><div class="grid">';
    for (var i = a; i < b; i++) {
      s += '<button type="button" data-go="' + i + '" class="' + (M.ans[i] >= 0 ? 'a' : '') + (i === M.i ? ' cur' : '') + '" aria-label="' + label + ' ' + (i - a + 1) + (M.ans[i] >= 0 ? '（回答済み）' : '') + '">' + (i - a + 1) + '</button>';
    }
    return s + '</div>';
  }

  function grade(timeUp) {
    clearInterval(timer);
    if (!M) return;
    var r = {gc: 0, gn: M.ng, sc: 0, sn: M.ids.length - M.ng, by: {}}, wrong = [];
    M.ids.forEach(function (id, i) {
      var q = byId(id), a = M.ans[i], ok = a === q.a;
      if (a >= 0) U.record(id, ok);
      if (ok) { if (i < M.ng) r.gc++; else r.sc++; } else wrong.push(i);
      var b = r.by[q.ch] || [0, 0]; b[1]++; if (ok) b[0]++; r.by[q.ch] = b;
    });
    var done = M; M = null; confirming = false; store();
    var gp = r.gc / r.gn, sp = r.sc / r.sn;
    U.S.m.push({t: Date.now(), mode: done.mode, g: Math.round(gp * 100), s: Math.round(sp * 100), pass: gp >= 0.7 && sp >= 0.7});
    if (U.S.m.length > 30) U.S.m = U.S.m.slice(-30);
    U.save(); U.updAll();
    results(done, r, wrong, timeUp);
  }
  function results(m, r, wrong, timeUp) {
    var gp = r.gc / r.gn, sp = r.sc / r.sn, pass = gp >= 0.7 && sp >= 0.7;
    var h = '<div class="card">' + (timeUp ? '<p class="note">時間切れで採点しました。</p>' : '') +
      '<h3 style="margin-top:0">' + (pass ? '合格ラインに届いています' : '合格ラインまで、あと少し') + '</h3>' +
      '<div class="res"><div><span class="note">一般（70 %以上で合格）</span><b class="' + (gp >= 0.7 ? 'pass' : 'fail') + '">' + Math.round(gp * 100) + ' %</b><span class="note">' + r.gc + ' / ' + r.gn + ' 問</span></div>' +
      '<div><span class="note">専門（70 %以上で合格）</span><b class="' + (sp >= 0.7 ? 'pass' : 'fail') + '">' + Math.round(sp * 100) + ' %</b><span class="note">' + r.sc + ' / ' + r.sn + ' 問</span></div></div>';
    h += '<div class="scroll"><table><tr><th>章</th><th class="r">正解</th><th class="r">正答率</th></tr>' +
      Object.keys(r.by).sort(function (a, b) { return a - b; }).map(function (c) {
        var b = r.by[c], p = b[0] / b[1];
        return '<tr><td>第' + c + '章 ' + U.esc(U.CH[c]) + '</td><td class="r">' + b[0] + ' / ' + b[1] + '</td><td class="r ' + (p >= 0.7 ? 'pass' : 'fail') + '">' + Math.round(p * 100) + ' %</td></tr>';
      }).join('') + '</table></div>';
    h += '<div class="nav2"><button class="btn" type="button" data-mk="again">もう一度（問題を入れ替えて）</button>' +
      (wrong.length ? '<button class="btn g" type="button" data-mk="ng">まちがえた問題を問題集で解き直す</button>' : '') + '</div></div>';
    if (wrong.length) {
      h += '<h3>まちがえた問題・未回答（' + wrong.length + '問）</h3>' + wrong.map(function (i) {
        var q = byId(m.ids[i]), a = m.ans[i];
        return '<details><summary>' + (i < m.ng ? '一般 ' + (i + 1) : '専門 ' + (i - m.ng + 1)) + '（第' + q.ch + '章・' + q.id + '）' + (a < 0 ? '　未回答' : '') + '</summary>' +
          '<p>' + U.fmt(q.q) + '</p>' + (q.fig && U.FIG[q.fig] ? '<figure>' + U.FIG[q.fig]() + '</figure>' : '') +
          (a >= 0 ? '<p><b class="fail">あなたの答え</b>　' + U.fmt(q.c[a]) + '</p>' : '') +
          '<p><b class="pass">正解</b>　' + U.fmt(q.c[q.a]) + '</p><div class="ex">' + U.fmt(q.e) + '</div></details>';
      }).join('');
    }
    box.innerHTML = h;
    if (!box.closest('[hidden]')) U.toTop();
  }

  function intro() {
    var saved = restore(), hist = U.S.m.slice().reverse().slice(0, 10);
    var h = '<div class="card"><p>本番と同じく、<b>一般と専門のそれぞれで70 %以上</b>なら合格ラインです。問題は問題集から選ばれ、答え合わせは最後にまとめて行います。関数電卓とメモ用紙を用意してください。</p>' +
      '<div class="bar"><select id="mk-mode" aria-label="形式"><option value="full">' + MODES.full.n + '</option><option value="half">' + MODES.half.n + '</option></select>' +
      '<button class="btn" type="button" data-mk="start">始める</button>' + (saved ? '<button class="btn g" type="button" data-mk="resume">途中から続ける</button>' : '') + '</div>' +
      '<p class="note">問題集は全' + U.Q.length + '問（一般' + count('G') + '問・専門' + count('S') + '問）。本番形式では、そこから一般40問・専門30問を選びます。途中でページを閉じても、時間内なら続きから再開できます。</p></div>';
    if (hist.length) {
      h += '<h3>これまでの結果</h3><div class="scroll" style="max-width:760px"><table><tr><th>日時</th><th>形式</th><th class="r">一般</th><th class="r">専門</th><th>判定</th></tr>' +
        hist.map(function (x) {
          var d = new Date(x.t);
          return '<tr><td>' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2) + '</td><td>' + (x.mode === 'half' ? 'ハーフ' : '本番形式') + '</td>' +
            '<td class="r">' + x.g + ' %</td><td class="r">' + x.s + ' %</td><td class="' + (x.pass ? 'pass' : 'fail') + '">' + (x.pass ? '合格ライン' : '届かず') + '</td></tr>';
        }).join('') + '</table></div>';
    }
    box.innerHTML = h;
  }

  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    var act = b.getAttribute('data-mk');
    if (!M) {
      if (act === 'start') start($('#mk-mode').value);
      else if (act === 'resume') { M = restore(); if (M && M.end > Date.now()) { confirming = false; tick(); render(); } else if (M) grade(true); else intro(); }
      else if (act === 'again') intro();
      else if (act === 'ng') { U.go('#quiz'); U.startQuiz({ch: '', p: '', m: 'ng'}); }
      return;
    }
    if (b.hasAttribute('data-k')) { var k = +b.getAttribute('data-k'); M.ans[M.i] = M.ans[M.i] === k ? -1 : k; store(); render(); return; }
    if (b.hasAttribute('data-go')) { M.i = +b.getAttribute('data-go'); store(); render(); return; }
    if (act === 'prev' && M.i > 0) { M.i--; store(); render(); }
    else if (act === 'next' && M.i < M.ids.length - 1) { M.i++; store(); render(); }
    else if (act === 'end') { confirming = true; render(); U.toTop(); }
    else if (act === 'back') { confirming = false; render(); }
    else if (act === 'grade') grade(false);
  });
  document.addEventListener('keydown', function (e) {
    if (!M || (location.hash || '').indexOf('#mock') !== 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target; if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
    if (/^[1-4]$/.test(e.key)) { M.ans[M.i] = M.ord[M.i][+e.key - 1]; store(); render(); e.preventDefault(); }
    else if (e.key === 'ArrowRight' && M.i < M.ids.length - 1) { M.i++; store(); render(); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' && M.i > 0) { M.i--; store(); render(); e.preventDefault(); }
  });
  U.onView.mock = function () {
    if (M) { render(); return; }
    var saved = restore();
    if (saved && saved.end <= Date.now()) { M = saved; grade(true); return; }
    intro();
  };
})();
