/* 計算問題・図の問題・計算ドリルの全種類を、本の答えとは別の式で解き直す。使い方: node recalc.mjs <ut1 のフォルダ> */
import fs from 'node:fs'; import vm from 'node:vm';
const R = process.argv[2], d2r = Math.PI/180, sin=x=>Math.sin(x*d2r), cos=x=>Math.cos(x*d2r), tan=x=>Math.tan(x*d2r), as=x=>Math.asin(x)/d2r, dB=(a,b)=>20*Math.log10(a/b);
const ctx={window:{}}; ctx.window.window=ctx.window; vm.runInNewContext(fs.readFileSync(R+'/docs/data.js','utf8'),ctx);
const Q=Object.fromEntries(ctx.window.UTQ.map(q=>[q.id,q]));
const E={G208:5900/5e6*1e3,G209:3230/2e6*1e3,G213:100*Math.abs((1.5-45.4)/(1.5+45.4)),G217:as(3230/2730*sin(45)),G218:as(2730/3230*sin(60)),G219:as(2730/5900),
 G305:100/(4*1.18),G306:400/(4*2.95),G309:as(1.22*1.18/20),G316:80*10**(-6/20),G317:dB(100,25),G318:dB(36,90),G319:10**(-20/20),G404:32*125/50,S507:75/(125/50),S602:dB(40,100),S603:46-52,S613:5900*8e-6/2*1e3,
 S703:50*cos(70),S704:80*sin(60),S705:25/cos(70),S707:2*20-36*2.5*cos(70),S717:dB(64,40),
 /* 8版目で足した計算問題（遅れエコーの間隔 S635 は、0.76 を使わずに、側面で横波に変わって幅を渡る時間から出す） */
 G227:2*12.6e-3/6300*1e6,G229:1480/2e6*1e3,G326:as(1.22*(5900/5e6*1e3)/10),G328:dB(75,50),G329:80*10**(-3/20),S522:20*(4/2)**2,S635:50/2*Math.sqrt((5900/3230)**2-1),
 S644:12.5-1.0*5900/2360,S645:43.2*2730/5900,S646:38*20/19,S651:[2,1.5,1,0.8].filter((t,i)=>Math.abs([2,1.5,1.1,1.1][i]-t)<=0.1+1e-9).pop(),S659:26.5/25,S736:12*tan(70)+4,S738:15/cos(75)/(125/50),S739:(30/cos(65)-25)/(125/50),
 G221:1/(5e6)*1e6,G322:40*(100/200)**2,G324:80*(50/100),S622:dB(20,40),S624:40/5900*1480,S726:73-41};
const val=s=>{s=s.replace(/−/g,'-').replace(/＋/g,'').replace(/[^\d./\-]/g,'');return s.includes('/')?eval(s):parseFloat(s)};
let bad=0; for(const [id,v] of Object.entries(E)){const q=Q[id],vals=q.c.map(val),near=vals.map((x,i)=>[Math.abs(x-v),i]).sort((a,b)=>a[0]-b[0])[0][1],rel=Math.abs(vals[q.a]-v)/Math.max(1,Math.abs(v));const ok=near===q.a&&rel<0.03; if(!ok)bad++; console.log(ok?'ok':'★違う',id,v.toFixed(3),q.c[q.a]);}
{const left=Object.values(Q).filter(q=>q.calc&&!(q.id in E)&&!['G321','S723'].includes(q.id)).map(q=>q.id);if(left.length)bad++;
console.log('計算問題',Object.keys(E).length,'違い',bad, '印のある問題',Object.values(Q).filter(q=>q.calc).length,'確かめていない物',left.join(' ')||'なし（G321・S723 は下で見る）');}
/* 数だけでは比べられない問題 */
{
  const ng=[]; const ans=id=>Q[id].c[Q[id].a];
  const r=(5900/5e6)/(1480/5e6); if(!(Math.abs(r-4)<0.05&&ans('G321')==='約4倍'))ng.push('G321 '+r);
  const y=35*sin(70)-30; if(!(Math.abs(y-2.9)<0.05&&/約 2\.9 mm 向こう側/.test(ans('S723'))))ng.push('S723 '+y); const cosMiss=30-35*cos(70); if(Math.abs(cosMiss-18)>0.1)ng.push('S723 誤りの値 '+cosMiss);
  const cls=(t,l,reg)=>{const T=Math.min(60,Math.max(18,t)),k=reg==='IV'?[T/4,T/3,T/2]:[T/3,T/2,T];if(reg==='IV'&&t<=18)k.splice(0,3,4,6,9);return 1+k.filter(x=>l>x).length+'類'};
  if(ans('S725')!==cls(18,8,'III'))ng.push('S725 '+cls(18,8,'III')); if(cls(18,8,'IV')!=='3類')ng.push('S725 領域IV '+cls(18,8,'IV'));
  const row={3:-5,10:0,20:-3,40:-9},below=Object.keys(row).filter(k=>row[k]<-6); if(below.length!==1||ans('S512')!==below[0]+' mm')ng.push('S512 '+below);
  /* 図 scan2：描いた点から、L線の高さと 20 %・40 %・10 %・0 % の幅を読み直す */
  const app=fs.readFileSync(R+'/docs/app.js','utf8'),part=app.slice(app.indexOf('scan2: function')); const H=eval(part.match(/var H = (\[\[.*?\]\]);/)[1]),pts=eval(part.match(/var pts = (\[\[.*?\]\]);/)[1]);
  const at=(A,x)=>{for(let i=1;i<A.length;i++)if(x<=A[i][0])return A[i-1][1]+(A[i][1]-A[i-1][1])*(x-A[i-1][0])/(A[i][0]-A[i-1][0]);};
  const wid=(h)=>{let a=null,b=null;for(let i=1;i<pts.length;i++){const[p,q]=[pts[i-1],pts[i]];if(a===null&&p[1]<=h&&q[1]>h)a=p[0]+(q[0]-p[0])*(h-p[1])/(q[1]-p[1]);if(p[1]>h&&q[1]<=h)b=p[0]+(q[0]-p[0])*(h-p[1])/(q[1]-p[1]);}return b-a;};
  const L=at(H,20*125/50)/4,got=[wid(L),wid(40),wid(10),wid(0)].map(x=>Math.round(x*10)/10); if(L!==20||got.join()!=='32,20,40,48'||ans('S726')!=='32 mm')ng.push('S726 L='+L+' 幅='+got);
  const s1=app.slice(app.indexOf('scan1: function'),app.indexOf('scan2: function')),p1=eval(s1.match(/var pts = (\[\[.*?\]\]);/)[1]); pts.length=0; p1.forEach(x=>pts.push(x)); const w1=Math.round(wid(30)*10)/10; if(w1!==35||ans('S715')!=='35 mm')ng.push('S715 '+w1);
  console.log('読み取り・分類の問題 6 問','違い',ng.length,ng.join(' / '));
}
/* 8版目で足した、図を選ぶ問題・図を読む問題・言葉で答える問題 */
{
  const ng=[]; let n8=0; const ans=id=>Q[id].c[Q[id].a], is=(id,cond,got)=>{n8++; if(!cond)ng.push(id+' '+got);}, near=(a,b,t)=>Math.abs(a-b)<=t;
  const divs=(o)=>o.e.map(e=>e[0]/o.r*50);
  /* 図を選ぶ問題：図の位置と、解説に出す文（何目盛に…）が、4つとも合っているか */
  for(const q of Object.values(Q).filter(q=>q.cf)) q.cf.forEach((o,k)=>{const t=[];for(const m of q.c[k].matchAll(/([\d・と目盛]+?)目盛(?!より)/g))t.push(...m[1].split(/・|と|目盛/).filter(Boolean).map(Number));
    const a=t.slice().sort((x,y)=>x-y),b=divs(o).slice().sort((x,y)=>x-y).slice(0,a.length);is(q.id+' 図'+(k+1),a.length>0&&a.every((x,i)=>near(x,b[i],0.75)),a+' / '+divs(o).map(x=>x.toFixed(1)));});
  /* 正しい図の位置を、波の道筋から出す */
  const C=5900/3230, right=id=>divs(Q[id].cf[Q[id].a]);
  is('S633',near(right('S633')[0],80/2.5,0.2)&&near(right('S633')[1],100/2.5,0.2),right('S633'));
  const late=40/2*Math.sqrt(C*C-1); is('S634',[0,1,2,3].every(i=>near(right('S634')[i],(150+i*late)/5,0.3)),right('S634')+' 遅れ '+late.toFixed(1));
  /* 丸棒：縦波だけの三角形 3×(√3/2)d の半分と、途中が横波の二等辺三角形（2α＋β＝90°・sinβ＝sinα÷C） */
  const k8=1/C,sa=(-k8+Math.sqrt(k8*k8+8))/4,al=as(sa),be=90-2*al,c1=3*Math.sqrt(3)/4,c2=cos(al)+cos(be)*C/2;
  is('S636',near(c1,1.30,0.01)&&near(c2,1.67,0.02)&&near(right('S636')[1],c1*100/5,0.4)&&near(right('S636')[2],c2*100/5,0.4),right('S636')+' 係数 '+c1.toFixed(3)+' '+c2.toFixed(3));
  is('S737',near(right('S737')[0],2*15/cos(65)/2.5,0.2),right('S737'));
  is('S523',ans('S523')===100/5+'目盛と '+200/5+'目盛',ans('S523'));
  /* 標準試験片の寸法の表（JIS Z 2345-3・-4）。4つのうち1つだけが正しいか */
  {const G={V2:[20,2],V3:[30,2],V5:[50,2],V8:[80,2],'V15-1':[150,1],'V15-1.4':[150,1.4],'V15-2':[150,2],'V15-2.8':[150,2.8],'V15-4':[150,4],'V15-5.6':[150,5.6]};
   const t=Q.S526.c.map(c=>{let m=c.match(/STB-G (V[\d.\-]+) … 穴までの距離 ([\d.]+) mm、穴の直径 ([\d.]+) mm/);if(m)return G[m[1]][0]===+m[2]&&G[m[1]][1]===+m[3];m=c.match(/STB-(N1|A2) … 厚さ ([\d.]+) mm/);return +m[2]===(m[1]==='N1'?25:15)&&m[1]==='N1';});
   is('S526',t.filter(Boolean).length===1&&t[Q.S526.a],t);}
  is('S638',ans('S638')===Math.min(8,14).toFixed(1)+' mm',ans('S638')); is('S641',ans('S641')===Math.min(12.3,12.1)+' mm',ans('S641'));
  {const V={鋼:5900,ニッケル:5600,アルミニウム:6300,銅:4700},v=5900*20/18.7;is('S647',ans('S647')===Object.keys(V).sort((a,b)=>Math.abs(V[a]-v)-Math.abs(V[b]-v))[0],v.toFixed(0));}
  {const t=Q.S661.c.map(c=>{const v=parseFloat(c);return near(v,20,2)||near(v,5,0.5);});is('S661',t.filter(Boolean).length===1&&t[Q.S661.a],t);}
  is('S732',ans('S732')===[50,80,125,500].find(x=>x>=2*16/cos(70))+' mm',2*16/cos(70));
  {const W=29*2.5,h=16/cos(70),dp=W<=h?W*cos(70):2*16-W*cos(70),y=W*sin(70)-65;is('S733',W>h&&W<2*h&&ans('S733')==='深さ '+dp.toFixed(1)+' mm、中心より '+Math.abs(y).toFixed(1)+' mm '+(y>0?'向こう側':'探触子側'),dp.toFixed(2)+' '+y.toFixed(2));}
  /* 左右走査の図 S740：L線を超える範囲を、描いた点から読み直す */
  {const p=Q.S740.sc.p,L=Q.S740.sc.L,seg=[];let a=null;for(let i=1;i<p.length;i++){const[x,y]=[p[i-1],p[i]],X=()=>x[0]+(y[0]-x[0])*(L-x[1])/(y[1]-x[1]);if(x[1]<=L&&y[1]>L)a=X();if(x[1]>L&&y[1]<=L&&a!==null){seg.push([a,X()]);a=null;}}
   const w=seg.map(s=>Math.round((s[1]-s[0])*10)/10),gap=seg[1][0]-seg[0][1],one=gap<=Math.max(...w);is('S740',seg.length===2&&!one&&ans('S740')===`2個で、${w[0]} mm と ${w[1]} mm`,w+' 間 '+gap);}
  is('S741',ans('S741')===(8>6?'領域 IV':8>0?'領域 III':'領域 II'),ans('S741'));
  console.log('図・表・言葉の問題',n8,'の確かめ','違い',ng.length,ng.join(' / '));
}
/* ドリル */
const c2={}; c2.globalThis=c2; vm.createContext(c2); vm.runInContext(fs.readFileSync(R+'/docs/drill.js','utf8'),c2); const T=c2.UTDrillTypes;
const n=s=>(s.replace(/[_^]\{[^}]*\}/g,'').match(/\d+(?:\.\d+)?/g)||[]).map(Number);
const F={wl:(q,a)=>{const m=n(q);return m[0]/(m[1]*1e6)*1e3},x0:q=>{const m=n(q);return m[2]**2/(4*(m[0]/(m[1]*1e6)*1e3))},phi:q=>{const m=n(q);return as(1.22*(m[0]/(m[1]*1e6)*1e3)/m[2])},
 dbh:q=>{const m=n(q);return m[0]*10**((/上げる/.test(q)?1:-1)*m[1]/20)},dbr:q=>{const m=n(q);return dB(m[0],m[1])},tb:q=>{const m=n(q);return m[2]*m[0]/m[1]},bn:q=>{const m=n(q);return m[2]*m[3]/(m[0]/m[1])},
 thk:q=>{const m=n(q);return m[0]*m[1]*1e-6/2*1e3},refl:q=>{const m=[...q.matchAll(/Z＝([\d.]+)/g)].map(x=>+x[1]);return 100*Math.abs(m[1]-m[0])/(m[0]+m[1])},
 snell:q=>{const m=n(q);const g=k=>{const r=q.match(k);return r?+r[1]:null};const inc=g(/入射角 (\d+)°/),ref=g(/屈折角を (\d+)°/);return inc!==null?as(3230/2730*sin(inc)):as(2730/3230*sin(ref))},
 crit:q=>{const c=/縦波（5900/.test(q)&&/第1臨界角/.test(q)?5900:3230;return as((/水/.test(q)?1480:2730)/c)},
 ang:q=>{const th=+q.match(/屈折角 (\d+)°/)[1],W=+q.match(/ビーム路程 ([\d.]+) mm/)[1];return /深さ/.test(q)?W*cos(th):W*sin(th)},
 skip:q=>{const t=+q.match(/板厚 ([\d.]+) mm/)[1],th=+q.match(/屈折角 (\d+)°/)[1];const mm=q.match(/測定範囲 (\d+) mm（横軸 50 目盛）で、きずエコーが (\d+) 目盛/);if(mm){const W=mm[1]/50*mm[2];let k=Math.floor(W*cos(th)/t),r=W*cos(th)-k*t;return k%2?t-r:r}
  const half=/0\.5 スキップ|直射/.test(q)?1:2;return /ビーム路程/.test(q)?half*t/cos(th):half*t*tan(th)},fbf:q=>{const m=n(q);return m[3]-m[1]},
 per:q=>1/n(q)[0],dist:q=>{const m=n(q),r=m[0]/m[2];return m[1]*(/底面エコー高さ/.test(q)?r:r*r)},wp:q=>{const m=n(q);return m[0]/m[1]*m[2]},side:q=>{const m=n(q);return m[1]*sin(m[0])-m[2]},
 /* 8版目で足した4種類 */
 conv:q=>{const g=k=>+q.match(k)[1];return /補正|変えられない/.test(q)?g(/試験体の表示が ([\d.]+) mm/)*g(/厚さ ([\d.]+) mm の試験片/)/g(/測ると ([\d.]+) mm/):g(/測ると、([\d.]+) mm/)/5900*g(/縦波 (\d+) m\/s/)},
 coat:q=>{const g=k=>+q.match(k)[1],us=g(/測ると、([\d.]+) mm/)/5900-g(/厚さ ([\d.]+) mm/)/g(/縦波 (\d+) m\/s/);return us*5900},
 hole:q=>{const th=+q.match(/屈折角 (\d+)°/)[1],R=+q.match(/測定範囲 (\d+) mm/)[1],W=/直径 50 mm/.test(q)?(30-25*cos(th))/cos(th):/直径 1\.5 mm/.test(q)?15/cos(th):/φ4×4/.test(q)?30/cos(th):NaN;return W*50/R},
 pos:q=>{const th=+q.match(/屈折角 (\d+)°/)[1],d=+q.match(/深さ (\d+) mm/)[1],m=q.match(/中心線より (\d+) mm (向こう側|手前)/);return Math.sqrt((d/cos(th))**2-d*d)+(m[2]==='手前'?1:-1)*m[1]}};
for(const t of T){let b=0,miss=0,ex='';for(let i=0;i<1500;i++){const p=t.g();const f=F[t.k];if(!f){miss++;ex=p.q+' → '+p.a.toFixed(2);continue}const v=f(p.q,p.a);if(Math.abs(v-p.a)>Math.max(1e-6,Math.abs(p.a)*1e-3)){b++;ex=p.q+' 本='+p.a+' 別='+v}}console.log(t.k,t.n,miss?'（式が未対応）':'','違い',b,ex)}
/* 表示の四捨五入（1.615 が 1.61 にならないか）と、表示された答えをそのまま入れて正解になるか */
{const R2=(v,d)=>{const x=Math.abs(v)*10**d;return (v<0?-1:1)*Math.floor(x+0.5+1e-6)/10**d};let r=0,k=0,ex='',n9=0;
 for(const t of T)for(let i=0;i<3000;i++){const p=t.g(),s=+c2.UTDrillFx(p.a,p.d);n9++;if(Math.abs(s-R2(p.a,p.d))>1e-9){r++;ex=p.q+' 表示='+s+' 値='+p.a}if(Math.abs(s-p.a)>p.t+1e-12){k++;ex=p.q+' 表示='+s+' 許す差='+p.t}}
 console.log('表示の四捨五入',n9,'題','違い',r,'表示された答えが不正解になる物',k,ex);
 console.log('1.615 →',c2.UTDrillFx(3230/2e6*1e3,2),c2.UTDrillFx(3230/2e6*1e3,2)==='1.62'?'ok':'違い');}
