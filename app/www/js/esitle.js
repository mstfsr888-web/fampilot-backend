// Aile bağlantısı ve eşitleme
import { kv } from './native.js'; import { API } from './config.js'; import * as D from './depo.js'; import { seal, open, newKey, newCode, codeKeys } from './sifre.js';
let C = null, busy = false, again = false, timer = null; const base = () => globalThis.PF_API || API; export let state = { on: false, devices: 0, err: null, at: 0 }; const subs = new Set(); export const onState = f => subs.add(f); const up = o => { Object.assign(state, o); for (const f of subs) f(); };
const CODE = { kod_yok: 'e_code', telefon_dolu: 'e_full', giris_yok: 'e_out', ai_sinir: 'e_quota', premium_yok: 'e_prem', ai_kapali: 'e_ai', ai_hata: 'e_ai', fis_gecersiz: 'e_buy', baska_aile: 'e_other' };
export async function call(m, p, b, auth = true, ms = 15000) { let r; const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms); try { r = await fetch(base() + p, { method: m, signal: ac.signal, headers: { ...(b ? { 'content-type': 'application/json' } : {}), ...(auth && C ? { authorization: 'Bearer ' + C.token } : {}) }, body: b ? JSON.stringify(b) : undefined }); } catch { throw Object.assign(new Error('net'), { code: 'e_net' }); } finally { clearTimeout(t); }
  let j = null; try { j = await r.json(); } catch { /* sunucu JSON dönmedi */ } if (r.ok && j) return j; const c = j?.error; throw Object.assign(new Error(c || r.status), { status: r.status, code: CODE[c] || (r.status === 429 ? 'e_fast' : 'e_net') }); }
const save = () => kv.set('pf.con', JSON.stringify(C));
export async function init() { try { C = JSON.parse(await kv.get('pf.con') || 'null'); } catch { C = null; } if (C && !C.solo) { up({ on: true, devices: C.devices || 1 }); sync(); } }
// Premium için sunucuda boş bir aile hesabı açar. Planlar eş davet edilene kadar telefonda kalır: solo hesap eşitlenmez.
export const linked = () => !!C;
export async function ensure() { if (C) return; const r = await call('POST', '/v1/family', {}, false); C = { family: r.family, token: r.token, device: r.device, key: newKey(), seq: 0, solo: true }; await save(); }
export async function lost() { C = null; await kv.del('pf.con'); up({ on: false, devices: 0 }); }
export async function invite() {
  await ensure(); if (C.solo) { delete C.solo; await save(); D.markAll(); up({ on: true, devices: 1, err: null }); }
  for (let i = 0; ; i++) { const code = newCode(), k = await codeKeys(code); try { const r = await call('POST', '/v1/invite', { find: k.find, proof: k.proof, wrapped: await seal(k.wrap, C.key, 'davet') }); sync(); return { code, until: r.until }; } catch (e) { if (e.status !== 409 || i > 4) throw e; } }
}
export async function join(code) { const k = await codeKeys(code), r = await call('POST', '/v1/join', { find: k.find, proof: k.proof }, false); if (C?.solo) await call('DELETE', '/v1/family').catch(() => {}); C = { family: r.family, token: r.token, device: r.device, key: await open(k.wrap, r.wrapped, 'davet'), seq: 0 }; await save(); up({ on: true, err: null }); await sync(true); }
export function soon(ms = 1200) { if (!C || C.solo) return; clearTimeout(timer); timer = setTimeout(sync, ms); }
export async function sync(strict) {
  if (!C || C.solo) return; if (busy) { again = true; return; } busy = true;
  try { for (let more = true, guard = 0; more && guard < 40; guard++) {
    const out = D.pending().slice(0, 100), ch = []; for (const r of out) ch.push({ id: r.id, upd: r.upd, blob: await seal(C.key, r, r.id) });
    const t0 = Date.now(), r = await call('POST', '/v1/sync', { since: C.seq, changes: ch }); D.setSkew(r.now - (t0 + Date.now()) / 2); D.sent(out.map(x => [x.id, x.upd]));
    const got = []; for (const x of r.changes) try { got.push({ ...(await open(C.key, x.blob, x.id)), upd: x.upd }); } catch { console.warn('çözülemeyen kayıt', x.id); }
    D.merge(got); C.seq = r.seq; C.devices = r.devices; await save(); more = r.more || D.pending().length > 0; up({ devices: r.devices, err: null, at: Date.now() });
  } } catch (e) { if (e.code === 'e_out') { C = null; await kv.del('pf.con'); up({ on: false, devices: 0, err: 'e_out' }); } else up({ err: e.code || 'e_net' }); if (strict) throw e; if (!e.code) console.error(e); }
  finally { busy = false; if (again) { again = false; soon(300); } }
}
export const devices = () => call('GET', '/v1/devices'); export const drop = id => call('DELETE', '/v1/device/' + id);
export async function leave() { try { await call('DELETE', '/v1/device'); } catch (e) { if (e.code === 'e_net') throw e; } C = null; await kv.del('pf.con'); up({ on: false, devices: 0, err: null }); }
export async function destroy() { if (C) { try { await call('DELETE', '/v1/family'); } catch (e) { if (e.code !== 'e_out') throw e; } } C = null; await kv.del('pf.con'); up({ on: false, devices: 0, err: null }); }
