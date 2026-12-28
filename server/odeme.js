// App Store aboneliği: Apple'ın imzaladığı satın alma fişini doğrular. Kart, ad ya da e-posta bize hiç gelmez.
import apple from '@apple/app-store-server-library';
const { APPLE_BUNDLE = 'com.pitirfam.app', APPLE_ROOT, APPLE_SANDBOX } = process.env;
// Apple Root CA - G3, SHA-256: 63343ABFB89A6A03EBB57E9B3F5FA7BE7C4F5C756F3017B3A8C488C3653E9179
const KOK = 'MIICQzCCAcmgAwIBAgIILcX8iNLFS5UwCgYIKoZIzj0EAwMwZzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEczMSYwJAYDVQQLDB1BcHBsZSBDZXJ0aWZpY2F0aW9uIEF1dGhvcml0eTETMBEGA1UECgwKQXBwbGUgSW5jLjELMAkGA1UEBhMCVVMwHhcNMTQwNDMwMTgxOTA2WhcNMzkwNDMwMTgxOTA2WjBnMRswGQYDVQQDDBJBcHBsZSBSb290IENBIC0gRzMxJjAkBgNVBAsMHUFwcGxlIENlcnRpZmljYXRpb24gQXV0aG9yaXR5MRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYDVQQGEwJVUzB2MBAGByqGSM49AgEGBSuBBAAiA2IABJjpLz1AcqTtkyJygRMc3RCV8cWjTnHcFBbZDuWmBSp3ZHtfTjjTuxxEtX/1H7YyYl3J6YRbTzBPEVoA/VhYDKX1DyxNB0cTddqXl5dvMVztK517IDvYuVTZXpmkOlEKMaNCMEAwHQYDVR0OBBYEFLuw3qFYM4iapIqZ3r6966/ayySrMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49BAMDA2gAMGUCMQCD6cHEFl4aXTQY2e3v9GwOAEZLuN+yRhHFD/3meoyhpmvOwgPUnPWTxnS4at+qIxUCMG1mihDK1A3UT82NQz60imOlM27jbdoXt2QfyFMm+YhidDkLF1vLUagM6BgD56KyKA==';
export const URUNLER = ['pitirfam_premium_aylik', 'pitirfam_premium_yillik'];
// Sandbox da kabul edilir: Apple incelemesi ve TestFlight oradan satın alır. APPLE_SANDBOX=0 kapatır.
const ORTAM = ['Production', ...(APPLE_SANDBOX === '0' ? [] : ['Sandbox'])];
// Çevrimiçi denetim kapalı: o denetim sertifikanın bugün geçerli olmasını ister, oysa yıllık abonelik fişi aylar sonra da gelebilir.
// Son değer (App Store uygulama numarası) yalnızca bildirim zarfı için gerekir; biz zarfı değil içindeki imzalı fişi doğrularız.
const V = Object.fromEntries(ORTAM.map(o => [o, new apple.SignedDataVerifier([Buffer.from(APPLE_ROOT || KOK, 'base64')], false, o, APPLE_BUNDLE, 1)]));
const oku = s => { try { return JSON.parse(Buffer.from(String(s).split('.')[1], 'base64url')) || {}; } catch { return {}; } };

// İmzalı fiş -> abonelik kaydı. Uymayan her şeyde null döner.
export async function fis(jws) {
  if (typeof jws !== 'string' || jws.length > 20_000) return null;
  let t; try { t = await V[oku(jws).environment]?.verifyAndDecodeTransaction(jws); } catch { return null; }
  if (!t || !URUNLER.includes(t.productId) || !t.originalTransactionId || !t.transactionId || !t.expiresDate || !t.purchaseDate || !t.signedDate) return null;
  return {
    asil: (t.environment === 'Sandbox' ? 's' : '') + t.originalTransactionId, islem: t.transactionId, urun: t.productId, ortam: t.environment, hesap: t.appAccountToken || null,
    alim: new Date(t.purchaseDate), bitis: new Date(t.expiresDate), imza: new Date(t.signedDate), deneme: t.offerType === 1, iptal: !!t.revocationDate,
  };
}
// App Store Server Notifications V2: yenileme, iade ve iptal haberleri
export const bildirim = b => fis(oku(b?.signedPayload).data?.signedTransactionInfo);
