/* مدير الصوت لكل TOAGH. ينحط في <head> بعد poster.js، والأصوات نفسها في sounds.js
   Sfx.play(اسم, {rate, vol, delay, shared})   shared: لحظة يسمعها الكل، فتطلع أهدى على جوالات الغرفة
   Sfx.good(مين, {bonus}) / Sfx.bad(مين)      صح وغلط. الصح يكبر صوته مع كل جواب صح ورا بعض، بدون أي تغيير في النقاط
   Sfx.clock(الباقي, الكامل, {shared})         تكّات آخر 10 ثواني، ثم عد تنازلي يشتد من 5 إلى 1
   Sfx.calm()  صفّر التتابع      Sfx.hush()  سكّت كل شي      Sfx.note(رقم)  سرعة على سلم حجاز
   Sfx.phone(صح)  هذا الجهاز جوال داخل غرفة      Sfx.bus('music')  مدخل جاهز للموسيقى، على مؤشرها المحفوظ
   Sfx.log=(اسم,قوة)=>...  للتجربة: ينادى مع كل صوت يطلع
   أي زر عليه class="snd-b" يفتح نافذة الصوت. الأزرار تاخذ صوتها لحالها حسب شكلها، وتقدر تحدده بـ data-sfx="اسم" أو "none" */
window.Sfx=(()=>{
  /* الاسم: [الأهمية 0 إلى 3, القوة, القناة]. كل قناة فيها صوت واحد، والجديد يقفل اللي قبله بنعومة */
  const V={
    hover:[0,.135,'hover'],tap:[1,.185,'ui'],click:[1,.170,'ui'],confirm:[1,.226,'ui'],nav:[1,.230,'ui'],open:[1,.157,'ui'],close:[1,.151,'ui'],
    back:[1,.211,'ui'],pick:[1,.219,'ui'],unpick:[1,.171,'ui'],shuffle:[1,.289,'ui'],face:[1,.156,'ui'],theme:[1,.202,'ui'],slide:[1,.097,'ui'],
    deny:[1,.225,'ui'],del:[1,.188,'ui'],logo:[3,.416,'main'],start:[3,.445,'main'],round:[2,.300,'main'],go:[2,.248,'main'],card:[2,.310,'main'],
    reveal:[2,.275,'main'],tick:[1,.135,'clock'],c5:[2,.194,'clock'],c4:[2,.195,'clock'],c3:[2,.260,'clock'],c2:[2,.308,'clock'],c1:[2,.421,'clock'],
    timeup:[3,.350,'main'],lock:[2,.409,'main'],good1:[3,.380,'main'],good2:[3,.366,'main'],good3:[3,.334,'main'],good4:[3,.369,'main'],good5:[3,.415,'main'],
    bad:[3,.261,'main'],bonus:[2,.200,'extra'],up:[2,.176,'extra'],down:[2,.182,'extra'],rankup:[1,.211,'rank'],rankdown:[1,.155,'rank'],power:[2,.313,'main'],
    buzz0:[3,.372,'main'],buzz1:[3,.375,'main'],join:[1,.177,'room'],leave:[1,.094,'room'],joined:[2,.230,'room'],lost:[2,.116,'room'],win:[3,.412,'main'],
    record:[3,.431,'main'],lose:[3,.319,'main']};
  const UI=['tap','click','confirm','nav','hover','open','close','back','pick','unpick','face','deny','shuffle','theme','slide','del'];
  const D=document,R=D.documentElement,K='toagh.audio',SR=44100,here=D.currentScript,AC=window.AudioContext||window.webkitAudioContext;
  const get=(s,k)=>{try{return JSON.parse(s.getItem(k))}catch{return null}},put=(s,k,v)=>{try{s.setItem(k,JSON.stringify(v))}catch{}};
  const read=()=>({all:80,fx:100,music:60,mute:get(localStorage,'jj.snd')===0?1:0,...get(localStorage,K)});
  let set=read(),ctx,out,live=[],raw={},buf={},wait=null,said=0,tapAt=-1e9,uiAt=-1e9,phone=false,run={who:null,n:0};
  const now=()=>performance.now(),amp=v=>(v/100)**2;

  /* ===== الأصوات: ترتسم في Worker أول ما تفتح الصفحة، فتكون جاهزة قبل أول ضغطة ===== */
  let todo=[],make=null,busy=false,logo=!get(sessionStorage,'toagh.logo');const logoDone=()=>{logo=false;put(sessionStorage,'toagh.logo',1)};
  const pump=()=>{if(busy||!make||!todo.length)return;busy=true;make(todo.shift())};
  const got=(id,l,r)=>{busy=false;raw[id]=[l,r];if(wait?.id===id){const w=wait;wait=null;if(now()-w.at<w.max)play(id,w.o)}pump()};
  /* الصوت المطلوب الحين يقدّم على الباقي */
  const want=id=>{if(raw[id])return;todo=[id,...todo.filter(x=>x!==id)];pump()};
  const load=()=>{const src=new URL('sounds.js'+(here.src.match(/\?.*/)||[''])[0],here.src).href,first=[...UI,...(logo?['logo']:[]),...(here.dataset.set==='ui'?[]:['joined','join','start','lock','go','card','buzz0','buzz1','reveal','good1','bad'])];
    todo=here.dataset.set==='ui'?first:[...new Set([...first,...Object.keys(V).filter(x=>x!=='logo')])];
    const slow=()=>{const s=D.createElement('script');s.src=src;s.onload=()=>{make=id=>setTimeout(()=>got(id,...TOAGH_SOUNDS.make(id)),30);busy=false;todo=Object.keys(V).filter(x=>!raw[x]&&(todo.includes(x)||first.includes(x)));pump()};D.head.append(s)};
    try{const man=new Worker(src);man.onmessage=e=>got(e.data.id,e.data.l,e.data.r);man.onerror=e=>{e.preventDefault?.();make=null;slow()};make=id=>man.postMessage(id);pump()}catch{slow()}};
  const bufOf=id=>{if(!buf[id]&&raw[id]){const[l,r]=raw[id],b=ctx.createBuffer(2,l.length,SR);b.getChannelData(0).set(l);b.getChannelData(1).set(r);buf[id]=b;raw[id]=1}return buf[id]};

  /* ===== التشغيل: ما ينفتح محرك الصوت إلا بعد لمسة من اللاعب ===== */
  const start=()=>{if(ctx||!AC)return;try{ctx=new AC({latencyHint:'interactive'})}catch{return}
    const all=ctx.createGain(),lim=ctx.createDynamicsCompressor(),fx=ctx.createGain(),music=ctx.createGain();
    lim.threshold.value=-5;lim.knee.value=4;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.14;
    /* سقف أخير: ما يلمس الأصوات العادية، ويمنع التشويش لو اجتمعت أصوات كثيرة بنفس اللحظة */
    const cap=ctx.createWaveShaper();cap.curve=Float32Array.from({length:1025},(_,i)=>{const x=i/512-1,a=Math.abs(x);return a<.8?x:Math.sign(x)*(.8+.18*Math.tanh((a-.8)/.18))});
    fx.connect(all);music.connect(all);all.connect(lim).connect(cap).connect(ctx.destination);out={all,fx,music};level(true)};
  const level=hard=>{if(!ctx)return;for(const[n,v]of[['all',set.mute?0:amp(set.all)],['fx',amp(set.fx)*1.45],['music',amp(set.music)]])hard?out[n].gain.value=v:out[n].gain.setTargetAtTime(v,ctx.currentTime,.015)};
  const touch=e=>{if(e.type==='keydown'&&/^(Escape|Tab|Shift|Control|Alt|Meta)/.test(e.key))return;tapAt=now();put(sessionStorage,'toagh.tap',1);if(set.mute)return;start();if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})};
  for(const t of['pointerdown','pointerup','touchend','keydown','click'])addEventListener(t,touch,{capture:true,passive:true});

  const fade=(v,t=.03)=>{if(v.dead)return;v.dead=1;const c=ctx.currentTime;try{v.g.gain.cancelScheduledValues(c);v.g.gain.setTargetAtTime(0,c,t/3);v.s.stop(c+t*2)}catch{}};
  const hush=()=>{wait=null;live.forEach(v=>fade(v));live=[]};
  function play(id,o={}){
    const d=V[id];if(!d)return;said=Math.max(said,d[0]);
    const t=now(),[lv,g,ch]=d;if(lv>2&&logo)logoDone();
    if(set.mute||!set.all||!set.fx||D.hidden)return;
    if(!ctx||ctx.state!=='running'&&t-tapAt>700)return;
    live=live.filter(v=>!v.dead);
    /* المرور بالماوس يسكت أول اللحظة الكبيرة بس، ثم يرجع هادي */
    if(!lv&&(t-uiAt<140||live.some(v=>v.lv>1&&t<v.at+Math.min(900,v.ms*.5))))return;
    if(live.some(v=>v.id===id&&t-v.at<(lv?55:35)))return;
    const b=bufOf(id);if(!b){want(id);if(lv)wait={id,o,at:t,max:[0,160,400,900][lv]};return}
    if(lv)uiAt=t;const c=ctx.currentTime,at=c+(o.delay||0);
    for(const v of live)if(v.ch===ch)fade(v,t-v.at<40?.003:ch==='main'?.08:.03);else if(lv>2&&v.ch==='clock')fade(v);
    /* اللحظات الكبيرة تاخذ المكان: الصغير يهدى وراها */
    const big=live.some(v=>v.lv>2&&!v.dead&&t<v.at+v.ms*.6);let vol=g*(o.vol??1)*(o.shared&&phone?.45:1)*(big&&lv<2?.45:1);
    if(live.filter(v=>!v.dead).length>7){const low=live.filter(v=>!v.dead).sort((x,y)=>x.lv-y.lv)[0];if(low.lv>lv)return;fade(low)}
    const s=ctx.createBufferSource(),n=ctx.createGain(),rate=(o.rate||1)*(lv<2&&!o.rate?1+(Math.random()-.5)*.05:1);
    s.buffer=b;s.playbackRate.value=rate;n.gain.value=vol;s.connect(n).connect(out.fx);s.start(at);
    const v={id,s,g:n,ch,lv,at:t+(o.delay||0)*1e3,ms:b.duration/rate*1e3,dead:0};live.push(v);s.onended=()=>{v.dead=1;n.disconnect()};
    api.log?.(id,vol)}

  /* ===== لحظات اللعب ===== */
  const SC=[-5,-4,-2,0,1,4,5,7,8,10,12,13],note=k=>2**(SC[((k%12)+12)%12]/12);
  const good=(who='me',o={})=>{run=run.who===who?{who,n:run.n+1}:{who,n:1};play('good'+Math.min(5,run.n));if(o.bonus)play('bonus',{delay:.34})};
  const bad=()=>{run={who:null,n:0};play('bad')};
  const clock=(l,all,o)=>{if(l<1||l>=all||l>10)return;l>5?play('tick',{rate:l%2?1:.94,...o}):play('c'+l,o)};

  /* ===== الأزرار: كل زر ما قال صوته في اللعبة ياخذ صوت من شكله ===== */
  const HIT='button,a[href],summary,.c[data-i]',kind=el=>{const s=el.closest('[data-sfx]');if(s)return s.dataset.sfx;
    if(el.matches('.c'))return'none';if(el.matches('a[data-cut],.mi,a[href]'))return'nav';if(el.matches('.btn.sun'))return'confirm';if(el.matches('.seg button,.link'))return'tap';return'click'};
  const leaves=el=>{const a=el.closest('a[href]');return a&&!a.target&&!(a.hash&&a.pathname===location.pathname)};
  addEventListener('click',()=>said=0,true);
  addEventListener('click',e=>{const el=e.target.closest?.(HIT),out=el&&leaves(el);
    if(logo&&!out&&said<2&&!set.mute&&ctx)return play('logo',{vol:/^#\d/.test(location.hash)?.45:1});
    if(said||!el)return;const k=kind(el);if(k!=='none')play(k)});
  /* المرور بالماوس فقط. لما الشاشة تتغير تحت المؤشر وهو واقف، ما ينحسب مرور */
  let over=null,lx=-1,ly=-1;
  const enter=(e,still)=>{if(e.pointerType!=='mouse')return;const el=e.target.closest?.(HIT);if(el===over)return;over=el;
    if(el&&!still&&!el.disabled&&!e.buttons&&!el.closest('[data-sfx=none]'))play('hover',el.matches('.mi')?{rate:.8,vol:1.4}:{rate:el.matches('.btn')?.92:1+Math.random()*.06})};
  addEventListener('pointermove',e=>{const first=lx<0;lx=e.clientX;ly=e.clientY;if(first)enter(e)},{passive:true});
  addEventListener('pointerover',e=>{if(lx>=0)enter(e,e.clientX===lx&&e.clientY===ly)},{passive:true});
  /* الصفحة المخفية ساكتة، وترجع لما ترجعون */
  D.addEventListener('visibilitychange',()=>{if(!ctx)return;if(D.hidden){hush();ctx.suspend?.().catch(()=>{})}else if(!set.mute)ctx.resume().catch(()=>{})});
  addEventListener('pagehide',()=>{if(ctx)hush()});

  /* ===== الإعدادات ===== */
  const ICON='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M3 9h4l6-5v16l-6-5H3z"/><g class="on" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M16.2 9.2a4 4 0 0 1 0 5.6"/><path d="M18.9 6.4a8 8 0 0 1 0 11.2"/></g><path class="off" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="m16.5 9.5 5 5m0-5-5 5"/></svg>';
  let sheet;
  const paint=()=>{R.toggleAttribute('data-mute',!!set.mute);D.querySelectorAll('.snd-b').forEach(b=>{if(!b.firstChild)b.innerHTML=ICON+'<span>الصوت</span>';b.setAttribute('aria-label',set.mute?'الصوت، مكتوم':'الصوت');b.setAttribute('aria-haspopup','dialog')});
    if(!sheet)return;const m=sheet.querySelector('[role=switch]');m.setAttribute('aria-checked',!set.mute);m.lastChild.textContent=set.mute?'الصوت مكتوم':'الصوت شغال';
    sheet.querySelectorAll('input').forEach(i=>{const v=set[i.name];i.value=v;i.style.setProperty('--v',v+'%');i.setAttribute('aria-valuetext',v+'%');i.closest('label').querySelector('output').textContent=v+'%'})};
  const save=()=>{put(localStorage,K,set);level();paint()};
  const mute=on=>{set.mute=on?1:0;if(on)hush();save();if(!on){start();ctx?.resume().catch(()=>{});play('confirm')}};
  const row=(k,t,n='')=>`<label><span>${t}${n?`<small>${n}</small>`:''}</span><output></output><input type="range" name="${k}" min="0" max="100" step="5"></label>`;
  const open=()=>{if(!sheet){sheet=Poster.sheet('الصوت',`<div class="mixer"><button class="btn sw" type="button" role="switch" data-sfx="none">${ICON}<span></span></button>${row('all','الصوت العام')}${row('fx','المؤثرات')}${row('music','الموسيقى','ما فيه موسيقى للحين، واختياركم ينحفظ لها.')}<button class="link" type="button" data-logo data-sfx="none">اسمعوا توقيع TOAGH</button></div>`);
      sheet.addEventListener('click',e=>{if(e.target.closest('[role=switch]'))mute(!set.mute);else if(e.target.closest('[data-logo]')){if(set.mute)mute(false);play('logo')}});
      sheet.addEventListener('input',e=>{const i=e.target;if(!(i.name in set))return;set[i.name]=+i.value;if(set.mute&&i.name!=='music'&&set[i.name])set.mute=0;start();save();if(i.name!=='music')play('slide',{rate:.8+i.value/200})});
      sheet.addEventListener('change',e=>{if(e.target.name&&e.target.name!=='music')play('pick')})}
    want('logo');paint();sheet.up()};
  D.addEventListener('click',e=>{if(e.target.closest?.('.snd-b'))open()});
  addEventListener('storage',e=>{if(e.key===K){set=read();if(set.mute&&ctx)hush();level();paint()}});
  addEventListener('DOMContentLoaded',paint);

  const api={play,good,bad,clock,hush,note,open,mute,calm(){run={who:null,n:0}},phone(on){phone=!!on},bus(n){start();return out?.[n]}};
  load();
  /* جايين من صفحة ثانية في TOAGH بعد لمسة: المتصفح اللي يسمح يفتح الصوت على طول، فيشتغل المرور بالماوس قبل أي ضغطة، ويطلع التوقيع أول مرة. والباقي ينتظر أول لمسة */
  if(get(sessionStorage,'toagh.tap')&&!set.mute){start();ctx?.resume().catch(()=>{});if(logo){const t=now(),go=()=>{if(!logo)return;if(ctx?.state==='running'&&!D.hidden)play('logo');else if(now()-t<1200)setTimeout(go,60)};addEventListener('DOMContentLoaded',()=>setTimeout(go,120))}}
  return api;
})();
