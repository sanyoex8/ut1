/* 独学帳の自己テスト：ボタンを実際に押して、表示とエラーを確かめる（公開しない） */
(function () {
  var out = [], errs = [];
  window.addEventListener('error', function (e) { errs.push('error: ' + e.message + ' @' + String(e.filename || '').split('/').pop() + ':' + e.lineno); });
  var ce = console.error;
  console.error = function () { errs.push('console.error: ' + Array.prototype.join.call(arguments, ' ')); ce.apply(console, arguments); };
  function ok(name, cond, extra) { out.push((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' :: ' + extra : '')); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function vis(el) { return !!el && !el.closest('[hidden]'); }
  function qOf(sel) { var m = ($(sel).textContent.match(/[GS]\d{3}/) || [])[0]; return window.UTQ.filter(function (x) { return x.id === m; })[0]; }
  async function go(h) { location.hash = h; await sleep(40); }

  async function run() {
    try {
      ok('目次が9章', $$('#toc button').length === 9);
      ok('到達度の画面', !!$('#scope svg'));
      ok('日数の表示', /日/.test($('#days').textContent), $('#days').textContent);

      $$('#toc button')[4].click(); await sleep(40);
      ok('目次から第5章', vis($('#ch5')) && !vis($('#ch1')));
      $('#ch5 [data-next]').click(); await sleep(40);
      ok('次の章へで第6章', vis($('#ch6')) && location.hash === '#text/6', location.hash);
      $('#ch6 [data-quiz]').click(); await sleep(40);
      ok('章の問題ボタンで問題集', vis($('#quiz')) && $('#qf-ch').value === '6' && $$('#quiz .ch').length === 4);

      var n = 0, guard = 0, noRef = [], badPic = [], nPic = 0;
      while ($('#quiz .ch') && guard++ < 200) {
        var q = qOf('#quiz .qh span');
        if (q.cf) { nPic++; if ($$('#quiz .chs.fig4 .ch svg.as').length !== 4) badPic.push(q.id); }
        else if ($$('#quiz .ch svg').length) badPic.push(q.id + '（文の問題に図）');
        if (!!(q.fig || q.sc) !== !!$('#quiz figure svg')) badPic.push(q.id + '（問題の図）');
        var b = $$('#quiz .ch').filter(function (x) { return +x.getAttribute('data-k') === q.a; })[0];
        b.click(); n++;
        var t = $('#qex').textContent;
        if (!/正解/.test(t) || /不正解/.test(t)) { ok('正解の判定 ' + q.id, false, t.slice(0, 40)); break; }
        if (!$('#qex .ref') || $('#qex .ref').textContent.trim().length < 8) noRef.push(q.id);
        $('#qex [data-act=next]').click(); await sleep(5);
      }
      var n6 = window.UTQ.filter(function (x) { return x.ch === 6; }).length;
      ok('第6章を全部正解で解く', n === n6, n + '/' + n6);
      ok('結果が100 %', /100 %/.test($('#quiz').textContent));
      ok('答えの後に根拠が出る（第6章の全部）', noRef.length === 0, noRef.join(','));
      ok('図を選ぶ問題は、図が4つ出る（第6章）', badPic.length === 0 && nPic >= 3 && nPic === window.UTQ.filter(function (x) { return x.ch === 6 && x.cf; }).length, nPic + '問 ' + badPic.join(','));

      $('#qf-ch').value = '7'; $('#qf-p').value = ''; $('#qf-m').value = 'all'; $('#qf-go').click(); await sleep(5);
      var sawFig = 0, sawPic = 0, wrong = 0; guard = 0;
      while ($('#quiz .ch') && guard++ < 200) {
        var q2 = qOf('#quiz .qh span');
        if ((q2.fig || q2.sc) && $('#quiz figure svg')) sawFig++;
        if (q2.cf && $$('#quiz .chs.fig4 .ch svg.as').length === 4) sawPic++;
        $$('#quiz .ch').filter(function (x) { return +x.getAttribute('data-k') !== q2.a; })[0].click(); wrong++;
        if (!/不正解/.test($('#qex').textContent)) { ok('不正解の判定 ' + q2.id, false); break; }
        $('#qex [data-act=next]').click(); await sleep(5);
      }
      ok('第7章をわざと全部まちがえる', wrong === window.UTQ.filter(function (x) { return x.ch === 7; }).length, String(wrong));
      ok('走査グラフの図が出る', sawFig >= 3 && sawFig === window.UTQ.filter(function (x) { return x.ch === 7 && (x.fig || x.sc); }).length, String(sawFig));
      ok('図を選ぶ問題は、図が4つ出る（第7章）', sawPic >= 1 && sawPic === window.UTQ.filter(function (x) { return x.ch === 7 && x.cf; }).length, String(sawPic));
      var noFig = window.UTQ.filter(function (x) { return (x.fig || x.sc) && !/<svg[\s\S]*<\/svg>/.test(window.UTF.stem(x, window.UT.FIG)); }).map(function (x) { return x.id; });
      ok('図のある問題は、どれも図が描ける（斜角探触子の図は名前の番号が3つ）', noFig.length === 0 && window.UTQ.filter(function (x) { return x.fig === 'probe'; }).length === 1 && /［1］.*［2］.*［3］/.test(window.UT.FIG.probe()), noFig.join(','));
      ok('解き直しのボタン', !!$('#quiz [data-act=retry]'));
      $('#quiz [data-act=retry]').click(); await sleep(5);
      ok('解き直しが始まる', $$('#quiz .ch').length === 4);
      document.dispatchEvent(new KeyboardEvent('keydown', {key: '1', bubbles: true}));
      ok('キー1で答える', !!$('#qex .ex'));
      document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
      ok('Enterで次へ', $$('#quiz .ch').length === 4 && !$('#qex .ex'));
      $('#qf-ch').value = ''; $('#qf-m').value = 'ng'; $('#qf-go').click(); await sleep(5);
      ok('前回まちがえた問題で出せる', $$('#quiz .ch').length === 4);
      ok('到達度の画面に第6章100%', /100%/.test($('#scope').textContent));
      ok('目次に到達度', /100%/.test($('#toc').textContent));

      await go('#drill');
      ok('ドリルの問題', vis($('#drill')) && !!$('#drill .qt'));
      var types = $$('#dr-k option').map(function (o) { return o.value; });
      ok('ドリルの種類が22＋まぜる', types.length === 23 && window.UTDrillTypes.length === 22, String(types.length));
      var badT = [];
      for (var i = 1; i < types.length; i++) {
        for (var r = 0; r < 20; r++) {
          $('#dr-k').value = types[i]; $('#dr-k').dispatchEvent(new Event('change'));
          if (!$('#drill .qt') || /undefined|NaN/.test($('#drill').textContent)) { badT.push(types[i] + ':q'); break; }
          $('#dr-sh').click();
          if (!$('#drill .work') || /undefined|NaN|Infinity/.test($('#drill .work').textContent)) { badT.push(types[i] + ':w'); break; }
        }
      }
      ok('ドリル全種類の問題と解き方', badT.length === 0, badT.join(','));
      $('#dr-new').click(); $('#dr-in').value = 'abc'; $('#dr-ck').click();
      ok('数でない答えは受けない', /数値を入れて/.test($('#dr-res').textContent));
      $('#dr-in').value = '１２．５'; $('#dr-ck').click();
      ok('全角の数字も受ける', /あなたの答え：12\.5/.test($('#dr-res').textContent), $('#dr-res').textContent.slice(0, 50));
      $('#dr-k').value = 'dbr'; $('#dr-k').dispatchEvent(new Event('change'));
      var pm1 = !!$('#dr-pm'); $('#dr-in').value = '6'; if (pm1) $('#dr-pm').click(); var v1 = $('#dr-in').value; if (pm1) $('#dr-pm').click();
      ok('符号のボタンでマイナスを付け外し（dB）', pm1 && v1 === '-6' && $('#dr-in').value === '6', [pm1, v1, $('#dr-in').value].join(' '));
      $('#dr-in').value = '-8'; $('#dr-ck').click();
      ok('マイナスの答えを読む', /あなたの答え：−8　答え：[−\d]/.test($('#dr-res').textContent), $('#dr-res').textContent.slice(0, 50));
      $('#dr-k').value = 'wl'; $('#dr-k').dispatchEvent(new Event('change'));
      ok('マイナスにならない種類には符号のボタンを出さない', !$('#dr-pm'));

      await go('#mock');
      ok('模擬試験の案内', !!$('#mk-mode'));
      $('#mk-mode').value = 'half'; $('[data-mk=start]').click(); await sleep(5);
      ok('ハーフは35問', $$('#mock .grid button').length === 35, String($$('#mock .grid button').length));
      ok('残り時間60分', /^(60:00|59:5\d)$/.test($('#mk-time').textContent), $('#mk-time').textContent);
      for (var j = 0; j < 35; j++) {
        $$('#mock .ch')[0].click();
        var nx = $('#mock [data-mk=next]'); if (nx && !nx.disabled) nx.click();
      }
      ok('35問すべて回答', /回答 35 \/ 35/.test($('#mock .mbar').textContent), $('#mock .mbar').textContent.replace(/\s+/g, ' '));
      $$('#mock .grid button')[3].click();
      ok('番号から移動', /一般 4 \/ 20/.test($('#mock .qh').textContent), $('#mock .qh').textContent);
      $('#mock [data-mk=end]').click();
      ok('採点の確かめ', /採点しますか/.test($('#mock').textContent));
      $('#mock [data-mk=grade]').click(); await sleep(5);
      ok('採点の結果', /一般（70 %以上で合格）/.test($('#mock').textContent) && /専門（70 %以上で合格）/.test($('#mock').textContent));
      ok('結果の記録', window.UT.S.m.length === 1, String(window.UT.S.m.length));
      $('#mock [data-mk=again]').click();
      ok('これまでの結果の表', /これまでの結果/.test($('#mock').textContent));
      $('#mk-mode').value = 'full'; $('[data-mk=start]').click(); await sleep(5);
      ok('本番形式は70問', $$('#mock .grid button').length === 70);
      $$('#mock .ch')[1].click();
      var saved = null; try { saved = JSON.parse(localStorage.getItem('ut1-mock-v1')); } catch (e) { /* なし */ }
      ok('途中の控えが残る', !!saved && saved.ans.filter(function (a) { return a >= 0; }).length === 1);

      await go('#guide');
      ok('問題集と案内から、もとにした資料へ行ける', !!$('#v-guide a[href="#src"]') && !!$('#v-quiz a[href="#src"]'));
      $('#v-guide a[href="#src"]').click(); await sleep(40);
      ok('もとにした資料のページ', location.hash === '#src' && vis($('#v-src')) && $$('#srcs table').length === 2 && $$('#srcs a').length >= 40, $$('#srcs a').length + '件');
      var codes = {}, lost = [];
      window.UTQ.forEach(function (x) { if (!x.r || !x.r.length) lost.push(x.id); (x.r || []).forEach(function (c) { codes[c] = 1; }); });
      Object.keys(codes).forEach(function (c) { try { if (!window.UTR.one(c)) lost.push(c); } catch (e) { lost.push(c); } });
      ok('全部の問題に根拠があり、どれも資料の一覧にある', lost.length === 0, window.UTQ.length + '問・資料 ' + Object.keys(codes).length + ' ' + lost.join(','));
      var hosts = $$('#srcs a').map(function (a) { return a.hostname; }).filter(function (v, i, l) { return l.indexOf(v) === i; });
      ok('資料の行き先は、協会・JISC・保存庫だけ', hosts.every(function (h) { return /(^|\.)(jsndi\.jp|jisc\.go\.jp|web\.archive\.org)$/.test(h); }), hosts.join(' '));
      await go('#guide');
      ok('試験の案内', vis($('#v-guide')) && /一次試験までの計画/.test($('#v-guide').textContent) && /正答率が低かった題目/.test($('#v-guide').textContent));
      var st = null; try { st = JSON.parse(localStorage.getItem('ut1-study-v1')); } catch (e) { /* なし */ }
      ok('解いた記録が残る', !!st && Object.keys(st.h).length > 30, st ? String(Object.keys(st.h).length) : 'null');
      /* 3版目：間をあけた復習・暗記カード・覚え方 */
      var UT = window.UT, t1 = UT.addDays(1), td = UT.today();
      function once(c) { return window.UTQ.filter(function (x) { return x.ch === c; }).map(function (x) { return UT.S.h[x.id]; }).filter(function (h) { return h && h.n === 1; }); }
      var q6 = once(6), q7 = once(7);
      ok('正解した問題は明日の復習に', q6.length > 5 && q6.every(function (h) { return h.b === 1 && h.due === t1; }), q6.length + '問');
      ok('まちがえた問題も明日の復習に', q7.length > 5 && q7.every(function (h) { return h.b === 0 && h.due === t1; }), q7.length + '問');
      ok('記録の置き場の表示（端末）', /記録はこの端末の中に残ります/.test($('#v-quiz .note').textContent) && !!$('#v-quiz .note a[href="#data"]'), $('#v-quiz .note').textContent.slice(-40));
      ok('今日の復習の表示', /今日の復習（問題0・カード10）/.test($('#days').textContent), $('#days').textContent);
      await go('#quiz');
      $('#qf-ch').value = ''; $('#qf-p').value = ''; $('#qf-m').value = 'due'; $('#qf-go').click(); await sleep(5);
      ok('今日の復習が無いときの案内', /今日の復習はありません。次は/.test($('#quiz').textContent), $('#quiz').textContent.slice(0, 60));
      UT.S.h.G101 = {n: 1, c: 1, l: 1, t: 1, b: 2, due: '2000-01-01'};
      $('#qf-go').click(); await sleep(5);
      ok('期日の来た問題が今日の復習に出る', $$('#quiz .ch').length === 4 && /G101/.test($('#quiz .qh').textContent));
      var qa = qOf('#quiz .qh span');
      $$('#quiz .ch').filter(function (x) { return +x.getAttribute('data-k') === qa.a; })[0].click();
      ok('3段目で1週間後へ', UT.S.h.G101.b === 3 && UT.S.h.G101.due === UT.addDays(7) && /1週間後/.test($('#qex').textContent), UT.S.h.G101.b + ' ' + UT.S.h.G101.due);
      $('#qex [data-act=text]').click(); await sleep(40);
      ok('解説からテキストの章へ', location.hash === '#text/1' && vis($('#ch1')), location.hash);
      ok('覚え方の囲みが各章に', [1, 2, 3, 4, 5, 6, 7, 8, 9].every(function (n) { return $$('#ch' + n + ' .mem').length >= 1; }) && $$('#chapters .mem').length >= 25, String($$('#chapters .mem').length));

      await go('#cards');
      ok('カードが出る', vis($('#fc')) && !!$('#kcard [data-kc=show]'));
      ok('新しいカードは1日10枚', /1 \/ 10$/.test($('#fc .stat').textContent), $('#fc .stat').textContent);
      var tot = $$('#kbox .kcol b').reduce(function (s, b) { return s + (+b.textContent); }, 0);
      ok('覚え具合の帯に全カード', tot === window.UTC.length && window.UTC.length >= 150, tot + ' / ' + window.UTC.length);
      var idA = $('#fc').getAttribute('data-id');
      $('#kcard [data-kc=show]').click();
      ok('答えと3つのボタン', !!$('#fc .fcb') && $$('#fc .kg').length === 3);
      $('#fc .kg.ok').click();
      ok('覚えてたで明日に', !!UT.S.k[idA] && UT.S.k[idA].b === 1 && UT.S.k[idA].due === t1, JSON.stringify(UT.S.k[idA]));
      var idB = $('#fc').getAttribute('data-id');
      $('#kcard [data-kc=show]').click(); $('#fc .kg.ng').click();
      ok('忘れてたで今日もう一度', UT.S.k[idB].b === 0 && UT.S.k[idB].due === td && /3 \/ 11$/.test($('#fc .stat').textContent), $('#fc .stat').textContent);
      document.dispatchEvent(new KeyboardEvent('keydown', {key: ' ', bubbles: true}));
      ok('Spaceで答え', !!$('#fc .fcb'));
      document.dispatchEvent(new KeyboardEvent('keydown', {key: '3', bubbles: true}));
      ok('3キーで覚えてた', Object.keys(UT.S.k).length === 3 && !$('#fc .fcb'), String(Object.keys(UT.S.k).length));
      ok('今日の復習の数が減る', /カード8）/.test($('#days').textContent), $('#days').textContent);
      $('#kcard [data-kc=list]').click();
      ok('一覧に全カード', $$('#kcard .kl tbody tr').length === window.UTC.length, String($$('#kcard .kl tbody tr').length));
      var n2 = window.UTC.filter(function (c) { return c.ch === 2; }).length;
      $('#kl-ch').value = '2'; $('#kl-ch').dispatchEvent(new Event('change', {bubbles: true}));
      ok('章でしぼる', $$('#kcard .kl tbody tr').length === n2, String($$('#kcard .kl tbody tr').length));
      $('#kl-hide').click();
      ok('答えをかくす', $$('#kcard .kl tr.hid').length === n2);
      $$('#kcard .kl tr.hid')[0].click();
      ok('押すと答えが出る', $$('#kcard .kl tr.hid').length === n2 - 1);
      $('#kcard [data-kc=back]').click();
      ok('カードにもどる', vis($('#fc')));
      await go('#text/3');
      $('#ch3 [data-cards]').click(); await sleep(40);
      ok('章の暗記カードボタン', location.hash === '#cards' && vis($('#fc')) && /第3章/.test($('#fc .fch').textContent), location.hash + ' ' + ($('#fc .fch') ? $('#fc .fch').textContent : ''));
      ok('計画に毎日の復習', /今日の復習を10〜15分/.test($('#v-guide').textContent));
      var st3 = null; try { st3 = JSON.parse(localStorage.getItem('ut1-study-v1')); } catch (e) { /* なし */ }
      ok('カードの記録が残る', !!st3 && Object.keys(st3.k).length === 3 && st3.kn && st3.kn.n === 3, st3 ? JSON.stringify(st3.kn) : 'null');

      /* 6版目：claude.ai の外に置いた版。claude.ai に頼らないことと、記録を移す（書き出し・取り込み） */
      ok('claude.ai に頼らない', typeof window.claude === 'undefined' && !document.querySelector('meta[name^="claude:"]'));
      await go('#quiz');
      $('#v-quiz .note a[href="#data"]').click(); await sleep(40);
      ok('記録を移す画面が開く', location.hash === '#data' && vis($('#v-data')) && !vis($('#v-quiz')), location.hash);
      var X = UT.xfer, code = $('#xp-out').value;
      ok('書き出しの文字', /^UT1R1:[0-9a-z]+:[A-Za-z0-9+\/]+=*$/.test(code), code.slice(0, 24) + '…（' + code.length + '字）');
      ok('書き出しの数', /^この端末の記録：問題 \d+ 問・カード 3 枚・ドリル \d+ 種・模擬試験 \d+ 回$/.test($('#xp-n').textContent), $('#xp-n').textContent);
      var back = X.parseCode(code);
      ok('書き出しを読み戻せる', !!back.rec && JSON.stringify(back.rec.h) === JSON.stringify(UT.S.h) && JSON.stringify(back.rec.k) === JSON.stringify(UT.S.k));
      ok('途中で切れた文字は読まない', !!X.parseCode(code.slice(0, -8)).err);
      var mid = code.length - 6, alt = code.slice(0, mid) + (code.charAt(mid) === 'A' ? 'B' : 'A') + code.slice(mid + 1);
      ok('1字変わった文字は読まない', !!X.parseCode(alt).err);
      ok('空のままは読まない', /貼ってから/.test(X.parseCode('  ').err || ''));
      $('#xp-copy').click(); await sleep(1700);
      ok('写すボタンの知らせ', /写しました|全部選んで/.test($('#xp-st').textContent), $('#xp-st').textContent);
      var nH = Object.keys(UT.S.h).length, g6 = window.UTQ.filter(function (x) { return x.ch === 6; })[0].id, keep = JSON.stringify(UT.S.h[g6]);
      var other = {v: 1, h: {}, k: {}, d: {}, m: [{t: 1700000000000, mode: 'full', g: 80, s: 75, pass: true}], kn: null};
      other.h.S999 = {n: 2, c: 2, l: 1, t: Date.now() + 60000, b: 2, due: '2099-01-01'};
      other.h[g6] = {n: 9, c: 0, l: 0, t: 1, b: 0, due: '2000-01-01'};
      $('#im-in').value = X.encode(other); $('#im-go').click(); await sleep(20);
      ok('取り込みの知らせ', /^取り込みました/.test($('#im-st').textContent) && !$('#im-st').classList.contains('ng'), $('#im-st').textContent);
      ok('無かった問題が足される', !!UT.S.h.S999 && Object.keys(UT.S.h).length === nH + 1, String(Object.keys(UT.S.h).length));
      ok('あとから解いた方の記録が残る', JSON.stringify(UT.S.h[g6]) === keep);
      ok('模擬試験の点も足される', UT.S.m.some(function (x) { return x.t === 1700000000000; }));
      var st4 = null; try { st4 = JSON.parse(localStorage.getItem('ut1-study-v1')); } catch (e) { /* なし */ }
      ok('取り込んだ記録が端末に残る', !!st4 && !!st4.h.S999);
      $('#im-go').click(); await sleep(20);
      ok('同じ物を2回取り込んでも増えない', /同じでした/.test($('#im-st').textContent) && Object.keys(UT.S.h).length === nH + 1, $('#im-st').textContent);
      $('#im-in').value = 'これは記録ではない'; $('#im-go').click(); await sleep(5);
      ok('まちがった文字は知らせて止める', $('#im-st').classList.contains('ng') && /形ではありません/.test($('#im-st').textContent) && !!UT.S.h.S999);
      var dt = new DataTransfer(), fi = $('#im-file');
      dt.items.add(new File([X.encode({v: 1, h: {S998: {n: 1, c: 1, l: 1, t: Date.now() + 90000, b: 1, due: '2099-01-01'}}, k: {}, d: {}, m: [], kn: null}) + '\n'], 'ut1-kiroku.txt', {type: 'text/plain'}));
      fi.files = dt.files; fi.dispatchEvent(new Event('change', {bubbles: true})); await sleep(150);
      ok('ファイルから取り込む', !!UT.S.h.S998 && /^取り込みました/.test($('#im-st').textContent), $('#im-st').textContent);
      ok('ファイルで保存のボタン', !!$('#xp-file') && vis($('#xp-file')));
      ok('ホーム画面に置く案内', /ホーム画面に追加/.test($('#v-data').textContent));
      ok('フッターに非公式の一文', /非公式の教材/.test($('footer').textContent) && !!$('footer a[href="#data"]'));

      await go('#text/9');
      ok('第9章', vis($('#ch9')));
      ok('横にはみ出さない', document.documentElement.scrollWidth <= window.innerWidth + 1, document.documentElement.scrollWidth + ' / ' + window.innerWidth);
    } catch (e) {
      errs.push('test threw: ' + e.message + ' ' + String(e.stack || '').split('\n')[1]);
    }
    var pre = document.createElement('pre');
    pre.id = 'testout';
    pre.textContent = '@@BEGIN\n' + out.concat(errs.length ? errs : ['エラーなし']).join('\n') + '\n@@END';
    document.body.appendChild(pre);
  }
  window.addEventListener('load', function () { setTimeout(run, 150); });
})();
