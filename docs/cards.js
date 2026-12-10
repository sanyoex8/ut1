/* 暗記カード：問いを見て思い出してから答えを見る。覚えていたら 1日→3日→1週→2週→1か月 と間をあけて出す */
(function () {
  'use strict';
  var U = window.UT; if (!U) return;
  var $ = U.$, fmt = U.fmt, esc = U.esc;
  var CH = {1: '序論', 2: '超音波の性質', 3: '音場ときずのエコー・dB', 4: '探傷装置と探触子', 5: '試験片と探傷の準備', 6: '垂直探傷', 7: '斜角探傷', 8: '記録と資格', 9: '実技'};

  var C = window.UTC = [
    {id: 'K101', ch: 1, f: '表面に開口したきずだけを見つける試験は？', b: '浸透探傷試験（PT）。多孔質でなければ材料を問わない。'},
    {id: 'K102', ch: 1, f: '磁気探傷試験（MT）が使えない材料の例は？', b: 'オーステナイト系ステンレス鋼（磁石につかない）。MT は強磁性体だけ。', m: 'MT は「磁石につく材料」だけ。'},
    {id: 'K103', ch: 1, f: 'UT と RT、得意なきずの形のちがいは？', b: 'UT＝面状のきず（割れなど）、RT＝体積のあるきず（ブローホールなど）。', m: 'UT は「面」、RT は「体積」。'},
    {id: 'K104', ch: 1, f: 'レベル1・2・3の役割をひとことで。', b: 'レベル1＝指示書のとおりに探傷し、記録・報告する。レベル2＝技法を選び、指示書を書き、結果を解釈する。レベル3＝手順書を作り、規格を解釈する。', m: '1＝手、2＝頭、3＝決まり。'},
    {id: 'K105', ch: 1, f: 'レベル1が責任を負わないことは？', b: '方法・技法の選択と、結果の解釈・評価（レベル2以上の仕事）。'},
    {id: 'K106', ch: 1, f: 'JIS Z 2300・Z 2305・Z 2345 の中身は？', b: 'Z 2300＝非破壊試験用語、Z 2305＝技術者の資格及び認証、Z 2345＝標準試験片（STB）。', m: '00＝ことば、05＝人、45＝試験片。'},
    {id: 'K107', ch: 1, f: 'JIS Z 3060 と JIS G 0801 の中身は？', b: 'Z 3060＝鋼溶接部の超音波探傷試験方法、G 0801＝圧力容器用鋼板の超音波探傷検査方法。', m: 'Z 3000番台は溶接、G は鉄鋼。'},

    {id: 'K201', ch: 2, f: '超音波とは、何 Hz を超える音波？', b: '20 kHz（人の耳の上限）を超える音波。金属の探傷はおもに 1〜10 MHz。'},
    {id: 'K202', ch: 2, f: '縦波と横波、粒子が振動する向きは？', b: '縦波＝進む向きと同じ（疎密波）、横波＝進む向きと直角（せん断波）。', m: '縦波は人の列が押し合う波、横波は縄跳びの縄を振る波。'},
    {id: 'K203', ch: 2, f: '横波が伝わらないのはどこ？ なぜ？', b: '液体と気体（水・油・空気）。「ずれ」を支えられないから。横波は固体だけ。'},
    {id: 'K204', ch: 2, f: '鋼の縦波と横波の音速は？', b: '縦波 5900 m/s、横波 3230 m/s。', m: '横波は縦波の約0.55倍（半分より少し上）。'},
    {id: 'K205', ch: 2, f: 'アクリル樹脂（くさび）の縦波と、水の音速は？', b: 'アクリル 2730 m/s、水 約1480 m/s。', m: 'くさびの 2730 と鋼の横波の 3230 は、末尾が同じ「30」で500ちがい。'},
    {id: 'K206', ch: 2, f: '音速を決めるものは？ 変わらないものは？', b: '材料（弾性係数と密度）と波の種類で決まる。周波数や振動子の大きさでは変わらない。'},
    {id: 'K207', ch: 2, f: '波長の式と、鋼の縦波 5 MHz の波長は？', b: 'λ＝C／f。5900 ÷ 5,000,000 ＝ 1.18 mm。', m: '音速を km/s、周波数を MHz の数で割ると答えは mm：5.9 ÷ 5 ＝ 1.18。'},
    {id: 'K208', ch: 2, f: '表面波（レイリー波）の音速と、伝わる深さは？', b: '横波の約0.9倍。表面から約1波長の深さまで。'},
    {id: 'K209', ch: 2, f: '音響インピーダンスの式は？ よく反射するのはどんなとき？', b: 'Z＝ρ×C（密度×音速）。境界の両側で Z の差が大きいほどよく反射する。'},
    {id: 'K210', ch: 2, f: '鋼と空気の境界で反射する割合と、そのための対策は？', b: 'ほぼ100 %。だから接触媒質を入れて空気を追い出す。'},
    {id: 'K211', ch: 2, f: 'くさび（アクリル）から鋼へ入るときの第1臨界角・第2臨界角は？', b: '第1＝約27.6°（鋼中の縦波の屈折角が90°）、第2＝約57.7°（横波が90°）。その間なら鋼中は横波だけ。', m: 'sin^{−1}(2730÷5900) と sin^{−1}(2730÷3230)。語呂なら「ニーナナ・ロク、ゴーナナ・ナナ」。'},
    {id: 'K212', ch: 2, f: 'スネルの法則の式と、屈折角が大きくなる条件は？', b: 'sinα／C_{1}＝sinβ／C_{2}。入っていく先の音速が速いほど、屈折角は大きい。', m: '速い所へ入るほど大きく曲がる。'},

    {id: 'K301', ch: 3, f: '近距離音場限界距離の式は？', b: 'x_{0}＝D^{2}／4λ（D：振動子の直径、λ：波長）。', m: 'D は2乗で効く：直径2倍で x_{0} は4倍。'},
    {id: 'K302', ch: 3, f: '近距離音場限界距離が長くなるのは？', b: '振動子が大きいほど、周波数が高い（波長が短い）ほど長い。'},
    {id: 'K303', ch: 3, f: '指向角の式と、ビームが鋭くなる条件は？', b: 'sinφ_{0}＝1.22λ／D。周波数を高く（λ を小さく）、振動子を大きく（D を大きく）。', m: 'x_{0} が長くなる条件では、φ_{0} は小さくなる。'},
    {id: 'K304', ch: 3, f: '周波数を低くするのは、どんなとき？', b: '結晶粒が粗い（減衰が大きい）・表面が粗い・伝搬距離が長いとき。', m: '粗い・長い・弱まる → 低く。'},
    {id: 'K305', ch: 3, f: '減衰の3つの原因は？', b: '拡散（ビームが広がる）・散乱（結晶粒で散る）・吸収（熱に変わる）。'},
    {id: 'K306', ch: 3, f: '距離が2倍になると、底面エコーと小さいきずのエコーは何 dB 下がる？', b: '底面 約6 dB（距離に反比例）、小さいきず 約12 dB（距離の2乗に反比例）。', m: '底面は鏡で広がり1回分、小さいきずは行きと帰りの2回分。'},
    {id: 'K307', ch: 3, f: 'dB の式と、関数電卓で使うキーは？', b: 'dB＝20 log_{10}(H_{1}／H_{2})。log キー（常用対数）。ln は使わない。'},
    {id: 'K308', ch: 3, f: 'エコー高さ ×2・×4・×10・×1/2 は何 dB？', b: '＋6・＋12・＋20・－6 dB。', m: '掛け算は dB の足し算：×4＝6＋6、×20＝6＋20。'},
    {id: 'K309', ch: 3, f: '小さい円板状のきずで、面積が2倍・直径が2倍になるとエコーは？', b: '面積2倍で＋6 dB、直径2倍（面積4倍）で＋12 dB。エコー高さはきずの面積に比例。'},
    {id: 'K310', ch: 3, f: '林状エコーの原因と対策は？', b: '粗い結晶粒による散乱。周波数を下げる（ゲインを変えても直らない）。'},

    {id: 'K401', ch: 4, f: 'Aスコープの横軸と縦軸は？', b: '横軸＝ビーム路程（時間）、縦軸＝エコー高さ。'},
    {id: 'K402', ch: 4, f: '増幅直線性と時間軸直線性は、それぞれ何の正確さ？', b: '増幅直線性＝縦軸（エコー高さ）、時間軸直線性＝横軸（距離・位置）。', m: '増える高さは縦、時は横に流れる。'},
    {id: 'K403', ch: 4, f: '遠距離分解能・近距離分解能・方位分解能とは？', b: '遠距離＝遠くで距離の近い2つ、近距離＝探触子の近くで送信パルスなどときず、方位＝同じ距離で横に並ぶ2つ、を分けて見る力。'},
    {id: 'K404', ch: 4, f: '不感帯とは？ 小さくするには？', b: '送信パルスの幅のため、探触子のすぐ近くできずエコーを見分けられない範囲。周波数を高くしてパルスを短くするか、二振動子探触子を使う。'},
    {id: 'K405', ch: 4, f: '斜角探触子をつくる3つの部分は？', b: '振動子・くさび（アクリル樹脂）・吸音材。振動子が出すのは縦波で、鋼の中で横波に変わる。', m: '斜角には「くさびと吸音材」。垂直は前面板・振動子・ダンパ。'},
    {id: 'K406', ch: 4, f: '二振動子垂直探触子が向く探傷は？', b: '表面近くのきず・薄板・厚さ測定（不感帯が小さい）。遠くは感度が下がる。'},
    {id: 'K407', ch: 4, f: '探触子の表示「5Z10×10A70」の意味は？', b: '5 MHz・PZT（Z）・振動子 10 mm×10 mm・斜角（A）・屈折角 70°。', m: '周波数 → 材料 → 大きさ → 形式 → 屈折角の順。N は垂直。'},
    {id: 'K408', ch: 4, f: 'リジェクションを使わない理由は？', b: '小さい信号を切り捨てるので、増幅直線性が損なわれるから（0又は断にする）。'},
    {id: 'K409', ch: 4, f: '接触媒質のグリセリンとマシン油、伝達効率が良いのは？', b: 'グリセリン。感度調整と探傷では同じ接触媒質を使う。'},

    {id: 'K501', ch: 5, f: 'STB-N1 の標準穴は？', b: '直径 5.6 mm の平底穴。鋼板の垂直探傷の感度調整に使う。', m: 'N1 は「ゴロク」。'},
    {id: 'K502', ch: 5, f: 'STB-A1 で調整する3つは？', b: '入射点（R100 の円弧）・STB屈折角・測定範囲。', m: 'A1 は位置合わせ、A2 は感度合わせ。使う順も A1 → A2。'},
    {id: 'K503', ch: 5, f: 'STB-A2 の標準穴と使い道は？', b: 'φ4×4 mm。斜角探傷の感度調整と、区分線を作るのに使う。', m: 'A2 は「ヨンヨン」。'},
    {id: 'K504', ch: 5, f: 'RB-41A で区分線を作る反射源は？', b: 'φ3.0 mm の横穴（JIS Z 3060 の対比試験片）。', m: 'こじつけ：41 の 4－1＝3。'},
    {id: 'K505', ch: 5, f: 'STB と RB のちがいは？', b: 'STB＝JIS Z 2345 で決められた標準試験片。RB＝試験体と同等の材料などで作る対比試験片。'},
    {id: 'K506', ch: 5, f: '厚さ 25 mm・測定範囲 125 mm・50目盛のとき、B_{2} は何目盛に出る？', b: '20目盛（1目盛＝2.5 mm、B_{2} のビーム路程は 50 mm）。', m: '目盛＝ビーム路程 ÷（測定範囲 ÷ 目盛の数）。'},
    {id: 'K507', ch: 5, f: '感度調整と感度補正のちがいは？', b: '調整＝基準の反射源のエコーを指定の高さに合わせる。補正＝試験片と試験体の表面の粗さや曲率の違いによる損失の差を補う。', m: '調整は「基準に合わせる」、補正は「差を埋める」。'},

    {id: 'K601', ch: 6, f: 'JIS G 0801 で、板厚ごとに使う探触子は？', b: '13 mm 未満＝二振動子、13〜60 mm＝二振動子又は垂直、60 mm を超える＝垂直。', m: '薄い板は二振動子、厚い板は垂直、その間はどちらでも。'},
    {id: 'K602', ch: 6, f: 'JIS G 0801 の軽きず・中きず・重きずの境目は？', b: '25 %＜F_{1}≦50 %＝軽きず○、50 %＜F_{1}≦100 %＝中きず△、100 %＜F_{1}＝重きず×。', m: '25・50・100 の倍々。'},
    {id: 'K603', ch: 6, f: 'B_{F} と B_{G} のちがいは？', b: 'B_{F}＝きずのある位置の底面エコー、B_{G}＝健全部の底面エコー。', m: 'G を Good（健全）と読むと覚えやすい。'},
    {id: 'K604', ch: 6, f: 'G_{F}＝52 dB、G_{B}＝46 dB のとき、F／B_{F} は？', b: 'G_{B}－G_{F}＝46－52＝－6 dB。', m: '多くゲインを要した方が低い。'},
    {id: 'K605', ch: 6, f: '6 dB 低下法とは？', b: '最大エコーから 6 dB 下がる（半分になる）所まで探触子を動かし、その範囲をきずの広がりとみなす。振動子より大きいきずに使う。'},
    {id: 'K606', ch: 6, f: '垂直探傷で、きずの平面位置を測るときの注意は？', b: '基準から探触子の側面までを測り、探触子の半径を足す（きずの真上にあるのは探触子の中心）。'},
    {id: 'K607', ch: 6, f: '遅れエコーとは？', b: '細長い試験体で、側面でモード変換した波が底面エコーより後ろに出るもの。きずと見誤らない。'},
    {id: 'K608', ch: 6, f: '厚さの式と、鋼で往復 8.0 μs のときの厚さは？', b: 't＝C×T÷2。5900×8.0×10^{−6}÷2＝23.6 mm。', m: '音速 km/s × 時間 μs ＝ mm：5.9×8.0＝47.2、往復なので ÷2。'},
    {id: 'K609', ch: 6, f: '厚さ計で、音速を実際より大きく設定すると？', b: '実際より厚く表示される。'},
    {id: 'K610', ch: 6, f: 'きず以外で底面エコーが下がる原因は？', b: '表面の粗さ・底面が平行でない・接触不良など。きずと見分ける。'},

    {id: 'K701', ch: 7, f: '直射法の深さ d と探触子距離 y の式は？', b: 'd＝W cosθ、y＝W sinθ。', m: 'θ は縦の線から測る角。だから縦（深さ）は cos、横は sin。'},
    {id: 'K702', ch: 7, f: '一回反射法の深さの式は？', b: 'd＝2t－W cosθ。', m: '底面を鏡にすると、きずは下にもう1枚ある板の中に映る。だから 2t から引く。'},
    {id: 'K703', ch: 7, f: 'W_{0.5S} と W_{1.0S} の式は？', b: 'W_{0.5S}＝t／cosθ、W_{1.0S}＝2t／cosθ。'},
    {id: 'K704', ch: 7, f: 'cos45°・cos60°・cos70° は？', b: '0.707・0.500・0.342。', m: 'cos60°はちょうど半分。'},
    {id: 'K705', ch: 7, f: '板厚 20 mm・屈折角 70°・W＝90 mm。直射か一回反射か、深さは？', b: 'W_{0.5S}＝20÷0.342≒58.5 mm、W_{1.0S}≒117 mm なので一回反射。d＝40－90×0.342≒9.2 mm。'},
    {id: 'K706', ch: 7, f: 'M線・L線は H線から何 dB 下？', b: 'M線＝H線－6 dB、L線＝H線－12 dB（M線－6 dB）。', m: '6 dB ずつ＝高さは半分ずつ。'},
    {id: 'K707', ch: 7, f: 'エコー高さの領域 I〜IV の決め方は？', b: 'L線以下＝I、L線を超えM線以下＝II、M線を超えH線以下＝III、H線を超える＝IV。', m: '領域の数字＝超えた線の数＋1。'},
    {id: 'K708', ch: 7, f: 'L検出レベルと M検出レベル、小さいきずまで拾うのは？', b: 'L検出レベル（L線を超えるエコーを対象にする）。'},
    {id: 'K709', ch: 7, f: '指示長さの測り方は？', b: 'エコーが最大になる位置で左右走査し、検出レベルの線を超えている範囲の探触子の移動距離。首振りはしない。'},
    {id: 'K710', ch: 7, f: '断続するきずを1つのきずとみなす条件は？', b: '間隔が、大きい方のきずの指示長さ以下のとき。間隔も含めて1つ（例：15＋10＋20＝45 mm）。'},
    {id: 'K711', ch: 7, f: '前後・左右・首振り・振子走査の主な使い道は？', b: '前後＝探す・エコーを最大にする、左右＝指示長さを測る、首振り＝きずの向きに合わせる、振子＝きずの形を調べる。'},
    {id: 'K712', ch: 7, f: 'STB-A1 で入射点と STB屈折角を求める方法は？', b: '入射点＝R100 の円弧のエコーが最大の位置で、円弧の中心の刻みに当たる点。STB屈折角＝穴のエコーが最大の位置で、入射点の位置の目盛を読む。'},

    {id: 'K801', ch: 8, f: '受験の前に要る訓練と、認証の前に要る経験は？', b: '訓練 40時間（過去5年以内）と、経験 3か月。', m: '勉強が先（40時間）、仕事が後（3か月）。'},
    {id: 'K802', ch: 8, f: '一次試験の合格基準は？', b: '一般・専門のそれぞれで 70 %以上を同時に。'},
    {id: 'K803', ch: 8, f: '視力の条件（近方視力）は？', b: '30 cm 以上離して Jaeger 1 相当の文字が読める（矯正してよい）。雇用主が証明（過去1年以内）。', m: 'J1 を 30 cm。'},
    {id: 'K804', ch: 8, f: '資格の有効期間と、更新・再認証の時期は？', b: '有効5年。5年目に更新、10年目に再認証。'},
    {id: 'K805', ch: 8, f: '二次試験で、その試験体が不合格になる見落としは？', b: '報告の義務のある不連続部の見落とし。合格は試験体ごとに 70 %以上。'},
    {id: 'K806', ch: 8, f: '探傷の記録に残す装置のことは？', b: '探傷器と探触子の機種と製造番号、ケーブル、接触媒質、使った試験片。'},

    {id: 'K901', ch: 9, f: '実技の斜角探傷の流れは？', b: 'STB-A1（入射点→屈折角→測定範囲）→ STB-A2（区分線）→ 屈折角と板厚を入力 → 探す → W・y・d を読む → 領域を決める → 指示長さを測る。', m: 'A1・A2・入れて・探して・読んで・分けて・測る。'},
    {id: 'K902', ch: 9, f: '実技の角材で答える3つは？', b: 'きずの位置（半径を足す）・深さ・F／B_{F}（G_{B}－G_{F}）。'},
    {id: 'K903', ch: 9, f: '実技の板材で答えるのは？ 走査の注意は？', b: 'きずの位置・深さと、JIS G 0801 の分類（○△×）。全面を少しずつ重ねて走査する。'},
    {id: 'K904', ch: 9, f: '実技の時間の配分は？', b: '角材 15分・板材 15分・溶接部 30分、データの整理と答案 40分（合わせて100分）。'}
  ];

  var NEWMAX = 10;
  var COLS = [['まだ', 'k0'], ['1日', 'k1'], ['3日', 'k2'], ['1週', 'k3'], ['2週', 'k4'], ['1か月', 'k5']];
  var box = $('#kcard'), strip = $('#kbox');
  if (!box) return;
  var SS = null, listOn = false, LS = {ch: 0, hide: false};

  function byId(id) { for (var i = 0; i < C.length; i++) if (C[i].id === id) return C[i]; return null; }
  function rec(id) { return U.S.k[id]; }
  function newToday() { var kn = U.S.kn; return kn && kn.d === U.today() ? (+kn.n || 0) : 0; }
  function dueIds(ch) {
    var t = U.today();
    return C.filter(function (c) { var r = rec(c.id); return (!ch || c.ch === ch) && r && (!r.due || r.due <= t); })
      .sort(function (a, b) { var ra = rec(a.id), rb = rec(b.id); return ((ra.due || '') < (rb.due || '') ? -1 : (ra.due || '') > (rb.due || '') ? 1 : 0) || ((ra.b || 0) - (rb.b || 0)); })
      .map(function (c) { return c.id; });
  }
  function newIds(ch) { return C.filter(function (c) { return (!ch || c.ch === ch) && !rec(c.id); }).map(function (c) { return c.id; }); }
  function todayIds() { return dueIds(0).concat(newIds(0).slice(0, Math.max(0, NEWMAX - newToday()))); }
  function col(id) { var r = rec(id); return !r ? 0 : Math.max(1, Math.min(5, r.b || 0)); }
  function when(id) { var r = rec(id); return !r ? 'まだ' : (!r.due || r.due <= U.today()) ? '今日' : U.md(r.due); }

  /* 0＝忘れてた（今日もう一度）、1＝あやしい（明日）、2＝覚えてた（1日→3日→1週→2週→1か月） */
  function grade(id, g) {
    var old = rec(id), r = old || {n: 0, b: 0}, b = old ? (+old.b || 0) : 0;
    r.n = (+r.n || 0) + 1; r.t = Date.now();
    r.b = g === 2 ? Math.min(b + 1, 5) : g === 1 ? Math.max(1, b) : 0;
    r.due = U.addDays(g === 0 ? 0 : g === 1 ? 1 : U.INT[r.b]);
    U.S.k[id] = r;
    if (!old) { if (!U.S.kn || U.S.kn.d !== U.today()) U.S.kn = {d: U.today(), n: 0}; U.S.kn.n++; }
    U.save();
  }

  function drawStrip() {
    if (!strip) return;
    var n = [0, 0, 0, 0, 0, 0];
    C.forEach(function (c) { n[col(c.id)]++; });
    var mx = Math.max.apply(null, n) || 1;
    strip.innerHTML = COLS.map(function (k, i) {
      return '<div class="kcol ' + k[1] + '"><div class="kbar"><i style="height:' + Math.round(n[i] / mx * 100) + '%"></i></div><b>' + n[i] + '</b><span>' + k[0] + '</span></div>';
    }).join('');
    var cap = $('#kcap');
    if (cap) cap.textContent = '右へ進むほど長く覚えているカード（' + C.length + '枚）。今日の分はあと ' + todayIds().length + '枚。';
  }

  function start(ch, more) {
    var q = more ? newIds(0).slice(0, NEWMAX) : ch ? dueIds(ch).concat(newIds(ch)) : todayIds();
    SS = {q: q, i: 0, shown: false, ch: ch || 0, cnt: [0, 0, 0], rq: {}, fin: false};
    listOn = false;
    render();
  }

  function cardHtml() {
    var c = byId(SS.q[SS.i]), r = rec(c.id);
    var h = '<div class="fc" id="fc" data-id="' + c.id + '">' +
      '<div class="fch"><span>第' + c.ch + '章・' + esc(CH[c.ch]) + (r ? '' : '・<b class="nw">新しいカード</b>') + '</span><span class="stat">' + (SS.i + 1) + ' / ' + SS.q.length + '</span></div>' +
      '<div class="fcq">' + fmt(c.f) + '</div>';
    if (!SS.shown) {
      h += '<div class="fcbtn"><button class="btn" type="button" data-kc="show">答えを見る</button><span class="note">答えを口に出すか、頭の中で言ってから押す</span></div>';
    } else {
      var up = Math.min((r ? +r.b || 0 : 0) + 1, 5);
      h += '<div class="fca"><div class="fcb">' + fmt(c.b) + '</div>' + (c.m ? '<div class="mem"><b>覚え方</b>' + fmt(c.m) + '</div>' : '') + '</div>' +
        '<div class="g3">' +
        '<button type="button" class="kg ng" data-kg="0">忘れてた<small>今日もう一度</small></button>' +
        '<button type="button" class="kg" data-kg="1">あやしい<small>明日</small></button>' +
        '<button type="button" class="kg ok" data-kg="2">覚えてた<small>' + U.after(U.INT[up]) + '</small></button></div>';
    }
    return h + '</div>';
  }

  function doneHtml() {
    var left = todayIds().length, nd = U.nextDue(U.S.k), rest = newIds(0).length, h = '<div class="fc done">';
    if (SS && SS.q.length) h += '<p class="fcq">今日の分、おわりました</p><p>' + SS.q.length + '枚（覚えてた ' + SS.cnt[2] + '・あやしい ' + SS.cnt[1] + '・忘れてた ' + SS.cnt[0] + '）</p>';
    else h += '<p class="fcq">' + (SS && SS.ch ? '第' + SS.ch + '章のカードは、今日の分がありません' : '今日のカードはありません') + '</p>';
    h += '<p>' + (nd ? '次は ' + U.md(nd.d) + 'に ' + nd.n + '枚。' : '') + 'まだ見ていないカードは ' + rest + '枚。</p><div class="nav2">';
    if (left) h += '<button class="btn" type="button" data-kc="today">今日の残り ' + left + '枚</button>';
    if (rest) h += '<button class="btn' + (left ? ' g' : '') + '" type="button" data-kc="more">新しいカードをあと ' + Math.min(NEWMAX, rest) + '枚</button>';
    return h + '<a class="btn g" href="#quiz">問題集の今日の復習へ</a></div></div>';
  }

  function listHtml() {
    var opts = '<option value="0">全部の章</option>' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (c) { return '<option value="' + c + '"' + (LS.ch === c ? ' selected' : '') + '>第' + c + '章 ' + esc(CH[c]) + '</option>'; }).join('');
    var good = C.filter(function (c) { return col(c.id) >= 3; }).length;
    var h = '<div class="klist"><div class="bar"><select id="kl-ch" aria-label="章">' + opts + '</select>' +
      '<label class="chk"><input type="checkbox" id="kl-hide"' + (LS.hide ? ' checked' : '') + '> 答えをかくす（押すと出る）</label>' +
      '<button class="btn g" type="button" data-kc="back">カードにもどる</button></div>' +
      '<p class="note">試験の前の見直し用。1週間以上覚えているカード：' + good + ' / ' + C.length + '枚。</p>';
    (LS.ch ? [LS.ch] : [1, 2, 3, 4, 5, 6, 7, 8, 9]).forEach(function (c) {
      h += '<h3>第' + c + '章 ' + esc(CH[c]) + '</h3><div class="scroll"><table class="kl"><thead><tr><th>問い</th><th>答え</th><th>覚え方</th><th class="r">次</th></tr></thead><tbody>' +
        C.filter(function (x) { return x.ch === c; }).map(function (x) {
          return '<tr data-id="' + x.id + '"' + (LS.hide ? ' class="hid"' : '') + '><td data-l="問い">' + fmt(x.f) + '</td>' +
            '<td data-l="答え" class="av"><span class="v">' + fmt(x.b) + '</span><span class="hv">押すと出る</span></td>' +
            '<td data-l="覚え方" class="av' + (x.m ? '' : ' nm') + '"><span class="v">' + (x.m ? fmt(x.m) : '－') + '</span><span class="hv">…</span></td>' +
            '<td data-l="次" class="r">' + when(x.id) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    });
    return h + '</div>';
  }

  function render() {
    drawStrip();
    if (listOn) { box.innerHTML = listHtml(); return; }
    if (!SS || SS.i >= SS.q.length) { if (SS) SS.fin = true; box.innerHTML = doneHtml(); return; }
    box.innerHTML = cardHtml() + '<div class="nav2"><button class="btn g" type="button" data-kc="list">一覧（直前まとめ）</button></div>';
    var fc = $('#fc');
    if (fc && fc.offsetParent && fc.getBoundingClientRect().top < 60) window.scrollTo(0, fc.getBoundingClientRect().top + window.pageYOffset - 70);
  }

  function show() {
    if (!SS || SS.fin || SS.shown || listOn) return;
    SS.shown = true; render();
    var b = $('#fc .kg.ok'); if (b) b.focus({preventScroll: true});
  }
  function answer(g) {
    if (!SS || SS.fin || !SS.shown || listOn) return;
    var id = SS.q[SS.i];
    grade(id, g); SS.cnt[g]++;
    if (g === 0 && (SS.rq[id] || 0) < 2) { SS.rq[id] = (SS.rq[id] || 0) + 1; SS.q.push(id); }
    SS.i++; SS.shown = false;
    render(); U.updAll();
  }

  box.addEventListener('click', function (e) {
    var t = e.target;
    var row = t.closest('tr.hid'); if (row) { row.classList.remove('hid'); return; }
    var b = t.closest('button'); if (!b) return;
    var g = b.getAttribute('data-kg'); if (g !== null) { answer(+g); return; }
    var a = b.getAttribute('data-kc');
    if (a === 'show') show();
    else if (a === 'list') { listOn = true; render(); U.toTop(); }
    else if (a === 'back') { listOn = false; if (!SS || SS.fin) start(0); else render(); U.toTop(); }
    else if (a === 'today') start(0);
    else if (a === 'more') start(0, true);
  });
  box.addEventListener('change', function (e) {
    if (e.target.id === 'kl-ch') { LS.ch = +e.target.value || 0; render(); }
    else if (e.target.id === 'kl-hide') { LS.hide = e.target.checked; render(); }
  });
  document.addEventListener('keydown', function (e) {
    if (U.view() !== 'cards' || listOn || !SS || SS.fin || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target; if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
    if (!SS.shown && (e.key === ' ' || e.key === 'Enter')) { show(); e.preventDefault(); }
    else if (SS.shown && /^[123]$/.test(e.key)) { answer(+e.key - 1); e.preventDefault(); }
  });

  U.cardsToday = function () { return todayIds().length; };
  U.onView.cards = function () {
    var ch = U.pendingCh; U.pendingCh = 0;
    if (ch) start(ch);
    else if (!SS || SS.fin) start(0);
    else render();
  };
  U.onSync = function () {
    if (U.view() !== 'cards') return;
    if (listOn || !SS || SS.fin) render(); else drawStrip();
  };
})();
