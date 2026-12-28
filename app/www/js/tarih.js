// Tarih yardımcıları. Bütün saatler "duvar saati" olarak saklanır (YYYY-MM-DDTHH:mm):
// yaz saati geçişinde ya da başka ülkeye gidince saat 15:00 yine 15:00 kalır.
const p2 = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const hm = d => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const toDate = s => { const [a, b = '00:00'] = s.split('T'); const [y, m, d] = a.split('-').map(Number); const [h, n] = b.split(':').map(Number); return new Date(y, m - 1, d, h, n); };
export const nowStr = () => { const d = new Date(); return ymd(d) + 'T' + hm(d); };
export const today = () => ymd(new Date());
export const addDays = (s, n) => { const d = toDate(s.slice(0, 10)); d.setDate(d.getDate() + n); return ymd(d); };
export const dow = s => toDate(s.slice(0, 10)).getDay();
export const diffDays = (a, b) => Math.round((Date.UTC(...nums(b)) - Date.UTC(...nums(a))) / 864e5);
const nums = s => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return [y, m - 1, d]; };
export const weekStart = s => addDays(s, -((dow(s) + 6) % 7)); // Pazartesi
export const daysInMonth = (y, m) => new Date(y, m, 0).getDate();
export const addMonths = (s, n) => { const [y, m, d] = s.split('-').map(Number); const t = new Date(y, m - 1 + n, 1); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(Math.min(d, daysInMonth(t.getFullYear(), t.getMonth() + 1)))}`; };

// Tekrar: {f:'d'|'w'|'m'|'y', n:kaç aralıkta, d:[haftanın günleri], u:son gün}
export function occursOn(e, day) {
  const s = e.start.slice(0, 10);
  if (e.skip && e.skip.includes(day)) return false;
  if (!e.recur) { const x = e.end ? e.end.slice(0, 10) : s; return day >= s && day <= x; }
  if (day < s || (e.recur.u && day > e.recur.u)) return false;
  const r = e.recur, n = r.n || 1;
  if (r.f === 'd') return diffDays(s, day) % n === 0;
  if (r.f === 'w') { const ds = r.d && r.d.length ? r.d : [dow(s)]; return ds.includes(dow(day)) && (diffDays(weekStart(s), weekStart(day)) / 7) % n === 0; }
  const [ya, ma, da] = s.split('-').map(Number), [yb, mb, db] = day.split('-').map(Number);
  const target = Math.min(da, daysInMonth(yb, mb));
  if (r.f === 'm') return db === target && ((yb - ya) * 12 + mb - ma) % n === 0;
  if (r.f === 'y') return mb === ma && db === target && (yb - ya) % n === 0;
  return false;
}
// Bir günün etkinlikleri, saat sırasıyla. Tüm gün olanlar önce.
export function dayEvents(events, day) {
  return events.filter(e => occursOn(e, day)).map(e => ({ ...e, day, time: e.allDay || (e.end && e.start.slice(0, 10) !== day && !e.recur) ? null : e.start.slice(11, 16) }))
    .sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title));
}
export function nextOccurrence(e, from, limit = 400) { for (let i = 0; i < limit; i++) { const d = addDays(from, i); if (occursOn(e, d)) return d; } return null; }
// Tamamlanan tekrarlı işin bir sonraki günü
export function nextDue(task, from) { const base = { start: task.due + 'T00:00', recur: task.recur }; let d = task.due; do { d = nextOccurrence(base, addDays(d, 1)); } while (d && d < from); return d; }
