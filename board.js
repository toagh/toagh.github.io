/* لوحة الصدارة: نقاط كل اللاعبين من كل الأجهزة. الخادم وقوانينه في server/worker.js
   ينحط بعد art.js، ومعه board.css. الهوية مفتاح سري ينحفظ على جهاز اللاعب، والخادم ما يعرف إلا بصمته.
   لأي لعبة فيها غرف (G حالة المضيف، وفيها pl: كل لاعب {i,n,a,s,on}):
     Board.open(لعبة, G, جولات, commit)   المضيف، أول ما تبدأ المباراة. اللعبة لازم تكون معرّفة في الخادم
     Board.resume(G, commit)             المضيف، بعد تحديث الصفحة
     Board.view(G)                       ينرسل للجوالات باسم lb
     Board.take(G, x, p)                 المضيف، مع كل رسالة لاعب: ياخذ تذكرته
     Board.finish(G, commit)             المضيف، لما تخلص المباراة. الناقصة ما تنحسب
     Board.seat(V.lb, me, send)          كل لاعب، مع كل رسم: يدخل المباراة بمفتاحه
     Board.tk(V.lb)                      تذكرتي، تنرسل للمضيف باسم tk
     Board.LINE و Board.paint(V.lb, ألعب؟)  سطر شاشة النهاية
     Board.NOTE                          تنبيه أن الاسم يطلع للكل
   Board.mount(عنصر)                     يرسم اللوحة في القائمة الرئيسية */
const Board=(()=>{
  const API='https://toagh-board.toagh.workers.dev';
  const KI='toagh.id',KQ='toagh.fin',KC='toagh.top',ABC='0123456789ABCDEFGHJKMNPQRSTVWXYZ',mem={};
  const get=k=>{try{return JSON.parse(localStorage.getItem(k))??mem[k]}catch{return mem[k]}},put=(k,v)=>{mem[k]=v;try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const rnd=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>ABC[x&31]).join(''),num=n=>(+n||0).toLocaleString('en-US'),nap=ms=>new Promise(r=>setTimeout(r,ms));
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const face=a=>`<svg class="fc" viewBox="0 0 120 120" aria-hidden="true"><use href="#f-${((a|0)%24+24)%24}"/></svg>`;
  const many=(n,one,two,few,lot)=>n===1?one:n===2?two:num(n)+' '+(n%100>2&&n%100<11?few:lot),rounds=n=>many(n,'مباراة وحدة','مباراتين','مباريات','مباراة'),wins=n=>n?many(n,'فوز واحد','فوزين','مرات فوز','مرة فوز'):'بدون فوز';

  /* ===== الهوية ===== */
  const myKey=make=>{let k=get(KI)?.k;if(!k&&make){do k=rnd(16);while(new Set(k).size<8);put(KI,{k})}return k||''};
  const dash=k=>k.replace(/(.{4})(?=.)/g,'$1-'),undash=s=>String(s).toUpperCase().replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[^0-9A-Z]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');

  /* ===== الشبكة. hard: الخادم رفض، فلا فايدة من الإعادة ===== */
  async function call(path,b,keepalive){
    const c=new AbortController(),t=setTimeout(()=>c.abort(),10000);
    try{const r=await fetch(API+path,{method:'POST',body:JSON.stringify(b),signal:c.signal,keepalive:!!keepalive}),j=await r.json();
      if(j.no)throw Object.assign(new Error(j.no),{no:j.no,hard:r.status<500&&j.no!=='busy'});return j}finally{clearTimeout(t)}}
  async function insist(fn,alive){for(const w of[0,2,4,8,15,30,60,60,60]){if(w)await nap(w*(800+Math.random()*400));if(!alive())return null;try{return await fn()}catch(e){if(e.hard)throw e}}throw new Error('net')}

  /* ===== المضيف ===== */
  let flush=()=>{};const settle=new Map(),good=(G,t)=>typeof t==='string'&&t.length<40&&!!G.lb&&t.startsWith(G.lb.m+'.');
  function run(G,commit){const lb=G.lb;
    insist(()=>call('/match',{key:myKey(true),m:lb.m,game:lb.g,n:lb.n}),()=>G.lb===lb&&lb.st==='new').then(r=>{if(r&&G.lb===lb&&lb.st==='new'){lb.st='on';commit()}}).catch(()=>{if(lb.st==='new')lb.st='off'})}
  function open(g,G,n,commit){flush();for(const p of Object.values(G.pl))p.tk=null;G.lb={m:rnd(12),g,n,st:'new'};if(g==='jawab'&&n<5)G.lb.st='short';else run(G,commit)}
  function resume(G,commit){if(G.lb?.st==='new')run(G,commit);if(G.lb?.st==='save'||G.lb?.st==='wait'){const lb=G.lb;if((get(KQ)||[]).some(x=>x.m===lb.m)){settle.set(lb.m,s=>{lb.st=s;commit()});drain()}else{lb.fin=0;lb.st='on';finish(G,commit)}}}
  function finish(G,commit){
    const lb=G.lb;if(!lb||lb.fin)return;lb.fin=1;const set=s=>{lb.st=s;commit()};
    const all=Object.values(G.pl),res=all.map(p=>[p,p.s]);
    if(lb.st==='short')return;if(all.length<2)return set('few');if(lb.st!=='on')return set('off');
    lb.st='save';const t0=Date.now(),go=()=>{clearInterval(iv);flush=()=>{};
      const rows=res.map(([p,s])=>[good({lb},p.tk)?p.tk:null,s]);if(rows.filter(r=>r[0]).length<2)return set('off');
      settle.set(lb.m,set);put(KQ,[...(get(KQ)||[]),{k:myKey(true),m:lb.m,res:rows,at:Date.now()}]);drain()};
    /* جوال تأخرت تذكرته؟ ننتظره شوي */
    const iv=setInterval(()=>{if(Date.now()-t0>4000||all.every(p=>!p.on||good({lb},p.tk)))go()},200);flush=go}
  /* النتائج تنحفظ على الجهاز قبل ما تنرسل، وتنعاد لين توصل. الخادم يحسب المباراة مرة وحدة مهما تكررت */
  let busy=false,wait=3000,timer=0;
  async function drain(){
    if(busy)return;busy=true;clearTimeout(timer);let left=false;
    for(const x of get(KQ)||[]){let st;
      if(Date.now()-x.at>828e5)st='off';else try{await call('/finish',{key:x.k,m:x.m,res:x.res},true);st='ok'}catch(e){st=e.hard?'off':'wait'}
      if(st==='wait')left=true;else put(KQ,(get(KQ)||[]).filter(y=>y.m!==x.m));settle.get(x.m)?.(st)}
    busy=false;if(!(get(KQ)||[]).length)put(KQ,null);else if(left){timer=setTimeout(drain,wait);wait=Math.min(wait*2,60000);return}wait=3000}
  addEventListener('online',()=>{wait=3000;drain()});if((get(KQ)||[]).length)setTimeout(drain,500);

  /* ===== اللاعب ===== */
  let seatd={};
  function seat(v,me,send){
    if(!v||v.st!=='on'||seatd.m===v.m)return;const s=seatd={m:v.m};
    insist(()=>call('/join',{key:myKey(true),m:v.m,name:me.n,face:((me.a|0)%24+24)%24}),()=>seatd===s).then(r=>{if(r&&seatd===s){s.tk=r.tk;put(KI,{...get(KI),id:r.id});send(r.tk)}}).catch(e=>{s.no=e.no||'net'})}
  const MSG={save:'نحفظ النقاط في لوحة الصدارة…',on:'نحفظ النقاط في لوحة الصدارة…',new:'نحفظ النقاط في لوحة الصدارة…',wait:'الإنترنت ضعيف. النقاط محفوظة على جهاز صاحب الغرفة، وترسل أول ما يرجع الاتصال.',off:'ما قدرنا نحفظ نقاط هذي الجولة في لوحة الصدارة.',few:'لوحة الصدارة تحسب الجولات اللي فيها لاعبين أو أكثر.',short:'لوحة الصدارة تحسب الجولات اللي فيها خمسة أسئلة أو أكثر.'};
  let painted={};
  function paint(v,plays){
    const el=document.getElementById('lb');if(!el||!v)return;const link='<a class="link" href="play.html#board" data-cut="الصدارة">شوف اللوحة</a>',say=(t,l='')=>{el.hidden=false;el.innerHTML=`<span>${t}</span>${l}`};
    if(v.st!=='ok'){say(MSG[v.st]||'');return}
    if(!plays)return say('انحفظت النقاط في لوحة الصدارة.',link);
    if(seatd.no==='limit')return say('وصلت حد اليوم في لوحة الصدارة. نقاطك تنحسب من بكرة.',link);
    if(painted.m===v.m){if(painted.t)say(painted.t,link);return}
    const p=painted={m:v.m};say('انحفظت النقاط في لوحة الصدارة.',link);
    call('/board',{key:myKey()}).then(d=>{if(d.me?.score){p.t=`انحفظت! مجموعك <b><bdi dir="ltr">${num(d.me.score)}</bdi></b>${d.me.rank>0?`، ومركزك <b><bdi dir="ltr">${num(d.me.rank)}</bdi></b> بين كل اللاعبين`:''}.`;if(painted===p&&document.getElementById('lb')===el)say(p.t,link)}}).catch(()=>{})}

  /* ===== القائمة الرئيسية ===== */
  const CROWN='<svg class="crown" viewBox="0 0 64 44" aria-hidden="true"><path d="M4 40 0 8l17 13L32 0l15 21L64 8l-4 32z"/></svg>';
  const BURST='<svg class="burst" viewBox="0 0 200 200" aria-hidden="true"><path d="m100 0 14 34 25-27 1 37 34-15-13 35 37 1-27 25 34 14-34 14 27 25-37 1 13 35-34-15-1 37-25-27-14 34-14-34-25 27-1-37-34 15 13-35-37-1 27-25L0 100l34-14L7 61l37-1-13-35 34 15 1-37 25 27z"/></svg>';
  const ORD=['','الأول','الثاني','الثالث'];
  function mount(root){
    let d=get(KC),span='all',sel='',more=false,state=d?'old':'load',at=0,loading=false;
    root.innerHTML=`<header class="lb-h"><h2 class="lb-t" id="lb-t"><span>لوحة</span><span class="slab">الصدارة</span></h2><div class="lb-s"><p>نقاط كل اللاعبين من كل الغرف. العب، واكسر الترتيب.</p><div class="seg" role="group" aria-label="الفترة"><button type="button" data-span="all" aria-pressed="true">كل الأوقات</button><button type="button" data-span="week" aria-pressed="false">هذا الأسبوع</button></div></div></header><div class="lb-b" aria-live="polite"></div><div class="lb-me"></div>`;
    const body=root.querySelector('.lb-b'),mine=root.querySelector('.lb-me');
    const info=p=>`<span class="more"><span><i>${rounds(p.games)}</i><i>${wins(p.wins)}</i></span></span>`;
    const twin=(l,p)=>l.some(x=>x.id!==p.id&&x.name===p.name)?` <small class="tag" dir="ltr">#${safe(p.id.slice(-3))}</small>`:'';
    const top=(p,k,l)=>p?`<button type="button" class="pd p${k} ${p.id===d.me?.id?'self':''}" data-p="${safe(p.id)}" aria-expanded="${sel===p.id}" aria-label="المركز ${ORD[k]}: ${safe(p.name)}، ${num(p.score)} نقطة"><span class="hd">${k===1?BURST+CROWN:''}${face(p.face)}</span><b class="nm"><bdi>${safe(p.name)}</bdi>${twin(l,p)}</b><span class="bk"><em>${k}</em><strong dir="ltr">${num(p.score)}</strong>${info(p)}</span></button>`
      :`<div class="pd p${k} none"><span class="hd">${k===1?CROWN:''}<span class="q">؟</span></span><b class="nm">مكانك؟</b><span class="bk"><em>${k}</em></span></div>`;
    const row=(p,k,l,max)=>`<li class="${p.id===d.me?.id?'self':''}" style="--w:${Math.max(.04,p.score/max).toFixed(3)}"><button type="button" data-p="${safe(p.id)}" aria-expanded="${sel===p.id}"><em>${k<0?'1000+':num(k)}</em>${face(p.face)}<b class="nm"><bdi>${safe(p.name)}</bdi>${twin(l,p)}</b><strong dir="ltr">${num(p.score)}</strong>${info(p)}</button></li>`;
    function draw(){
      root.dataset.state=state;root.querySelectorAll('[data-span]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.span===span));
      if(!d){
        body.innerHTML=state==='err'?`<div class="lb-msg"><h3>ما وصلنا للوحة</h3><p>تأكد من الإنترنت وجرّب مرة ثانية. نقاطك في أمان.</p><button class="btn sun" type="button" data-again>جرّب مرة ثانية</button></div>`
          :`<div class="podium wait" aria-label="نجيب اللوحة…">${[1,2,3].map(k=>`<div class="pd p${k} none"><span class="hd"><span class="q"></span></span><b class="nm"></b><span class="bk"><em>${k}</em></span></div>`).join('')}</div><ol class="lb-l wait">${'<li><span></span></li>'.repeat(5)}</ol>`;
        mine.innerHTML='';return}
      const l=d[span],me=d.me,mw=me&&(span==='week'?{...me,...me.week}:me),in20=me&&l.some(p=>p.id===me.id),rest=l.slice(3),show=more?rest:rest.slice(0,7),max=l[0]?.score||1;
      body.classList.toggle('long',more);body.innerHTML=`<div class="podium">${[1,2,3].map(k=>top(l[k-1],k,l)).join('')}</div>`+(l.length?`<div class="lb-r"><ol class="lb-l">${show.map((p,x)=>row(p,x+4,l,max)).join('')}${mw?.score&&mw.rank&&(!in20||!more&&rest.indexOf(rest.find(p=>p.id===me.id))>6)?`<li class="gap" aria-hidden="true">•••</li>${row(mw,mw.rank,l,max)}`:''}</ol>${rest.length>7?`<button class="link" type="button" data-more>${more?'اعرض أقل':'اعرض الباقي'}</button>`:''}${rest.length?'':`<div class="lb-msg"><h3>${l.length<3?'باقي مكان في المنصة':'المراكز الباقية فاضية'}</h3><p>أول من يلعب ياخذها.</p></div>`}</div>`
        :`<div class="lb-msg"><h3>${span==='week'?'أسبوع جديد، والكل من الصفر':'المركز الأول ينتظر'}</h3><p>${span==='week'?'ما أحد لعب هذا الأسبوع للحين.':'ما أحد سجّل نقاط للحين.'} افتحوا غرفة، وأول جولة تخلص تطلع هنا.</p><a class="btn sun" href="jawab.html" data-cut="جيب الجواب">العبوا أول جولة</a></div>`);
      mine.innerHTML=(state==='err'?`<p class="lb-old">هذي آخر نسخة وصلتنا. <button class="link" type="button" data-again>حدّثها</button></p>`:'')+(me?`<div class="card me">${face(me.face)}<div class="who"><span class="lab">أنت</span><b><bdi>${safe(me.name)}</bdi></b></div><dl>${[['المركز',mw.rank<0?'1000+':mw.rank?num(mw.rank):'—'],['النقاط',num(mw.score)],['الفوز',num(mw.wins)],['المباريات',num(mw.games)],['أفضل مباراة',num(me.best)]].map(([t,v])=>`<div><dt>${t}</dt><dd dir="ltr">${v}</dd></div>`).join('')}</dl><button class="link" type="button" data-id>هويتي</button></div>`
        :`<div class="card me new"><div class="who"><b>ما لك مكان هنا للحين</b><p>نقاطك من غرف جيب الجواب وفبركها وتوب 10 تنجمع باسمك ووجهك. اختر لعبة وادخل غرفة مع أحد.</p></div><button class="link" type="button" data-id>لعبت من جهاز ثاني؟</button></div>`);
      const t1=d.all[0];document.querySelectorAll('.ld').forEach(b=>b.innerHTML=t1?face(t1.face)+`<bdi>${safe(t1.name)}</bdi><b dir="ltr">${num(t1.score)}</b>`:'')}
    async function load(){if(loading)return;loading=true;at=Date.now();if(!d){state='load';draw()}
      try{const n=await call('/board',{key:myKey()});if(!Array.isArray(n.all)||!Array.isArray(n.week))throw 0;
        /* ما تغير شي؟ لا نعيد الرسم ولا الحركة */
        const same=d&&state!=='err'&&JSON.stringify(n)===JSON.stringify(d);d=n;state='ok';put(KC,d);loading=false;if(same)return}catch{state='err';loading=false}draw()}
    root.addEventListener('click',e=>{const t=e.target,s=t.closest('[data-span]'),p=t.closest('[data-p]');
      if(s){if(span!==s.dataset.span){span=s.dataset.span;sel='';more=false;draw()}}
      else if(p){sel=sel===p.dataset.p?'':p.dataset.p;root.querySelectorAll('[data-p]').forEach(x=>x.setAttribute('aria-expanded',x.dataset.p===sel))}
      else if(t.closest('[data-more]')){more=!more;draw()}else if(t.closest('[data-again]')){state=d?'old':'load';draw();load()}else if(t.closest('[data-id]'))identity(d?.me,load)});
    draw();load();
    const fresh=()=>{if(document.visibilityState==='visible'&&Date.now()-at>20000)load()};document.addEventListener('visibilitychange',fresh);addEventListener('pageshow',e=>{if(e.persisted){at=0;fresh()}});setInterval(fresh,60000);
    /* المنصة تطلع لما توصلها */
    if('IntersectionObserver'in window)new IntersectionObserver((x,o)=>{if(x[0].isIntersecting){root.classList.add('seen');o.disconnect()}},{threshold:.18}).observe(root);else root.classList.add('seen')}

  /* نافذة الهوية: الرمز ينقلك لجهاز ثاني */
  let box;
  function identity(me,done){
    box?.remove();const k=myKey();
    box=Poster.sheet('هويتي',`<div class="idb">${k?`<div><h3>رمزك السري</h3><p>يفتح حسابك في لوحة الصدارة من أي جهاز. احفظه عندك، ولا تعطيه أحد. لو انمسحت بيانات المتصفح، هذا الرمز هو الطريق الوحيد لنقاطك.</p><div class="row"><output class="in" dir="ltr">••••-••••-••••-••••</output><button class="btn" type="button" data-show>أظهره</button><button class="btn" type="button" data-copy>انسخه</button></div></div>`:''}
      <form><h3>لعبت من جهاز ثاني؟</h3><p>اكتب رمزك السري من الجهاز الأول، ونكمّل على نفس النقاط.${me?.games?' الهوية اللي على هذا الجهاز الحين تتبدل، فاحفظ رمزها قبل.':''}</p><div class="row"><input class="in" dir="ltr" name="k" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="الرمز السري" placeholder="XXXX-XXXX-XXXX-XXXX"><button class="btn sun" type="submit">ادخل</button></div><p class="err" role="alert" hidden></p></form>
      ${me?'<div><h3>ما تبغى تطلع في اللوحة؟</h3><p>نمسح اسمك ووجهك ونقاطك من الخادم، وما نقدر نرجعها.</p><button class="link" type="button" data-del>امسحني من اللوحة</button></div>':''}</div>`);
    const q=s=>box.querySelector(s),er=t=>{const e=q('.err');e.hidden=!t;e.textContent=t;if(t)window.Sfx?.play('deny')},shut=()=>q('[data-x]').click();
    if(k){q('[data-show]').onclick=()=>{q('output').textContent=dash(k)};q('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(dash(k));q('[data-copy]').textContent='انتسخ'}catch{q('output').textContent=dash(k)}}}
    q('form').onsubmit=async e=>{e.preventDefault();er('');const n=undash(q('[name=k]').value),b=q('form .btn');if(n.length!==16)return er('الرمز 16 حرف ورقم.');b.disabled=true;
      try{const r=await call('/board',{key:n});if(!r.me)er('ما لقينا هذا الرمز. تأكد منه حرف حرف.');else{put(KI,{k:n,id:r.me.id});
        /* الاسم والوجه يجون معه */
        try{localStorage.setItem('jj.me',JSON.stringify({n:r.me.name,a:r.me.face}))}catch{}shut();done()}}catch{er('ما وصلنا للخادم. جرّب مرة ثانية.')}b.disabled=false};
    if(q('[data-del]'))q('[data-del]').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.s){b.dataset.s=1;b.textContent='متأكد؟ اضغط مرة ثانية للمسح';return}b.disabled=true;try{await call('/forget',{key:k});put(KI,null);put(KC,null);window.Sfx?.play('del');shut();done()}catch{b.disabled=false;b.textContent='ما وصلنا للخادم. جرّب مرة ثانية'}};
    box.up()}

  return{open,resume,finish,seat,paint,mount,view:G=>G.lb?{m:G.lb.m,st:G.lb.st}:null,take:(G,x,p)=>{if(good(G,p.tk))x.tk=p.tk},tk:v=>v&&seatd.m===v.m?seatd.tk:undefined,
    LINE:'<p class="lb-line" id="lb" role="status" hidden></p>',NOTE:'<p class="lb-note">في الغرف، اسمك ووجهك ونقاطك تطلع في لوحة الصدارة لكل زوار الموقع.</p>'}
})();
