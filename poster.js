/* محرك الثيمات والحركة. ينحط في <head> قبل أي شي عشان الثيم يطلع من أول لحظة.
   Poster.set(اسم)         غيّر الثيم بدون تحديث الصفحة وبدون لمس حالة اللعبة
   Poster.open()           نافذة الثيمات (أي زر عليه class="theme-b" يفتحها)
   Poster.tiles()          أزرار الثيمات نفسها كنص HTML، لمن يبغى يعرضها داخل الصفحة
   Poster.stage(عنصر)      يعطي الشاشات خروج ودخول متصلين لما يتغير محتوى العنصر
   Poster.sheet(عنوان, محتوى) نافذة تطلع من تحت، تفتحها بـ .up()
   Poster.cut(كلمة) / Poster.go(رابط, كلمة) / Poster.hit(صح؟, كلمة) / Poster.sec(عنصر, باقي, كامل)
   الأشكال والألوان كلها في themes.css. ثيم جديد: سطر هنا وقسم هناك */
window.Poster=(()=>{
  const T=[
    ['red','قرمز','حاد ومتمرد. قصّات مايلة وعناوين ضخمة.','Anton&family=Cairo:wght@1000'],
    ['blue','كهرب','زجاج مضيء وخطوط ضو. سريع ومستقبلي.','Changa:wght@800&family=Oxanium:wght@800'],
    ['sun','شمس','ورد وأشكال مدورة. دافي ومرح.','Baloo+Bhaijaan+2:wght@800'],
    ['jade','زمرد','خط رقعة وأمواج هادية. أنيق وغامض.','Aref+Ruqaa:wght@700&family=El+Messiri:wght@700'],
    ['pulse','نبض','طبقات شفافة ونيون ينبض. تجريبي.','Handjet:ELGR,ELSH,wght@1..2,0..16,100..900'],
    ['mono','حبر','أبيض وأسود وبس. الخط هو التصميم.','Alexandria:wght@400;900']];
  const R=document.documentElement,K='toagh.cut',KT='toagh.theme',D=document;
  const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  const has=x=>T.some(t=>t[0]===x),saved=()=>{try{return localStorage.getItem(KT)}catch{return null}};
  const font=t=>{const id='font-'+t[0];if(D.getElementById(id))return;const l=D.createElement('link');l.id=id;l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+t[3]+'&display=swap';D.head.append(l)};
  const now=()=>R.dataset.theme;
  const apply=x=>{font(T.find(t=>t[0]===x));R.dataset.theme=x;const m=D.querySelector('meta[name=theme-color]');if(m)m.content=getComputedStyle(R).getPropertyValue('--bgc').trim();D.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.set===x))};
  let busy=null;
  const set=(x,at)=>{if(!has(x)||x===now())return;window.Sfx?.play('theme');try{localStorage.setItem(KT,x)}catch{}
    font(T.find(t=>t[0]===x));R.style.setProperty('--vx',(at?.x??innerWidth/2)+'px');R.style.setProperty('--vy',(at?.y??innerHeight/2)+'px');
    if(still()||!D.startViewTransition)return apply(x);
    busy?.skipTransition();R.classList.add('swap');const v=busy=D.startViewTransition(()=>apply(x));v.ready.catch(()=>{});v.finished.catch(()=>{}).finally(()=>{if(busy===v){busy=null;R.classList.remove('swap')}})};
  apply(has(saved())?saved():'red');
  addEventListener('storage',e=>{if(e.key===KT&&has(e.newValue)&&e.newValue!==now())apply(e.newValue)});

  const el=(cls,n,word)=>{const d=D.createElement('div');d.className=cls;d.setAttribute('aria-hidden','true');for(let k=0;k<n;k++){const i=D.createElement('i');i.style.setProperty('--k',k);d.append(i)}if(word!=null){const b=D.createElement('b');b.textContent=word;d.append(b)}(D.body||R).append(d);return d};
  const clear=c=>D.querySelectorAll(c).forEach(x=>x.remove());
  const make=(word,cls)=>{clear('.cut');return el('cut '+cls,7,word)},off=d=>{d.className='cut off';setTimeout(()=>d.remove(),720)};
  const cut=word=>{if(still())return;const d=make(word,'on');setTimeout(()=>off(d),760)};
  const go=(url,word)=>{if(still()){location.href=url;return}make(word,'on').style.pointerEvents='auto';try{sessionStorage.setItem(K,word)}catch{}setTimeout(()=>location.href=url,480)};
  const hit=(ok,word='صح!')=>{if(still())return;clear('.boom');const d=el('boom '+(ok?'ok':'no'),12,ok?word:null);setTimeout(()=>d.remove(),1000);
    if(!ok){const s=D.querySelector('.stage');if(!s)return;s.classList.remove('shake');void s.offsetWidth;s.classList.add('shake');setTimeout(()=>s.classList.remove('shake'),520)}};
  const sec=(s,left,all)=>{s.style.setProperty('--p',Math.max(0,Math.min(1,left/all)));s.classList.toggle('hot',left!==''&&left>0&&left<=5)};

  /* الشاشة القديمة تطلع والجديدة تدخل معها. إعادة الرسم في نفس الشاشة ما تحرك شي */
  const stage=s=>{const d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');let t=0;
    const sig=()=>[...s.children].map(c=>c.classList[0]||c.tagName).join(),ask=()=>s.querySelector('.q>div,.qq')?.textContent||'';
    Object.defineProperty(s,'innerHTML',{configurable:true,get(){return d.get.call(s)},set(h){
      const a=sig(),q=ask(),r=s.getBoundingClientRect(),old=[...s.childNodes],cls=s.className;d.set.call(s,h);if(still())return;
      const b=sig();s.classList.remove('newq');
      if(a!==b){s.classList.add('enter');clearTimeout(t);t=setTimeout(()=>s.classList.remove('enter','newq'),1500);clear('.ghost');
        if(a){const g=D.createElement('div');g.className=cls.replace(/enter|newq|shake/g,'')+' ghost';g.setAttribute('aria-hidden','true');g.inert=true;g.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;g.append(...old);g.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));D.body.append(g);setTimeout(()=>g.remove(),430);if(scrollY>r.top+scrollY)scrollTo(0,0)}}
      else{s.classList.remove('enter');if(q!==ask()){void s.offsetWidth;s.classList.add('newq');clearTimeout(t);t=setTimeout(()=>s.classList.remove('newq'),900)}}}})};

  /* نافذة الثيمات: تطلع من تحت عشان تشوف الصفحة وهي تتغير */
  const tiles=()=>{T.forEach(font);return T.map(([x,n,p])=>`<button class="tile" type="button" data-set="${x}" aria-pressed="${x===now()}"><span class="pv" data-theme="${x}" aria-hidden="true"><i></i><i></i><i></i><b>يلا</b><em>01</em></span><strong>${n}</strong><small>${p}</small></button>`).join('')};
  const sheet=(name,body)=>{const s=D.createElement('dialog');s.className='sheet';s.setAttribute('aria-label',name);
    s.innerHTML=`<header><h2>${name}</h2><button class="btn sun" type="button" data-x>تم</button></header>${body}`;D.body.append(s);
    const bye=()=>{window.Sfx?.play('close');if(still())return s.close();s.classList.add('bye');setTimeout(()=>{s.close();s.classList.remove('bye')},290)};
    s.addEventListener('click',e=>{if(e.target===s||e.target.closest('[data-x]'))bye()});s.oncancel=e=>{e.preventDefault();bye()};
    s.up=()=>{s.showModal();window.Sfx?.play('open')};return s};
  let themes;
  const open=()=>{T.forEach(font);
    if(!themes){themes=sheet('اختر الثيم','<div class="tiles">'+tiles()+'</div>');
      themes.addEventListener('click',e=>{const b=e.target.closest('[data-set]');if(b){const r=b.getBoundingClientRect();set(b.dataset.set,{x:e.clientX||r.left+r.width/2,y:e.clientY||r.top})}})}
    themes.up();themes.querySelector('[aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'})};

  try{const w=sessionStorage.getItem(K);sessionStorage.removeItem(K);if(w&&!still()){const d=make(w,'hold');addEventListener('DOMContentLoaded',()=>{D.body.append(d);setTimeout(()=>off(d),120)})}}catch{}
  addEventListener('DOMContentLoaded',()=>{
    const g=D.createElement('div');g.id='bg';g.setAttribute('aria-hidden','true');g.innerHTML='<i></i>'.repeat(6);D.body.prepend(g);
    if(still())return;let x=0,y=0,cx=0,cy=0,run=0;
    const step=()=>{cx+=(x-cx)*.09;cy+=(y-cy)*.09;g.style.setProperty('--px',cx.toFixed(3));g.style.setProperty('--py',cy.toFixed(3));if(Math.abs(x-cx)+Math.abs(y-cy)>.004)requestAnimationFrame(step);else run=0},kick=()=>{if(!run){run=1;requestAnimationFrame(step)}};
    addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;x=1-2*e.clientX/innerWidth;y=1-2*e.clientY/innerHeight;kick()},{passive:true});
    addEventListener('scroll',()=>{if(matchMedia('(hover:none)').matches){y=-scrollY/innerHeight;kick()}},{passive:true})});
  addEventListener('pageshow',e=>{if(e.persisted){clear('.cut');if(has(saved())&&saved()!==now())apply(saved());try{sessionStorage.removeItem(K)}catch{}}});
  D.addEventListener('click',e=>{if(e.target.closest?.('.theme-b'))return open();const a=e.target.closest?.('a[data-cut]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();go(a.href,a.dataset.cut)});
  return{cut,go,hit,sec,set,open,sheet,stage,tiles}
})();
