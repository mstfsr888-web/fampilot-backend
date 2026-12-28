// Hatırlatmalar telefonun kendi takvimine yazılır; sunucu ya da internet gerekmez.
import { addDays, dayEvents, toDate, ymd, hm } from './tarih.js'; import { t } from './metin.js'; import { Notif } from './native.js';
export function plan(d, set, now) {
  const out = [], T0 = now.slice(0, 10), kid = x => (x.child || []).map(i => d.children.find(c => c.id === i)?.name).filter(Boolean).join(', ');
  const mine = x => set.all || !x.owner || x.owner === d.me; const label = x => x.title + (kid(x) && !x.title.includes(kid(x)) ? ` (${kid(x)})` : '');
  for (let i = 0; i < 21; i++) { const day = addDays(T0, i);
    for (const e of dayEvents(d.events, day)) if (mine(e) && e.time && e.remind !== -1) { const m = e.remind ?? 60, a = new Date(+toDate(day + 'T' + e.time) - m * 6e4), at = ymd(a) + 'T' + hm(a); if (at > now) out.push({ at, title: label(e), body: e.time + (e.place ? ', ' + e.place : ''), ref: e.id }); }
    if (set.eve) { const nx = addDays(day, 1), at = day + 'T' + set.eveAt; if (at > now) { const ev = dayEvents(d.events, nx), tk = d.tasks.filter(k => !k.done && k.due === nx); const n = ev.length + tk.length; if (n) { const who = x => { const m = d.members.find(m => m.id === x.owner); return m && d.members.length > 1 ? ` (${m.name})` : ''; }; out.push({ at, title: n === 1 ? t('n_tom1') : t('n_tom', { n }), body: [...ev.map(e => (e.time ? e.time + ' ' : '') + label(e) + who(e)), ...tk.map(k => '✓ ' + label(k) + who(k))].slice(0, 6).join('\n'), ref: 'gun:' + nx }); } } }
    else for (const k of d.tasks) if (!k.done && k.due === day && mine(k) && day + 'T09:00' > now) out.push({ at: day + 'T09:00', title: label(k), body: '', ref: k.id });
  }
  return out.sort((a, b) => a.at.localeCompare(b.at)).slice(0, 60).map((x, i) => ({ id: 1000 + i, ...x }));
}
export async function allowed(ask) { if (!Notif) return false; let p = (await Notif.checkPermissions()).display; if (p !== 'granted' && ask) p = (await Notif.requestPermissions()).display; return p === 'granted'; }
let T = null; export function refresh(d, set, now) { clearTimeout(T); T = setTimeout(async () => { if (!Notif) return; try { const p = await Notif.getPending(); if (p.notifications.length) await Notif.cancel({ notifications: p.notifications.map(n => ({ id: n.id })) }); if (!set.notif || !(await allowed())) return; const l = plan(d, set, now); if (l.length) await Notif.schedule({ notifications: l.map(n => ({ id: n.id, title: n.title, body: n.body, schedule: { at: toDate(n.at), allowWhileIdle: true }, sound: 'default', extra: { ref: n.ref } })) }); } catch (e) { console.error('bildirim', e); } }, 600); }
