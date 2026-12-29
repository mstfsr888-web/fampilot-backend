// Veri deposu: her şey önce telefona yazılır, sonra (bağlıysa) eşitlenir.
import { kv } from './native.js';
const M = new Map(), subs = new Set(); let me = null, dirty = new Set(), skew = 0, saveT = null, last = null;
export const set = { lang: null, look: 'auto', notif: null, eve: true, all: false, eveAt: '20:00', ai: null, ses: null }; // ai: yapay zekâ izni, ses: konuşmanın Apple'a gitmesine izin (null sorulmadı)
export const uid = p => p + '_' + [...crypto.getRandomValues(new Uint8Array(8))].map(b => (b % 36).toString(36)).join('') + Date.now().toString(36).slice(-4);
const KIND = { event: 'events', task: 'tasks', item: 'items', meal: 'meals', dish: 'dishes', member: 'members', child: 'children' }; // meal: bir günün yemeği, dish: bir yemeğin hatırlanan malzemeleri
let cache = null;
export function db() { if (cache) return cache; const d = { events: [], tasks: [], items: [], meals: [], dishes: [], members: [], children: [], meta: {} }; for (const r of M.values()) if (!r.del) { if (r.k === 'meta') d.meta = r; else d[KIND[r.k]]?.push(r); } d.members.sort((a, b) => (a.ord ?? 9) - (b.ord ?? 9) || a.at - b.at); d.children.sort((a, b) => a.at - b.at); d.me = me; return cache = d; }
export const get = id => { const r = M.get(id); return r && !r.del ? r : null; };
export const getMe = () => me; export const setMe = id => { me = id; cache = null; persist(); };
export const on = f => subs.add(f); const emit = w => { cache = null; for (const f of subs) f(w); };
const now = () => Date.now() + skew;
export function put(...rs) { const old = rs.map(r => [r.id, M.get(r.id)]); last = old; for (const r of rs) { const p = M.get(r.id); for (const k in r) if (r[k] === undefined || r[k] === null && k !== 'owner') delete r[k]; M.set(r.id, { at: p?.at || now(), ...r, upd: Math.max(now(), (p?.upd || 0) + 1) }); dirty.add(r.id); } persist(); emit('local'); return rs; }
export function del(...ids) { put(...ids.map(id => M.get(id)).filter(Boolean).map(r => ({ id: r.id, k: r.k, at: r.at, del: true }))); }
export function undo() { if (!last) return; const o = last; last = null; for (const [id, r] of o) { const c = M.get(id); M.set(id, r ? { ...r, upd: Math.max(now(), c.upd + 1) } : { id, k: c.k, at: c.at, del: true, upd: Math.max(now(), c.upd + 1) }); dirty.add(id); } persist(); emit('local'); }
export function persist() { clearTimeout(saveT); saveT = setTimeout(flush, 150); }
export async function flush() { clearTimeout(saveT); const old = Date.now() - 60 * 864e5; for (const [id, r] of M) if (r.del && r.upd < old && !dirty.has(id)) M.delete(id); await kv.set('pf.db', JSON.stringify({ v: 1, me, set, skew, dirty: [...dirty], recs: [...M.values()] })); }
export async function load() { try { const j = JSON.parse(await kv.get('pf.db') || 'null'); if (j) { me = j.me; Object.assign(set, j.set); skew = j.skew || 0; dirty = new Set(j.dirty); for (const r of j.recs) M.set(r.id, r); } } catch (e) { console.error('kayıt okunamadı', e); } cache = null; }
export async function wipe() { M.clear(); dirty.clear(); me = null; last = null; cache = null; clearTimeout(saveT); await kv.del('pf.db'); }
// Eşitleme için
export const pending = () => [...dirty].map(id => M.get(id)).filter(Boolean);
export const sent = (rs) => { for (const [id, upd] of rs) if (M.get(id)?.upd === upd) dirty.delete(id); persist(); };
export const setSkew = s => { skew = Math.abs(s) > 9e4 ? Math.round(s) : 0; };
export function merge(rs) { let n = 0; for (const r of rs) { const c = M.get(r.id); if (c && c.upd >= r.upd) continue; M.set(r.id, r); dirty.delete(r.id); n++; } if (n) { persist(); emit('remote'); } return n; }
export const markAll = () => { for (const id of M.keys()) dirty.add(id); persist(); };
