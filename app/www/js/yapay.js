// Premium yapay zekâ: mesaj ve fotoğraf okuma, sohbet. İstek yalnızca izin verilince ve kullanıcı isteyince gider.
// Çocuk adları telefondan çıkmadan “Çocuk1” gibi takma adla değişir, cevap gelince geri konur.
import { call } from './esitle.js'; import { fold, CONCEPTS } from './oku.js'; import { today, nowStr, ymd, hm, toDate, addDays, dow, occursOn, nextOccurrence, nextDue } from './tarih.js'; import { loads } from './denge.js'; import { uid } from './depo.js'; import { urun } from './yemek.js';

/* ---------- çocuk adlarını gizleme ---------- */
const TAKMA = { tr: 'Çocuk', es: 'Peque', en: 'Child' }, EK = "(?:n?[iu]n|y?[iuea]|[dt][ea]n?|y?l[ea])";
// Türkçe eki ada uydurur: Çocuk1'in -> Ayla'nın, Umut'un
export function ekle(ad, ek) {
  const e = fold(ek), son = [...ad.toLocaleLowerCase('tr')].filter(c => 'aeıioöuüâîû'.includes(c)).pop() || 'e', c = ad.toLocaleLowerCase('tr').at(-1), unlu = 'aeıioöuüâîû'.includes(c), kalin = 'aıouâû'.includes(son), dar = 'ouû'.includes(son) ? 'u' : 'öü'.includes(son) ? 'ü' : kalin ? 'ı' : 'i', ge = kalin ? 'a' : 'e', t = 'fstkçşhp'.includes(c) ? 't' : 'd';
  const y = /^n?[iu]n$/.test(e) ? (unlu ? 'n' : '') + dar + 'n' : /^y?[iu]$/.test(e) ? (unlu ? 'y' : '') + dar : /^y?[ea]$/.test(e) ? (unlu ? 'y' : '') + ge : /^[dt][ea]n$/.test(e) ? t + ge + 'n' : /^[dt][ea]$/.test(e) ? t + ge : /^y?l[ea]$/.test(e) ? (unlu ? 'y' : '') + 'l' + ge : null; return ad + '’' + (y ?? ek);
}
export function gizli(children, lang) {
  const ad = TAKMA[lang] || TAKMA.en, L = children.map((c, i) => ({ c, tk: ad + (i + 1), re: new RegExp(`(?<![a-z])${fold(c.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=${EK}?(?![a-z]))`, 'g') })), sira = [...L].sort((a, b) => b.c.name.length - a.c.name.length);
  return {
    adlar: L.map(x => x.tk), id: s => L.find(x => fold(x.tk) === fold(s) || fold(x.c.name) === fold(s))?.c.id,
    kod: s => { let o = String(s ?? ''); for (const x of sira) { const f = fold(o); let out = '', a = 0; for (const m of f.matchAll(x.re)) { out += o.slice(a, m.index) + x.tk; a = m.index + m[0].length; } o = out + o.slice(a); } return o; },
    coz: s => String(s ?? '').replace(new RegExp(`(?:Çocuk|Cocuk|Peque|Child)(\\d{1,2})(?!\\d)(?:(['’])?(\\p{L}+))?`, 'giu'), (m, n, k, ek = '') => { const c = children[n - 1]; return !c ? m : !ek ? c.name : new RegExp(`^${EK}$`).test(fold(ek)) && ad === TAKMA.tr ? ekle(c.name, ek) : c.name + (k || '') + ek; }),
  };
}

/* ---------- cevabı denetleme: model yanlış biçimde bir şey yazarsa atılır ---------- */
const gun = s => typeof s === 'string' && /^20\d\d-\d\d-\d\d$/.test(s) && ymd(toDate(s)) === s ? s : null, saat = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : null;
const HG = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
function tekrar(r, date) { if (!r || !({ day: 1, week: 1, month: 1, year: 1 })[r.every]) return undefined; const o = { f: r.every[0] }; if (r.interval > 1 && r.interval < 53) o.n = Math.round(r.interval); if (gun(r.until)) o.u = r.until; if (o.f === 'w') { const d = [...new Set((r.days || []).map(x => HG[x]).filter(x => x != null))].sort(); o.d = d.length ? d : [dow(date)]; } return o; }
const buyuk = s => s && s[0].toLocaleUpperCase('tr' === dil ? 'tr' : 'en') + s.slice(1); let dil = 'tr';
const kisi = (s, d) => s ? d.members.find(m => fold(m.name) === fold(s))?.id ?? null : null;
// Malzemeler: ingredients alınacaklar, pantry evde bulunanlar (işaretsiz gelir)
function malzemeler(x, G) { const out = []; for (const [l, ev] of [[x.ingredients, false], [x.pantry, true]]) for (const s of Array.isArray(l) ? l : []) { const m = typeof s === 'string' ? buyuk(G.coz(s).replace(/\s+/g, ' ').trim().slice(0, 40)) : ''; if (m && !out.some(o => urun(o.t) === urun(m))) out.push({ t: m, on: !ev, ...(ev ? { ev } : {}) }); } return out.slice(0, 15); }
// Claude'un kalemi -> yakalama ekranındaki taslak biçimi (oku.js ile aynı)
export function taslak(items, d, lang, G = gizli(d.children, lang)) {
  dil = lang; const T = today(), out = [];
  for (const x of items || []) {
    const title = buyuk(G.coz(x.title).replace(/\s+/g, ' ').trim().slice(0, 120)); if (!title) continue; if (x.kind === 'item') { out.push({ kind: 'item', title, sure: .9 }); continue; }
    if (x.kind === 'meal') { const date = gun(x.date) || T; if (date >= T && x.change !== 'cancel') out.push({ kind: 'meal', title, date, ing: malzemeler(x, G), sure: x.sure === false ? .4 : .9, ...(x.sure === false ? { vague: true } : {}) }); continue; }
    const ev = x.kind !== 'task', cancel = x.change === 'cancel', moved = x.change === 'move'; let date = gun(x.date); const time = ev ? saat(x.time) : null, con = CONCEPTS.find(c => c.re.test(fold(title)));
    let recur = !cancel && !moved ? tekrar(x.repeat, date || T) : undefined; if (recur) date = nextOccurrence({ start: (date || T) + 'T00:00', recur }, date && date > T ? date : T, 370) || date;
    const endDate = ev && date && gun(x.end_date) > date && !recur ? x.end_date : undefined; if (ev && date && (endDate || date) < T && !recur) continue; // geçmiş
    const o = { kind: ev ? 'event' : 'task', title, date, time, allDay: !time, childIds: [...new Set((x.children || []).map(G.id).filter(Boolean))], ownerId: kisi(x.owner, d), type: x.type && x.type !== 'other' ? x.type : con?.type || 'other', icon: con?.icon || null, concept: con?.id || null, sure: x.sure === false ? .4 : .9 };
    if (x.sure === false && date) o.vague = true; if (endDate) o.endDate = endDate; if (time && saat(x.end_time) > time) o.endTime = x.end_time; if (recur) o.recur = recur; if (cancel) o.cancel = true; if (moved && date) o.moved = true; else if (moved) o.cancel = true;
    for (const k of ['place', 'note']) { const v = G.coz(x[k]).trim().slice(0, k === 'note' ? 600 : 120); if (v && ev) o[k] = v; } out.push(o);
  }
  return out.slice(0, 20);
}

/* ---------- sohbete giden takvim özeti ---------- */
const GA = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], gunAd = s => `${s} ${GA[dow(s)]}`, BR = { d: 'day', w: 'week', m: 'month', y: 'year' };
const her = r => `every ${r.n > 1 ? r.n + ' ' + BR[r.f] + 's' : BR[r.f]}${r.f === 'w' && r.d?.length ? ' ' + r.d.map(x => GA[x]).join(',') : ''}${r.u ? ' until ' + r.u : ''}`;
export function ozet(d, G) {
  const T = today(), ids = new Map(), son = addDays(T, 200), once = addDays(T, -30), ad = i => d.members.find(m => m.id === i)?.name || 'nobody', kids = e => (e.child || []).map(i => G.adlar[d.children.findIndex(c => c.id === i)]).filter(Boolean).join(', '), no = (p, r) => { const k = p + (ids.size + 1); ids.set(k, r.id); return k; };
  const ev = d.events.map(e => ({ e, day: e.recur ? nextOccurrence(e, T, 370) : (e.end || e.start).slice(0, 10) >= T ? e.start.slice(0, 10) : null, eski: !e.recur && e.start.slice(0, 10) })).filter(x => x.day ? x.day <= son : x.eski && x.eski >= once).sort((a, b) => (a.day || '9' + a.eski).localeCompare(b.day || '9' + b.eski)).slice(0, 120);
  const when = ({ e, day }) => { const s = e.start.slice(0, 10), h = e.allDay ? 'all day' : e.start.slice(11, 16) + (e.end ? '-' + e.end.slice(11, 16) : ''); if (!e.recur) return e.end && e.end.slice(0, 10) > s ? `${gunAd(s)} to ${gunAd(e.end.slice(0, 10))}` : `${gunAd(s)} ${h}`; const n = []; for (let x = day; x && n.length < 4; x = nextOccurrence(e, addDays(x, 1), 370)) n.push(gunAd(x)); return `${her(e.recur)} ${h}; next: ${n.join(', ')}`; };
  const L = loads(d, T);
  return { ids, plan: {
    events: ev.map(x => ({ id: no('p', x.e), title: G.kod(x.e.title), when: when(x), who: ad(x.e.owner), kids: kids(x.e), place: G.kod(x.e.place), note: G.kod(x.e.note).slice(0, 160) })),
    tasks: d.tasks.filter(k => !k.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).slice(0, 80).map(k => ({ id: no('t', k), title: G.kod(k.title), when: (k.due ? gunAd(k.due) : 'no date') + (k.recur ? ', ' + her(k.recur) : ''), who: ad(k.owner), kids: kids(k) })),
    items: d.items.filter(i => !i.done).slice(0, 80).map(i => ({ id: no('a', i), title: G.kod(i.title) })),
    meals: (d.meals || []).filter(m => m.date >= addDays(T, -21)).sort((a, b) => a.date.localeCompare(b.date)).slice(-60).map(m => ({ id: no('y', m), title: G.kod(m.title), when: gunAd(m.date) })), load: d.members.map(m => `${m.name} ${L.by[m.id]}`).join(', ') + `, nobody ${L.open}` } };
}

/* ---------- sohbetin önerdiği değişiklikler ---------- */
// Her öneri { tur, once, sonra, gun, no, ing } olur; sonra depoya yazılacak kayıt, no önerinin actions içindeki sırası, ing yemeğin malzemeleridir. Uygulanamayan öneri atlanır. ids: özetteki kısa numara -> kayıt
const esit = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
export function oneriler(actions, ids, d, lang, taslaktan) {
  const G = gizli(d.children, lang), W = new Map(), hepsi = [...d.events, ...d.tasks, ...d.items, ...(d.meals || [])], bul = i => { const id = ids.get(i); return W.get(id) || hepsi.find(r => r.id === id); }, out = [], yaz = (tur, once, gunu, ...sonra) => { for (const r of sonra) W.set(r.id, r); out.push({ tur, once, gun: gunu, sonra: sonra.at(-1), no }); }; let no = -1;
  for (const a of actions || []) { no++;
    if (a.op === 'add') { const x = taslak([{ children: [], change: 'new', ...a, sure: true }], d, lang, G)[0]; if (!x || x.kind === 'event' && !x.date) continue; if (x.kind === 'item' && [...d.items.filter(i => !W.has(i.id)), ...W.values()].some(i => i.k === 'item' && !i.done && !i.del && urun(i.title) === urun(x.title))) continue; // zaten listede
      yaz('add', null, x.date, taslaktan(x)); if (x.kind === 'meal') out.at(-1).ing = x.ing; continue; }
    const r = bul(a.id); if (!r || r.del) continue; const ev = r.k === 'event', gunu = gun(a.day), tek = ev && r.recur && gunu; if (tek && !occursOn(r, gunu)) continue; const sil = { id: r.id, k: r.k, at: r.at, del: true };
    if (a.op === 'delete') { tek ? yaz('delete', r, gunu, { ...r, skip: [...(r.skip || []), gunu] }) : yaz('delete', r, null, sil); continue; }
    if (a.op === 'done') { if (ev || r.k === 'meal') continue; if (r.k === 'task' && r.recur && r.due) { const n = nextDue(r, today()); if (n) yaz('done', r, null, { ...r, due: n }); } else yaz('done', r, null, { ...r, done: today() }); continue; }
    if (a.op !== 'change') continue; const n = { ...r }, title = G.coz(a.title).trim().slice(0, 120); if (title) { n.title = title; if (ev) { const c = CONCEPTS.find(c => c.re.test(fold(title))); n.concept = c?.id; n.icon = c?.icon; } }
    if (r.k === 'meal') { if (gun(a.date) >= today()) n.date = a.date; } else if (r.k !== 'item') { if (a.owner === '') n.owner = null; else if (a.owner) n.owner = kisi(a.owner, d) ?? r.owner; if (a.children) { const c = a.children.map(G.id).filter(Boolean); n.child = c.length || !a.children.length ? c : r.child; if (!n.child?.length) delete n.child; } }
    if (r.k === 'task') { if (a.date === '') { delete n.due; delete n.recur; } else if (gun(a.date)) n.due = a.date; if (a.repeat && n.due) n.recur = tekrar(a.repeat, n.due) || n.recur; }
    if (ev) {
      const s0 = r.start.slice(0, 10), eski = tek ? gunu : s0, d1 = gun(a.date) || eski, h0 = r.allDay ? null : r.start.slice(11, 16), h1 = a.time === '' ? null : saat(a.time) || h0; n.start = d1 + 'T' + (h1 || '00:00'); if (!!r.allDay !== !h1) n.allDay = !h1; delete n.end;
      const dakika = h0 && r.end && r.end.slice(0, 10) === s0 ? (+toDate(r.end) - +toDate(r.start)) / 6e4 : 0; if (h1 && saat(a.end_time) > h1) n.end = d1 + 'T' + a.end_time; else if (h1 && dakika > 0 && a.end_time !== '') { const z = new Date(+toDate(n.start) + dakika * 6e4); if (ymd(z) === d1) n.end = d1 + 'T' + hm(z); } else if (!h1 && gun(a.end_date) > d1) n.end = a.end_date + 'T00:00'; else if (!h1 && !h0 && r.end && a.end_date !== '') { const g = Math.round((+toDate(r.end.slice(0, 10)) - +toDate(s0)) / 864e5); if (g > 0) n.end = addDays(d1, g) + 'T00:00'; }
      if (a.repeat && !tek) n.recur = tekrar(a.repeat, d1) || n.recur; else if (gun(a.date) && !tek && r.recur?.f === 'w' && r.recur.d?.length === 1) n.recur = { ...r.recur, d: [dow(d1)] };
      for (const k of ['place', 'note']) if (a[k] != null) n[k] = G.coz(a[k]).trim().slice(0, k === 'note' ? 600 : 120) || undefined;
      if (tek) { delete n.recur; delete n.skip; delete n.at; n.id = uid('e'); yaz('change', { ...r, start: gunu + r.start.slice(10) }, gunu, { ...r, skip: [...(r.skip || []), gunu] }, n); continue; }
    }
    if (!esit(n, r)) yaz('change', r, null, n);
  }
  return { liste: out, kayitlar: [...W.values()] };
}

/* ---------- istekler ---------- */
const ortak = (d, lang, adlar) => ({ now: nowStr(), lang, members: d.members.map(m => m.name), children: adlar });
export async function oku({ text, image }, d, lang) {
  const G = gizli(d.children, lang), r = await call('POST', '/v1/ai/read', image ? { ...ortak(d, lang, d.children.map(c => c.name)), image } : { ...ortak(d, lang, G.adlar), text: G.kod(text).slice(0, 12000) }, true, 60000); return { ...r, items: taslak(r.items, d, lang, G) };
}
export async function konus(messages, d, lang) {
  const G = gizli(d.children, lang), o = ozet(d, G), r = await call('POST', '/v1/ai/chat', { ...ortak(d, lang, G.adlar), me: d.members.find(m => m.id === d.me)?.name, messages: messages.map(m => ({ role: m.role, text: G.kod(m.text).slice(0, 2000) })), plan: o.plan }, true, 60000);
  return { ...r, ids: o.ids, reply: G.coz(r.reply).trim(), actions: Array.isArray(r.actions) ? r.actions.slice(0, 20) : [] };
}
// Fotoğrafı küçültüp JPEG yapar; konum gibi fotoğraf bilgileri de bu sırada silinir.
export async function kucult(file) {
  const u = URL.createObjectURL(file), im = new Image(); try { im.src = u; await im.decode(); const c = document.createElement('canvas'), x = c.getContext('2d'); let k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight));
    for (let i = 0; i < 6; i++) { c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); const v = c.toDataURL('image/jpeg', i ? .7 : .85).split(',')[1]; if (v.length < 1_200_000) return v; if (i) k *= .75; } throw new Error('büyük'); } finally { URL.revokeObjectURL(u); }
}
