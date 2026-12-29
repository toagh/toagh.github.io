/* اختيار الفئات لكل الألعاب: أي عدد تبونه، من فئة وحدة إلى كل الفئات.
   Cats.pick(عنصر, {all, sel, sub, info, on})
     all   الفئات [{id,name,m}]           sel  المختارة من قبل [id]
     sub   نص صغير تحت اسم الفئة (اختياري)  info نص بعد العدد، مثل «36 سؤال» (اختياري)
     on    ينادى بالمختارة بعد كل تغيير
   رقم العدد يضيف فئات عشوائية أو يشيل آخر المختارة، والضغط على فئة يضيفها أو يشيلها. ما تصير فاضية أبداً.
   Cats.count(5) = «5 فئات» و Cats.qs(30) = «30 سؤال». الصفحة لازم تحمّل art.js قبل اللعبة عشان الأيقونات. */
const Cats=(()=>{
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  const count=n=>n===1?'فئة وحدة':n===2?'فئتين':n+(n<11?' فئات':' فئة');
  const qs=n=>n===1?'سؤال واحد':n===2?'سؤالين':n+(n%100>2&&n%100<11?' أسئلة':' سؤال');
  function pick(el,{all,sel,sub=()=>'',info=()=>'',on=()=>{}}){
    const ids=all.map(c=>c.id),N=ids.length;let s=[...new Set(sel)].filter(i=>ids.includes(i));if(!s.length)s=[...ids];
    el.innerHTML=`<span class="lab">كم فئة تبون؟</span><div class="seg nums" role="group" aria-label="عدد الفئات" style="--c:${N<8?N:Math.ceil(N/Math.ceil(N/7))}">${ids.map((_,i)=>`<button type="button" data-n="${i+1}" aria-label="${count(i+1)}">${i+1}</button>`).join('')}</div>
    <div class="cnt"><b aria-live="polite"></b><button type="button" class="link">خلطة عشوائية</button></div>
    <div class="pick">${all.map(c=>{const t=sub(c);return`<button type="button" data-c="${safe(c.id)}"><svg aria-hidden="true"><use href="#m-${safe(c.m)}"/></svg><span>${safe(c.name)}</span>${t?`<small>${safe(t)}</small>`:''}</button>`}).join('')}</div>`;
    const say=el.querySelector('.cnt b'),mixB=el.querySelector('.cnt .link');
    const draw=()=>{const t=info(s);say.textContent=count(s.length)+(t?'، '+t:'');mixB.hidden=s.length===N;
      el.querySelectorAll('[data-n]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.n===s.length));
      el.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',s.includes(b.dataset.c)))};
    const put=v=>{s=v;draw();on([...s])},cue=(id,n)=>window.Sfx?.play(id,n&&{rate:Sfx.note(n-1)});
    el.querySelector('.nums').onclick=e=>{const n=+e.target.closest('[data-n]')?.dataset.n;if(n&&n!==s.length)cue('pick',n),put(s.length===N?mix(ids).slice(0,n):n<s.length?s.slice(0,n):[...s,...mix(ids.filter(i=>!s.includes(i))).slice(0,n-s.length)])};
    mixB.onclick=()=>{cue('shuffle');put(mix(ids).slice(0,s.length))};
    el.querySelector('.pick').onclick=e=>{const i=e.target.closest('[data-c]')?.dataset.c;if(!i)return;
      if(!s.includes(i)){cue('pick',s.length+1);put([...s,i])}else if(s.length>1){cue('unpick');put(s.filter(x=>x!==i))}else{cue('deny');say.textContent='لازم فئة وحدة على الأقل. اختاروا غيرها أول.'}};
    draw();
  }
  return{pick,count,qs}
})();
