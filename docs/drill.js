/* 計算ドリル：数値が毎回変わる計算問題 */
(function () {
  'use strict';
  var G = typeof window !== 'undefined' ? window : globalThis;
  var D = Math.PI / 180;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  /* 四捨五入。2進数の端数で 1.615 が 1.61 にならないように、ごく小さい分を外側へ足してから丸める */
  function fx(v, n) { v = Number(v); return (v + (v < 0 ? -1 : 1) * 1e-9 * Math.max(1, Math.abs(v))).toFixed(n); }
  /* マイナスの数は、本文や問題と同じ「−」で見せる（答え合わせに使う a は数のまま） */
  function mn(s) { return String(s).replace(/(^|[^0-9A-Za-z])-(?=\d)/g, '$1−'); }
  function deg(s) { return Math.asin(s) / D; }
  function lg(v) { return Math.log(v) / Math.LN10; }
  var MED = [['鋼の縦波', 5900], ['鋼の横波', 3230], ['水', 1480], ['アクリル樹脂の縦波', 2730]];

  var TYPES = [
    {k: 'wl', n: '波長（λ＝C／f）', g: function () {
      var m = pick(MED), f = pick([1, 2, 2.25, 4, 5, 10]), a = m[1] / f / 1000;
      return {q: m[0] + '（音速 ' + m[1] + ' m/s）で、周波数 ' + f + ' MHz の超音波の波長は何 mm か。', a: a, d: 2, u: 'mm', t: Math.max(0.01, a * 0.01),
        w: 'λ＝C／f＝' + m[1] + ' ÷ (' + f + '×10^{6}) ＝ ' + fx(a / 1000, 6).replace(/0+$/, '') + ' m ＝ ' + fx(a, 2) + ' mm'};
    }},
    {k: 'x0', n: '近距離音場限界距離（x₀＝D²／4λ）', g: function () {
      var dd = pick([10, 14, 20, 28]), f = pick([2, 4, 5]), lam = 5.9 / f, a = dd * dd / (4 * lam);
      return {q: '鋼（縦波 5900 m/s）を、周波数 ' + f + ' MHz・振動子の直径 ' + dd + ' mm の垂直探触子で探傷する。近距離音場限界距離は何 mm か。', a: a, d: 1, u: 'mm', t: Math.max(0.2, a * 0.015),
        w: 'λ＝5900 ÷ (' + f + '×10^{6}) ＝ ' + fx(lam, 3) + ' mm\nx_{0}＝D^{2}／4λ＝' + dd + '^{2} ÷ (4×' + fx(lam, 3) + ') ＝ ' + (dd * dd) + ' ÷ ' + fx(4 * lam, 2) + ' ≒ ' + fx(a, 1) + ' mm'};
    }},
    {k: 'phi', n: '指向角（sinφ₀＝1.22λ／D）', g: function () {
      var dd = pick([10, 14, 20, 28]), f = pick([2, 4, 5]), lam = 5.9 / f, s = 1.22 * lam / dd, a = deg(s);
      return {q: '鋼（縦波 5900 m/s）を、周波数 ' + f + ' MHz・直径 ' + dd + ' mm の垂直探触子で探傷する。指向角 φ_{0}（sinφ_{0}＝1.22λ／D、度で表すと φ_{0}≒70λ／D）は何度か。', a: a, d: 1, u: '°', t: 0.2,
        w: 'λ＝5900 ÷ (' + f + '×10^{6}) ＝ ' + fx(lam, 3) + ' mm\nsinφ_{0}＝1.22 × ' + fx(lam, 3) + ' ÷ ' + dd + ' ＝ ' + fx(s, 4) + '\nφ_{0}＝sin^{−1}(' + fx(s, 4) + ') ≒ ' + fx(a, 1) + '°（φ_{0}≒70λ／D＝70 × ' + fx(lam, 3) + ' ÷ ' + dd + ' ≒ ' + fx(70 * lam / dd, 1) + '° でも、ほぼ同じ）'};
    }},
    {k: 'dbh', n: 'ゲインを変えた後のエコー高さ', g: function () {
      var dB, h0, a, tries = 0;
      do { dB = pick([-12, -10, -8, -6, -4, -2, 2, 4, 6, 8, 10, 12]); h0 = ri(4, 20) * 5; a = h0 * Math.pow(10, dB / 20); } while ((a > 100 || a < 5) && ++tries < 60);
      if (a > 100 || a < 5) { dB = -6; h0 = 80; a = h0 * Math.pow(10, dB / 20); }
      var r = Math.pow(10, dB / 20);
      return {q: 'エコー高さ ' + h0 + ' % のエコーがある。ゲインを ' + Math.abs(dB) + ' dB ' + (dB > 0 ? '上げる' : '下げる') + 'と、エコー高さは何 % になるか。', a: a, d: 1, u: '%', t: Math.max(0.6, a * 0.015),
        w: '高さの比＝10^{(' + dB + '÷20)} ＝ ' + fx(r, 3) + ' 倍\n' + h0 + ' × ' + fx(r, 3) + ' ≒ ' + fx(a, 1) + ' %' + (Math.abs(dB) === 6 ? '（6 dB は2倍・1/2倍）' : '')};
    }},
    {k: 'dbr', n: '2つのエコーの比（dB）', sg: 1, g: function () {
      var F, B; do { F = ri(2, 19) * 5; B = ri(4, 20) * 5; } while (F === B);
      var v = pick([['きずエコー', '底面エコー', 'F／B'], ['きずエコー', 'M線', 'M線との差'], ['エコーA', 'エコーB', 'A／B']]);
      var a = 20 * lg(F / B);
      return {q: v[0] + 'の高さが ' + F + ' %、' + v[1] + 'の高さが ' + B + ' % のとき、' + v[2] + 'は何 dB か（マイナスも付けて答える）。', a: a, d: 1, u: 'dB', t: 0.2,
        w: '20 log(' + F + ' ÷ ' + B + ') ＝ 20 × log(' + fx(F / B, 4) + ') ＝ 20 × (' + fx(lg(F / B), 4) + ') ≒ ' + fx(a, 1) + ' dB'};
    }},
    {k: 'tb', n: '目盛からビーム路程を読む', g: function () {
      var R = pick([50, 100, 125, 200, 250]), n = ri(3, 49), per = R / 50, a = per * n;
      return {q: '測定範囲 ' + R + ' mm（横軸 50 目盛）の表示器で、エコーが ' + n + ' 目盛の位置に現れた。ビーム路程は何 mm か。', a: a, d: 1, u: 'mm', t: 0.05,
        w: '1目盛＝' + R + ' ÷ 50 ＝ ' + per + ' mm\n' + n + ' × ' + per + ' ＝ ' + fx(a, 1) + ' mm'};
    }},
    {k: 'bn', n: '底面エコーが出る目盛', g: function () {
      var R, t, n, tries = 0;
      do { R = pick([50, 100, 125, 200, 250]); t = pick([10, 12.5, 20, 25, 40, 50]); n = ri(1, 5); } while (n * t > R && ++tries < 60);
      if (n * t > R) { R = 125; t = 25; n = 3; }
      var per = R / 50, a = n * t / per;
      return {q: '測定範囲 ' + R + ' mm（横軸 50 目盛）に調整した探傷器で、厚さ ' + t + ' mm の試験片を垂直探傷した。第' + n + '回目の底面エコー B_{' + n + '} は何目盛の位置に現れるか。', a: a, d: 1, u: '目盛', t: 0.05,
        w: 'B_{' + n + '} のビーム路程＝' + t + ' × ' + n + ' ＝ ' + (n * t) + ' mm\n1目盛＝' + R + ' ÷ 50 ＝ ' + per + ' mm\n' + (n * t) + ' ÷ ' + per + ' ＝ ' + fx(a, 1) + ' 目盛'};
    }},
    {k: 'thk', n: '往復の時間から厚さ', g: function () {
      var m = pick([['鋼', 5900], ['鋼', 5900], ['アルミニウム', 6300]]), T = ri(4, 80) / 2, a = m[1] * T / 2000;
      return {q: m[0] + '（縦波の音速を ' + m[1] + ' m/s とする）の厚さを測る。底面からのエコーが返るまでの往復の時間が ' + fx(T, 1) + ' μs であった。厚さは何 mm か。', a: a, d: 1, u: 'mm', t: Math.max(0.1, a * 0.005),
        w: 't＝C × T ÷ 2 ＝ ' + m[1] + ' × ' + fx(T, 1) + '×10^{−6} ÷ 2 ＝ ' + fx(a / 1000, 5) + ' m ＝ ' + fx(a, 1) + ' mm（往復なので2で割る）'};
    }},
    {k: 'snell', n: 'スネルの法則（くさびから鋼の横波へ）', g: function () {
      if (Math.random() < 0.5) {
        var al = ri(30, 50), s = 3230 / 2730 * Math.sin(al * D), a = deg(s);
        return {q: 'アクリル樹脂のくさび（縦波 2730 m/s）から鋼へ、入射角 ' + al + '° で超音波を入れた。鋼の中の横波（3230 m/s）の屈折角は何度か。', a: a, d: 1, u: '°', t: 0.5,
          w: 'sinβ＝(C_{2}／C_{1}) sinα＝(3230 ÷ 2730) × sin' + al + '° ＝ ' + fx(3230 / 2730, 4) + ' × ' + fx(Math.sin(al * D), 4) + ' ＝ ' + fx(s, 4) + '\nβ＝sin^{−1}(' + fx(s, 4) + ') ≒ ' + fx(a, 1) + '°'};
      }
      var be = pick([45, 60, 65, 70]), s2 = 2730 / 3230 * Math.sin(be * D), a2 = deg(s2);
      return {q: '鋼の中の横波（3230 m/s）の屈折角を ' + be + '° にしたい。アクリル樹脂のくさび（縦波 2730 m/s）での入射角は何度にすればよいか。', a: a2, d: 1, u: '°', t: 0.3,
        w: 'sinα＝(C_{1}／C_{2}) sinβ＝(2730 ÷ 3230) × sin' + be + '° ＝ ' + fx(2730 / 3230, 4) + ' × ' + fx(Math.sin(be * D), 4) + ' ＝ ' + fx(s2, 4) + '\nα＝sin^{−1}(' + fx(s2, 4) + ') ≒ ' + fx(a2, 1) + '°'};
    }},
    {k: 'crit', n: '臨界角', g: function () {
      var c = pick([['アクリル樹脂（縦波 2730 m/s）', '縦波', 2730, 5900, '第1臨界角'], ['アクリル樹脂（縦波 2730 m/s）', '横波', 2730, 3230, '第2臨界角'], ['水（1480 m/s）', '縦波', 1480, 5900, '第1臨界角'], ['水（1480 m/s）', '横波', 1480, 3230, '第2臨界角']]);
      var s = c[2] / c[3], a = deg(s);
      return {q: c[0] + 'から鋼へ超音波を斜めに入れる。鋼の中の' + c[1] + '（' + c[3] + ' m/s）の屈折角が 90° になる入射角（' + c[4] + '）は何度か。', a: a, d: 1, u: '°', t: 0.2,
        w: 'sinα＝C_{1} ÷ C_{2} ＝ ' + c[2] + ' ÷ ' + c[3] + ' ＝ ' + fx(s, 4) + '\nα＝sin^{−1}(' + fx(s, 4) + ') ≒ ' + fx(a, 1) + '°'};
    }},
    {k: 'ang', n: '斜角：直射の深さと探触子きず距離', g: function () {
      var th = pick([45, 60, 65, 70]), W = ri(20, 120), dep = Math.random() < 0.5, c = Math.cos(th * D), s = Math.sin(th * D);
      var a = dep ? W * c : W * s;
      return {q: '屈折角 ' + th + '° の斜角探触子で、直射法によりビーム路程 ' + W + ' mm の位置にきずエコーを得た。きずの' + (dep ? '深さ d' : '探触子きず距離 y（入射点からきずの真上までの距離）') + 'は何 mm か。', a: a, d: 1, u: 'mm', t: Math.max(0.2, a * 0.01),
        w: (dep ? 'd＝W cosθ＝' + W + ' × cos' + th + '° ＝ ' + W + ' × ' + fx(c, 3) : 'y＝W sinθ＝' + W + ' × sin' + th + '° ＝ ' + W + ' × ' + fx(s, 3)) + ' ≒ ' + fx(a, 1) + ' mm'};
    }},
    {k: 'skip', n: '斜角：スキップと一回反射の深さ', g: function () {
      var t = pick([10, 12, 15, 16, 19, 20, 22, 25, 28, 30, 32, 36, 40]), th = pick([45, 60, 65, 70]);
      var c = Math.cos(th * D), tn = Math.tan(th * D), w05 = t / c, w10 = 2 * t / c, kind = ri(0, 3);
      var head = '板厚 ' + t + ' mm の鋼板を屈折角 ' + th + '° の斜角探触子で探傷する。';
      if (kind === 0) return {q: head + '0.5 スキップのビーム路程 W_{0.5S} は何 mm か。', a: w05, d: 1, u: 'mm', t: Math.max(0.2, w05 * 0.01),
        w: 'W_{0.5S}＝t／cosθ＝' + t + ' ÷ ' + fx(c, 3) + ' ≒ ' + fx(w05, 1) + ' mm'};
      if (kind === 1) return {q: head + '1 スキップの距離 Y_{1.0S}（入射点から、ビームが底面で反射して試験面に戻る点までの、試験面に沿った距離）は何 mm か。', a: 2 * t * tn, d: 1, u: 'mm', t: Math.max(0.3, 2 * t * tn * 0.01),
        w: 'Y_{1.0S}＝2t tanθ＝2 × ' + t + ' × ' + fx(tn, 3) + ' ≒ ' + fx(2 * t * tn, 1) + ' mm'};
      var Rs = shuffleR([125, 250]), R = 0, per = 0, ok = [];
      for (var r = 0; r < Rs.length && !ok.length; r++) {
        R = Rs[r]; per = R / 50; ok = [];
        for (var n2 = 4; n2 <= 49; n2++) { var w = n2 * per; if (w >= 8 && w <= w10 - 1 && (kind !== 3 || w > w05 + 1)) ok.push(n2); }
      }
      if (!ok.length) return {q: head + '0.5 スキップのビーム路程 W_{0.5S} は何 mm か。', a: w05, d: 1, u: 'mm', t: Math.max(0.2, w05 * 0.01), w: 'W_{0.5S}＝t／cosθ＝' + t + ' ÷ ' + fx(c, 3) + ' ≒ ' + fx(w05, 1) + ' mm'};
      var n = pick(ok), W = n * per, direct = W <= w05, a = direct ? W * c : 2 * t - W * c;
      return {q: '板厚 ' + t + ' mm の溶接部を屈折角 ' + th + '° の斜角探触子で探傷した。測定範囲 ' + R + ' mm（横軸 50 目盛）で、きずエコーが ' + n + ' 目盛の位置に現れた。きずの深さは何 mm か。', a: a, d: 1, u: 'mm', t: 0.3,
        w: 'W＝' + per + ' × ' + n + ' ＝ ' + fx(W, 1) + ' mm\nW_{0.5S}＝' + t + ' ÷ ' + fx(c, 3) + ' ≒ ' + fx(w05, 1) + ' mm → ' + (direct ? 'W が W_{0.5S} 以下なので直射法' : 'W が W_{0.5S} より長いので一回反射法') + '\n' +
          (direct ? 'd＝W cosθ＝' + fx(W, 1) + ' × ' + fx(c, 3) : 'd＝2t－W cosθ＝' + (2 * t) + ' － ' + fx(W, 1) + ' × ' + fx(c, 3)) + ' ≒ ' + fx(a, 1) + ' mm'};
    }},
    {k: 'fbf', n: 'きずと底面の比（ゲインの値から）', sg: 1, g: function () {
      var gf = ri(30, 70), diff = pick([-20, -16, -14, -12, -10, -8, -6, -4, -2, 2, 4, 6]), gb = gf + diff, a = gb - gf;
      return {q: 'きずエコーを 80 % に合わせたときのゲインは ' + gf + ' dB、同じ探触子位置で底面エコーを 80 % に合わせたときのゲインは ' + gb + ' dB であった。F／B_{F} は何 dB か。', a: a, d: 0, u: 'dB', t: 0.05,
        w: 'F／B_{F}＝G_{B}－G_{F}＝' + gb + ' － ' + gf + ' ＝ ' + a + ' dB\n' + (a < 0 ? 'きずエコーの方がゲインを多く要した＝きずエコーの方が低いので、マイナス。' : 'きずエコーの方が少ないゲインで80 %になった＝きずエコーの方が高いので、プラス。')};
    }},
    {k: 'refl', n: '音圧反射率', g: function () {
      var Z = {'鋼': 45.4, '水': 1.5, 'アクリル樹脂': 3.2};
      var pr = pick([['鋼', '水'], ['水', '鋼'], ['鋼', 'アクリル樹脂'], ['アクリル樹脂', '鋼'], ['水', 'アクリル樹脂']]);
      var z1 = Z[pr[0]], z2 = Z[pr[1]], r = (z2 - z1) / (z2 + z1), a = Math.abs(r) * 100;
      return {q: pr[0] + '（Z＝' + z1 + '×10^{6} kg/(m^{2}·s)）から' + pr[1] + '（Z＝' + z2 + '×10^{6} kg/(m^{2}·s)）へ、超音波が境界に垂直に入る。音圧反射率の大きさは何 % か。', a: a, d: 1, u: '%', t: 0.6,
        w: 'r＝(Z_{2}－Z_{1})／(Z_{2}＋Z_{1})＝(' + z2 + '－' + z1 + ') ÷ (' + z2 + '＋' + z1 + ') ＝ ' + fx(r, 3) + '\n大きさは ' + fx(a, 1) + ' %' + (r < 0 ? '（マイナスは位相が反転することを表す）' : '')};
    }},
    {k: 'per', n: '周期（T＝1／f）', g: function () {
      var f = pick([1, 2, 2.25, 4, 5, 10]), a = 1 / f;
      return {q: '周波数 ' + f + ' MHz の超音波の周期は何 μs か。', a: a, d: 2, u: 'μs', t: 0.006,
        w: 'T＝1／f＝1 ÷ (' + f + '×10^{6}) 秒\nMHz の数のまま割ると μs で出る：1 ÷ ' + f + ' ≒ ' + fx(a, 2) + ' μs'};
    }},
    {k: 'dist', n: '距離とエコー高さ（底面・小さいきず）', g: function () {
      var bot = Math.random() < 0.5, X = [50, 60, 80, 100, 120, 150, 200, 300], x1, x2, h, r, a, tries = 0;
      do { x1 = pick(X); x2 = pick(X); h = ri(4, 20) * 5; r = x1 / x2; if (!bot) r *= r; a = h * r; } while ((x1 === x2 || a > 100 || a < 5) && ++tries < 80);
      if (x1 === x2 || a > 100 || a < 5) { x1 = 50; x2 = 100; h = 80; r = bot ? 0.5 : 0.25; a = h * r; }
      return {q: (bot ? '厚さ ' + x1 + ' mm の所の底面エコー高さが ' + h + ' % であった。同じ材料で厚さ ' + x2 + ' mm の所を探傷すると、底面エコー高さは何 % になるか' :
          '振動子より小さいきずのエコー高さが、距離 ' + x1 + ' mm で ' + h + ' % であった。同じきずが距離 ' + x2 + ' mm にあると、エコー高さは何 % になるか') + '（ゲインは同じで、どちらも近距離音場より十分に遠いとし、減衰は無視する）。', a: a, d: 1, u: '%', t: Math.max(0.5, a * 0.015),
        w: (bot ? '底面エコーは距離に反比例する：' + x1 + ' ÷ ' + x2 + ' ＝ ' + fx(r, 3) + ' 倍' : '小さいきずは距離の2乗に反比例する：(' + x1 + ' ÷ ' + x2 + ')^{2} ＝ ' + fx(r, 3) + ' 倍') + '\n' + h + ' × ' + fx(r, 3) + ' ≒ ' + fx(a, 1) + ' %'};
    }},
    {k: 'wp', n: '水浸法に要る水距離', g: function () {
      var t = ri(2, 20) * 5, a = t * 1480 / 5900;
      return {q: '厚さ ' + t + ' mm の鋼板（縦波 5900 m/s）を、水浸法（水 1480 m/s）で垂直探傷する。2回目の表面エコー S_{2} を底面エコー B_{1} より後ろに出すには、水距離を何 mm より長くすればよいか。', a: a, d: 1, u: 'mm', t: Math.max(0.1, a * 0.02),
        w: '水の中の往復の時間を、鋼板の中の往復の時間より長くする\n水距離 ＞ ' + t + ' × 1480 ÷ 5900 ≒ ' + fx(a, 1) + ' mm（板厚の約1／4）'};
    }},
    {k: 'side', n: '斜角：きずは溶接部の中心線のどちら側か', sg: 1, g: function () {
      var th = pick([45, 60, 65, 70]), W = ri(20, 90), s = Math.sin(th * D), y = W * s, k = Math.round(y) + pick([-8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8]), a = y - k;
      return {q: '屈折角 ' + th + '° の斜角探触子で溶接部を探傷した。最大エコーのビーム路程は ' + W + ' mm、探触子溶接部距離（入射点から溶接部の中心線まで）は ' + k + ' mm であった。きずは中心線から何 mm の所にあるか（中心線の向こう側をプラス、手前の探触子側をマイナスで答える）。', a: a, d: 1, u: 'mm', t: 0.3,
        w: 'y＝W sinθ＝' + W + ' × ' + fx(s, 3) + ' ≒ ' + fx(y, 1) + ' mm\ny － 探触子溶接部距離 ＝ ' + fx(y, 1) + ' － ' + k + ' ≒ ' + fx(a, 1) + ' mm → ' + (a > 0 ? 'y の方が長いので、中心線の向こう側' : 'y の方が短いので、手前（探触子側）')};
    }},
    {k: 'conv', n: '厚さ計：音速のちがいを直す', g: function () {
      if (Math.random() < 0.5) {
        var m = pick([['アクリル樹脂', 2730], ['アルミニウム', 6300], ['銅', 4700]]), t0 = ri(16, 80) / 2, ds = Math.round(t0 * 5900 / m[1] * 10) / 10, a = ds * m[1] / 5900;
        return {q: '音速を鋼の 5900 m/s に合わせた厚さ計で、' + m[0] + '（縦波 ' + m[1] + ' m/s）の板を測ると、' + fx(ds, 1) + ' mm と表示された。実際の厚さは何 mm か。', a: a, d: 1, u: 'mm', t: Math.max(0.1, a * 0.01),
          w: '実際の厚さ＝表示値 ×（実際の音速 ÷ 設定した音速）\n' + fx(ds, 1) + ' × ' + m[1] + ' ÷ 5900 ≒ ' + fx(a, 1) + ' mm\n' + (m[1] < 5900 ? '設定より遅い物は、厚く表示される。' : '設定より速い物は、薄く表示される。')};
      }
      var re = pick([10, 15, 20, 25]), d1 = Math.round(re / pick([0.94, 0.95, 0.96, 1.04, 1.05, 1.06]) * 10) / 10, d2 = ri(16, 90) / 2, K = re / d1, a2 = d2 * K;
      return {q: '音速を変えられない厚さ計で、試験体と同じ材質の、厚さ ' + fx(re, 1) + ' mm の試験片を測ると ' + fx(d1, 1) + ' mm と表示された。試験体の表示が ' + fx(d2, 1) + ' mm のとき、実際の厚さは何 mm か。', a: a2, d: 1, u: 'mm', t: Math.max(0.1, a2 * 0.01),
        w: '音速補正係数 K＝実際の厚さ ÷ 表示値＝' + fx(re, 1) + ' ÷ ' + fx(d1, 1) + ' ≒ ' + fx(K, 3) + '\n' + fx(d2, 1) + ' × ' + fx(K, 3) + ' ≒ ' + fx(a2, 1) + ' mm（差を足し引きするのではなく、比を掛ける）'};
    }},
    {k: 'coat', n: '塗膜の上から測った厚さ', g: function () {
      var tc = pick([0.5, 1, 1.5, 2]), vc = pick([2100, 2360, 2500]), sub = tc * 5900 / vc, ds = Math.round((ri(12, 60) / 2 + sub) * 10) / 10, a = ds - sub;
      return {q: '塗膜（厚さ ' + fx(tc, 1) + ' mm・縦波 ' + vc + ' m/s）の上から、鋼の音速 5900 m/s に合わせた厚さ計で測ると、' + fx(ds, 1) + ' mm と表示された。鋼だけの厚さは何 mm か。', a: a, d: 1, u: 'mm', t: 0.15,
        w: '塗膜は、鋼の音速で厚さに直されている：' + fx(tc, 1) + ' × 5900 ÷ ' + vc + ' ≒ ' + fx(sub, 2) + ' mm\n' + fx(ds, 1) + ' － ' + fx(sub, 2) + ' ≒ ' + fx(a, 1) + ' mm（塗膜の厚さを、そのまま引かない）'};
    }},
    {k: 'hole', n: '標準試験片の穴が出る目盛', g: function () {
      var k = ri(0, 2), R = pick([125, 250]), per = R / 50, th = k === 0 ? pick([60, 65, 70]) : k === 1 ? pick([75, 80]) : pick([45, 65, 70]), c = Math.cos(th * D);
      var W = k === 0 ? 30 / c - 25 : k === 1 ? 15 / c : 30 / c, a = W / per;
      return {q: '屈折角 ' + th + '° の斜角探触子で、' + ['STB-A1 の直径 50 mm の穴（中心の深さ 30 mm）を検出した。', 'STB-A1 の直径 1.5 mm の穴（深さ 15 mm）を検出した。穴の半径は無視する。', 'STB-A2（厚さ 15 mm）の φ4×4 mm の標準穴を、1スキップの位置で検出した。'][k] + '測定範囲 ' + R + ' mm（横軸 50 目盛）のとき、エコーは何目盛に現れるか。', a: a, d: 1, u: '目盛', t: 0.5,
        w: ['W＝30／cosθ－25＝30 ÷ ' + fx(c, 3) + ' － 25 ≒ ' + fx(W, 1) + ' mm（穴の手前の面ではね返るので、半径を引く）', 'W＝15／cosθ＝15 ÷ ' + fx(c, 3) + ' ≒ ' + fx(W, 1) + ' mm', 'W＝2×15／cosθ＝30 ÷ ' + fx(c, 3) + ' ≒ ' + fx(W, 1) + ' mm'][k] + '\n1目盛＝' + R + ' ÷ 50 ＝ ' + per + ' mm\n' + fx(W, 1) + ' ÷ ' + per + ' ≒ ' + fx(a, 1) + ' 目盛'};
    }},
    {k: 'pos', n: '斜角：きずの位置から探触子の位置', g: function () {
      var th, dp, of, y, a;
      do { th = pick([45, 60, 65, 70]); dp = ri(6, 24); of = pick([-6, -5, -4, -3, 3, 4, 5, 6]); y = dp * Math.tan(th * D); a = y - of; } while (a < 5);
      return {q: '溶接部の中心線より ' + Math.abs(of) + ' mm ' + (of > 0 ? '向こう側' : '手前（探触子側）') + '、深さ ' + dp + ' mm にあるきずを、屈折角 ' + th + '° の直射法で確かめたい。探触子溶接部距離（入射点から中心線まで）を何 mm にすればよいか。', a: a, d: 1, u: 'mm', t: Math.max(0.3, a * 0.01),
        w: '入射点からきずまで：y＝d tanθ＝' + dp + ' × ' + fx(Math.tan(th * D), 3) + ' ≒ ' + fx(y, 1) + ' mm\n中心線は、きずより ' + Math.abs(of) + ' mm ' + (of > 0 ? '手前なので引く' : '向こうなので足す') + '：' + fx(y, 1) + (of > 0 ? ' － ' : ' ＋ ') + Math.abs(of) + ' ≒ ' + fx(a, 1) + ' mm'};
    }}
  ];
  function shuffleR(a) { return Math.random() < 0.5 ? a.slice() : a.slice().reverse(); }
  TYPES.forEach(function (t) { var g = t.g; t.g = function () { var p = g(); p.w = mn(p.w); return p; }; });
  G.UTDrillTypes = TYPES; G.UTDrillFx = fx;

  var U = G.UT;
  if (!U || typeof document === 'undefined') return;
  var $ = U.$, sel = $('#dr-k'), box = $('#drill'), cur = null;
  if (!sel || !box) return;
  sel.innerHTML = '<option value="">全部まぜる</option>' + TYPES.map(function (t) { return '<option value="' + t.k + '">' + U.esc(t.n) + '</option>'; }).join('');

  function num(s) {
    s = String(s).replace(/[０-９．－＋]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[−‐ー–]/g, '-').replace(/[^0-9.+\-]/g, '');
    var v = parseFloat(s);
    return isFinite(v) ? v : NaN;
  }
  function newQ(focus) {
    var k = sel.value, t = k ? TYPES.filter(function (x) { return x.k === k; })[0] : pick(TYPES);
    cur = {t: t, p: t.g(), done: false};
    var s = U.S.d[t.k] || {n: 0, c: 0};
    box.innerHTML = '<div class="qh"><span>' + U.fmt(t.n) + '</span><span class="stat">この種類：' + s.c + ' / ' + s.n + ' 正解</span></div>' +
      '<div class="qt">' + U.fmt(cur.p.q) + '</div>' +
      '<div class="bar">' + (t.sg ? '<button class="btn g" id="dr-pm" type="button" aria-label="プラスとマイナスを切り替える">＋／－</button>' : '') +
      '<input id="dr-in" class="ans" inputmode="decimal" autocomplete="off" aria-label="答え"><span>' + U.esc(cur.p.u) + '</span>' +
      '<button class="btn" id="dr-ck" type="button">答え合わせ</button><button class="btn g" id="dr-sh" type="button">解き方を見る</button></div><div id="dr-res"></div>';
    if (focus) { var inp = $('#dr-in'); if (inp) inp.focus({preventScroll: true}); }
  }
  function check(show) {
    if (!cur || cur.done) return;
    var v = num($('#dr-in').value);
    if (!show && isNaN(v)) { $('#dr-res').innerHTML = '<p class="note">数値を入れてください。</p>'; return; }
    cur.done = true;
    var ok = !show && Math.abs(v - cur.p.a) <= cur.p.t;
    var s = U.S.d[cur.t.k] || {n: 0, c: 0}; s.n++; if (ok) s.c++; U.S.d[cur.t.k] = s; U.save();
    $('#dr-res').innerHTML = '<div class="ex" role="status"><b class="' + (ok ? '' : 'ng') + '">' + (show ? '答え' : ok ? '正解' : '不正解') + '</b>　' +
      (show ? '' : 'あなたの答え：' + U.esc(mn(v)) + '　') + '答え：' + mn(fx(cur.p.a, cur.p.d)) + ' ' + U.esc(cur.p.u) +
      '<div class="work">' + U.fmt(cur.p.w) + '</div></div><div class="nav2"><button class="btn" type="button" data-dr="next">次の問題</button></div>';
    $('#dr-in').disabled = true;
    var nb = box.querySelector('[data-dr=next]'); if (nb) nb.focus({preventScroll: true});
  }
  /* iPhone の数字のキーにはマイナスが無いので、ボタンで先頭のマイナスを付け外しする */
  function flip() {
    var inp = $('#dr-in'); if (!inp || inp.disabled) return;
    var v = inp.value.replace(/^\s+/, '');
    inp.value = /^[-−－‐ー–]/.test(v) ? v.replace(/^[-−－‐ー–]\s*/, '') : '-' + v;
    inp.focus({preventScroll: true});
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'dr-ck') check(false);
    else if (b.id === 'dr-sh') check(true);
    else if (b.id === 'dr-pm') flip();
    else if (b.getAttribute('data-dr') === 'next') newQ(true);
  });
  box.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'dr-in') { e.preventDefault(); check(false); } });
  $('#dr-new').addEventListener('click', function () { newQ(true); });
  sel.addEventListener('change', function () { newQ(false); });
  U.onView.drill = function () { if (!cur) newQ(false); };
})();
