-- لوحة الصدارة: جداول Cloudflare D1. تنكتب مرة وحدة في Console قاعدة البيانات.
-- كل لاعب. key بصمة المفتاح (SHA-256)، والمفتاح نفسه ما ينحفظ هنا أبداً. hidden=1 يشيل اللاعب من اللوحة
CREATE TABLE IF NOT EXISTS players(
  id TEXT PRIMARY KEY, key TEXT NOT NULL UNIQUE, name TEXT NOT NULL, face INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0 CHECK(score>=0), games INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0 CHECK(wins<=games),
  best INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL DEFAULT 0, made INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS players_top ON players(score DESC, at);
-- كل مباراة بدأت. host بصمة مفتاح الجهاز اللي فتحها، وهو الوحيد اللي يقدر ينهيها
CREATE TABLE IF NOT EXISTS matches(id TEXT PRIMARY KEY, host TEXT NOT NULL, game TEXT NOT NULL, n INTEGER NOT NULL, made INTEGER NOT NULL);
-- مين دخل كل مباراة بمفتاحه. tk تذكرته فيها، و score فاضي لين تخلص المباراة
CREATE TABLE IF NOT EXISTS entries(m TEXT NOT NULL, pid TEXT NOT NULL, tk TEXT NOT NULL UNIQUE, made INTEGER NOT NULL, score INTEGER, win INTEGER, PRIMARY KEY(m,pid)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS entries_pid ON entries(pid, made);
-- المباريات المحسوبة: سطر واحد لكل مباراة، فما تنحسب مرتين
CREATE TABLE IF NOT EXISTS done(m TEXT PRIMARY KEY, at INTEGER NOT NULL) WITHOUT ROWID;
-- مجموع كل لاعب في كل أسبوع
CREATE TABLE IF NOT EXISTS weeks(w INTEGER NOT NULL, pid TEXT NOT NULL, score INTEGER NOT NULL DEFAULT 0 CHECK(score>=0), games INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY(w,pid)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS weeks_top ON weeks(w, score DESC, at);
-- عداد الطلبات لكل ساعة، ضد الإغراق. ينمسح بعد ساعته
CREATE TABLE IF NOT EXISTS hits(k TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID;
