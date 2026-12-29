/* معمل أصوات TOAGH: كل صوت ينرسم هنا بالمعادلات، بدون ملفات صوت وبدون تسجيلات من أي مكان.
   يشتغل في Worker يفتحه sfx.js، فما يوقف الصفحة. كل النغمات على مقام حجاز ري، والإيقاع دم وتك.
   صوت جديد: سطر في S باسمه، ثم سطر في الجدول V داخل sfx.js */
(()=>{
const SR=44100,TAU=Math.PI*2,hz=n=>440*2**((n-69)/12),sat=Math.tanh;
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2147483648-1};
const pan=p=>[Math.cos((p+1)*Math.PI/4)*1.414,Math.sin((p+1)*Math.PI/4)*1.414];
const mk=d=>{const n=Math.ceil(d*SR);return{n,L:new Float32Array(n),R:new Float32Array(n)}};
/* مرشّح بمتغيرين: f التردد و q الحدة. يرجع [منخفض, وسط, عالي] */
const svf=()=>{let a=0,b=0,was=0,g=0;const o=[0,0,0];return(x,f,q=.7)=>{if(f!==was){was=f;g=Math.tan(Math.PI*Math.min(f,19e3)/SR)}const k=1/q,h=(x-(g+k)*a-b)/(1+g*(g+k)),m=g*h+a,l=g*m+b;a=g*h+m;b=g*m+l;o[0]=l;o[1]=m*k;o[2]=h;return o}};
const blep=(p,d)=>p<d?(p/=d,p+p-p*p-1):p>1-d?(p=(p-1)/d,p*p+p+p+1):0;
const WAVE={sin:p=>Math.sin(TAU*p),saw:(p,d)=>2*p-1-blep(p,d),sq:(p,d)=>(p<.5?1:-1)+blep(p,d)-blep((p+.5)%1,d),tri:p=>1-4*Math.abs(p-.5)};
/* نغمة: من f إلى f2 خلال k ثانية. fm=[نسبة, عمق, هبوط]، uni عدد الأصوات المتراصّة، lp قطع الترددات العالية */
const tone=(b,{t=0,d=.3,f=440,f2=f,k=.05,w='sin',a=.002,h=0,dec=.1,v=.5,p=0,drive=0,lp=0,lp2=lp,q=.7,vib=0,uni=1,det=.12,wide=.7,fm=0})=>{
  const s=t*SR|0,n=Math.min(d*SR|0,b.n-s),W=WAVE[w];
  for(let u=0;u<uni;u++){const x=uni>1?u/(uni-1)*2-1:0,m=2**(x*det/12),[gl,gr]=pan(p+x*wide*(uni>1)),F=svf(),G=v/Math.sqrt(uni);let ph=uni>1?(u*.37)%1:0,mp=0,dp=0,cut=0,mi=0,e=0,e2=0;
    for(let i=0;i<n;i++){if(i%8===0){const T=i/SR,z=Math.exp(-T/k);dp=(f2+(f-f2)*z)*m*(1+vib*Math.sin(TAU*6.5*T)*Math.min(1,T*6))/SR;cut=lp2+(lp-lp2)*z;if(fm)mi=Math.min(fm[1],11e3/f2)*Math.exp(-T/fm[2]);e=T<h?1:Math.exp(-(T-h)/dec);const U=T+8/SR;e2=((U<h?1:Math.exp(-(U-h)/dec))-e)/8}else e+=e2;let y;
      if(fm){mp+=dp*fm[0];y=Math.sin(TAU*ph+mi*Math.sin(TAU*mp))}else y=W(ph,dp);ph+=dp;if(ph>=1)ph-=1;
      if(lp)y=F(y,cut,q)[0];if(drive)y=sat(y*drive);
      y*=G*e*Math.min(1,i/SR/a,(n-i)/90);b.L[s+i]+=y*gl;b.R[s+i]+=y*gr}}};
/* هواء وضربات: ضجيج مرشّح. up يخليه ينتفخ ثم ينقطع */
const air=(b,{t=0,d=.2,f=2000,f2=f,k=d/3,q=1,m=1,a=.001,dec=.05,v=.4,p=0,p2=p,up=0})=>{const s=t*SR|0,n=Math.min(d*SR|0,b.n-s),A=svf(),B=svf();
  let fr=f,gl=0,gr=0;for(let i=0;i<n;i++){const T=i/SR,z=T/d;if(i%8===0){fr=f2+(f-f2)*Math.exp(-T/k);[gl,gr]=pan(p+(p2-p)*z)}const e=up?z**up*Math.min(1,(1-z)*14):Math.min(1,T/a)*Math.exp(-Math.max(0,T-a)/dec)*Math.min(1,(n-i)/90);b.L[s+i]+=A(rnd(),fr,q)[m]*v*e*gl;b.R[s+i]+=B(rnd(),fr,q)[m]*v*e*gr}};
/* وتر منقور. نظيف يطلع عود، ومع amp يطلع قيتار */
const string=(o,{t=0,d=1,f=110,damp=.996,bright=.5,v=1,bend=0,mute=0})=>{const s=t*SR|0,n=Math.min(d*SR|0,o.length-s),N=Math.ceil(SR/f)+4,l=new Float32Array(N*2+Math.ceil(bend<0?N*(2**(-bend*d/12)-1):0)),M=l.length;let y=0,prev=0;
  for(let i=0;i<N;i++){y+=(rnd()-y)*bright;l[i]=y}for(let i=0;i<N;i++)l[i]-=l[(i+(N*.17|0))%N]*.6;let w=N;
  const mz=mute?Math.exp(-1/SR/mute):1;let per=SR/f-.5,g=v;
  for(let i=0;i<n;i++){if(bend&&i%16===0)per=SR/(f*2**(bend*i/SR/12))-.5;let r=w-per;if(r<0)r+=M;const j=r|0,c=l[j],x=c+(l[j+1<M?j+1:0]-c)*(r-j);l[w]=(x+prev)*.5*damp;prev=x;if(++w===M)w=0;
    o[s+i]+=x*g*Math.min(1,(n-i)/400);g*=mz}};
const oud=(b,{t=0,n=74,v=.5,p=0,d=.6,damp=.993,bright=.6})=>{const s=t*SR|0,o=new Float32Array(Math.min(d*SR|0,b.n-s)),[l,r]=pan(p);string(o,{d,f:hz(n),damp,bright});for(let i=0;i<o.length;i++){b.L[s+i]+=o[i]*v*l;b.R[s+i]+=o[i]*v*r}};
/* مكبّر القيتار: تشبّع ثم سماعة. كل جهة لها عزف مستقل، عشان الصوت يطلع عريض */
const gtr=(b,{t=0,d=.6,ns=[38,45,50],v=.5,gain=9,mute=0,bend=0,wide=.85,damp=.998,cab=4200,fall=d*.5})=>{for(const sd of[-1,1]){const s=t*SR|0,o=new Float32Array(Math.min((d+.03)*SR|0,b.n-s));ns.forEach((n,i)=>string(o,{t:i*.004+(sd>0?.006:0),d,f:hz(n)*(1+sd*.0016),damp,bright:.45,mute,bend}));
  const H=svf(),A=svf(),B=svf(),P=svf(),[l,r]=pan(sd*wide),fz=Math.exp(-1/SR/fall);let last=0,env=1;for(let i=0;i<o.length;i++){const x=H(o[i],95,.8)[2]*gain,mid=sat((x+last)*.5+.12)*.5+sat(x+.12)*.5;last=x;let y=B(A(mid,cab,.9)[0],cab*1.15,.7)[0];y+=P(y,1900,1.4)[1]*.5;y*=v*.5*env;env*=fz;b.L[s+i]+=y*l;b.R[s+i]+=y*r}}};
/* حديد: ترددات مو متناسقة، مثل شفرة تنسحب */
const steel=(b,{t=0,f=900,v=.3,dec=.25,p=0,r=[1,1.51,2.76,3.9,5.4,7.2,8.93]})=>r.forEach((x,i)=>f*x<16e3&&tone(b,{t,d:dec*5,f:f*x*1.012,f2:f*x,k:.03,dec:dec/(1+i*.35),v:v/(1+i*.45),p:p+(i%2?.5:-.5),a:.0008}));
const dum=(b,t,v=.8,f=78)=>{tone(b,{t,d:.5,f:f*2.6,f2:f,k:.022,dec:.085,v:v*.8,drive:1.6});tone(b,{t,d:.3,f:f*6,f2:f*3.9,k:.02,dec:.055,v:v*.6,drive:1.5});air(b,{t,d:.05,f:1700,q:.8,dec:.01,v:v*.75})};
const tek=(b,t,v=.5,p=0,f=1)=>{air(b,{t,d:.09,f:3400*f,q:1.6,dec:.013,v:v*1.1,p});tone(b,{t,d:.12,f:980*f,f2:820*f,k:.01,dec:.018,v:v*.5,p});tone(b,{t,d:.1,f:2150*f,dec:.009,v:v*.3,p})};
const slash=(b,t,v=.5,d=.16,dir=1,lo=700,hi=7500)=>{air(b,{t,d,f:dir>0?lo:hi,f2:dir>0?hi:lo,k:d*.45,q:1.4,a:d*.45,dec:d*.2,v,p:-.7*dir,p2:.7*dir});air(b,{t,d:d*.8,f:9000,q:.7,m:2,a:d*.5,dec:d*.12,v:v*.3,p:.6*dir})};
const boom=(b,t,v=.9)=>{tone(b,{t,d:1.1,f:210,f2:43,k:.05,dec:.24,v,drive:2});tone(b,{t,d:.4,f:640,f2:290,k:.03,dec:.08,v:v*.55,drive:2.2});air(b,{t,d:.07,f:2400,q:.6,dec:.014,v:v*.85})};
const crash=(b,t,v=.3,d=1.4)=>{air(b,{t,d,f:6500,f2:4200,q:.5,m:2,dec:d*.2,v});air(b,{t,d:d*.7,f:3300,q:.8,dec:d*.12,v:v*.5})};
/* ثمان بت: مربعات سريعة مثل أجهزة الأركيد */
const chip=(b,ns,{t=0,gap=.05,v=.25,dec=.06,p=0,lp=6500,w='sq',up=0})=>ns.forEach((n,i)=>tone(b,{t:t+i*gap,d:dec*5,f:hz(n),w,dec,v:v*(1+up*i),p:p+(i%2?.25:-.25),lp,lp2:lp*.45,k:dec}));
const bell=(b,n,t,v=.3,dec=.25,p=0)=>tone(b,{t,d:dec*5,f:hz(n),fm:[3.51,2.2,.06],dec,v,p,a:.001});
/* صدى مكان: ثمان خطوط تأخير متداخلة */
const room=(b,mix=.2,time=.8,damp=.35)=>{const D=[1117,1361,1559,1801,2053,2269,2473,2711].map(x=>new Float32Array(x)),lp=new Float32Array(8),g=D.map(l=>10**(-3*l.length/SR/time)),o=new Float32Array(8),at=new Int32Array(8);
  for(let i=0;i<b.n;i++){let s=0;for(let k=0;k<8;k++){lp[k]+=(D[k][at[k]]-lp[k])*(1-damp);o[k]=lp[k]*g[k];s+=o[k]}s*=.25;const x=b.L[i],y=b.R[i];for(let k=0;k<8;k++){D[k][at[k]]=o[k]-s+(k%2?y:x)*.5;if(++at[k]===D[k].length)at[k]=0}b.L[i]=x+(o[0]-o[2]+o[4]-o[6])*mix;b.R[i]=y+(o[1]-o[3]+o[5]-o[7])*mix}};
const echo=(b,t,fb=.35,n=3)=>{const s=t*SR|0;for(const[a,c]of[[b.L,b.R]])for(let i=b.n-1;i>=s;i--){let x=0,y=0;for(let k=1;k<=n;k++){const j=i-s*k;if(j<0)break;const g=fb**k;k%2?(x+=c[j]*g,y+=a[j]*g*.6):(x+=a[j]*g*.6,y+=c[j]*g)}a[i]+=x;c[i]+=y}};
/* خلل رقمي: h تخفيض الدقة، وstut تكرار قطعة صغيرة */
const crush=(b,t,d,h=9,bits=5)=>{const s=t*SR|0,e=Math.min(b.n,s+(d*SR|0)),q=2**bits;for(const c of[b.L,b.R]){let x=0;for(let i=s;i<e;i++){if((i-s)%h===0)x=Math.round(c[i]*q)/q;c[i]=x}}};
const stut=(b,t,len,n)=>{const s=t*SR|0,l=len*SR|0;for(const c of[b.L,b.R])for(let k=1;k<n;k++)for(let i=0;i<l&&s+k*l+i<b.n;i++)c[s+k*l+i]=c[s+i]*Math.min(1,i/40,(l-i)/40)};
/* الختام: شيل الرجّة تحت، اضغط القمم بنعومة، ووحّد الارتفاع */
const done=(b,g=1.4,hp=38)=>{let m=0;for(const c of[b.L,b.R]){const H=svf();for(let i=0;i<b.n;i++){c[i]=H(c[i],hp)[2]}for(let i=0;i<b.n;i++)m=Math.max(m,Math.abs(c[i]))}
  const F=Math.min(.45*b.n,.7*SR);for(const c of[b.L,b.R])for(let i=0;i<b.n;i++){const x=Math.min(1,(b.n-i)/F);c[i]=sat(c[i]/m*g)/sat(g)*.89*x*x*(3-2*x)}return b};

/* ري=62. حجاز: ري 62، مي♭ 63، فا♯ 66، صول 67، لا 69، سي♭ 70، دو 72، ري 74 */
const lead=(b,ns,t,v=1)=>ns.forEach(([n,x,d=.5],i)=>{oud(b,{t:t+x,n,v:.8*v,p:i%2?.2:-.2,d,bright:.75});tone(b,{t:t+x,d:Math.min(d*1.2,.9),f:hz(n),w:'sq',h:Math.min(d*.3,.09),dec:.05+d*.12,v:.3*v,lp:6500,lp2:2200,k:.09,vib:d>.6?.006:0});tone(b,{t:t+x,d:Math.min(d*1.2,.9),f:hz(n-12),w:'saw',uni:2,dec:.05+d*.12,v:.2*v,lp:4200,lp2:1200,k:.09,wide:.3});gtr(b,{t:t+x,d,ns:[n-12],v:.42*v,gain:12,damp:.997,cab:5600,wide:.3,fall:d*.7})});
const good=lv=>{const run=[[69,74],[69,74,78],[69,74,78,79],[74,78,79,81],[74,78,79,81,86]][lv],g=[.075,.07,.062,.055,.05][lv],hit=run.length*g-g,b=mk([.62,.72,.95,1.15,1.6][lv]);
  slash(b,0,.3+lv*.05,.09,1,1200,9000);run.forEach((n,i)=>{const t=.012+i*g;oud(b,{t,n,v:.5,p:i%2?.3:-.3,d:.5});chip(b,[n],{t,v:.2,dec:i===run.length-1?.13:.045});if(i&&i===run.length-1)bell(b,n+12,t,.16+lv*.03,.2+lv*.05)});
  const t=.012+hit;dum(b,t,.62+lv*.08,88);tek(b,t,.4);steel(b,{t,f:1174,v:.07+lv*.02,dec:.12+lv*.05});
  if(lv>0)tone(b,{t,d:.6,f:hz(62),w:'saw',uni:3,dec:.1+lv*.03,v:.24,lp:3600,lp2:500,k:.09});
  if(lv>1)gtr(b,{t,d:.35+lv*.2,ns:[50,57,62],v:.5+lv*.05,mute:lv>3?0:.1+lv*.05});
  if(lv>2){crash(b,t,.13+lv*.03,.9);chip(b,[86,90,91,93],{t:t+.09,gap:.05,v:.09,dec:.05})}
  if(lv>3){boom(b,t,.7);chip(b,[98,93,98,102],{t:t+.3,gap:.055,v:.07,dec:.06});room(b,.22,.9)}else room(b,.1+lv*.03,.4+lv*.12);return done(b,1.5+lv*.12)};
const count=k=>{const b=mk(.34),n=[81,79,78,75,74][k-1],i=5-k;tek(b,0,.35+i*.05,0,1+i*.05);tone(b,{d:.2,f:hz(n),w:'sq',dec:.03+i*.006,v:.1+i*.035,lp:2600+i*900,lp2:900,k:.04});if(i>0)dum(b,0,.3+i*.12,92);if(i>1)tek(b,.125,.16+i*.05,.3,1.1);if(i>2){tek(b,.0625,.2,-.3,1.2);tone(b,{d:.2,f:hz(n-12),w:'saw',uni:3,dec:.05,v:.2,lp:3000,lp2:600})}
  if(i>3){tek(b,.1875,.32,-.4,1.15);tek(b,.22,.3,.4,1.25);air(b,{t:.02,d:.3,f:900,f2:7000,k:.2,up:2.2,v:.3})}return done(b,1.2)};
const S={
  /* ===== واجهة ===== */
  hover(){const b=mk(.11);tone(b,{d:.1,f:1750,f2:2350,k:.014,fm:[2,.9,.014],dec:.018,v:.5,a:.002});tone(b,{d:.08,f:560,f2:300,k:.012,dec:.016,v:.4});air(b,{d:.05,f:6500,q:1,dec:.009,v:.22,a:.002});return done(b,1)},
  tap(){const b=mk(.09);tek(b,0,.45,0,1.25);tone(b,{d:.06,f:700,f2:360,k:.008,dec:.014,v:.5});return done(b,1.2)},
  click(){const b=mk(.15);tone(b,{d:.12,f:560,f2:130,k:.012,dec:.026,v:.9,drive:2});air(b,{d:.05,f:3000,q:1.1,dec:.008,v:.7});tone(b,{t:.018,d:.09,f:1480,w:'sq',dec:.012,v:.13,lp:6000});steel(b,{f:2100,v:.05,dec:.02});return done(b,1.7)},
  confirm(){const b=mk(.34);tone(b,{d:.14,f:480,f2:110,k:.016,dec:.04,v:.9,drive:2});air(b,{d:.05,f:3400,q:1,dec:.009,v:.6});chip(b,[69,74],{t:.012,gap:.055,v:.24,dec:.045});oud(b,{t:.067,n:74,v:.4,d:.25});gtr(b,{t:.067,d:.22,ns:[50,57],v:.4,mute:.05});return done(b,1.6)},
  nav(){const b=mk(.46);slash(b,0,.55,.3,1,400,8000);chip(b,[62,69,74],{t:.02,gap:.04,v:.16,dec:.03});crush(b,.03,.13,7,5);tone(b,{t:.13,d:.25,f:240,f2:70,k:.03,dec:.05,v:.7,drive:1.5});steel(b,{t:.13,f:1500,v:.06,dec:.07});return done(b,1.4)},
  open(){const b=mk(.36);air(b,{d:.24,f:350,f2:4200,k:.09,q:1.1,a:.1,dec:.05,v:.5,p:-.4,p2:.4});tone(b,{d:.24,f:150,f2:440,k:.07,w:'saw',uni:3,a:.04,dec:.06,v:.22,lp:700,lp2:3600});bell(b,86,.13,.12,.05);return done(b,1.1)},
  close(){const b=mk(.3);air(b,{d:.22,f:4200,f2:300,k:.06,q:1.1,a:.03,dec:.06,v:.5,p:.4,p2:-.4});tone(b,{d:.2,f:440,f2:140,k:.05,w:'saw',uni:3,a:.01,dec:.05,v:.2,lp:3000,lp2:500});tone(b,{t:.1,d:.14,f:200,f2:90,k:.02,dec:.03,v:.5});return done(b,1.1)},
  back(){const b=mk(.22);chip(b,[74,69],{gap:.05,v:.25,dec:.03,lp:4200});tone(b,{d:.1,f:340,f2:120,k:.014,dec:.024,v:.6});air(b,{d:.1,f:4000,f2:900,k:.03,dec:.03,v:.2});return done(b,1.2)},
  pick(){const b=mk(.3);tek(b,0,.6);tone(b,{d:.12,f:380,f2:120,k:.014,dec:.03,v:.7,drive:1.5});oud(b,{t:.03,n:74,v:.6,d:.26});chip(b,[81],{t:.03,v:.13,dec:.04});steel(b,{t:.03,f:2350,v:.04,dec:.05});return done(b,1.4)},
  unpick(){const b=mk(.2);tek(b,0,.35,0,.8);oud(b,{t:.01,n:62,v:.55,d:.18,bright:.35});tone(b,{d:.12,f:300,f2:95,k:.02,dec:.03,v:.5});return done(b,1.1)},
  shuffle(){const b=mk(.46);[0,.05,.095,.14,.18,.22,.26].forEach((t,i)=>{tek(b,t,.25+i*.05,i%2?.6:-.6,1+(i*37%5)*.09);chip(b,[[74,67,78,69,75,81,86][i]],{t,v:.1,dec:.02})});crush(b,.1,.15,6,5);tone(b,{t:.26,d:.15,f:300,f2:100,k:.015,dec:.035,v:.6});return done(b,1.3)},
  face(){const b=mk(.34);tone(b,{d:.13,f:260,f2:620,k:.035,fm:[1,1.6,.05],dec:.05,a:.004,v:.5});tone(b,{t:.095,d:.22,f:940,f2:587,k:.03,fm:[2,1.3,.05],dec:.06,vib:.05,v:.5});tek(b,.095,.3);chip(b,[86],{t:.1,v:.08,dec:.04});return done(b,1.2)},
  theme(){const b=mk(.62);tone(b,{d:.4,f:110,f2:880,k:.14,w:'saw',uni:5,det:.3,a:.02,dec:.13,v:.4,lp:600,lp2:7000});slash(b,0,.4,.34,-1);crush(b,0,.09,11,4);stut(b,.12,.035,4);bell(b,81,.3,.2,.1,-.3);bell(b,86,.36,.2,.12,.3);dum(b,.3,.5,95);room(b,.14,.5);return done(b,1.3)},
  slide(){const b=mk(.05);tek(b,0,.5,0,1.5);return done(b,.9)},
  deny(){const b=mk(.3);for(const t of[0,.095]){tone(b,{t,d:.12,f:hz(51),w:'sq',dec:.035,v:.4,lp:1500,lp2:500});tone(b,{t,d:.12,f:hz(50),w:'saw',dec:.035,v:.35,lp:1400,lp2:400});tek(b,t,.2,0,.6)}return done(b,1.4)},
  del(){const b=mk(.26);air(b,{d:.16,f:5000,f2:500,k:.05,dec:.05,v:.5});tone(b,{d:.2,f:420,f2:70,k:.05,w:'sq',dec:.05,v:.3,lp:2600,lp2:400});crush(b,.02,.2,13,4);return done(b,1.2)},
  /* ===== توقيع TOAGH: خمس ضربات على إيقاع المقسوم (دم تك تك دم تك) ===== */
  logo(){const b=mk(2.5),e=.135,P=[0,1,3,4,6].map(x=>.04+x*e),T=P[4];air(b,{d:.05,f:3000,dec:.02,v:.15});
    lead(b,[[69,P[0],.3],[74,P[1],.42],[78,P[2],.3],[75,P[3],.42]],0,1.15);
    dum(b,P[0],.8,82);tek(b,P[1],.6,.3);tek(b,P[1]+e,.18,-.4,1.2);tek(b,P[2],.65,-.3);dum(b,P[3],.85,82);tek(b,P[3]+e,.24,.4,1.2);tek(b,P[3]+e*1.5,.3,-.4,1.25);
    air(b,{t:P[3],d:T-P[3],f:700,f2:8000,k:.16,up:2,v:.5,p:-.6,p2:.5});
    boom(b,T,.95);tek(b,T,.7);gtr(b,{t:T,d:1.5,ns:[38,45,50,57],v:.7,gain:10,damp:.9988,cab:3400,fall:.55});lead(b,[[74,0,1.3]],T,1.25);bell(b,86,T,.2,.4);steel(b,{t:T,f:1174,v:.12,dec:.4});crash(b,T,.24,1.4);
    chip(b,[86,90,93,98],{t:T+e*3,gap:e/2,v:.06,dec:.06});room(b,.26,1.3);return done(b,1.9)},
  /* ===== اللعب ===== */
  start(){const b=mk(2),T=.36;air(b,{d:T,f:300,f2:7000,k:.2,up:1.8,v:.7,p:-.8,p2:.8});[0,.09,.165,.23,.285,.325].forEach((t,i)=>{tek(b,t,.25+i*.09,i%2?.5:-.5,1+i*.04);if(i%2===0)dum(b,t,.35+i*.08,90)});tone(b,{d:T,f:hz(50),f2:hz(74),k:.2,w:'saw',uni:5,a:.2,h:.4,dec:.1,v:.3,lp:500,lp2:6000});stut(b,.26,.025,3);
    boom(b,T,1);slash(b,T-.03,.5,.2);gtr(b,{t:T,d:.24,ns:[38,45,50],v:.95,gain:11,mute:.09});gtr(b,{t:T+.25,d:.12,ns:[39,46,51],v:.75,gain:11,mute:.05});gtr(b,{t:T+.375,d:1.1,ns:[38,45,50,57],v:.85,gain:11,damp:.9985,cab:3600,fall:.4});dum(b,T+.25,.7);boom(b,T+.375,.85);tek(b,T+.31,.5,.4);
    steel(b,{t:T,f:1050,v:.13,dec:.3});crash(b,T+.375,.26,1.1);lead(b,[[78,0,.13],[75,.0625,.14],[74,.125,.9]],T+.25,1);room(b,.22,1);return done(b,1.9)},
  round(){const b=mk(.62);slash(b,0,.45,.24,1,350,6500);dum(b,.13,.65,86);tek(b,.255,.45,.3);oud(b,{t:.13,n:69,v:.45,d:.3});oud(b,{t:.255,n:74,v:.5,d:.35});tone(b,{t:.13,d:.4,f:hz(62),w:'saw',uni:3,dec:.09,v:.2,lp:2600,lp2:400,k:.1});room(b,.12,.5);return done(b,1.3)},
  go(){const b=mk(.4);steel(b,{f:1760,v:.12,dec:.09});air(b,{d:.1,f:6000,q:.8,dec:.02,v:.3});oud(b,{n:81,v:.35,d:.35});dum(b,0,.45,98);room(b,.12,.4);return done(b,1.2)},
  card(){const b=mk(.4);slash(b,0,.55,.11,1,900,9000);dum(b,.075,.7,96);steel(b,{t:.075,f:1320,v:.1,dec:.07});gtr(b,{t:.075,d:.22,ns:[50,57],v:.45,mute:.055});chip(b,[74],{t:.075,v:.14,dec:.05});return done(b,1.6)},
  reveal(){const b=mk(.6);air(b,{d:.14,f:800,f2:7000,k:.08,up:1.6,v:.45});chip(b,[74,78,81],{t:.02,gap:.042,v:.13,dec:.03});steel(b,{t:.14,f:1568,v:.14,dec:.16});bell(b,86,.14,.22,.16);dum(b,.14,.5,98);room(b,.16,.6);return done(b,1.2)},
  tick(){const b=mk(.09);tek(b,0,.5,0,.92);tone(b,{d:.07,f:240,f2:170,k:.01,dec:.018,v:.35});return done(b,.9)},
  c5:()=>count(5),c4:()=>count(4),c3:()=>count(3),c2:()=>count(2),c1:()=>count(1),
  timeup(){const b=mk(.95);boom(b,0,1);for(const t of[0,.17])for(const n of[50,51,56])tone(b,{t,d:t?.45:.13,f:hz(n),f2:hz(n)*(t?.94:1),k:.3,w:'saw',uni:2,h:t?.16:.09,dec:t?.07:.012,v:.26,lp:2800,lp2:1300,k:.2});dum(b,.17,.8,70);steel(b,{f:415,v:.13,dec:.22});room(b,.14,.6);return done(b,1.9)},
  lock(){const b=mk(.24);tek(b,0,.6,-.2,.85);tone(b,{d:.08,f:420,f2:130,k:.01,dec:.022,v:.8,drive:1.6});tek(b,.048,.55,.2,1.2);chip(b,[74,81],{t:.05,gap:.036,v:.2,dec:.028});steel(b,{t:.05,f:2637,v:.05,dec:.035});return done(b,1.6)},
  good1:()=>good(0),good2:()=>good(1),good3:()=>good(2),good4:()=>good(3),good5:()=>good(4),
  bad(){const b=mk(.95);boom(b,0,1);gtr(b,{d:.75,ns:[39,45],v:.95,gain:14,bend:-9,mute:.2,cab:2700});tone(b,{d:.5,f:hz(51),f2:hz(38),k:.13,w:'sq',dec:.12,v:.26,lp:1900,lp2:350});steel(b,{f:311,v:.13,dec:.12});crush(b,.13,.2,17,5);room(b,.1,.5);return done(b,2)},
  bonus(){const b=mk(.95);[86,90,93,98,102].forEach((n,i)=>{bell(b,n,i*.047,.24,.13+i*.02,i%2?.5:-.5);chip(b,[n-12],{t:i*.047,v:.11,dec:.035})});air(b,{d:.3,f:5000,f2:11000,k:.15,a:.1,dec:.08,v:.16,m:2});dum(b,0,.4,104);echo(b,.094,.34,3);room(b,.16,.7);return done(b,1.2)},
  up(){const b=mk(.2);chip(b,[74,81],{gap:.045,v:.26,dec:.032});tek(b,0,.3);return done(b,1.1)},
  down(){const b=mk(.2);chip(b,[69,62],{gap:.045,v:.26,dec:.034,lp:3600});tek(b,0,.3,0,.75);return done(b,1.1)},
  rankup(){const b=mk(.55);oud(b,{n:74,v:.45,d:.3});oud(b,{t:.075,n:81,v:.5,d:.42});air(b,{d:.22,f:900,f2:5000,k:.1,a:.09,dec:.04,v:.2,p:-.5,p2:.5});bell(b,93,.075,.09,.1);room(b,.14,.5);return done(b,1)},
  rankdown(){const b=mk(.45);oud(b,{n:69,v:.45,d:.25,bright:.4});oud(b,{t:.08,n:63,v:.5,d:.36,bright:.35});air(b,{d:.2,f:3000,f2:500,k:.07,a:.05,dec:.05,v:.16});room(b,.1,.4);return done(b,1)},
  power(){const b=mk(.72);tone(b,{d:.26,f:110,f2:740,k:.1,w:'saw',uni:5,a:.02,h:.17,dec:.03,v:.4,lp:500,lp2:6500});crush(b,.05,.1,8,5);const T=.19;dum(b,T,.8,90);gtr(b,{t:T,d:.45,ns:[50,57,62],v:.7,mute:.13});steel(b,{t:T,f:1318,v:.12,dec:.14});chip(b,[86,90],{t:T,gap:.05,v:.12,dec:.06});room(b,.16,.6);return done(b,1.6)},
  buzz0(){const b=mk(.72);boom(b,0,.75);gtr(b,{d:.4,ns:[50,57,62],v:.8,gain:12,mute:.13});for(const t of[0,.085])tone(b,{t,d:.3,f:hz(74),w:'sq',uni:2,h:t?.09:.05,dec:t?.06:.01,v:.3,lp:5200,lp2:3000,k:.1});tone(b,{t:.085,d:.3,f:hz(81),w:'sq',h:.09,dec:.06,v:.2,lp:5200,lp2:3000,k:.1});slash(b,0,.35,.12);room(b,.12,.5);return done(b,1.8)},
  buzz1(){const b=mk(.72);boom(b,0,.75);gtr(b,{d:.4,ns:[43,50,55],v:.85,gain:12,mute:.13});for(const t of[0,.085])tone(b,{t,d:.3,f:hz(67),w:'saw',uni:3,h:t?.09:.05,dec:t?.06:.01,v:.42,lp:3800,lp2:2200,k:.1});tone(b,{t:.085,d:.3,f:hz(62),w:'saw',uni:2,h:.09,dec:.06,v:.3,lp:3600,lp2:2000,k:.1});slash(b,0,.35,.12,-1);room(b,.12,.5);return done(b,1.8)},
  /* ===== الغرف ===== */
  join(){const b=mk(.42);tone(b,{d:.1,f:240,f2:760,k:.03,dec:.03,v:.5});tek(b,.05,.4);oud(b,{t:.05,n:78,v:.4,d:.25});oud(b,{t:.12,n:81,v:.45,d:.28});room(b,.1,.4);return done(b,1.1)},
  leave(){const b=mk(.36);tone(b,{d:.14,f:560,f2:170,k:.05,dec:.05,v:.4});oud(b,{t:.02,n:70,v:.4,d:.2,bright:.4});oud(b,{t:.09,n:66,v:.4,d:.26,bright:.35});return done(b,1)},
  joined(){const b=mk(.85);slash(b,0,.35,.16);lead(b,[[69,0,.2],[74,.09,.6]],.05,.8);dum(b,.05,.55,90);dum(b,.14,.7,90);gtr(b,{t:.14,d:.5,ns:[50,57],v:.45,mute:.16});room(b,.18,.7);return done(b,1.4)},
  lost(){const b=mk(.62);tone(b,{d:.5,f:hz(69),f2:hz(38),k:.16,w:'saw',uni:3,h:.15,dec:.12,v:.4,lp:3200,lp2:300});crush(b,.04,.4,15,4);stut(b,.05,.04,3);return done(b,1.2)},
  /* ===== النهايات ===== */
  win(){const b=mk(3.1),e=.15,T=e*4;slash(b,0,.3,.12);[[34,41,46],[36,43,48]].forEach((ns,i)=>{const t=.03+i*e*2;gtr(b,{t,d:e*1.8,ns,v:.72,gain:11,mute:.16,cab:3600});boom(b,t,.75);tek(b,t+e,.5,.4);tek(b,t+e*1.5,.35,-.4,1.15)});lead(b,[[70,0,.3],[74,e,.3],[72,e*2,.3],[79,e*3,.3]],.03,1.1);air(b,{t:e*2,d:e*2,f:600,f2:9000,k:.2,up:2,v:.45});
    const t=.03+T;boom(b,t,1);crash(b,t,.3,1.7);gtr(b,{t,d:2.2,ns:[38,45,50,57],v:.72,gain:10,damp:.9989,cab:3400,fall:.75});steel(b,{t,f:1174,v:.1,dec:.45});lead(b,[[78,0,.16],[79,e*.67,.16],[81,e*1.33,.4],[78,e*2.67,.2],[81,e*3.33,.2],[86,e*4,1.2]],t,1.2);
    [2,3,4].forEach(k=>tek(b,t+e*k,.35,k%2?.4:-.4));boom(b,t+e*4,.7);crash(b,t+e*4,.18,1.2);chip(b,[86,90,93,98,102,98,93,98],{t:t+e*4,gap:e/2,v:.075,dec:.07});room(b,.26,1.3);return done(b,2)},
  record(){const b=mk(4),e=.075;[62,66,67,69,74,78,79,81,86,90,91,93].forEach((n,i)=>{chip(b,[n],{t:i*.052,v:.18+i*.008,dec:.05,p:i%2?.4:-.4});if(i%2===0)tek(b,i*.052,.2+i*.03,i%4?.5:-.5,1+i*.02)});air(b,{d:.64,f:400,f2:10000,k:.35,up:2,v:.6,p:-.7,p2:.7});dum(b,0,.6);dum(b,.208,.6);dum(b,.416,.7);stut(b,.55,.024,3);
    const t=.65;[[0,[34,41,46]],[4,[36,43,48]]].forEach(([x,ns])=>{gtr(b,{t:t+x*e,d:e*3.7,ns,v:.75,gain:11,mute:.2,cab:3600});boom(b,t+x*e,.85);crash(b,t+x*e,.16,.6);tek(b,t+x*e+e*2,.5,.4);tek(b,t+x*e+e*3,.4,-.4,1.2)});lead(b,[[74,0,.2],[77,e*2,.2],[76,e*4,.2],[79,e*6,.2]],t,1.1);
    const T=t+e*8;boom(b,T,1);crash(b,T,.34,2);gtr(b,{t:T,d:2.5,ns:[38,45,50,57],v:.7,gain:10,damp:.999,cab:3400,fall:.9});steel(b,{t:T,f:1174,v:.13,dec:.5});
    /* التوقيع يرجع هنا فوق الأوكتاف */lead(b,[[81,0,.3],[86,e*2,.4],[90,e*6,.3],[87,e*8,.4],[86,e*12,1.1]],T,1.2);dum(b,T+e*8,.8);boom(b,T+e*12,.8);tek(b,T+e*2,.5,.4);tek(b,T+e*6,.5,-.4);tek(b,T+e*12,.6);crash(b,T+e*12,.22,1.2);[98,102,105,110].forEach((n,i)=>bell(b,n-2*(i>9),T+e*12+i*.06,.1,.3,i%2?.6:-.6));room(b,.28,1.5);return done(b,2)},
  lose(){const b=mk(2.7);boom(b,0,1);gtr(b,{d:.5,ns:[39,46,51],v:.95,gain:12,mute:.28});steel(b,{f:392,v:.14,dec:.35});lead(b,[[70,0,.3],[69,.17,.3],[66,.34,.3]],.02,1);tek(b,.34,.35);dum(b,.42,.6);
    const T=.52;boom(b,T,1);gtr(b,{t:T,d:1.9,ns:[26,38,45],v:.85,gain:11,damp:.9987,bend:-.6,cab:2600,fall:.55});lead(b,[[75,0,.18],[74,.14,1.2]],T,.75);tone(b,{t:T,d:1.6,f:hz(50),f2:hz(37),k:.7,w:'saw',uni:5,det:.25,dec:.5,v:.4,lp:1500,lp2:180});steel(b,{t:T,f:233,v:.17,dec:.6});crash(b,T,.12,1.5);crush(b,T+.9,.3,12,6);room(b,.24,1.4,.5);return done(b,2)}
};
const ALL=Object.keys(S),make=id=>{seed=7;const b=S[id]();return[b.L,b.R]};
if(typeof module!=='undefined')module.exports={S,ALL,make,SR};
else if(typeof document==='undefined')onmessage=e=>{const id=e.data,[l,r]=make(id);postMessage({id,l,r},[l.buffer,r.buffer])};
else self.TOAGH_SOUNDS={make,ALL};
})();
