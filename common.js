/* أدوات مشتركة بين الألعاب. الرسومات في art.js */
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const keep=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{return null}};
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pic=m=>`<svg aria-hidden="true"><use href="#m-${m}"/></svg>`;
let snd=keep('jj.snd')!==0,ac;
const beep=(...ns)=>{if(!snd)return;try{ac??=new AudioContext();ac.resume();ns.forEach(([f,t,d=.12])=>{const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.16,s);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+d)})}catch{}};
const GOOD=()=>{beep([660,0],[880,.1],[1175,.2,.2]);window.Poster?.hit(true)},BAD=()=>{beep([220,0,.2],[165,.16,.25]);window.Poster?.hit(false)},WIN=(w='فوز!')=>{beep([523,0],[659,.13],[784,.26],[1047,.4,.35]);window.Poster?.hit(true,w)};
if($('b-snd')){const p=()=>$('b-snd').textContent='الصوت: '+(snd?'شغال':'مقفل');$('b-snd').onclick=()=>{snd=!snd;keep('jj.snd',snd?1:0);p()};p()}
/* أزرار الاختيار: <div class="seg" data-v="القيمة"> */
const segs=(root,on)=>root.querySelectorAll('.seg[data-k]').forEach(g=>g.onclick=e=>{const b=e.target.closest('button');if(!b)return;g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));on(g.dataset.k,+b.dataset.v)});
const seg=(k,cur,o)=>`<div class="seg" data-k="${k}">${o.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${v===cur}">${t}</button>`).join('')}</div>`;
