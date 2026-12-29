// Konuşurken virgül söylenmez: “süt ekmek iki kilo domates al” → “süt, ekmek, iki kilo domates al”.
// Yalnızca bütün kelimeleri tanınan ürün listelerine virgül koyar; tanımadığı bir kelime varsa metne dokunmaz.
import { fold } from './oku.js';
const S = s => new Set(s.split('|')), SAY = '\\d+(?:[.,/]\\d+)?|yarim|bir(?:kac|az)?|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on|an?|some|one|two|three|four|five|six|half|una?|unos|unas|dos|tres|cuatro|cinco|seis|medio|media|algo';
const BIRIM = 'kg|kilo|gr?|gram|lt?|litre|adet|tane|paket|kutu|sise|demet|kavanoz|dilim|koli|kasa|packs?|bottles?|cans?|tins?|jars?|bags?|bunch(?:es)?|loa(?:f|ves)|pints?|litres?|kilos?|box(?:es)?|dozen|cartons?|botes?|latas?|paquetes?|botellas?|bolsas?|litros?|cajas?|docenas?|barras?|manojos?';
const NICEL = new RegExp(`^(?:${SAY})$`), OLCU = new RegExp(`^(?:${BIRIM})$`);
const D = {
  tr: { ad: S('sut|ekmek|yumurta|su|peynir|meyve|sebze|deterjan|bez|mama|pirinc|bulgur|un|seker|tuz|yag|zeytinyagi|tereyagi|margarin|yogurt|ayran|kefir|domates|salatalik|sogan|sarimsak|biber|havuc|limon|elma|muz|portakal|mandalina|greyfurt|cilek|uzum|karpuz|kavun|maydanoz|dereotu|roka|marul|kiyma|tavuk|balik|et|kusbasi|sucuk|salam|sosis|pastirma|zeytin|bal|recel|pekmez|tahin|cay|kahve|kakao|cikolata|biskuvi|kraker|cips|gofret|kola|gazoz|soda|sampuan|sabun|havlu|pecete|mendil|sunger|poset|maya|salca|ketcap|mayonez|hardal|sirke|baharat|nane|kekik|karabiber|kimyon|irmik|nisasta|krema|kasar|lor|labne|ceviz|findik|fistik|badem|cekirdek|misir|bezelye|nohut|fasulye|mercimek|makarna|eriste|sehriye|mantar|avokado|kiraz|seftali|kayisi|erik|armut|nar|incir|kivi|ananas|patates|patlican|kabak|ispanak|pirasa|lahana|karnabahar|brokoli|enginar|bamya|kereviz|turp|pancar|simit|pogaca|yufka|dondurma|tursu|hurma|pil|ampul|kibrit|parmesan|mozzarella|somon|hamsi|yulaf|granola'),
    bas: S('tozu|gogsu|kanadi|budu|ezmesi|sosu|torbasi|poseti|kagidi|havlusu|macunu|fircasi|corbasi|konservesi|kremasi|kremi|jeli|yumusaticisi|filtresi|folyosu|cipsi|dolmasi|sutu|suyu|yagi|unu|bezi|mamasi|eti|peyniri|deterjani|sabunu|salcasi|tursusu|receli|ekmegi|mendili|kumu|parlaticisi|tableti|sirkesi|sekeri|tuzu|cekirdegi|yapragi'),
    on: S('kuru|taze|beyaz|kirmizi|yesil|siyah|sari|mor|tam|yarim|yagli|yagsiz|light|laktozsuz|sekersiz|tuzsuz|kucuk|buyuk|sivi|islak|kati|kagit|donmus|kakaolu|cilekli|muzlu|sade|organik|kepekli|bugday|cavdar|kasar|toz|kup|dolmalik|sivri|carliston|kiraz|cherry') },
  en: { ad: S('milk|bread|butter|cheese|egg|flour|sugar|salt|oil|yogurt|yoghurt|tomato|tomatoe|potato|potatoe|onion|garlic|pepper|carrot|cucumber|lettuce|spinach|broccoli|mushroom|courgette|zucchini|lemon|lime|apple|banana|orange|grape|strawberry|strawberrie|blueberry|blueberrie|pear|peach|melon|avocado|juice|tea|coffee|water|rice|pasta|spaghetti|noodle|bean|lentil|chickpea|chicken|beef|pork|lamb|mince|ham|bacon|sausage|fish|salmon|tuna|cereal|porridge|oat|honey|jam|ketchup|mayonnaise|mayo|mustard|vinegar|biscuit|cookie|crisp|chocolate|nappy|nappie|diaper|wipe|shampoo|soap|detergent|toothpaste|tissue|sponge|foil|batterie|battery|yeast|cream|hummus|bagel|wrap|tortilla|celery|corn|pea'),
    cok: ['orange juice', 'apple juice', 'lemon juice', 'peanut butter', 'ice cream', 'toilet paper', 'toilet rolls?', 'kitchen (?:rolls?|paper)', 'olive oil', 'sunflower oil', 'washing powder', 'washing[- ]up liquid', 'dishwasher tablets?', 'fabric softener', 'bin bags?', 'baby (?:wipes?|food|milk|formula)', 'soy sauce', 'tomato (?:sauce|ketchup|puree|paste|soup)', 'cream cheese', 'cottage cheese', 'sour cream', '(?:coconut|oat|almond|soya?|rice|chocolate) milk', '(?:milk|dark|white|hot) chocolate', 'rice cakes?', 'chicken (?:breasts?|thighs?|wings?|nuggets?|stock|soup)', 'beef mince', 'minced beef', 'fish fingers?', 'bread rolls?', 'egg noodles?', 'sweet potatoe?s?', 'spring onions?', 'green beans?', 'baked beans?', 'kidney beans?', 'butter beans?', 'coffee beans?', 'tea ?bags?', 'peppercorns?', 'cat food', 'dog food', 'orange squash', 'hand soap', 'corn ?flakes', 'corn ?flour'],
    on: S('fresh|frozen|large|small|big|red|green|yellow|brown|white|black|whole|skimmed|semi-skimmed|wholemeal|sliced|grated|organic|plain|greek|cheddar|salted|unsalted|sparkling|self-raising|caster|cherry|tinned|more|some') },
  es: { ad: S('leche|pan|mantequilla|margarina|queso|huevo|harina|azucar|sal|aceite|yogur|yogure|tomate|patata|cebolla|ajo|pimiento|zanahoria|pepino|lechuga|espinaca|brocoli|champinon|champinone|calabacin|calabacine|limon|limone|manzana|platano|naranja|uva|fresa|pera|melocoton|melocotone|melon|melone|sandia|aguacate|zumo|te|cafe|agua|arroz|pasta|macarrone|espagueti|fideo|lenteja|garbanzo|alubia|judia|pollo|ternera|cerdo|jamon|pavo|chorizo|salchicha|pescado|salmon|atun|cereale|avena|miel|mermelada|ketchup|mayonesa|mostaza|vinagre|galleta|chocolate|panale|panal|toallita|champu|jabon|detergente|suavizante|servilleta|esponja|pila|levadura|nata|hielo|aceituna|nuece|almendra|maiz|guisante|carne|helado|cacao|lejia|perejil'),
    cok: ['papel (?:higienico|de cocina|de aluminio|film)', 'carne picada', 'pasta de dientes', 'pan (?:de molde|rallado|integral|tostado)', 'jamon (?:york|serrano|cocido|iberico)', 'tomate (?:frito|triturado)', 'patatas fritas', 'bolsas de basura', 'agua con gas', 'cola cao', 'comida (?:del?|para el) (?:perro|gato)'],
    son: S('fresco|fresca|rallado|rallada|integral|desnatada|semidesnatada|entera|frito|frita|verde|rojo|roja|blanco|blanca|negro|negra|congelado|congelada|natural|molido|molida|picada|picado|pequeno|pequena|grande|dulce|virgen|extra|cocido|cocida') },
};
for (const l of ['en', 'es']) D[l].cok = D[l].cok.map(x => new RegExp(`^${x}$`));
// Ardından yeni cümle başlayabilen fiiller
const FIILLER = 'yapalim|yapacagim|yapacagiz|yapsak|yiyelim|yesek|pisirelim|pisirecegim|istiyor|istiyorum|cekti|bitti|bitmis|kalmadi|kalmamis|lazim|al|alalim|aldim|aldik|ekle|var|gidiyor|gidiyoruz|gidecek|gidecegiz|olacak', FIIL = new RegExp(`(?<![a-z])(${FIILLER})(?= )`, 'g'), FIILI = new RegExp(`^(?:${FIILLER})$`);
const YUM = { g: 'k', b: 'p', d: 't' };
function trKok(w) { // “sütü” → süt, “ekmeği” → ekmek, “suyu” → su
  for (const e of [/(?:l[ae]r)?[ys]?[iu]$/, /l[ae]r$/]) { const k = w.replace(e, ''); if (k !== w && k.length > 1) for (const a of [k, k.slice(0, -1) + (YUM[k.at(-1)] || k.at(-1)), w.slice(0, -1)]) if (a !== w && D.tr.ad.has(a)) return a; } return null;
}
// Kelimeleri ürünlere böler: her ürünün başladığı kelime sırası. Tanınmayan kelime varsa null.
function urunler(w, lang, bilinen) {
  const L = D[lang] || D.en, bas = []; let i = 0;
  const cogul = x => L.ad.has(x) || L.ad.has(x.replace(/s$/, '')) || L.ad.has(x.replace(/es$/, ''));
  while (i < w.length) {
    const b = i; if (NICEL.test(w[i]) && i + 1 < w.length) i++; if (i > b && OLCU.test(w[i]) || OLCU.test(w[i]) && i + 1 < w.length) { i++; if (/^(?:of|de)$/.test(w[i])) i++; } if (i >= w.length) return null;
    let n = 0; for (let k = Math.min(4, w.length - i); k > 0 && !n; k--) { const s = w.slice(i, i + k).join(' '); if (bilinen.has(s) || k > 1 && L.cok?.some(r => r.test(s))) n = k; }
    if (lang === 'tr') { // “domates salçası”, “çöp torbası”: ikinci kelime ekliyse tek ürün
      let j = i; while (L.on.has(w[j]) && j + 1 < w.length && (!L.ad.has(w[j]) || trKok(w[j + 1]) || L.bas.has(w[j + 1]))) j++;
      const yalin = L.ad.has(w[j]), ekli = !yalin && trKok(w[j]), sonra = w[j + 1]; if (!n || j > i || !ekli) { if (!ekli && sonra && !FIILI.test(w[j]) && (L.bas.has(sonra) || yalin && !L.ad.has(sonra) && trKok(sonra))) n = Math.max(n, j - i + 2); else if (yalin || ekli) n = Math.max(n, j - i + 1); }
    } else if (!n) {
      let j = i; if (L.on) while (L.on.has(w[j]) && j + 1 < w.length) j++; if (cogul(w[j])) { n = j - i + 1; if (lang === 'es') { if (w[i + n] === 'de' && w[i + n + 1]) n += 2; while (L.son.has(w[i + n]?.replace(/s$/, ''))) n++; } }
    }
    if (!n) return null; bas.push(b); i += n;
  }
  return bas;
}
const ONCE = { tr: /^(?:(?:hadi|haydi|lutfen|bugun|yarin|aksama|marketten|eve|bize|bana|bir de|ayrica) )*(?:(?:alisveris )?listes?(?:ine|ye|inden|den) )?/, en: /^(?:(?:please|can you|could you|don't forget to|remember to|also|and) )*(?:(?:buy|get|pick up|add|put|take|remove)|(?:i|we)(?: also)? (?:need(?: to (?:buy|get))?|bought|got|have run out of)|we're out of|(?:i've|we've) (?:bought|got|run out of)|out of|shopping(?: list)?) /, es: /^(?:(?:por favor|tambien|y) )*(?:(?:hay que |tenemos que |tengo que )?compra(?:r|d|me)?|necesit(?:o|amos)|(?:nos |me )?faltan?|anade|anadir|apunta|pon|quita|borra|(?:ya )?he comprado|(?:ya )?hemos comprado|lista de la compra) / };
const SONRA = { tr: / (?:(?:da |de )?(?:(?:alisveris )?listes?(?:ine|ye|inden|den) )?(?:al(?:ir misin|sana|alim|iver|ayim|inacak|insin|dim|dik|mam lazim|mamiz lazim|mak lazim|mayi unutma|mali(?:yim|yiz)?|acagim|acagiz)?|lazim|gerek(?:iyor|li)?|bitti|bitmis|bitiyor|kalmadi|kalmamis|ekle(?:r misin|yelim)?|yaz(?:ar misin)?|koy(?:ar misin)?|cikar(?:ir misin)?|sil(?:er misin)?))(?: lutfen)?$/, en: / (?:to|on|from|off) (?:the |my |our )?(?:shopping |grocery )?list(?: please)?$| please$/, es: / (?:a|en|de) la lista(?: de la compra)?(?: por favor)?$| por favor$/ };
const DUSER = / (?:(?:da |de )?al(?:dim|dik)|cikar(?:ir misin)?|sil(?:er misin)?)(?: lutfen)?$|^(?:remove|take)|(?:^| )(?:bought|got|out) |^(?:quita|borra)|comprado /; // bunlar listeye eklemez, düşürür (“out of” hariç)
const bil = ({ items = [], dishes = [] }) => new Set([...items.map(i => i.title), ...dishes.flatMap(d => d.items || [])].map(x => fold(String(x ?? '')).trim()).filter(x => x && x.split(' ').length < 4));
// Parça baştan sona ürün listesiyse her ürünün yeri: { fiil, ekle, l: [[baş, son]] }. Değilse null.
function coz(o, lang, bilinen) {
  const f = fold(o), g = f.trim(), bosluk = f.length - f.trimStart().length; if (!ONCE[lang] || f.length !== o.length || !g || g.length > 900) return null;
  const a = ONCE[lang].exec(g)?.[0].length || 0, z = SONRA[lang].exec(g)?.index ?? g.length, l = []; if (a >= z) return null;
  for (const m of g.slice(a, z).matchAll(/(?:(?!\s(?:ve|and|y|e|&)\s|,)[^])+/g)) { // “ve” ve virgülle bağlananlar zaten ayrı
    const h = m[0].replace(/^\s*(?:(?:ve|and|y|e|&)\s+)?/, ''), t = a + m.index + m[0].length - h.length, w = [...h.matchAll(/\S+/g)]; if (!w.length) continue;
    const b = urunler(w.map(x => x[0].replace(/'(?:[ysn]?[iu])$/, '')), lang, bilinen); if (!b) return null;
    b.forEach((k, n) => { const son = w[(b[n + 1] ?? w.length) - 1]; l.push([bosluk + t + w[k].index, bosluk + t + son.index + son[0].length]); });
  }
  return l.length ? { fiil: z < g.length && !/^ (?:lutfen|please|por favor)$/.test(g.slice(z)) || lang !== 'tr' && a > 0, ekle: !DUSER.test(g) || /\bout of /.test(g), l } : null;
}
// “süt almam lazım”, “leche, pan y huevos”: alışverişe eklenecek ürünler. Fiil yoksa metnin tamamı en az iki ürün olmalı (tek).
export function urunListe(o, ctx, tek) { const c = coz(o.replace(/[\s.!?…]+$/, ''), ctx.lang || 'tr', bil(ctx)); return c?.ekle && (c.fiil || tek && c.l.length > 1) ? c.l.map(([a, b]) => o.slice(a, b)) : null; }
// Fiilden sonra başlayan ikinci cümle: “akşama köfte yapalım kıyma al”, “süt bitti ekmek bitti”, “partisi var hediye alalım”
const EYLEM = /^(?:[^\s']+ ){1,3}(?:al(?:alim|sin|inacak|mayi unutma)|getir(?:sin|elim|ecek|ilecek|meyi unutma)|gotur(?:sun|elim|ecek|ulecek|meyi unutma)|hazirla(?:yalim|sin|nacak)|giysin|giyecek|ode(?:yelim|necek))$/;
const IKINCI = { en: / (?:and )?(?=(?:buy|get|we need|we also need) )/g, es: / (?:y )?(?=(?:compra(?:r)?|hay que comprar|necesitamos|faltan?) )/g };
function ayir(p, lang, bilinen) {
  const f = fold(p); if (f.length !== p.length || coz(p, lang, bilinen)) return p;
  if (lang !== 'tr') { for (const m of f.matchAll(IKINCI[lang])) if (m.index > 3 && coz(p.slice(m.index + m[0].length), lang, bilinen)?.fiil) return p.slice(0, m.index) + ', ' + p.slice(m.index + m[0].length); return p; }
  let r = p; for (const m of [...f.matchAll(FIIL)].reverse()) { const k = m.index + m[0].length, ilk = r.slice(k).split(',')[0]; if (ilk.trim() && (coz(ilk, lang, bilinen)?.fiil || /^(?:var|gid|olacak)/.test(m[1]) && EYLEM.test(fold(ilk).trim()))) r = r.slice(0, k) + ',' + r.slice(k); } // sondan başa: eklenen virgül öncekilerin yerini kaydırmaz
  return r;
}
export function virgul(text, ctx) {
  const lang = ctx.lang || 'tr'; if (!ONCE[lang] || text.length > 600) return text; const bilinen = bil(ctx);
  return text.split(/(\n|[.;!?…]+(?=\s|$))/).map((p, i, l) => {
    if (i % 2 || !p.trim()) return p; const tek = l.length < 3 || l.length === 3 && !l[2].trim();
    return ayir(p, lang, bilinen).split(/(,\s+)/).map((q, j, m) => { if (j % 2) return q; const c = coz(q, lang, bilinen); if (!c || !c.fiil && !tek && m.length < 2) return q; let r = q; for (const [, b] of c.l.slice(0, -1).reverse()) if (/^ (?!(?:ve|and|y|e|&) )/i.test(r.slice(b))) r = r.slice(0, b) + ',' + r.slice(b); return r; }).join('');
  }).join('');
}
