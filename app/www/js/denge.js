// Yük dengesi: bu hafta kimin üstünde ne var, sıradaki iş kime yakışır?
import { addDays, occursOn } from './tarih.js';
// Önümüzdeki 7 günün yükü. Biten iş sayılmaz; her etkinlik günü bir sayılır.
export function loads(db, from) {
  const out = Object.fromEntries(db.members.map(m => [m.id, 0])); let open = 0; const to = addDays(from, 6);
  for (const e of db.events) for (let i = 0; i < 7; i++) if (occursOn(e, addDays(from, i))) { if (e.owner in out) out[e.owner]++; else if (!e.free) open++; if (!e.recur && e.end) break; }
  for (const t of db.tasks) if (!t.done && (!t.due || t.due <= to)) { if (t.owner in out) out[t.owner]++; else open++; }
  return { by: out, open };
}
// Öneri: 1) aynı türden işi son zamanda hep kim yaptıysa  2) değilse bu hafta yükü az olan  3) eşitse son atanmayan
export function suggest(db, item, from) {
  const ps = db.members.filter(m => m.role !== 'helper'); if (!ps.length) return null; if (ps.length === 1) return { id: ps[0].id, why: 'only' };
  const hist = [...db.events, ...db.tasks].filter(x => x.owner && ps.some(p => p.id === x.owner) && x.type === item.type && item.type !== 'other' && (!item.child?.length || !x.child?.length || x.child.some(c => item.child.includes(c)))).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 4);
  const L = loads(db, from).by, min = Math.min(...ps.map(p => L[p.id])), light = ps.filter(p => L[p.id] === min);
  for (const p of ps) { const n = hist.filter(h => h.owner === p.id).length; if (n >= 2 && n > hist.length / 2 && L[p.id] - min <= 3) return { id: p.id, why: 'usual' }; }
  if (light.length < ps.length) return { id: light[0].id, why: 'light' };
  const last = [...db.events, ...db.tasks].filter(x => x.owner).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
  return { id: (light.find(p => p.id !== last?.owner) || light[0]).id, why: 'turn' };
}
// Dengelemek için devredilebilecek en fazla iki kalem
export function rebalance(db, from) {
  const ps = db.members.filter(m => m.role !== 'helper'); if (ps.length < 2) return [];
  const L = { ...loads(db, from).by }, out = [], to = addDays(from, 6), used = new Set();
  for (let k = 0; k < 2; k++) {
    const s = [...ps].sort((a, b) => L[b.id] - L[a.id]), hi = s[0], lo = s[s.length - 1], gap = L[hi.id] - L[lo.id]; if (gap < 2) break;
    const c = [...db.tasks.filter(t => !t.done && t.owner === hi.id && (!t.due || t.due <= to)).map(t => ({ x: t, n: 1, w: 0, d: t.due || to })), ...db.events.filter(e => e.owner === hi.id && !e.recur).filter(e => e.start.slice(0, 10) >= from && e.start.slice(0, 10) <= to).map(e => ({ x: e, n: 1, w: 1, d: e.start.slice(0, 10) }))].filter(c => !used.has(c.x.id)).sort((a, b) => a.w - b.w || b.d.localeCompare(a.d))[0];
    if (!c) break; used.add(c.x.id); out.push({ item: c.x, to: lo.id, from: hi.id }); L[hi.id]--; L[lo.id]++;
  }
  return out;
}
