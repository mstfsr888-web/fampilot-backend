// Uçtan uca şifreleme. Aile anahtarı yalnızca telefonlarda durur; sunucu ne yazdığınızı okuyamaz.
const S = globalThis.crypto, te = new TextEncoder(), td = new TextDecoder();
export const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
export const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const newKey = () => b64(S.getRandomValues(new Uint8Array(32)));
const aes = (raw, use) => S.subtle.importKey('raw', raw, 'AES-GCM', false, use);
export async function seal(key, obj, aad = '') { const iv = S.getRandomValues(new Uint8Array(12)), k = await aes(typeof key === 'string' ? un64(key) : key, ['encrypt']); const c = await S.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(aad) }, k, te.encode(JSON.stringify(obj))); return b64(iv) + '.' + b64(c); }
export async function open(key, blob, aad = '') { const [i, c] = blob.split('.'), k = await aes(typeof key === 'string' ? un64(key) : key, ['decrypt']); return JSON.parse(td.decode(await S.subtle.decrypt({ name: 'AES-GCM', iv: un64(i), additionalData: te.encode(aad) }, k, un64(c)))); }
// Davet kodu: 12 karakter. İlk 4'ü sunucudaki kaydı bulur, son 8'i yalnızca iki telefonun bildiği gizli kısımdır.
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // karışan 0 O 1 I yok, 32 harf
export const newCode = () => [...S.getRandomValues(new Uint8Array(12))].map(x => ABC[x % 32]).join('');
export const showCode = c => c.replace(/(.{4})(?=.)/g, '$1-');
export const cleanCode = s => { const m = s.toUpperCase().replace(/İ/g, 'I').match(/[2-9A-HJ-NP-Z]{4}[\s-]?[2-9A-HJ-NP-Z]{4}[\s-]?[2-9A-HJ-NP-Z]{4}(?![A-Z0-9])/g); return m ? m[m.length - 1].replace(/[\s-]/g, '') : null; };
export async function codeKeys(code) {
  const k = await S.subtle.importKey('raw', te.encode(code.slice(4)), 'PBKDF2', false, ['deriveBits']);
  const b = new Uint8Array(await S.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('pitirfam-davet-' + code.slice(0, 4)), iterations: 310000 }, k, 512));
  return { find: code.slice(0, 4), wrap: b.slice(0, 32), proof: b64(b.slice(32)) };
}
