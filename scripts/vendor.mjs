// Dış dosyaları uygulamanın içine kopyalar; uygulama açılmak için internete ihtiyaç duymaz.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const M = new URL('../app/node_modules/', import.meta.url), W = new URL('../app/www/lib/', import.meta.url); mkdirSync(W, { recursive: true });
copyFileSync(new URL('@capacitor/core/dist/capacitor.js', M), new URL('capacitor.js', W));
for (const [a, b] of [['latin', 'gs-latin'], ['latin-ext', 'gs-ext']]) copyFileSync(new URL(`@fontsource/grandstander/files/grandstander-${a}-700-normal.woff2`, M), new URL(b + '.woff2', W));
const L = [['Capacitor', '@capacitor/core/LICENSE'], ['Grandstander', '@fontsource/grandstander/LICENSE'], ['Capgo Native Purchases (kaynak kodu: github.com/Cap-go/capacitor-native-purchases)', '@capgo/native-purchases/LICENSE']]; writeFileSync(new URL('lisanslar.txt', W), L.map(([n, p]) => `${n}\n\n${readFileSync(new URL(p, M), 'utf8').trim()}`).join('\n\n\n') + '\n');
