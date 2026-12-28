// Premium aboneliği. Ödemeyi Apple alır; hakkı sunucu, Apple'ın imzalı fişine bakarak açar ve ailenin bütün telefonları kullanır.
import { kv, Store } from './native.js'; import * as S from './esitle.js';
export const IDS = { yil: 'pitirfam_premium_yillik', ay: 'pitirfam_premium_aylik' };
const BOS = { ai: false, on: false, trial: false, until: null, used: 0, limit: 0, renews: null, account: null, product: null };
export const state = { ...BOS, busy: false, prices: null }; const subs = new Set(); export const onState = f => subs.add(f);
const up = o => { Object.assign(state, o); for (const f of subs) f(); };
const al = r => { const o = {}; for (const k in BOS) o[k] = r[k] ?? BOS[k]; up(o); kv.set('pf.pre', JSON.stringify(o)); };
export const canBuy = !!Store;
export const spent = r => { if (r?.limit) up({ used: r.used, limit: r.limit }); }; // yapay zekâ cevabındaki güncel sayaç

export async function refresh() { try { al(await S.call('GET', '/v1/premium')); return true; } catch (e) { if (e.code === 'e_out') { await S.lost(); al({ ai: state.ai }); } return false; } }
const send = async (jws, move) => al(await S.call('POST', '/v1/premium', { jws, move }));
// Telefondaki geçerli aboneliği sunucuya bildirir. move: abonelik başka bir ailedeyse buraya taşınır (yalnızca kullanıcı isteyince).
export async function claim(move = false) {
  if (!Store) return false; const { purchases = [] } = await Store.getPurchases({ productType: 'subs', onlyCurrentEntitlements: true });
  const p = purchases.filter(x => Object.values(IDS).includes(x.productIdentifier) && x.jwsRepresentation && !x.revocationDate).sort((a, b) => String(b.expirationDate).localeCompare(String(a.expirationDate)))[0]; if (!p) return false;
  if (!S.linked()) { if (!move) return false; await S.ensure(); } if (!move && state.on && new Date(state.until) >= new Date(p.expirationDate)) return true;
  await send(p.jwsRepresentation, move); return state.on;
}
const quiet = () => claim().catch(e => { if (!e.code) console.warn('abonelik', e.message); });
export async function start() { try { Object.assign(state, JSON.parse(await kv.get('pf.pre') || '{}')); } catch { /* ilk açılış */ } up({}); Store?.addListener?.('transactionUpdated', quiet); await check(); }
export async function check() { await refresh(); await quiet(); }
export async function reset() { al({ ai: state.ai }); }

export async function prices() {
  if (!Store || state.prices) return; up({ noStore: false }); try { const { products = [] } = await Store.getProducts({ productIdentifiers: Object.values(IDS), productType: 'subs' }); const o = {};
    for (const k in IDS) { const p = products.find(x => x.identifier === IDS[k]); if (p) o[k] = { text: p.priceString, n: +p.price, trial: p.introEligibility === 2 }; } up(o.ay || o.yil ? { prices: o } : { noStore: true }); } catch { up({ noStore: true }); /* mağazaya ulaşılamadı: düğme kapalı kalır */ }
}
const once = async f => { if (state.busy) return 'busy'; up({ busy: true }); try { return await f(); } finally { up({ busy: false }); } };
// ok: açıldı, cancel: vazgeçti, wait: ödeme onay bekliyor, late: ödendi ama sunucuya bildirilemedi (açılışta yeniden denenir), off: satış kapalı, error
export const buy = k => once(async () => {
  let paid = false; try {
    if (!await refresh()) return 'net'; if (state.on) return 'ok'; if (!state.ai) return 'off'; if (!state.account) { await S.ensure(); if (!await refresh() || !state.account) return 'net'; }
    const r = await Store.purchaseProduct({ productIdentifier: IDS[k], productType: 'subs', quantity: 1, appAccountToken: state.account }); paid = true; await send(r.jwsRepresentation, true); return state.on ? 'ok' : 'late';
  } catch (e) { const m = String(e?.message || ''); return paid ? 'late' : /cancel/i.test(m) ? 'cancel' : /pending/i.test(m) ? 'wait' : e.code ? 'net' : 'error'; }
});
export const restore = () => once(async () => { try { await Store.restorePurchases(); } catch (e) { if (/cancel/i.test(String(e?.message))) return 'cancel'; /* eşitlenemese de telefondaki kayda bakılır */ } try { return await claim(true) ? 'ok' : 'none'; } catch (e) { return e.code ? 'net' : 'error'; } });
export const manage = () => Store.manageSubscriptions();
