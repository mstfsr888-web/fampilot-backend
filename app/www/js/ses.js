// Mikrofon: konuşmayı iPhone'un ses tanımasıyla (Ses.swift) yazıya çevirir. Yapay zekâ isteği harcamaz.
import { Ses } from './native.js'; import { fold } from './oku.js';
export const state = { var: false, telefonda: false, on: false, son: false }; // on: dinliyor; son: durduruldu, son kelimeler bekleniyor
const kelime = s => fold(s).split(/[^\p{L}\d]+/u).filter(Boolean);
// Duraklamadan önceki parçaya yenisini ekler. Kısa parçalar virgülle: “Süt.” + “Ekmek.” → “Süt, Ekmek.”
export function ek(a, b) { a = a.trimEnd(); b = b.trim(); if (!a || !b) return a || b; if (/[,;:!?…]$/.test(a)) return a + ' ' + b; const son = a.replace(/[.]$/, ''), kisa = kelime(a.split(/[.,;!?\n]\s*/).filter(Boolean).at(-1) || '').length < 4; return (kisa ? son + ', ' : a + (a.endsWith('.') ? ' ' : '. ')) + b; }
// iPhone duraklamadan sonra metni baştan başlatabiliyor. s: { sabit, son, kes }, kesit: parça bitti, ara: son metinden beri geçen ms
export function birles(s, metin, kesit, ara = 0) {
  metin = metin.trim(); if (!metin) return s; const a = kelime(s.son), b = kelime(metin), n = Math.min(3, a.length), devam = n > 0 && a.slice(0, n).every((x, i) => x === b[i]);
  const yeni = a.length > 0 && !devam && (s.kes || a[0] !== b[0] && (metin.length < s.son.length * .6 || ara > 1200));
  return { sabit: yeni ? ek(s.sabit, s.son) : s.sabit, son: metin, kes: !!kesit };
}
export const tam = s => ek(s.sabit, s.son);
// Kullanıcının bölgesindeki lehçe önce denenir (es-MX), yoksa ana lehçe
const diller = l => { const yedek = { tr: 'tr-TR', es: 'es-ES', en: 'en-GB' }[l]; return { dil: (navigator.languages || []).find(x => x.length > 2 && x.slice(0, 2) === l) || yedek, yedek }; };
export async function hazir(l) { if (!Ses) return; try { const r = await Ses.durum(diller(l)); state.var = !!r.var; state.telefonda = !!r.telefonda; } catch { state.var = false; } }
let Q = null, dinleyici = false;
function kapat(neden) { const q = Q; if (!q) return; Q = null; clearTimeout(q.t); clearTimeout(q.tt); state.on = state.son = false; q.bitti(tam(q.s), neden); }
function sessizlik(q, ms) { clearTimeout(q.t); q.t = setTimeout(bitir, ms); }
function olay(e) {
  const q = Q; if (!q || q.no !== e.no) return;
  if (e.bitti) return kapat(q.s.son ? 'tamam' : e.hata && !/ 1110$/.test(e.hata) ? 'hata' : 'sessiz'); // 1110: konuşma duyulmadı
  const simdi = Date.now(), once = tam(q.s); q.s = birles(q.s, e.metin || '', e.kesit, simdi - q.z); if (tam(q.s) !== once) { q.z = simdi; q.yaz(tam(q.s)); if (!state.son) sessizlik(q, 4000); }
}
// once: kutuda duran metin. yaz(metin): her yeni kelimede. bitti(metin, neden): tamam, sessiz, izin, onay, ag, mikrofon, yok, hata
export async function basla(l, { once = '', ipucu = [], ag = false, yaz, bitti }) {
  if (Q || !Ses) return; const q = Q = { no: 0, s: { sabit: once.trim(), son: '', kes: false }, z: Date.now(), yaz, bitti }; state.on = true; state.son = false;
  try { if (!dinleyici) { dinleyici = true; Ses.addListener('ses', olay); } const r = await Ses.basla({ ...diller(l), ipucu, ag }); if (Q !== q) return void Ses.vazgec(); q.no = r.no; state.telefonda = r.telefonda; sessizlik(q, 8000); q.tt = setTimeout(bitir, r.telefonda ? 180000 : 55000); } // Apple'ın sunucusu en çok bir dakika dinler
  catch (e) { if (Q === q) { const k = e?.code || e?.message; kapat(/^(?:izin|onay|ag|mikrofon|yok)$/.test(k) ? k : 'hata'); } }
}
export function bitir() { const q = Q; if (!q || state.son || !q.no) return; state.son = true; clearTimeout(q.t); clearTimeout(q.tt); q.t = setTimeout(() => { Ses.vazgec(); kapat(q.s.son ? 'tamam' : 'sessiz'); }, 2500); Ses.bitir().catch(() => {}); }
export function iptal() { const q = Q; if (!q) return; Q = null; clearTimeout(q.t); clearTimeout(q.tt); state.on = state.son = false; Ses.vazgec().catch(() => {}); }
export const ayarlar = () => Ses?.ayarlar();
