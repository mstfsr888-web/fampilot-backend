// Takvim dosyası (.ics) okuma ve yazma: Google, Apple, Outlook ve okul takvimleriyle uyumlu
import { ymd, hm, addDays, toDate } from './tarih.js';
const D = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], F = { d: 'DAILY', w: 'WEEKLY', m: 'MONTHLY', y: 'YEARLY' };
const un = s => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim(), es = s => String(s || '').replace(/([\\,;])/g, '\\$1').replace(/\n/g, '\\n');
export function parseIcs(txt) {
  const L = txt.replace(/\r/g, '').replace(/\n[ \t]/g, '').split('\n'), out = []; let e = null, depth = 0;
  for (const l of L) {
    if (l === 'BEGIN:VEVENT') { e = { ex: [] }; continue; } if (!e) continue;
    if (l.startsWith('BEGIN:')) { depth++; continue; } if (l === 'END:VEVENT') { const x = conv(e); if (x) out.push(x); e = null; continue; } if (l.startsWith('END:')) { depth--; continue; } if (depth > 0) continue;
    const c = l.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/); if (c < 0) continue; const h = l.slice(0, c), v = l.slice(c + 1), n = h.split(';')[0].toUpperCase();
    if (n === 'EXDATE') e.ex.push(...v.split(',').map(x => when(h, x)?.slice(0, 10))); else e[n] = [h, v];
  }
  return out;
}
function when(h, v) { const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z)?)?/.exec(v.trim()); if (!m) return null; const d = `${m[1]}-${m[2]}-${m[3]}`; if (!m[4]) return d;
  const tz = /TZID=([^;:]+)/.exec(h)?.[1]?.replace(/"/g, '');
  if (m[6]) { const x = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])); return ymd(x) + 'T' + hm(x); }
  if (tz) try { const g = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]); const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(g).map(q => [q.type, +q.value])); const off = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - g; const x = new Date(g - off); return ymd(x) + 'T' + hm(x); } catch { /* bilinmeyen dilim: olduğu gibi */ }
  return `${d}T${m[4]}:${m[5]}`; }
function conv(e) {
  if (!e.SUMMARY || !e.DTSTART || e.STATUS?.[1] === 'CANCELLED') return null; const s = when(...e.DTSTART); if (!s) return null; const all = s.length === 10; let x = e.DTEND ? when(...e.DTEND) : null;
  if (all && x) { x = addDays(x, -1); if (x <= s) x = null; }
  const o = { title: un(e.SUMMARY[1]).slice(0, 120), start: all ? s + 'T00:00' : s, allDay: all, place: e.LOCATION ? un(e.LOCATION[1]).slice(0, 120) : undefined, uid: e.UID?.[1] }; if (x && x !== s) o.end = all ? x + 'T00:00' : x;
  if (e.RRULE) { const r = Object.fromEntries(e.RRULE[1].split(';').map(p => p.split('='))), f = Object.keys(F).find(k => F[k] === r.FREQ); if (f) { o.recur = { f }; if (+r.INTERVAL > 1) o.recur.n = +r.INTERVAL; if (r.BYDAY && f === 'w') o.recur.d = r.BYDAY.split(',').map(d => D.indexOf(d.slice(-2))).filter(d => d >= 0); if (r.UNTIL) o.recur.u = when('', r.UNTIL)?.slice(0, 10); else if (r.COUNT) o.recur.u = addDays(s, ({ d: 1, w: 7, m: 31, y: 366 })[f] * (+r.INTERVAL || 1) * (Math.ceil(r.COUNT / (o.recur.d?.length || 1)) - 1)); if (e.ex.length) o.skip = e.ex.filter(Boolean); } }
  return o;
}
export function toIcs(events, name) {
  const z = s => s.replace(/[-:]/g, ''), st = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), o = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pitirfam//TR', `X-WR-CALNAME:${es(name)}`];
  for (const e of events) { o.push('BEGIN:VEVENT', `UID:${e.id}@pitirfam`, `DTSTAMP:${st}`, `SUMMARY:${es(e.title)}`);
    if (e.allDay) o.push(`DTSTART;VALUE=DATE:${z(e.start.slice(0, 10))}`, `DTEND;VALUE=DATE:${z(addDays((e.end || e.start).slice(0, 10), 1))}`);
    else { const x = e.end || (d => ymd(d) + 'T' + hm(d))(new Date(+toDate(e.start) + 36e5)); o.push(`DTSTART:${z(e.start)}00`, `DTEND:${z(x)}00`); }
    if (e.recur) o.push(`RRULE:FREQ=${F[e.recur.f]}${e.recur.n > 1 ? `;INTERVAL=${e.recur.n}` : ''}${e.recur.d?.length ? `;BYDAY=${e.recur.d.map(d => D[d]).join(',')}` : ''}${e.recur.u ? `;UNTIL=${z(e.recur.u)}` : ''}`);
    for (const x of e.skip || []) o.push(e.allDay ? `EXDATE;VALUE=DATE:${z(x)}` : `EXDATE:${z(x)}T${z(e.start.slice(11))}00`);
    if (e.place) o.push(`LOCATION:${es(e.place)}`); if (e.note) o.push(`DESCRIPTION:${es(e.note)}`); o.push('END:VEVENT'); }
  o.push('END:VCALENDAR'); return o.map(l => l.match(/.{1,70}/gsu).join('\r\n ')).join('\r\n') + '\r\n';
}
