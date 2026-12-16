/* 計算問題と計算ドリルの全種類を、本の答えとは別の式で解き直す。使い方: node recalc.mjs <ut1 のフォルダ> */
import fs from 'node:fs'; import vm from 'node:vm';
const R = process.argv[2], d2r = Math.PI/180, sin=x=>Math.sin(x*d2r), cos=x=>Math.cos(x*d2r), tan=x=>Math.tan(x*d2r), as=x=>Math.asin(x)/d2r, dB=(a,b)=>20*Math.log10(a/b);
const ctx={window:{}}; ctx.window.window=ctx.window; vm.runInNewContext(fs.readFileSync(R+'/docs/data.js','utf8'),ctx);
const Q=Object.fromEntries(ctx.window.UTQ.map(q=>[q.id,q]));
const E={G208:5900/5e6*1e3,G209:3230/2e6*1e3,G213:100*Math.abs((1.5-46)/(1.5+46)),G217:as(3230/2730*sin(45)),G218:as(2730/3230*sin(60)),G219:as(2730/5900),
 G305:100/(4*1.18),G306:400/(4*2.95),G309:as(1.22*1.18/20),G316:80*10**(-6/20),G317:dB(100,25),G318:dB(36,90),G319:10**(-20/20),G404:32*125/50,S507:75/(125/50),S602:dB(40,100),S603:46-52,S613:5900*8e-6/2*1e3,
 S703:50*cos(70),S704:80*sin(60),S705:25/cos(70),S707:2*20-36*2.5*cos(70),S717:dB(64,40),
 G221:1/(5e6)*1e6,G322:40*(100/200)**2,G324:80*(50/100),S622:dB(20,40),S624:40/5900*1480,S726:73-41};
const val=s=>{s=s.replace(/−/g,'-').replace(/＋/g,'').replace(/[^\d./\-]/g,'');return s.includes('/')?eval(s):parseFloat(s)};
let bad=0; for(const [id,v] of Object.entries(E)){const q=Q[id],vals=q.c.map(val),near=vals.map((x,i)=>[Math.abs(x-v),i]).sort((a,b)=>a[0]-b[0])[0][1],rel=Math.abs(vals[q.a]-v)/Math.max(1,Math.abs(v));const ok=near===q.a&&rel<0.03; if(!ok)bad++; console.log(ok?'ok':'★違う',id,v.toFixed(3),q.c[q.a]);}
console.log('計算問題',Object.keys(E).length,'違い',bad, '印のある問題',Object.values(Q).filter(q=>q.calc).length);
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
 per:q=>1/n(q)[0],dist:q=>{const m=n(q),r=m[0]/m[2];return m[1]*(/底面エコー高さ/.test(q)?r:r*r)},wp:q=>{const m=n(q);return m[0]/m[1]*m[2]},side:q=>{const m=n(q);return m[1]*sin(m[0])-m[2]}};
for(const t of T){let b=0,miss=0,ex='';for(let i=0;i<1500;i++){const p=t.g();const f=F[t.k];if(!f){miss++;ex=p.q+' → '+p.a.toFixed(2);continue}const v=f(p.q,p.a);if(Math.abs(v-p.a)>Math.max(1e-6,Math.abs(p.a)*1e-3)){b++;ex=p.q+' 本='+p.a+' 別='+v}}console.log(t.k,t.n,miss?'（式が未対応）':'','違い',b,ex)}
