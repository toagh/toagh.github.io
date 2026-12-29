/* حركة الملصق لكل الصفحات:
   Poster.cut(كلمة)        قص كامل للشاشة، لبداية جولة أو شاشة جديدة
   Poster.go(رابط, كلمة)   نفس القص وينقلك لصفحة ثانية (أي رابط عليه data-cut يستخدمه لحاله)
   Poster.hit(صح؟, كلمة)   انفجار للصح، وهزّة للغلط */
window.Poster=(()=>{
  const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,K='toagh.cut';
  const el=(cls,html)=>{const d=document.createElement('div');d.className=cls;d.setAttribute('aria-hidden','true');d.innerHTML=html;document.body.append(d);return d};
  const make=(word,cls)=>{document.querySelectorAll('.cut').forEach(x=>x.remove());const d=el('cut '+cls,'<i></i><i></i><b></b>');d.lastChild.textContent=word;return d};
  const off=d=>{d.className='cut off';setTimeout(()=>d.remove(),420)};
  const cut=word=>{if(still())return;const d=make(word,'on');setTimeout(()=>off(d),620)};
  const go=(url,word)=>{if(still()){location.href=url;return}make(word,'on').style.pointerEvents='auto';try{sessionStorage.setItem(K,word)}catch{}setTimeout(()=>location.href=url,360)};
  const hit=(ok,word='صح!')=>{if(still())return;
    if(ok){document.querySelectorAll('.boom').forEach(x=>x.remove());let p='';for(let k=0;k<36;k++){const a=k*Math.PI/18,r=k%2?26:k%4?50:40;p+=`${50+r*Math.cos(a)},${50+r*Math.sin(a)} `}
      const d=el('boom',`<svg viewBox="0 0 100 100"><polygon points="${p}" fill="#f5c842"/></svg><b></b>`);d.lastChild.textContent=word;setTimeout(()=>d.remove(),780)}
    else{const s=document.getElementById('stage');if(!s)return;s.classList.remove('shake');void s.offsetWidth;s.classList.add('shake');setTimeout(()=>s.classList.remove('shake'),320)}};
  /* نكمل القص اللي بدأ في الصفحة السابقة */
  try{const w=sessionStorage.getItem(K);sessionStorage.removeItem(K);if(w&&!still()){const d=make(w,'');setTimeout(()=>off(d),130)}}catch{}
  addEventListener('pageshow',e=>{if(e.persisted){document.querySelectorAll('.cut').forEach(x=>x.remove());try{sessionStorage.removeItem(K)}catch{}}});
  document.addEventListener('click',e=>{const a=e.target.closest?.('a[data-cut]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();go(a.href,a.dataset.cut)});
  return{cut,go,hit}
})();
