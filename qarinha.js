/* مجموعة قارنها: قائمة الألعاب الصغيرة، تقرأها صفحة الاختيار qarinha.html وصفحات الألعاب نفسها.
   كل لعبة صفحة مستقلة لحالها. لإضافة لعبة: سوّ صفحتها، وأضف لها سطر هنا، وبس.
     d رقمها في رمز الغرفة (من 1 إلى 9، وما يتكرر)   u الصفحة   n الاسم   p وصف قصير   i كم لاعب   a الرسمة
   رمز الغرفة في المجموعة ستة أرقام: 0 ثم رقم اللعبة ثم أربعة أرقام. بقية ألعاب TOAGH ما تبدأ رموزها بصفر،
   فأي خانة رمز في الموقع ترسل اللي يبدأ بصفر إلى qarinha.html، وهي توصله للعبته.
     Qarinha.code(رقم اللعبة)   رمز غرفة جديد      Qarinha.of(رمز)   سطر اللعبة صاحبة الرمز، أو undefined */
const MINIS=(()=>{
/* ألوان الرسمة من الثيم: a و b لونين المتنافسين، و bgc الخلفية، و fg البرق */
const art=s=>`<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
const disc=(x,y,r,f,c,k)=>`<g class="disc d${k}" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/><g fill="none" stroke="${c}" stroke-width="3" opacity=".42"><circle cx="${x}" cy="${y}" r="${r*.84}"/><circle cx="${x}" cy="${y}" r="${r*.7}"/><circle cx="${x}" cy="${y}" r="${r*.56}"/></g><path fill="${c}" opacity=".3" d="M${x} ${y}l${r*.95} ${-r*.3}a${r} ${r} 0 0 1 0 ${r*.6}zM${x} ${y}l${-r*.95} ${r*.3}a${r} ${r} 0 0 1 0 ${-r*.6}z"/><circle cx="${x}" cy="${y}" r="${r*.38}" fill="${c}"/><path fill="${f}" d="M${x-r*.2} ${y-r*.24}h${r*.12}v${r*.48}h${-r*.12}z"/><circle cx="${x}" cy="${y}" r="${r*.07}" fill="${f}"/></g>`;
const bars=(x,f,hs)=>hs.map((h,k)=>`<path class="eqb" style="--k:${k}" fill="${f}" d="M${x+k*15} 220v${-h}h10v${h}z"/>`).join('');
return[
{d:1,u:'qarinha-songs.html',n:'معركة الأغاني',p:'كل واحد يرشّح أغانيه، وتتواجه ثنتين ثنتين، والتصويت يقرر مين تكمّل لين تبقى وحدة.',i:'2 إلى 16 لاعب، كل واحد من جواله',
 a:art(`${bars(4,'var(--b)',[34,70,48,96,60,30])}${bars(311,'var(--a)',[30,62,100,52,76,36])}${disc(122,104,82,'var(--b)','var(--bi)',0)}${disc(278,116,82,'var(--a)','var(--ai)',1)}<path class="bolt" fill="var(--fg)" stroke="var(--bgc)" stroke-width="11" stroke-linejoin="round" paint-order="stroke" d="M222 6 160 122h38l-22 92 74-124h-40z"/>`)}
]})();
const Qarinha={
  code:d=>`0${d}${String(Math.random()*1e4|0).padStart(4,0)}`,
  of:c=>/^0\d{5}$/.test(c)?MINIS.find(m=>m.d===+c[1]):undefined
};
