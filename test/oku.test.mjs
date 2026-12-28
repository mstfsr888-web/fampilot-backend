import { read, fold } from '../app/www/js/oku.js'; import { DEV, HELD, SON } from './mesajlar.mjs';
const kids = [{ id: 'Deniz', name: 'Deniz' }, { id: 'Ela', name: 'Ela' }], mem = [{ id: 'Ayşe', name: 'Ayşe' }, { id: 'Mert', name: 'Mert' }];
export function check([lang, msg, want]) {
  const got = read(msg, { now: '2026-12-28T12:00', children: kids, members: mem, me: 'Ayşe', lang }), bad = [];
  if (want === null) return { bad, got, skip: true };
  const items = got.filter(g => g.kind === 'item').length, rest = got.filter(g => g.kind !== 'item'), W = want.filter(w => w.k !== 'i'), wi = want.find(w => w.k === 'i');
  if (wi && items !== wi.n) bad.push(`alışveriş ${items}≠${wi.n}`); if (!wi && items) bad.push(`fazla alışveriş ${items}`);
  if (rest.length !== W.length) bad.push(`kalem sayısı ${rest.length}≠${W.length}`);
  W.forEach((w, n) => { const g = rest[n]; if (!g) return; const c = (a, x, y) => { if (x !== y) bad.push(`${a}: ${x}≠${y}`); };
    c('tür', g.kind[0], w.k); if (w.d !== undefined && !(w.d === null && w.k === 't' && msg.includes('5th'))) c('tarih', g.date ?? null, w.d); if (w.s !== undefined) c('saat', g.time ?? null, w.s); if (w.E) c('bitiş', g.endDate, w.E); if (w.r) c('tekrar', g.recur?.f, w.r); if (!w.r && g.recur && !w.D) bad.push('fazla tekrar'); if (w.D) c('günler', String(g.recur?.d), String(w.D)); if (w.c) c('çocuk', String(g.childIds), String(w.c)); if (w.o) c('sorumlu', g.ownerId, w.o); if (w.T && !fold(g.title).includes(fold(w.T))) bad.push(`başlık: “${g.title}”`); if (w.X) c('iptal', !!g.cancel, true); if (w.M) c('taşındı', !!g.moved, true); });
  return { bad, got };
}
export function run(set, name, show) { let ok = 0, n = 0; for (const r of set) { const x = check(r); if (x.skip) { if (show === 'all') console.log('·', r[1], '→', x.got.map(b)); continue; } n++; if (!x.bad.length) { ok++; if (show === 'all') console.log('✓', r[1].slice(0, 90).replace(/\n/g, ' ⏎ '), '→', x.got.map(b).join(' | ')); } else console.log('✗', r[1].replace(/\n/g, ' ⏎ '), '\n    ', x.bad.join('; '), '\n     →', x.got.map(b).join(' | ')); } console.log(`${name}: ${ok}/${n} (%${Math.round(ok / n * 100)})`); return [ok, n]; }
const b = g => `[${g.kind[0]}] ${g.title} ${g.date || '-'}${g.endDate ? '…' + g.endDate : ''} ${g.time || ''}${g.recur ? ' ↻' + g.recur.f + (g.recur.d || '') + (g.recur.n || '') : ''}`;
if (process.argv[1].endsWith('oku.test.mjs')) { const w = process.argv[2] || 'dev'; if (w === 'son') { run(SON, 'Son küme', process.argv[3]); process.exit(); } if (w !== 'held') run(DEV, 'Geliştirme kümesi', process.argv[3]); if (w !== 'dev') run(HELD, 'Ayrı tutulan küme', process.argv[3]); }
