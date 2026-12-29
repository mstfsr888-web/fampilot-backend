# Pitirfam

Aile planlarını, işleri ve hatırlatmaları iki ebeveyn arasında paylaştıran uygulama. Okul mesajını yapıştırınca ya da ekran görüntüsünü paylaşınca plan ve iş çıkarır. Ortak alışveriş ve yemek listesi vardır. Türkçe, İspanyolca, İngilizce.

| Klasör | İçerik |
|---|---|
| `app/www/` | Uygulamanın kendisi. `js/oku.js` mesaj okuma motoru, `js/yemek.js` yemek istekleri, haftalık yemek listesi ve malzemeler, `js/ses.js` mikrofon, `js/soz.js` virgülsüz söylenen alışveriş listeleri, `js/denge.js` yük dengesi, `js/sifre.js` uçtan uca şifreleme, `js/yapay.js` yapay zekâ okuması ve sohbet, `js/abone.js` abonelik |
| `app/ios/` | Xcode projesi (Capacitor 9). `Okuma.swift` telefonda görüntüden yazı okur, `Ses.swift` konuşmayı yazıya çevirir |
| `server/` | `sunucu.js` eşitleme, `odeme.js` Apple fişi denetimi, `yapay.js` Claude istekleri. Eşitlenen kayıtlar şifrelidir; yapay zekâ istekleri okunabilir geçer ama saklanmaz |
| `store/` | App Store metinleri, görselleri ve form yanıtları |
| `test/` | Mesaj kümesi, çekirdek, sunucu, ebeveyn senaryoları ve simülatör testleri |

## Sunucuyu yayınlamak (Railway)

1. Projede bir **PostgreSQL** ve bu depodan bir servis yeterli. Redis ve ayrı worker artık gerekmiyor, silebilirsiniz.
2. Servisin değişkeni: `DATABASE_URL = ${{Postgres.DATABASE_URL}}`. Premium için bir de `ANTHROPIC_API_KEY` gerekir (aşağıda).
3. Settings > Networking > Generate Domain. `https://ADRES/health` adresi `{"ok":true,"service":"pitirfam"}` göstermeli.
4. Adres `app/www/js/config.js` içindekinden farklıysa oradaki `API` satırını değiştirin.

Eski FamPilot tablolarına dokunulmaz; yeni tablolar `pf_` ile başlar.

## Premium

Bedava sürüm yapay zekâ kullanmaz. Premium'da mesaj ve fotoğrafı Claude okur, sohbet yardımcısı açılır, yemek ve malzeme önerir. Abonelik aileye bağlıdır, bağlı bütün telefonlar kullanır.

| Railway değişkeni | Ne işe yarar | Yazılmazsa |
|---|---|---|
| `ANTHROPIC_API_KEY` | Anthropic Console anahtarı. Yalnızca Railway'e yazın, depoya ya da sohbete koymayın | Premium satışa kapalı kalır |
| `AI_MODEL` | Kullanılacak model | `claude-haiku-5-5` |
| `AI_EFFORT` | Modelin düşünme düzeyi (`low`, `medium`, `high`) | `medium` |
| `AI_LIMIT` | Aile başına aylık istek | `200` |
| `AI_TRIAL_LIMIT` | Ücretsiz denemedeki toplam istek | `30` |
| `APPLE_SANDBOX` | `0` yazılırsa TestFlight ve inceleme satın almaları kabul edilmez. Apple incelemesi için açık kalmalı | açık |

`AI_LIMIT` değişirse mağaza metinlerindeki ve `ui.js` içindeki 200 de değişmeli. Aylık sayaç her ayın 1'inde (UTC) sıfırlanır. Console'da ayrıca bir harcama sınırı koyun.

**App Store Connect'te yapılacaklar**

1. Business bölümünde ücretli uygulama sözleşmesi, banka ve vergi bilgileri.
2. “Pitirfam Premium” adlı bir abonelik grubu ve iki ürün:

| Ürün kimliği | Süre | Türkiye | Avro bölgesi | ABD | Ücretsiz deneme |
|---|---|---|---|---|---|
| `pitirfam_premium_aylik` | 1 ay | 99 ₺ | 4,99 € | 4,99 $ | yok |
| `pitirfam_premium_yillik` | 1 yıl | 799 ₺ | 39,99 € | 39,99 $ | 1 hafta, yeni aboneler |

3. App Information > App Store Server Notifications: hem Production hem Sandbox için `https://ADRES/v1/apple`, Version 2.
4. App Privacy yanıtları: Name, Photos or Videos, Other User Content, User ID, Purchase History. Hepsi yalnızca App Functionality, izleme yok. Audio Data işaretlenmez: ses bize ulaşmaz, tanımayı Apple yapar.
5. Yayınla aynı gün gizlilik sayfasını `store/gizlilik.json` metniyle güncelleyin.

## Denemek

```
cd test && node oku.test.mjs hepsi && node oku.test.mjs son && node oku.test.mjs zor && node --test cekirdek.test.mjs
node --test yapay.test.mjs yemek.test.mjs ses.test.mjs
node ses-senaryo.mjs   # mikrofon ekranları, sahte ses tanımayla; Playwright ister
DATABASE_URL=postgresql://… node --test sunucu.test.mjs premium.test.mjs   # sahte App Store ve sahte Claude ile
DATABASE_URL=postgresql://… node premium-senaryo.mjs   # Playwright ister
DATABASE_URL=postgresql://… python3 senaryo.py      # Playwright ve Chrome ister
```

## iPhone paketi

`main` dalına gönderilen kayıt notunda `[ios]` varsa simülatör testi çalışır. App Store'a yüklemek için Actions > “iPhone paketi” > Run workflow. Gerekli gizli değerler Pıtır'dakilerle aynıdır: `APPLE_KEY_ID`, `APPLE_ISSUER_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_P8`.

Yeni sürümde Xcode projesindeki `MARKETING_VERSION` ile `config.js` içindeki `VERSION` birlikte artırılır.
