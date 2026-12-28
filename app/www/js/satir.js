// Ekran görüntüsünden okunan satırları cümlelere birleştirir: sarılmış satırlar tek cümledir, ayrı balonlar ayrı kalır.
export function join(L) {
  const box = L.filter(l => l.h > 0); if (!box.length) return L.map(l => l.t).join('\n');
  const S = [...L].sort((a, b) => Math.abs(a.y - b.y) < Math.min(a.h, b.h) * .5 ? a.x - b.x : a.y - b.y), right = Math.max(...S.map(l => l.x + l.w)); let out = '';
  S.forEach((l, i) => { const t = l.t.trim(); if (!t || /^(?:\d{1,2}[:.]\d{2}|[‹<←\d%+]{1,4}|online|çevrimiçi|en línea|bugün|dün|today|yesterday|hoy|ayer)$/i.test(t)) return; // saat damgası, üst çubuk
    const p = S[i - 1]; if (!out || !p) { out += t; return; } const sameLine = Math.abs(p.y - l.y) < Math.min(p.h, l.h) * .5, gap = l.y - (p.y + p.h), wrapped = p.x + p.w > right * .72 && Math.abs(p.x - l.x) < .06;
    out += sameLine ? ' ' + t : gap < l.h * .75 && wrapped && !/[.!?:…]$/.test(p.t.trim()) && !/^[-•*✅📌]/.test(t) ? ' ' + t : '\n' + t; });
  return out.trim();
}
