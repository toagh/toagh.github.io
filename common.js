/* أدوات مشتركة بين الألعاب. الرسومات في art.js */
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const keep=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{return null}};
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pic=m=>`<svg aria-hidden="true"><use href="#m-${m}"/></svg>`;
/* اللحظات الكبيرة: الصوت من sfx.js والحركة من poster.js. مين: رقم الفريق، عشان يكبر الصوت مع تتابع إجاباته */
const GOOD=(who,o)=>{Sfx.good(who,o);Poster.hit(true)},BAD=()=>{Sfx.bad();Poster.hit(false)},LATE=()=>{Sfx.play('timeup');Poster.hit(false)},WIN=(w='فوز!',id='win')=>{Sfx.play(id);Poster.hit(true,w)};
/* أزرار الاختيار: <div class="seg" data-v="القيمة"> */
const segs=(root,on)=>root.querySelectorAll('.seg[data-k]').forEach(g=>g.onclick=e=>{const b=e.target.closest('button');if(!b)return;g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));on(g.dataset.k,+b.dataset.v)});
const seg=(k,cur,o)=>`<div class="seg" data-k="${k}">${o.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${v===cur}">${t}</button>`).join('')}</div>`;
