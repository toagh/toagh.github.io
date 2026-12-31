/* لوحة الصدارة: خادم النقاط على Cloudflare Workers، وقاعدة البيانات D1 مربوطة باسم DB (الجداول في schema.sql).
   ما فيه مفاتيح سرية هنا ولا في الموقع. كل طلب POST وجسمه JSON:
     /board  {key?}                    اللوحة كلها وهذا الأسبوع، ومعها أرقام صاحب المفتاح
     /match  {key,m,game,n}            الجهاز اللي يدير الغرفة يفتح مباراة
     /join   {key,m,name,face}         كل لاعب يدخلها بمفتاحه، وياخذ تذكرة
     /finish {key,m,res:[[تذكرة|null, نقاط]…]}   نفس الجهاز ينهيها، والخادم يفحص ثم يحسب مرة وحدة
     /forget {key}                     اللاعب يمسح نفسه
   النقاط هي نقاط اللعبة نفسها. هنا نتأكد بس أنها ممكنة حسب قوانين كل لعبة. */
const SITE = ['https://toagh.github.io'];
const DAY = 864e5, TOP = 20, MAXP = 16, PERDAY = 40, RANKCAP = 1000;
/* n عدد الجولات المسموح، sec أقل وقت معقول للجولة الوحدة بالثواني، ok(نقاط, n, عدد اللاعبين) هل تجي من اللعبة */
const GAMES = {
  /* جيب الجواب: السؤال الصح من 500 إلى 1000 */
  jawab: { n: n => n >= 5 && n <= 30, sec: 3.5, ok: (s, n) => s === 0 || (s >= 500 && s <= 1000 * n) },
  /* فبركها: 1000 للحقيقة، و500 لكل واحد انخدع */
  fabrik: { n: n => [5, 8, 12, 16].includes(n), sec: 8, ok: (s, n, p) => s % 500 === 0 && s <= n * (1000 + 500 * (p - 1)) },
  /* توب 10: القائمة كلها 5500، وكل جواب ياخذه لاعب واحد */
  top10: { n: n => [3, 5, 8, 10].includes(n), sec: 8, ok: (s, n) => s % 100 === 0 && s <= 5500 * n, all: (sum, n) => sum <= 5500 * n },
};
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const rand = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => ABC[x & 31]).join('');
const isKey = k => typeof k === 'string' && /^[0-9A-HJKMNP-TV-Z]{16}$/.test(k) && new Set(k).size > 4;
const isId = m => typeof m === 'string' && /^[0-9A-HJKMNP-TV-Z]{12}$/.test(m);
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
/* الأسبوع يبدأ فجر الأحد بتوقيت الرياض */
const week = t => Math.floor((t + 3 * 36e5 - 3 * DAY) / (7 * DAY));
/* الأسماء تطلع للكل: بدون رموز مخفية، وبدون كلمات ما تليق */
const BAD = new Set('كلب كلبه حمار شرموط شرموطه قحبه قحاب زب زبي كس كسي طيز نيك نيج منيوك منيوكه عرص خول لوطي fuck fucker shit bitch cunt dick pussy nigger nigga porn sex'.split(' '));
const plain = s => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const cleanName = s => {
  const n = [...String(s ?? '').normalize('NFC').replace(/[\p{C}\u2028\u2029]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 14).join('').trim();
  return !n || plain(n).split(/[^\p{L}\p{N}]+/u).some(w => BAD.has(w) || BAD.has(w.replace(/^ال/, ''))) ? 'لاعب' : n;
};
class No extends Error { constructor(why, code = 400) { super(why); this.why = why; this.code = code; } }

async function throttle(db, req, kind, max, now) {
  const hour = Math.floor(now / 36e5), k = `${hour}:${kind}:${(await sha(hour + '|' + (req.headers.get('cf-connecting-ip') || ''))).slice(0, 20)}`;
  const [, r] = await db.batch([
    db.prepare('DELETE FROM hits WHERE k < ?').bind(String(hour)),
    db.prepare('INSERT INTO hits(k,n) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n').bind(k)]);
  if (r.results[0].n > max) throw new No('busy', 429);
}

async function board(db, b, now) {
  const w = week(now), q = [
    db.prepare('SELECT id,name,face,score,games,wins FROM players WHERE score>0 AND hidden=0 ORDER BY score DESC, at LIMIT ?').bind(TOP),
    db.prepare('SELECT p.id,p.name,p.face,k.score,k.games,k.wins FROM weeks k JOIN players p ON p.id=k.pid WHERE k.w=? AND k.score>0 AND p.hidden=0 ORDER BY k.score DESC, k.at LIMIT ?').bind(w, TOP)];
  if (isKey(b.key)) q.push(db.prepare('SELECT p.id,p.name,p.face,p.score,p.games,p.wins,p.best,p.at,p.hidden,k.score ws,k.games wg,k.wins ww,k.at wat FROM players p LEFT JOIN weeks k ON k.w=? AND k.pid=p.id WHERE p.key=?').bind(w, await sha(b.key)));
  const [all, wk, mine] = await db.batch(q), out = { all: all.results, week: wk.results, me: null }, x = mine?.results[0];
  if (x) {
    const cnt = 'SELECT COUNT(*) c FROM (SELECT 1 FROM ';
    const [a, c] = await db.batch([
      db.prepare(cnt + 'players WHERE hidden=0 AND (score>?1 OR (score=?1 AND at<?2)) LIMIT ?3)').bind(x.score, x.at, RANKCAP),
      db.prepare(cnt + 'weeks k JOIN players p ON p.id=k.pid WHERE k.w=?4 AND p.hidden=0 AND (k.score>?1 OR (k.score=?1 AND k.at<?2)) LIMIT ?3)').bind(x.ws || 0, x.wat || 0, RANKCAP, w)]);
    const rank = (s, r) => !s || x.hidden ? 0 : r.results[0].c >= RANKCAP ? -1 : r.results[0].c + 1;
    out.me = { id: x.id, name: x.name, face: x.face, score: x.score, games: x.games, wins: x.wins, best: x.best, rank: rank(x.score, a),
      week: { score: x.ws || 0, games: x.wg || 0, wins: x.ww || 0, rank: rank(x.ws, c) } };
  }
  return out;
}

async function match(db, b, now, req) {
  const g = Object.hasOwn(GAMES, b.game) && GAMES[b.game];
  if (!isId(b.m) || !g || !Number.isInteger(b.n) || !g.n(b.n)) throw new No('bad');
  const host = await sha(b.key), old = await db.prepare('SELECT host FROM matches WHERE id=?').bind(b.m).first();
  if (old) { if (old.host !== host) throw new No('host', 403); return { ok: 1 }; }
  await throttle(db, req, 'm', 120, now);
  await db.prepare('INSERT INTO matches(id,host,game,n,made) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(b.m, host, b.game, b.n, now).run();
  return { ok: 1 };
}

async function join(db, b, now, req) {
  if (!isId(b.m)) throw new No('bad');
  const key = await sha(b.key), name = cleanName(b.name), face = Number.isInteger(b.face) && b.face >= 0 && b.face < 24 ? b.face : 0;
  const [mt, dn, pl] = await db.batch([
    db.prepare('SELECT made FROM matches WHERE id=?').bind(b.m), db.prepare('SELECT 1 x FROM done WHERE m=?').bind(b.m), db.prepare('SELECT id,name,face FROM players WHERE key=?').bind(key)]);
  if (!mt.results[0] || now - mt.results[0].made > DAY) throw new No('match', 404);
  if (dn.results[0]) throw new No('over', 409);
  let p = pl.results[0];
  if (!p) {
    await throttle(db, req, 'p', 200, now);
    await db.prepare('INSERT INTO players(id,key,name,face,made) VALUES(?,?,?,?,?) ON CONFLICT(key) DO NOTHING').bind(rand(8), key, name, face, now).run();
    p = await db.prepare('SELECT id,name,face FROM players WHERE key=?').bind(key).first();
  }
  const today = await db.prepare('SELECT COUNT(*) c FROM entries WHERE pid=? AND made>? AND m<>?').bind(p.id, now - DAY, b.m).first();
  if (today.c >= PERDAY) throw new No('limit', 429);
  const st = [db.prepare('INSERT INTO entries(m,pid,tk,made) SELECT ?1,?2,?3,?4 WHERE NOT EXISTS(SELECT 1 FROM done WHERE m=?1) ON CONFLICT(m,pid) DO NOTHING').bind(b.m, p.id, b.m + '.' + rand(12), now),
    db.prepare('SELECT tk FROM entries WHERE m=? AND pid=?').bind(b.m, p.id)];
  if (p.name !== name || p.face !== face) st.push(db.prepare('UPDATE players SET name=?, face=? WHERE id=?').bind(name, face, p.id));
  const tk = (await db.batch(st))[1].results[0]?.tk;
  if (!tk) throw new No('over', 409);
  return { id: p.id, tk };
}

async function finish(db, b, now) {
  const res = b.res;
  if (!isId(b.m) || !Array.isArray(res) || !res.length || res.length > MAXP) throw new No('bad');
  const mt = await db.prepare('SELECT host,game,n,made,(SELECT at FROM done WHERE m=matches.id) done FROM matches WHERE id=?').bind(b.m).first();
  if (!mt) throw new No('match', 404);
  if (mt.host !== await sha(b.key)) throw new No('host', 403);
  if (mt.done) return { ok: 1, again: 1 };
  const g = GAMES[mt.game], P = res.length;
  if (now - mt.made > DAY) throw new No('late', 409);
  if (now - mt.made < mt.n * g.sec * 1000) throw new No('fast', 409);
  if (!res.every(r => Array.isArray(r) && (r[0] === null || typeof r[0] === 'string') && Number.isSafeInteger(r[1]) && r[1] >= 0 && g.ok(r[1], mt.n, P))) throw new No('score');
  if (g.all && !g.all(res.reduce((a, r) => a + r[1], 0), mt.n)) throw new No('score');
  const own = new Map((await db.prepare('SELECT tk,pid FROM entries WHERE m=?').bind(b.m).all()).results.map(e => [e.tk, e.pid])), top = Math.max(...res.map(r => r[1])), rows = new Map();
  for (const [tk, s] of res) if (own.has(tk) && !rows.has(own.get(tk))) rows.set(own.get(tk), s);
  if (rows.size < 2) throw new No('few', 409);
  /* كلها تنكتب مع بعض أو ولا شي. سطر done يرفض التكرار، فالمباراة ما تنحسب مرتين حتى لو وصل الطلب مرتين بنفس اللحظة */
  /* عدد الأوامر ثابت مهما كان عدد اللاعبين: الخطة المجانية لها حد أوامر لكل طلب */
  const list = JSON.stringify([...rows].map(([pid, s]) => [pid, s, s > 0 && s === top ? 1 : 0])), J = "(SELECT value->>0 pid, value->>1 s, value->>2 w FROM json_each(?1)) j";
  const st = [db.prepare('INSERT INTO done(m,at) VALUES(?,?)').bind(b.m, now),
    db.prepare(`UPDATE entries SET score=j.s, win=j.w FROM ${J} WHERE entries.m=?2 AND entries.pid=j.pid`).bind(list, b.m),
    db.prepare(`UPDATE players SET score=score+j.s, games=games+1, wins=wins+j.w, best=MAX(best,j.s), at=?2 FROM ${J} WHERE players.id=j.pid`).bind(list, now),
    db.prepare(`INSERT INTO weeks(w,pid,score,games,wins,at) SELECT ?2,p.id,j.s,1,j.w,?3 FROM ${J} JOIN players p ON p.id=j.pid WHERE true ON CONFLICT(w,pid) DO UPDATE SET score=score+excluded.score, games=games+1, wins=wins+excluded.wins, at=excluded.at`).bind(list, week(now), now)];
  try { await db.batch(st); } catch (e) {
    if (await db.prepare('SELECT 1 x FROM done WHERE m=?').bind(b.m).first()) return { ok: 1, again: 1 };
    throw e;
  }
  return { ok: 1, saved: rows.size };
}

async function forget(db, b) {
  const p = await db.prepare('SELECT id FROM players WHERE key=?').bind(await sha(b.key)).first();
  if (p) await db.batch([db.prepare('DELETE FROM weeks WHERE pid=?').bind(p.id), db.prepare('DELETE FROM entries WHERE pid=?').bind(p.id), db.prepare('DELETE FROM players WHERE id=?').bind(p.id)]);
  return { ok: 1 };
}

const ROUTES = { '/board': board, '/match': match, '/join': join, '/finish': finish, '/forget': forget };
export default {
  async fetch(req, env) {
    const site = env.SITE ? env.SITE.split(',') : SITE, from = req.headers.get('origin') || '', good = site.includes(from);
    const head = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'origin', 'x-content-type-options': 'nosniff',
      ...(good ? { 'access-control-allow-origin': from, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } : {}) };
    const send = (o, code = 200) => new Response(JSON.stringify(o), { status: code, headers: head });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    const path = new URL(req.url).pathname, run = Object.hasOwn(ROUTES, path) && ROUTES[path];
    if (!run) return send({ no: 'path' }, 404);
    if (req.method !== 'POST') return send({ no: 'method' }, 405);
    if (!good) return send({ no: 'origin' }, 403);
    try {
      const t = await req.text();
      let b; try { b = t.length < 4000 && JSON.parse(t); } catch { }
      if (!b || typeof b !== 'object' || Array.isArray(b) || (path !== '/board' && !isKey(b.key))) throw new No('bad');
      return send(await run(env.DB, b, Date.now(), req));
    } catch (e) {
      if (e instanceof No) return send({ no: e.why }, e.code);
      console.error(path, e?.message || e);
      return send({ no: 'server' }, 500);
    }
  },
};
