// Mikrofon: konuşma metninin birleştirilmesi ve virgülsüz cümlelerin okunması. node --test ses.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
const olaylar = []; globalThis.PF_SES = { durum: async () => ({ var: true, telefonda: true }), basla: async o => { olaylar.push(['basla', o]); if (globalThis.HATA) throw Object.assign(new Error(HATA), { code: HATA }); return { no: ++no, telefonda: true }; }, bitir: async () => { olaylar.push(['bitir']); }, vazgec: async () => { olaylar.push(['vazgec']); }, addListener: (_, f) => { soyle = f; } }; let no = 0, soyle;
const { birles, ek, tam, basla, bitir, iptal, state, hazir } = await import('../app/www/js/ses.js'), { read } = await import('../app/www/js/oku.js'), { virgul } = await import('../app/www/js/soz.js');
const dinle = l => tam(l.reduce((s, [m, kesit, ara]) => birles(s, m, kesit, ara), { sabit: '', son: '', kes: false }));

test('art arda gelen metin kendini düzeltir, tekrarlanmaz', () => {
  assert.equal(dinle([['yarın'], ['Yarın saat'], ['Yarın saat beş'], ['Yarın saat 5’te dişçi var']]), 'Yarın saat 5’te dişçi var');
  assert.equal(dinle([['yar'], ['Yarın']]), 'Yarın'); // ilk kelime de düzelebilir
});
test('duraklamadan sonra metin baştan başlasa da önceki kelimeler kaybolmaz', () => {
  assert.equal(dinle([['Süt'], ['Süt', true], ['Ekmek'], ['Ekmek', true], ['Yumurta al']]), 'Süt, Ekmek, Yumurta al');
  assert.equal(dinle([['Yarın saat 5’te dişçi var.', true], ['Akşama'], ['Akşama köfte yapalım.']]), 'Yarın saat 5’te dişçi var. Akşama köfte yapalım.');
  assert.equal(dinle([['Yarın saat 5’te dişçi var'], ['Süt', false, 200], ['Süt al']]), 'Yarın saat 5’te dişçi var. Süt al'); // kesit işareti gelmese de
  assert.equal(dinle([['Süt'], ['Ekmek al', false, 2100]]), 'Süt, Ekmek al');
});
test('duraklamadan sonra metin birikerek gelirse ikiye katlanmaz', () => { assert.equal(dinle([['Süt ekmek', true], ['Süt ekmek yumurta'], ['Süt ekmek yumurta al', true]]), 'Süt ekmek yumurta al'); });
test('boş sonuç söylenenleri silmez', () => { assert.equal(dinle([['Süt al'], ['', true]]), 'Süt al'); });
test('kutudaki yazının sonuna eklenir', () => { assert.equal(ek('süt', 'ekmek al'), 'süt, ekmek al'); assert.equal(ek('Yarın saat beşte dişçi var', 'süt al'), 'Yarın saat beşte dişçi var. süt al'); assert.equal(ek('', 'süt'), 'süt'); assert.equal(ek('Süt,', 'ekmek'), 'Süt, ekmek'); });

test('oturum: metin akar, bitince haber verir, eski oturumun cevabı sayılmaz', async () => {
  await hazir('tr'); assert.equal(state.var, true); let metin, son; olaylar.length = 0;
  await basla('tr', { once: 'süt', ipucu: ['Deniz'], yaz: s => { metin = s; }, bitti: (...a) => { son = a; } }); assert.equal(state.on, true); assert.deepEqual(olaylar[0][1].ipucu, ['Deniz']); assert.equal(olaylar[0][1].dil, 'tr-TR');
  soyle({ no: no - 1, metin: 'eski' }); assert.equal(metin, undefined); soyle({ no, metin: 'ekmek al' }); assert.equal(metin, 'süt, ekmek al');
  bitir(); assert.equal(state.son, true); assert.equal(olaylar.at(-1)[0], 'bitir'); soyle({ no, metin: 'ekmek alalım' }); soyle({ no, bitti: true, hata: '' }); assert.deepEqual(son, ['süt, ekmek alalım', 'tamam']); assert.equal(state.on, false);
});
test('oturum: ses duyulmazsa, izin yoksa ve vazgeçilince', async () => {
  let son = null; const o = { once: 'süt', yaz() {}, bitti: (...a) => { son = a; } };
  await basla('tr', o); soyle({ no, bitti: true, hata: 'kAFAssistantErrorDomain 1110' }); assert.deepEqual(son, ['süt', 'sessiz']);
  await basla('tr', o); soyle({ no, bitti: true, hata: 'kLSRErrorDomain 201' }); assert.deepEqual(son, ['süt', 'hata']);
  globalThis.HATA = 'izin'; await basla('tr', o); assert.deepEqual(son, ['süt', 'izin']); globalThis.HATA = null;
  son = null; await basla('tr', o); iptal(); soyle({ no, metin: 'geç' }); assert.equal(son, null); assert.equal(state.on, false); assert.equal(olaylar.at(-1)[0], 'vazgec');
});

const ctx = lang => ({ now: '2026-12-29T12:00', children: [{ id: 'D', name: 'Deniz' }], members: [{ id: 'A', name: 'Ayşe' }], me: 'A', lang, items: [{ id: 'i1', title: 'Süt' }, { id: 'i2', title: 'Ekmek' }, { id: 'i3', title: 'Turşu' }], meals: [], dishes: [] });
const oku = (l, m) => read(m, ctx(l)).map(x => [x.kind + (x.op ? ':' + x.op : ''), x.title, x.date?.slice(5), x.time].filter(Boolean).join(' '));
const SOZ = [
  ['tr', 'süt ekmek yumurta al', 'item Süt', 'item Ekmek', 'item Yumurta'], ['tr', 'süt ekmek yumurta', 'item Süt', 'item Ekmek', 'item Yumurta'], ['tr', 'iki kilo domates bir litre süt ve ekmek al', 'item İki kilo domates', 'item Bir litre süt', 'item Ekmek'],
  ['tr', 'domates salçası biber elma suyu al', 'item Domates salçası', 'item Biber', 'item Elma suyu'], ['tr', 'çöp torbası bulaşık deterjanı lazım', 'item Çöp torbası', 'item Bulaşık deterjanı'], ['tr', 'kakaolu süt al', 'item Kakaolu süt'],
  ['tr', 'yumurta turşu ekmek al', 'item Yumurta', 'item Turşu', 'item Ekmek'], ['tr', 'yumurta almam lazım', 'item Yumurta'], ['tr', 'süt bitti yumurta bitti', 'item Süt', 'item Yumurta'], ['tr', 'alışveriş listesine yumurta peynir yaz', 'item Yumurta', 'item Peynir'],
  ['tr', 'sütü ekmeği aldım', 'item:done Süt', 'item:done Ekmek'], ['tr', 'sütü aldım ekmeği de aldım', 'item:done Süt', 'item:done Ekmek'], ['tr', 'sütü aldım yumurta lazım', 'item:done Süt', 'item Yumurta'],
  ['tr', 'akşama köfte yapalım kıyma soğan al', 'meal Köfte 12-29', 'item Kıyma', 'item Soğan'], ['tr', 'canım pilav istiyor pirinç al', 'meal Pilav 12-29', 'item Pirinç'], ['tr', 'balık ekmek yiyelim', 'meal Balık ekmek 12-29'],
  ['tr', 'yarın on birde toplantı var', 'event Toplantı 12-30 11:00'], ['tr', 'cuma günü saat on dörtte aşı', 'event Aşı 01-01 14:00'], ['tr', "Yarın saat 5'te Deniz'in diş hekimi var", 'event Diş hekimi 12-30 17:00'],
  ['tr', "cumartesi günü Deniz'in doğum günü partisi var hediye alalım", 'event Doğum günü partisi 01-02', 'task Hediye alalım 01-02'],
  ['es', 'comprar leche pan huevos', 'item Leche', 'item Pan', 'item Huevos'], ['es', 'compra pan de molde leche desnatada y papel higiénico', 'item Pan de molde', 'item Leche desnatada', 'item Papel higiénico'], ['es', 'esta noche tortilla y compra huevos', 'meal Tortilla 12-29', 'item Huevos'],
  ['en', 'we need milk bread butter', 'item Milk', 'item Bread', 'item Butter'], ['en', 'I need to buy orange juice and peanut butter', 'item Orange juice', 'item Peanut butter'], ['en', "let's have tacos tonight and buy mince", 'meal Tacos 12-29', 'item Mince'],
];
for (const [l, m, ...b] of SOZ) test(`${l}: ${m}`, () => assert.deepEqual(oku(l, m), b));
test('tanınmayan kelime varsa metne dokunulmaz', () => { for (const x of ['süt zımbırtı ekmek al', 'Çocuklarımızın yanında su süt getirmesi gerekiyor', 'Deniz yarın müzeye gidiyor', 'Ayın birinde toplantı']) assert.equal(virgul(x, ctx('tr')), x); });
test('uzun ve tuhaf metin okumayı yavaşlatmaz', () => { for (const x of ['al ', 'süt al ', 'var ', 'süt ve ', 'taze ', 'bir ', 'aldım ']) { const t = performance.now(); read(x.repeat(Math.floor(590 / x.length)), ctx('tr')); assert.ok(performance.now() - t < 1500, x); } });
