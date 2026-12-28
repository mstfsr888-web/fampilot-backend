// Testler için sahte Apple (kendi kökümüzle imzalı fişler) ve sahte Claude. Gerçek anahtar ya da para gerekmez.
import { execFileSync } from 'node:child_process'; import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { createPrivateKey, sign } from 'node:crypto'; import http from 'node:http';
export function appleKur() {
  const d = mkdtempSync(join(tmpdir(), 'pf-apple-')), f = n => join(d, n), ssl = (...a) => execFileSync('openssl', a, { stdio: 'pipe' });
  const key = n => ssl('ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', f(n + '.key'));
  writeFileSync(f('ara.cnf'), 'basicConstraints=critical,CA:TRUE\n1.2.840.113635.100.6.2.1=ASN1:NULL\n'); writeFileSync(f('uc.cnf'), 'basicConstraints=critical,CA:FALSE\n1.2.840.113635.100.6.11.1=ASN1:NULL\n');
  key('kok'); key('ara'); key('uc'); ssl('req', '-x509', '-new', '-key', f('kok.key'), '-subj', '/CN=Test Kok', '-days', '3650', '-out', f('kok.pem'));
  const imzala = (n, ust, cnf) => { ssl('req', '-new', '-key', f(n + '.key'), '-subj', '/CN=Test ' + n, '-out', f(n + '.csr')); ssl('x509', '-req', '-in', f(n + '.csr'), '-CA', f(ust + '.pem'), '-CAkey', f(ust + '.key'), '-CAcreateserial', '-days', '3650', '-extfile', f(cnf), '-out', f(n + '.pem')); };
  imzala('ara', 'kok', 'ara.cnf'); imzala('uc', 'ara', 'uc.cnf');
  const der = n => readFileSync(f(n + '.pem'), 'utf8').replace(/-----[^-]+-----|\s/g, ''), x5c = ['uc', 'ara', 'kok'].map(der), k = createPrivateKey(readFileSync(f('uc.key')));
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), jws = o => { const s = b({ alg: 'ES256', x5c }) + '.' + b(o); return s + '.' + sign('sha256', Buffer.from(s), { key: k, dsaEncoding: 'ieee-p1363' }).toString('base64url'); };
  let no = 1000 + Math.floor(Math.random() * 1e12); const GUN = 864e5;
  const fis = (o = {}) => { const t = Date.now() - 1000, id = String(++no); return jws({ transactionId: id, originalTransactionId: id, bundleId: 'com.pitirfam.app', productId: 'pitirfam_premium_aylik', purchaseDate: t, originalPurchaseDate: t, expiresDate: t + 30 * GUN, quantity: 1, type: 'Auto-Renewable Subscription', inAppOwnershipType: 'PURCHASED', signedDate: Date.now(), environment: 'Sandbox', ...o }); };
  return { root: x5c[2], jws, fis, GUN };
}
// cevap: (istek gövdesi) => Claude'un döneceği nesne ya da { status } hata
export function claudeKur(port, cevap) {
  const istekler = []; const s = http.createServer((q, r) => { let t = ''; q.on('data', c => t += c); q.on('end', async () => { const b = JSON.parse(t || '{}'); istekler.push(b); const c = await cevap(b, istekler.length); r.setHeader('content-type', 'application/json');
    if (c.status) { r.writeHead(c.status); return r.end(JSON.stringify({ type: 'error', error: { type: 'api_error', message: 'sahte' } })); }
    r.end(JSON.stringify({ id: 'msg_test', type: 'message', role: 'assistant', model: b.model, content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: typeof c.metin === 'string' ? c.metin : JSON.stringify(c.json) }], stop_reason: c.stop || 'end_turn', stop_sequence: null, usage: { input_tokens: 1000, output_tokens: 200 } })); }); });
  return new Promise(ok => s.listen(port, () => ok({ istekler, kapat: () => s.close() })));
}
