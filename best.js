/* أفضل نتيجة لكل لعبة، تنحفظ على هذا الجهاز. كل حجم جولة له رقمه، عشان المقارنة تكون عادلة:
   jj عدد الأسئلة (نقاط لاعب)   lw عدد الفئات (نقاط فريق)   hr حجم اللوحة (أسرع فوز بالجولة، والأقل أحسن)
   fb عدد الأسئلة (نقاط لاعب في فبركها)
   tt عدد القوائم (نقاط لاعب في غرفة توب 10)   tm عدد القوائم (نقاط فريق في توب 10)
   Best.put(لعبة, حجم, نتيجة, اسم)   سجّل نهاية جولة. يرجع r وفيه r.up إذا انكسر رقم محفوظ
   Best.back(r)                      تراجعوا عن آخر جواب: رجّع الرقم اللي قبله
   Best.line(r)                      سطر لشاشة النهاية
   Best.bar(عنصر, لعبة, ()=>حجم)     سطر لشاشة الإعداد مع زر مسح، ويرجع دالة تحديث */
const Best=(()=>{
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const K='toagh.best',ok=v=>v&&typeof v==='object'&&!Array.isArray(v),
    read=()=>{try{const v=JSON.parse(localStorage.getItem(K));return ok(v)?v:{}}catch{return{}}},write=v=>{try{localStorage.setItem(K,JSON.stringify(v))}catch{}},
    one=(a,id)=>ok(a[id])&&a[id].s>0?a[id]:null,
    val=(g,s)=>`<bdi dir="ltr">${g==='hr'?`${s/60|0}:${String(s%60).padStart(2,0)}`:+s}</bdi>`,by=o=>o.n?` لـ <bdi>${safe(o.n)}</bdi>`:'',
    ls=n=>+n===1?'قائمة وحدة':+n===2?'قائمتين':n+(n<11?' قوائم':' قائمة'),
    size=(g,k)=>g==='jj'||g==='fb'?'في '+Cats.qs(k):g==='tt'||g==='tm'?'في '+ls(k):g==='lw'?'مع '+Cats.count(k):`على لوحة ${k} × ${k}`,what=g=>g==='hr'?'أسرع فوز':'أفضل نتيجة';
  return{val,ls,
    put(g,k,s,n=''){const id=g+'.'+k,a=read(),old=one(a,id),win=s>0&&(!old||(g==='hr'?s<old.s:s>old.s));if(win){a[id]={s,n:String(n).slice(0,40)};write(a)}return{g,k,s,n,old,up:!!(win&&old),first:win&&!old}},
    back(r){if(!r||!r.up&&!r.first)return;const id=r.g+'.'+r.k,a=read();if(one(a,id)?.s!==r.s)return;if(r.old)a[id]=r.old;else delete a[id];write(a)},
    line(r){if(!r)return'';const{g,k,old}=r;
      if(r.up)return`<p class="best up"><b>رقم قياسي جديد!</b> ${what(g)} ${size(g,k)}: ${val(g,r.s)}. اللي قبله ${val(g,old.s)}${by(old)}.</p>`;
      if(r.first)return`<p class="best">أول رقم ينحفظ ${size(g,k)}: ${val(g,r.s)}${by(r)}. اكسروه!</p>`;
      return old?`<p class="best">${what(g)} ${size(g,k)}: ${val(g,old.s)}${by(old)}</p>`:''},
    bar(el,g,size0){const draw=()=>{const k=size0(),o=one(read(),g+'.'+k);el.className='best-b';el.hidden=!o;el.innerHTML=o?`<span>${what(g)} ${size(g,k)}: <b>${val(g,o.s)}</b>${by(o)}</span><button type="button" class="link">امسحوه</button>`:'';
        const b=el.querySelector('button');if(b)b.onclick=()=>{if(!b.dataset.s){b.dataset.s=1;b.textContent='متأكدين؟ اضغطوا مرة ثانية';return}const a=read();delete a[g+'.'+k];write(a);Sfx.play('del');draw()}};draw();return draw}};
})();
