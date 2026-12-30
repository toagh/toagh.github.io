/* نظام «سؤال ثاني» لكل الألعاب: يتذكر على هذا الجهاز كل سؤال طلع، في أي لعبة، عشان ما يتكرر.
   أي لعبة جديدة: حمّلي bank.js ثم seen.js، واستخدمي:
   Seen.order(قائمة, عنصر=>نص السؤال)  يرتبها: الجديد أول (عشوائي)، وبعده الأقدم ظهوراً
   Seen.mark(نص)    سجّل السؤال لما ينعرض
   Seen.fresh(نص)   هل السؤال جديد؟
   Seen.bar(عنصر, ()=>[نصوص], 'أسئلة جديدة')  عداد الأسئلة الجديدة مع زر «رجّعوها جديدة»، ويرجع دالة تحديث */
const Seen=(()=>{
  const K='lm.seen',hash=s=>{let h=5381;for(const c of String(s))h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};
  let mem=null;
  const raw=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
  const write=l=>{mem=l;try{localStorage.setItem(K,JSON.stringify(l))}catch{}};
  /* أول مرة: انقل اللي تذكرته الألعاب قبل هذا النظام */
  const old=()=>{const t=[],cs=[...BANK,...(raw('jj.cats')||[])];
    for(const id of raw('jj.seen')||[]){const[c,i]=String(id).split(':'),q=cs.find(x=>x.id===c)?.qs[i];if(q)t.push(q[1])}
    for(const id of raw('lw.seen')||[])t.push(String(id).slice(String(id).indexOf(':')+1));
    for(const[l,u]of Object.entries(raw('hr.game')?.used||{}))for(const i of u)if(LETTERS[l]?.[i])t.push(LETTERS[l][i][0]);
    return[...new Set(t.map(hash))]};
  const read=()=>{const v=raw(K);if(Array.isArray(v))return mem=v;if(!mem)write(old());return mem};
  const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  const fresh=t=>!read().includes(hash(t));
  return{fresh,
    mark(t){const h=hash(t);write([...read().filter(x=>x!==h),h])},
    order(a,text=x=>x){const at=new Map(read().map((h,i)=>[h,i])),p=x=>at.get(hash(text(x)))??-1;return mix(a).sort((x,y)=>p(x)-p(y))},
    bar(el,texts,name='أسئلة جديدة'){const draw=()=>{const t=texts(),n=t.filter(fresh).length;el.innerHTML=`<span>${name}: <b>${n}</b> من ${t.length}</span>${n<t.length?'<button type="button" class="link">رجّعوها جديدة</button>':''}`;
        const b=el.querySelector('button');if(b)b.onclick=()=>{if(!b.dataset.s){b.dataset.s=1;b.textContent='متأكدين؟ اضغطوا مرة ثانية';return}const h=new Set(texts().map(hash));write(read().filter(x=>!h.has(x)));draw()}};
      el.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 12px;min-height:44px;margin-top:12px';draw();return draw}};
})();
