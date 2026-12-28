# Pitirfam

Aile planlarını, işleri ve hatırlatmaları iki ebeveyn arasında paylaştıran uygulama. Okul mesajını yapıştırınca ya da ekran görüntüsünü paylaşınca plan ve iş çıkarır. Türkçe, İspanyolca, İngilizce.

| Klasör | İçerik |
|---|---|
| `app/www/` | Uygulamanın kendisi. `js/oku.js` mesaj okuma motoru, `js/denge.js` yük dengesi, `js/sifre.js` uçtan uca şifreleme |
| `app/ios/` | Xcode projesi (Capacitor 9). `Okuma.swift` telefonda görüntüden yazı okur |
| `server/` | Eşitleme sunucusu: tek dosya, yalnızca PostgreSQL ister. Şifreli kayıtları taşır, içeriği okuyamaz |
| `store/` | App Store metinleri, görselleri ve form yanıtları |
| `test/` | Mesaj kümesi, çekirdek, sunucu, ebeveyn senaryoları ve simülatör testleri |

## Sunucuyu yayınlamak (Railway)

1. Projede bir **PostgreSQL** ve bu depodan bir servis yeterli. Redis ve ayrı worker artık gerekmiyor, silebilirsiniz.
2. Servisin değişkeni: `DATABASE_URL = ${{Postgres.DATABASE_URL}}`. Başka değişken yok.
3. Settings > Networking > Generate Domain. `https://ADRES/health` adresi `{"ok":true,"service":"pitirfam"}` göstermeli.
4. Adres `app/www/js/config.js` içindekinden farklıysa oradaki `API` satırını değiştirin.

Eski FamPilot tablolarına dokunulmaz; yeni tablolar `pf_` ile başlar.

## Denemek

```
cd test && node oku.test.mjs hepsi && node oku.test.mjs son && node oku.test.mjs zor && node --test cekirdek.test.mjs
DATABASE_URL=postgresql://… node --test sunucu.test.mjs
DATABASE_URL=postgresql://… python3 senaryo.py      # Playwright ve Chrome ister
```

## iPhone paketi

`main` dalına gönderilen kayıt notunda `[ios]` varsa simülatör testi çalışır. App Store'a yüklemek için Actions > “iPhone paketi” > Run workflow. Gerekli gizli değerler Pıtır'dakilerle aynıdır: `APPLE_KEY_ID`, `APPLE_ISSUER_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_P8`.

Yeni sürümde Xcode projesindeki `MARKETING_VERSION` ile `config.js` içindeki `VERSION` birlikte artırılır.
