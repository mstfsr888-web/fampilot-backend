// Pitirfam sunucusu. Eşitlenen kayıtlar şifrelidir, içeriği okunamaz. E-posta, şifre, ad ya da telefon numarası tutulmaz.
// Yapay zekâ istekleri okunur hâlde gelir, Claude'a iletilir ve hiçbir yere yazılmaz: bakınız yapay.js. Abonelik: odeme.js.
import http from 'node:http'; import { randomBytes, createHash, timingSafeEqual } from 'node:crypto'; import pg from 'pg'; import * as O from './odeme.js'; import * as Y from './yapay.js';
const { DATABASE_URL, PORT = 3000, AI_LIMIT = 200, AI_TRIAL_LIMIT = 30 } = process.env;
if (!DATABASE_URL) { console.error('DATABASE_URL ayarlı değil. Railway’de PostgreSQL ekleyip bu değişkeni bağlayın.'); process.exit(1); }
const db = new pg.Pool({ connectionString: DATABASE_URL, max: 10 }); db.on('error', e => console.error('[db]', e.message));
const LIM = { body: 1_500_000, blob: 12_000, batch: 200, page: 500, records: 4000, devices: 8, invites: 5 }, INVITE_MS = 48 * 36e5;
const sha = s => createHash('sha256').update(s).digest('hex'), rid = n => randomBytes(n).toString('base64url');
await db.query(`
  CREATE TABLE IF NOT EXISTS pf_family (id text PRIMARY KEY, seq bigint NOT NULL DEFAULT 0, created timestamptz NOT NULL DEFAULT now(), seen timestamptz NOT NULL DEFAULT now());
  CREATE TABLE IF NOT EXISTS pf_device (id text PRIMARY KEY, family text NOT NULL REFERENCES pf_family ON DELETE CASCADE, token text NOT NULL UNIQUE, created timestamptz NOT NULL DEFAULT now(), seen timestamptz NOT NULL DEFAULT now());
  CREATE TABLE IF NOT EXISTS pf_record (family text NOT NULL REFERENCES pf_family ON DELETE CASCADE, id text NOT NULL, seq bigint NOT NULL, upd bigint NOT NULL, blob text NOT NULL, PRIMARY KEY (family, id));
  CREATE INDEX IF NOT EXISTS pf_record_seq ON pf_record (family, seq);
  CREATE TABLE IF NOT EXISTS pf_invite (find text PRIMARY KEY, family text NOT NULL REFERENCES pf_family ON DELETE CASCADE, proof text NOT NULL, wrapped text NOT NULL, tries int NOT NULL DEFAULT 0, until timestamptz NOT NULL);
  ALTER TABLE pf_family ADD COLUMN IF NOT EXISTS hesap uuid NOT NULL DEFAULT gen_random_uuid();
  CREATE UNIQUE INDEX IF NOT EXISTS pf_family_hesap ON pf_family (hesap);
  CREATE TABLE IF NOT EXISTS pf_abone (asil text PRIMARY KEY, family text REFERENCES pf_family ON DELETE SET NULL, islem text NOT NULL, urun text NOT NULL, ortam text NOT NULL, alim timestamptz NOT NULL, bitis timestamptz NOT NULL, imza timestamptz NOT NULL, deneme boolean NOT NULL, iptal boolean NOT NULL);
  CREATE INDEX IF NOT EXISTS pf_abone_family ON pf_abone (family);
  CREATE TABLE IF NOT EXISTS pf_ai (asil text NOT NULL REFERENCES pf_abone ON DELETE CASCADE, donem text NOT NULL, n int NOT NULL DEFAULT 0, giris bigint NOT NULL DEFAULT 0, cikis bigint NOT NULL DEFAULT 0, PRIMARY KEY (asil, donem));`);
class Err extends Error { constructor(s, c) { super(c); this.s = s; this.c = c; } }
// Bellekte basit hız sınırı: aynı adresten gelen istekler
const hits = new Map(); const limit = (k, n, ms) => { const t = Date.now(), h = hits.get(k); if (!h || h.t < t) { hits.set(k, { n: 1, t: t + ms }); return; } if (++h.n > n) throw new Err(429, 'cok_hizli'); };
setInterval(() => { const t = Date.now(); for (const [k, h] of hits) if (h.t < t) hits.delete(k); db.query('DELETE FROM pf_invite WHERE until < now()').catch(() => {}); db.query("DELETE FROM pf_abone WHERE bitis < now() - interval '13 months'").catch(() => {}); }, 6e5).unref();
const ipOf = q => q.headers['x-real-ip'] || String(q.headers['x-forwarded-for'] || '').split(',').pop().trim() || q.socket.remoteAddress;
const str = (v, re) => { if (typeof v !== 'string' || !re.test(v)) throw new Err(400, 'gecersiz'); return v; };
const FIND = /^[2-9A-HJ-NP-Z]{4}$/, PROOF = /^[A-Za-z0-9+/=]{40,64}$/, BLOB = /^[A-Za-z0-9+/=]{16}\.[A-Za-z0-9+/=]+$/, ID = /^[a-z0-9_-]{4,40}$/i;
async function tx(fn) { const c = await db.connect(); try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); } }
async function auth(q) { const t = /^Bearer ([\w-]{40,})$/.exec(q.headers.authorization || '')?.[1]; if (!t) throw new Err(401, 'giris_yok'); const { rows: [d] } = await db.query('UPDATE pf_device SET seen = now() WHERE token = $1 RETURNING id, family', [sha(t)]); if (!d) throw new Err(401, 'giris_yok'); return d; }
const addDevice = async (c, family) => { const id = rid(9), token = rid(32); await c.query('INSERT INTO pf_device (id, family, token) VALUES ($1,$2,$3)', [id, family, sha(token)]); return { device: id, token }; };

/* ---------- abonelik ve yapay zekâ hakkı ---------- */
// Yenileme haberi gecikebilir: süresi dolan abonelik bir gün daha açık kalır.
const abone = async family => (await db.query("SELECT * FROM pf_abone WHERE family = $1 AND NOT iptal AND bitis > now() - interval '1 day' ORDER BY deneme, bitis DESC LIMIT 1", [family])).rows[0];
// Hak aileye değil aboneliğe yazılır; abonelik başka aileye taşınınca sayaç sıfırlanmaz.
const hak = a => a.deneme ? { donem: 'deneme', limit: +AI_TRIAL_LIMIT } : { donem: new Date().toISOString().slice(0, 7), limit: +AI_LIMIT };
const ayBasi = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString(); };
async function durum(family) {
  const { rows: [f] } = await db.query('SELECT hesap FROM pf_family WHERE id = $1', [family]), a = await abone(family); if (!a) return { ai: Y.hazir, on: false, account: f.hesap };
  const h = hak(a), { rows: [n] } = await db.query('SELECT n FROM pf_ai WHERE asil = $1 AND donem = $2', [a.asil, h.donem]);
  return { ai: Y.hazir, on: true, account: f.hesap, product: a.urun, trial: a.deneme, until: a.bitis, used: n?.n || 0, limit: h.limit, renews: a.deneme ? null : ayBasi() };
}
// Fişi yazar. Eski fiş yenisini ezmez: yeni satın alma ya da aynı işlemin daha geç imzalanmış hâli (iade gibi) geçerlidir.
const fisYaz = (t, family, tasi) => tx(async c => {
  await c.query(`INSERT INTO pf_abone AS a (asil, islem, urun, ortam, alim, bitis, imza, deneme, iptal) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (asil) DO UPDATE SET islem = $2, urun = $3, alim = $5, bitis = $6, imza = $7, deneme = $8, iptal = $9 WHERE a.alim < $5 OR (a.islem = $2 AND a.imza < $7)`, [t.asil, t.islem, t.urun, t.ortam, t.alim, t.bitis, t.imza, t.deneme, t.iptal]);
  const { rows: [a] } = await c.query('SELECT family FROM pf_abone WHERE asil = $1 FOR UPDATE', [t.asil]);
  if (!family && !a.family && t.hesap) family = (await c.query('SELECT id FROM pf_family WHERE hesap::text = lower($1)', [t.hesap])).rows[0]?.id;
  if (!family || a.family === family) return; if (a.family && !tasi) throw new Err(409, 'baska_aile');
  await c.query('UPDATE pf_abone SET family = $2 WHERE asil = $1', [t.asil, family]);
});
async function yapay(q, b, hazirla) {
  const d = await auth(q); limit('y' + d.id, 12, 6e4); if (!Y.hazir) throw new Err(503, 'ai_kapali');
  let istek; try { istek = hazirla(b); } catch (e) { if (e instanceof Y.Gecersiz) throw new Err(400, 'gecersiz'); throw e; }
  const a = await abone(d.family); if (!a) throw new Err(402, 'premium_yok'); const h = hak(a), k = [a.asil, h.donem];
  // Hak istekten önce düşülür. Sayaç yazılamazsa istek de gitmez: sınır hiçbir zaman delinmez.
  const { rows: [n] } = await db.query('INSERT INTO pf_ai AS x (asil, donem, n) SELECT $1, $2, 1 WHERE $3 > 0 ON CONFLICT (asil, donem) DO UPDATE SET n = x.n + 1 WHERE x.n < $3 RETURNING n', [...k, h.limit]); if (!n) throw new Err(429, 'ai_sinir');
  let r; try { r = await Y.sor(istek); } catch (e) { await db.query('UPDATE pf_ai SET n = n - 1 WHERE asil = $1 AND donem = $2 AND n > 0', k); console.error('[yapay]', e.status || '', e.name); throw new Err(502, 'ai_hata'); }
  await db.query('UPDATE pf_ai SET giris = giris + $3, cikis = cikis + $4 WHERE asil = $1 AND donem = $2', [...k, r.giris, r.cikis]);
  if (!r.sonuc) throw new Err(502, 'ai_hata'); return { ...r.sonuc, used: n.n, limit: h.limit };
}

const R = {
  'GET /health': async () => { await db.query('SELECT 1'); return { ok: true, service: 'pitirfam', v: 1 }; },
  'POST /v1/family': async (q) => { limit('f' + ipOf(q), 10, 36e5); return tx(async c => { const id = rid(12); await c.query('INSERT INTO pf_family (id) VALUES ($1)', [id]); return { family: id, ...(await addDevice(c, id)) }; }); },
  'POST /v1/invite': async (q, b) => { const d = await auth(q); limit('i' + d.family, 20, 36e5); str(b.find, FIND); str(b.proof, PROOF); str(b.wrapped, BLOB); if (b.wrapped.length > 400) throw new Err(400, 'gecersiz');
    const until = new Date(Date.now() + INVITE_MS); return tx(async c => { await c.query('DELETE FROM pf_invite WHERE until < now()'); await c.query('DELETE FROM pf_invite WHERE find IN (SELECT find FROM pf_invite WHERE family = $1 ORDER BY until DESC OFFSET $2)', [d.family, LIM.invites - 1]);
      const r = await c.query('INSERT INTO pf_invite (find, family, proof, wrapped, until) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING', [b.find, d.family, sha(b.proof), b.wrapped, until]); if (!r.rowCount) throw new Err(409, 'kod_dolu'); return { until: until.toISOString() }; }); },
  'POST /v1/join': async (q, b) => { limit('j' + ipOf(q), 12, 6e5); str(b.find, FIND); str(b.proof, PROOF);
    const { rows: [v] } = await db.query('UPDATE pf_invite SET tries = tries + 1 WHERE find = $1 AND until > now() RETURNING *', [b.find]); if (!v) throw new Err(404, 'kod_yok');
    if (v.tries > 5) { await db.query('DELETE FROM pf_invite WHERE find = $1', [b.find]); throw new Err(404, 'kod_yok'); }
    if (!timingSafeEqual(Buffer.from(sha(b.proof)), Buffer.from(v.proof))) throw new Err(404, 'kod_yok');
    return tx(async c => { await c.query('SELECT 1 FROM pf_family WHERE id = $1 FOR UPDATE', [v.family]); const gone = await c.query('DELETE FROM pf_invite WHERE find = $1', [b.find]); if (!gone.rowCount) throw new Err(404, 'kod_yok'); const { rows: [n] } = await c.query('SELECT count(*)::int n FROM pf_device WHERE family = $1', [v.family]); if (n.n >= LIM.devices) throw new Err(409, 'telefon_dolu'); return { family: v.family, wrapped: v.wrapped, ...(await addDevice(c, v.family)) }; }); },
  'POST /v1/sync': async (q, b) => { const d = await auth(q); limit('s' + d.id, 120, 6e4); const since = Number.isSafeInteger(b.since) && b.since >= 0 ? b.since : 0, ch = Array.isArray(b.changes) ? b.changes : []; if (ch.length > LIM.batch) throw new Err(413, 'cok_kayit');
    const now = Date.now(); for (const x of ch) { str(x?.id, ID); str(x.blob, BLOB); if (x.blob.length > LIM.blob) throw new Err(413, 'cok_uzun'); if (!Number.isSafeInteger(x.upd)) throw new Err(400, 'gecersiz'); }
    return tx(async c => { const { rows: [f] } = await c.query('SELECT seq FROM pf_family WHERE id = $1 FOR UPDATE', [d.family]); let seq = Number(f.seq); const own = new Set();
      for (const x of ch) { const upd = Math.min(x.upd, now + 12e4); const r = await c.query('INSERT INTO pf_record (family, id, seq, upd, blob) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (family, id) DO UPDATE SET seq = $3, upd = $4, blob = $5 WHERE pf_record.upd < $4 RETURNING 1', [d.family, x.id, seq + 1, upd, x.blob]); if (r.rowCount) { seq++; own.add(seq); } }
      if (ch.length) { const { rows: [n] } = await c.query('SELECT count(*)::int n FROM pf_record WHERE family = $1', [d.family]); if (n.n > LIM.records) throw new Err(413, 'yer_dolu'); }
      await c.query('UPDATE pf_family SET seq = $2, seen = now() WHERE id = $1', [d.family, seq]);
      const { rows } = await c.query('SELECT id, seq, upd, blob FROM pf_record WHERE family = $1 AND seq > $2 ORDER BY seq LIMIT $3', [d.family, since, LIM.page]); const more = rows.length === LIM.page, to = more ? Number(rows[rows.length - 1].seq) : seq;
      const { rows: [n] } = await c.query('SELECT count(*)::int n FROM pf_device WHERE family = $1', [d.family]);
      return { seq: to, more, now, devices: n.n, changes: rows.filter(r => !own.has(Number(r.seq))).map(r => ({ id: r.id, upd: Number(r.upd), blob: r.blob })) }; }); },
  'GET /v1/devices': async q => { const d = await auth(q); const { rows } = await db.query('SELECT id, created, seen FROM pf_device WHERE family = $1 ORDER BY created', [d.family]); return { me: d.id, devices: rows }; },
  'DELETE /v1/device': async (q, b, id) => { const d = await auth(q); const r = await db.query('DELETE FROM pf_device WHERE id = $1 AND family = $2', [id || d.id, d.family]); if (!r.rowCount) throw new Err(404, 'yok'); const { rows: [n] } = await db.query('SELECT count(*)::int n FROM pf_device WHERE family = $1', [d.family]); if (!n.n) await db.query('DELETE FROM pf_family WHERE id = $1', [d.family]); return { ok: true }; },
  // Bağlı olmayan telefon da satın almadan önce yapay zekânın açık olup olmadığını görür
  'GET /v1/premium': async q => q.headers.authorization ? durum((await auth(q)).family) : { ai: Y.hazir, on: false },
  'POST /v1/premium': async (q, b) => { const d = await auth(q); limit('p' + d.family, 30, 36e5); const t = await O.fis(b.jws); if (!t) throw new Err(400, 'fis_gecersiz'); await fisYaz(t, d.family, b.move === true); return durum(d.family); },
  'POST /v1/apple': async (q, b) => { const t = await O.bildirim(b); if (t) await fisYaz(t).catch(e => { if (!(e instanceof Err)) throw e; }); return { ok: true }; },
  'POST /v1/ai/read': (q, b) => yapay(q, b, Y.okuma),
  'POST /v1/ai/chat': (q, b) => yapay(q, b, Y.sohbet),
  'DELETE /v1/family': async q => { const d = await auth(q); await db.query('DELETE FROM pf_family WHERE id = $1', [d.family]); return { ok: true }; },
};
const body = q => new Promise((ok, no) => { let n = 0; const a = []; q.on('data', c => { n += c.length; if (n > LIM.body) { no(new Err(413, 'cok_buyuk')); q.destroy(); } else a.push(c); }); q.on('end', () => { if (!n) return ok({}); try { const j = JSON.parse(Buffer.concat(a)); ok(j && typeof j === 'object' ? j : {}); } catch { no(new Err(400, 'gecersiz')); } }); q.on('error', no); });
const srv = http.createServer(async (q, s) => {
  s.setHeader('Access-Control-Allow-Origin', '*'); s.setHeader('Access-Control-Allow-Headers', 'authorization, content-type'); s.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE'); s.setHeader('Access-Control-Max-Age', '86400'); s.setHeader('Cache-Control', 'no-store'); s.setHeader('X-Content-Type-Options', 'nosniff');
  const send = (c, o) => { if (s.headersSent) return; s.writeHead(c, { 'Content-Type': 'application/json; charset=utf-8' }); s.end(JSON.stringify(o)); };
  try { if (q.method === 'OPTIONS') { s.writeHead(204); return s.end(); } limit('a' + ipOf(q), 600, 6e4);
    const p = q.url.split('?')[0].replace(/\/$/, ''), m = /^(\/v1\/device)\/([\w-]{6,30})$/.exec(p), fn = R[`${q.method} ${m ? m[1] : p}`]; if (!fn) throw new Err(404, 'yok');
    send(200, await fn(q, q.method === 'POST' ? await body(q) : {}, m?.[2]));
  } catch (e) { if (e instanceof Err) return send(e.s, { error: e.c }); console.error('[hata]', e.message); send(500, { error: 'sunucu' }); }
});
srv.listen(PORT, () => console.log(`Pitirfam sunucusu ${PORT} kapısında hazır`));
for (const g of ['SIGTERM', 'SIGINT']) process.on(g, () => { srv.close(() => db.end().then(() => process.exit(0))); setTimeout(() => process.exit(0), 5000).unref(); });
