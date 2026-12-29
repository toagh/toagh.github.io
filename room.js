/* غرف الجوالات: الشاشة الرئيسية هي الحكم، والجوالات تتصل فيها مباشرة (PeerJS).
   Room.host(مقدمة, رمز, {players(قائمة), fresh()}, رجوع؟)  يفتح غرفة، ويرجع {send, close}
   Room.join(مقدمة, رمز, {host(حالة), lost(), fail(سبب)}, بياناتي)  يدخل غرفة، ويرجع {send, close}
   Room.qr(عنصر, رابط)  يرسم كود الدعوة      Room.WHY[سبب]  نص الخطأ */
const Room=(()=>{
  const OPTS={};
  const fail=k=>Object.assign(new Error(k),{k});
  const lib=(src,sri,g)=>window[g]?Promise.resolve(window[g]):new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.integrity=sri;s.crossOrigin='anonymous';s.onload=()=>ok(window[g]);s.onerror=()=>no(fail('net'));document.head.append(s)});
  const peerLib=()=>lib('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js','sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR','Peer');
  const qrLib=()=>lib('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js','sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k','qrcode');
  const late=(p,ms,k)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(fail(k)),ms))]);
  async function host(pre,code,on,resume){
    const Peer=await peerLib(),cs=new Map();let last,dead=false,tries=0,peer;
    const emit=()=>{const m=new Map(),now=Date.now();[...cs.values()].filter(c=>c.p&&now-c.t<14000).sort((a,b)=>a.t-b.t).forEach(c=>m.set(c.p.i,c.p));on.players([...m.values()])};
    await late(new Promise((ok,no)=>{const open=()=>{const p=peer=new Peer(pre+code,OPTS);
      p.on('open',()=>ok());
      p.on('connection',c=>{cs.set(c,{t:Date.now(),p:null});c.on('open',()=>last&&c.send({v:last}));
        c.on('data',m=>{const x=cs.get(c);if(!x)return;x.t=Date.now();if(m&&m.p&&typeof m.p==='object')x.p=m.p;emit()});
        const bye=()=>{if(cs.delete(c)&&!dead)emit()};c.on('close',bye);c.on('error',bye)});
      p.on('disconnected',()=>{if(!dead&&p===peer)setTimeout(()=>{try{p.destroyed||p.reconnect()}catch{}},1500)});
      p.on('error',e=>{if(e.type==='unavailable-id'){p.destroy();if(resume&&tries++<12)setTimeout(open,2500);else no(fail('taken'))}else if(!p.open)no(fail('net'))})};open()}),resume?35000:15000,'net').catch(e=>{dead=true;peer?.destroy();throw e});
    const push=()=>{for(const c of cs.keys())if(c.open)try{c.send({v:last})}catch{}};
    const iv=setInterval(()=>{last=on.fresh();push();emit()},4000);
    return{send(v){last=v;push()},close(){dead=true;clearInterval(iv);peer.destroy()}};
  }
  async function join(pre,code,on,mine){
    const Peer=await peerLib();let cur=mine,conn,dead=false,ever=false,seen=0;const peer=new Peer(OPTS);
    const link=()=>{if(dead||peer.destroyed)return;const old=conn,c=conn=peer.connect(pre+code,{reliable:true,serialization:'json'});try{old?.close()}catch{}
      if(!c)return;c.on('open',()=>c.send({p:cur}));c.on('data',m=>{if(m&&m.v&&!dead){seen=Date.now();ever=true;on.host(m.v)}});c.on('close',()=>{if(c===conn&&!dead){on.lost();setTimeout(link,1500)}})};
    peer.on('open',()=>{if(!conn?.open)link()});
    peer.on('disconnected',()=>{if(!dead)setTimeout(()=>{try{peer.destroyed||peer.reconnect()}catch{}},1500)});
    peer.on('error',e=>{if(dead)return;if(e.type==='peer-unavailable'){if(ever)setTimeout(link,2500);else on.fail('room')}else if(!ever&&!peer.open)on.fail('net')});
    const check=()=>{if(dead)return;if(conn?.open)conn.send({p:cur});if(ever&&Date.now()-seen>12000){on.lost();seen=Date.now();link()}};
    const iv=setInterval(check,4000),vis=()=>document.visibilityState==='visible'&&check();document.addEventListener('visibilitychange',vis);
    setTimeout(()=>{if(!ever&&!dead)on.fail('ice')},18000);
    return{send(v){cur=v;if(conn?.open)conn.send({p:v})},close(){dead=true;clearInterval(iv);document.removeEventListener('visibilitychange',vis);peer.destroy()}};
  }
  const qr=(el,url)=>qrLib().then(q=>{const c=q(0,'M');c.addData(url);c.make();el.innerHTML=c.createSvgTag({cellSize:4,margin:2,scalable:true})}).catch(()=>el.remove());
  const WHY={room:'ما لقينا غرفة بهذا الرمز. تأكدوا من الرمز وأن الشاشة الرئيسية فاتحة الغرفة.',net:'ما قدرنا نوصل لخدمة الغرف. تأكدوا من الإنترنت وجرّبوا مرة ثانية.',ice:'لقينا الغرفة لكن الاتصال ما اكتمل. جرّبوا تكونون كلكم على نفس الواي فاي.',taken:'صار تعارض في الرمز. جرّبوا مرة ثانية.'};
  return{host,join,qr,WHY};
})();
