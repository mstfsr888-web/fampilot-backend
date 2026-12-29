// Telefon köprüsü. Tarayıcıda açılınca web karşılıklarıyla çalışır.
const C = globalThis.window?.Capacitor; export const isNative = !!C?.isNativePlatform?.();
const plug = n => isNative ? C.registerPlugin(n) : null;
const Prefs = plug('Preferences'), Share = plug('Share'), Hap = plug('Haptics'); const Bars = plug('SystemBars'); export const App = plug('App'), Notif = plug('LocalNotifications'), Okuyucu = plug('Okuyucu'), Store = globalThis.PF_STORE || plug('NativePurchases'), Ses = globalThis.PF_SES || plug('Ses');
export const kv = {
  async get(k) { try { if (Prefs) return (await Prefs.get({ key: k })).value ?? null; } catch { /* düş */ } try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } },
  async set(k, v) { try { if (Prefs) return await Prefs.set({ key: k, value: v }); } catch { /* düş */ } try { localStorage.setItem(k, v); } catch { mem[k] = v; } },
  async del(k) { try { if (Prefs) await Prefs.remove({ key: k }); } catch { /* düş */ } try { localStorage.removeItem(k); } catch { /* yok */ } delete mem[k]; },
}; const mem = {};
let lastBar = null; export const bars = scene => { const s = scene ? 'DARK' : 'DEFAULT'; if (Bars && s !== lastBar) { lastBar = s; Bars.setStyle({ style: s }).catch(() => {}); } }; // renkli sahnede saat ve pil açık renk
export const tick = () => { Hap?.impact({ style: 'LIGHT' }).catch(() => {}); };
export async function share(text) { try { if (Share) { await Share.share({ text }); return true; } if (navigator.share) { await navigator.share({ text }); return true; } } catch (e) { if (/abort|cancel/i.test(e?.message || e?.name || '')) return true; } return copy(text) ? 'copied' : false; }
export function copy(s) { try { navigator.clipboard?.writeText(s).catch(() => old(s)); return !!navigator.clipboard || old(s); } catch { return old(s); } }
const old = s => { const a = document.createElement('textarea'); a.value = s; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let r = false; try { r = document.execCommand('copy'); } catch { /* yok */ } a.remove(); return r; };
export async function shareFile(name, text) { if (Okuyucu) return Okuyucu.dosyaPaylas({ ad: name, metin: text }); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
