// Yemek listesi: “canım pilav istiyor”, “akşama köfte yapalım”, yapıştırılan haftalık menü. Alışveriş listesinden düşme: “sütü aldım”.
// Hepsi telefonda, kurallarla çalışır. Bir yemeğin malzemesi bir kez yazılır, sonra hatırlanır.
import { fold, scan, dowOf, DRE, MRE, LONGD } from './oku.js'; import { addDays, dow, weekStart } from './tarih.js';

/* ---------- sözlük ---------- */
const YEMEK = new RegExp('(?<![a-z])(?:' + [
  'corba|pilav|makarna|kofte|tavuk|tavug|balik(?![a-z])|baligi|dolma(?:si)?(?![a-z])|sarma(?:si)?(?![a-z])|borek|boreg|manti(?:si)?(?![a-z])|lahmacun|pide(?:si)?(?![a-z])|kebap|kebab|doner(?![a-z])|menemen|omlet|yumurta|karniyarik|imam ?bayildi|musakka|guvec|turlu(?:su)?(?![a-z])|fasulye|nohut|mercimek|bulgur|barbunya|bamya|ispanak|patlican|kabak|lazanya|spagetti|eriste|salata|cacik|gozleme|kisir(?![a-z])|tantuni|iskender|sote|kavurma|izgara|et(?![a-z])|kiyma|somon|hamsi|levrek|cipura|patates|kizartma|pure(?:si)?(?![a-z])|puf ?borek|tost|sandvic|krep|pankek|kek(?:i)?(?![a-z])|kurabiye|dondurma|tatli(?:si)?(?![a-z])|sutlac|baklava|kunefe|muhallebi|puding|asure|helva|tarhana|ezogelin|pisi(?![a-z])|simit|pogaca|zeytinyagli|enginar|pirasa|karnabahar|brokoli|lahana|kapuska|semizotu|hunkar ?begendi|pasta(?:si)?(?![a-z])|kahvalti(?![a-z])',
  'arroz|macarron|espagueti|lentejas|garbanzos|cocido|sopa|caldo|pollo|pescado|merluza|bacalao|tortilla|croquetas|albondigas|ensalada|gazpacho|salmorejo|hamburguesa|lasana|canelones|empanad|patatas|huevos|carne|filete|ternera|cerdo|judias|alubias|verduras|menestra|guiso|estofado|fideu|fideos|calamares|gambas|bocadillo|helado|crepes|churros|pisto|fabada|pure de',
  'rice|spaghetti|bolognese|lasagn[ae]|soup|chicken|fish|salmon|roast|curry|stir[- ]?fry|pizza|(?:ham)?burger|tacos?(?![a-z])|fajitas|chill?i|sausage|mash|pies?(?![a-z])|stew|casserole|risotto|noodle|omelette|eggs?(?![a-z])|salad|potato|nuggets|meatball|mac (?:and|n|&) cheese|macaroni|pancake|waffle|steak|lamb|beef|pork|toast|sandwich|quiche|paella|ramen|sushi|dumpling|lentil|chickpea|wraps?(?![a-z])|enchilada|gnocchi|ravioli|pesto|moussaka|cous ?cous|porridge|veggies'].join('|') + ')');
const URUN = new RegExp('(?<![a-z])(?:' + ['sut|ekme[kg]|su(?:yu)?|peynir|meyve|sebze|deterjan|bez|mama|pirin[c]|un|seker|tuz|yag|tereyag|yogur|ayran|domates|salatali[kg]|sogan|sarimsa[kg]|biber|havu[c]|limon|elma|muz|portakal|mandalina|cile[kg]|uzum|karpuz|kavun|maydanoz|dereotu|marul|sucu[kg]|salam|sosis|zeytin|bal|recel|cay|kahve|kakao|cikolata|biskuvi|cips|kola|soda|sampuan|sabun|macun|kagi[td]|havlu|pecete|mendil|sunger|poset|maya|salca|ketcap|mayonez|sirke|baharat|nane|kekik|karabiber|irmik|nisasta|krema|kasar|ceviz|findi[kg]|badem|misir|bezelye|mantar|avokado|kiraz|seftali|kayisi|erik|armut|nar|incir|zeytinyag|kefir|kiyma|tursu|hardal|ispana[kg]|patates|patlican|kaba[kg]',
  'milk|bread|butter|cheese|flour|sugar|salt|oil|yogh?urt|tomato|onion|garlic|pepper|carrot|lemon|apple|banana|orange|juice|tea|coffee|nappies|wipes|shampoo|soap|detergent|toilet (?:paper|roll)|cereal|ham|bacon|water', 'leche|pan|mantequilla|queso|harina|azucar|sal|aceite|tomate|cebolla|ajo|pimiento|zanahoria|manzana|platano|naranja|zumo|te|cafe|panales|toallitas|champu|jabon|papel higienico|jamon|galletas|agua'].join('|') + ')(?:l[ae]r|e?s)?(?:\'?[yn]?[iu]|s[iu])?(?![a-z])');
// Yemek adı geçse de yemek planı olmayanlar: “kek satışı”, “pizza party”, “taller de cocina”
const DEGIL = /satis|parti(?:si)?(?![a-z])|kermes|gun[iu](?![a-z])|kursu|atolye|parasi|ucret|tarif|siparis|restoran|\b(?:sale|stall|party|night|class|club|competition|money|school|fair|project|trip|recipe|restaurant|birthday|fiesta|concurso|venta|clase|taller|cole|excursion|receta|restaurante|cumple\w*)\b/;
const BASKA = /tatil|deniz|uyku|uyu|gez|sinema|alisveris|oyun|bisiklet|telefon|tablet|kitap|kedi|kopek|araba|para(?![a-z])|cocu[kg]|ne(?![a-z])|hicbir|\b(?:holiday|walk|break|nap|film|movie|nothing|something|bike|phone|vacaciones|siesta|paseo|peli\w*|cine|playa|nada|algo|dormir)\b/;
const TEMEL = /^(?:tuz|su|kara ?biber|pul biber|baharat(?:lar)?|nane|kekik|kimyon|(?:sivi|aycicek) ?yag[i]?|zeytin ?yagi|salt|water|(?:black )?pepper|(?:olive |cooking )?oil|spices?|sal|agua|pimienta|aceite(?: de oliva)?|especias)$/; // çoğu evde olur, işaretsiz gelir
const TEK = /^(?:biraz|bir|soyle|guzel|cok|bol|da|de|some|an?|the|un poco de|una?|unos|unas|el|la|los|las)\s+/;
const temiz = s => { let a = s.trim().replace(/^[\s\-•*·▪:]+|[\s,.;:!?\-]+$/g, ''); for (let m; (m = TEK.exec(fold(a))) && m[0].length < a.length;) a = a.slice(m[0].length); return a; };
const buyuk = (s, lang) => s && s[0].toLocaleUpperCase(lang === 'tr' ? 'tr' : undefined) + s.slice(1), esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ---------- ürün ve malzeme ---------- */
// “2 kg pirinç”, “Pirinç (1 paket)” ve “pirinç” aynı ürün sayılır
export const urun = s => fold(String(s ?? '')).replace(/\([^)]*\)/g, ' ').trim().replace(/^(?:\d+(?:[.,/]\d+)?|yarim|bir|iki|uc|dort|bes|one|two|three|half an?|dos|tres|medio|media)\s*(?:(?:kg|kilo|gr?|gram|lt?|litre|ml|cl|adet|tane|paket|kutu|sise|demet|bardak|kasik|dis|dilim|packs?|bottles?|cans?|tins?|bunch(?:es)?|loa(?:f|ves)|pints?|litres?|grams?|botes?|latas?|paquetes?|botellas?|kilos?|litros?|gramos?|docena)(?![a-z])\.?\s*(?:of |de )?)?(?=\S)/, '').replace(/\s+/g, ' ').trim();
export const bol = s => String(s ?? '').split(/\s*[,;\n•]\s*|\s+(?:ve|and|y|&|\+)\s+/i).map(temiz).filter(x => x.length > 1).slice(0, 20);
const anahtar = s => fold(String(s ?? '')).replace(/\([^)]*\)/g, ' ').replace(/[^\p{L}\d]+/gu, ' ').trim();
export const evde = t => TEMEL.test(urun(t));
// Yazılan malzemeleri listeye katar; aynısı ikinci kez girmez
export function kat(ing, yazi, lang) { const out = [...(ing || [])]; for (const x of bol(yazi)) if (!out.some(m => urun(m.t) === urun(x))) out.push({ t: buyuk(x.slice(0, 40), lang), on: !evde(x) }); return out.slice(0, 30); }
const yemegi = (title, dishes) => { const k = anahtar(title); return k ? dishes.filter(d => anahtar(d.title) === k).sort((a, b) => (b.upd || 0) - (a.upd || 0))[0] : undefined; };
// Hatırlanan malzemeler: [{ t, on, ev }]. on: alışverişe gitsin; ev: evde bulunur. “Tavuk, pilav” gibi yazılınca her yemeğinki toplanır.
export function malzeme(title, dishes = []) {
  const tam = yemegi(title, dishes), out = []; for (const d of tam ? [tam] : bol(title).map(x => yemegi(x, dishes)).filter(Boolean)) for (const t of d.items || []) if (!out.some(m => urun(m.t) === urun(t))) { const ev = !!d.home?.includes(t); out.push({ t, on: !ev && !evde(t), ...(ev ? { ev } : {}) }); } return out;
}
// İşaretli malzemeler alışveriş kaydına, hepsi hafızaya döner. ekli: aynı anda ayrıca eklenen ürünlerin adları
export function malzemeKayit(yemekler, d, uid, ekli = []) {
  const liste = new Set([...d.items.filter(i => !i.done).map(i => i.title), ...ekli].map(urun)), urunler = [], hafiza = new Map(), dishes = d.dishes || [];
  for (const { title, ing = [] } of yemekler) {
    for (const m of ing) if (m.on && !liste.has(urun(m.t))) { liste.add(urun(m.t)); urunler.push({ id: uid('i'), k: 'item', title: m.t }); }
    const ad = title.trim(), k = anahtar(ad), eski = hafiza.get(k) || yemegi(ad, dishes), items = ing.map(m => m.t), home = ing.filter(m => m.ev).map(m => m.t), ayniMi = l => l.length === items.length && l.every((x, i) => x === items[i]);
    if (!k || (eski ? ayniMi(eski.items || []) : !items.length || ayniMi(malzeme(ad, dishes).map(m => m.t)))) continue;
    hafiza.set(k, { ...(eski || { id: uid('d'), k: 'dish' }), title: ad, items, home: home.length ? home : undefined });
  }
  return [...urunler, ...hafiza.values()];
}

/* ---------- “canım pilav istiyor”, “let's have tacos tonight”, “me apetece arroz” ---------- */
function yemekMi(s, { lang, dishes = [] }) {
  const f = anahtar(s); if (!f || f.split(' ').length > 6 || DEGIL.test(f)) return false; if (dishes.some(d => anahtar(d) === f)) return true;
  return bol(s).some(p => { const w = anahtar(p); if (lang !== 'tr') return YEMEK.test(w) || /^(?:pasta|gambas)\b/.test(w); const l = w.split(' '), son = l.at(-1); return YEMEK.test(son) || YEMEK.test(l.slice(-2).join(' ')) && /^(?:bayildi|begendi|borek|ekmek$)/.test(son) || l.length > 1 && /^yemeg[iu]$/.test(son) && (YEMEK.test(l.at(-2)) || /^(?:sebze|tencere)$/.test(l.at(-2))); }); // Türkçede yemeğin adı sondadır: “kek satışı” yemek değildir
}
const serbest = (s, n, lang) => { const f = anahtar(s); return !!f && f.split(' ').length <= n && !DEGIL.test(f) && !BASKA.test(f) && !(lang === 'tr' && /(?:m[ae]k|[dt][ae])$/.test(f)) && !/\b(?:erken|gec|birlikte|beraber|yemek|bir ?seyler?)\b/.test(f) && !/^(?:[a-z]+[aei]r(?:se|me|nos)?|to [a-z]+|[a-z]+ing)\b/.test(f); };
const OGUN = /(?<![a-z])(?:(?:bu )?aksam(?:a|lik)?(?: yemeg(?:i|ine|inde))?|ogle(?:n|ye|ne)?(?: yemeg(?:i|ine|inde))?|yemege|yemekte|sofraya|for (?:dinner|tea|lunch|supper)|(?:dinner|lunch|supper)(?=\s*(?::|-|is\b))|tonight|(?:para |de |a )?(?:la )?(?:cena|cenar|comida|almuerzo|almorzar)|esta noche)(?![a-z])/g;
const KIM = 'cocuklar|esim|kocam|karim|babam|annem|kizim|oglum|misafirler|herkes|ben|biz', NEED = 1, HER = 0; // NEED: sözlükte olmalı
const KALIP = {
  tr: [[/^(?:benim |bizim |cok |[a-z']+n[iu]n |[a-z']+[iu]n )*can(?:im|imiz|i|lari) (?:cok |yine |bugun )*(.+?)(?: yemek)? (?:cekti|cekiyor|ceker)(?: ya| valla)?$/, HER, 4], [/^(?:benim |bizim |cok |[a-z']+n[iu]n |[a-z']+[iu]n )*can(?:im|imiz|i|lari) (?:cok |yine |bugun )*(.+?)(?: yemek)? (?:istiyor|istedi)(?: ya| valla)?$/, HER, 2],
    [new RegExp(`^(?:(?:benim |bizim |[a-z']+[iu]n )?can(?:im|imiz|i|lari) |(?:${KIM}) )?(?:cok |yine |bugun )*(.+?)(?: yemek)? (?:isti?yor(?:lar|um|uz)?|istedi(?:ler|m|k)?)(?: ya)?$`), NEED],
    [/^(?:(?:biz|ben|hadi|haydi) )*(.+?)(?: m[iu])? (?:yap(?:alim|sak|sam|ayim|acagim|acagiz|iyorum|iyoruz|ar misin|sana|ariz|arim)|olsun|var|soyleyelim|soylesek|hazirla(?:yalim|yayim|yacagim))(?: m[iu])?$/, NEED],
    [/^(?:(?:biz|ben|hadi|haydi) )*(.+?)(?: m[iu])? (?:pisir(?:elim|eyim|ecegim|ecegiz|sek|sem|iyorum|iyoruz|ir misin|iriz)|yi(?:yelim|yecegiz|yoruz)|yesek|yeriz)(?: m[iu])?$/, HER, 4],
    [/^(?:yemek (?:listesine|planina)|menuye) (.+?)(?: (?:ekle|yaz|koy)(?:r misin|ar misin|yalim|alim|yelim)?)?$/, HER, 8], [/^(.+?)(?:'?y?[iu])? (?:yemek (?:listesine|planina)|menuye) (?:ekle|yaz|koy)(?:r misin|ar misin|yalim|alim|yelim)?$/, HER, 8]],
  en: [[/^(?:i|we)(?:'m|'re| am| are)? (?:really |so |just )*(?:craving|fancy(?:ing)?|feel(?:ing)? like)(?: having| eating)? (.+)$/, HER, 4], [/^(?:i|we)(?:'d| would| could)? (?:really )?(?:love|like|murder|want)(?: to (?:have|eat))? (.+)$/, NEED],
    [/^(?:(?:the )?(?:kids|children|boys|girls|he|she|they|husband|wife|mum|dad) )?(?:really )?(?:wants?|fanc(?:y|ies)|(?:is|are) craving|(?:has |have )?asked for|would like|'d like)(?: to (?:have|eat))? (.+)$/, NEED],
    [/^(?:(?:let's|lets|shall we|can we|could we|we could|we should|how about we|we'll|we will|i'll|i will|we're|we are|i'm|i am) )?(?:have|having|make|making|do|doing|eat|eating|order|ordering)(?: in)? (.+)$/, NEED], [/^(?:(?:let's|lets|shall we|can we|we could|we'll|i'll|i will|we're|i'm) )?cook(?:ing)? (.+)$/, HER, 4], [/^(?:how|what) about (.+)$/, NEED],
    [/^(?:add|put) (.+?) (?:to|on|in) (?:the |our |my )?(?:meal (?:plan|list)|menu)$/, HER, 8]],
  es: [[/^(?:a )?(?:(?:mi|nosotros|los peques|los ninos) )?(?:me|nos|le|les) (?:apetece|apetecen|apeteceria)(?: mucho)?(?: comer| cenar)? (.+)$/, HER, 4], [/^(?:tengo|tenemos|tiene) antojo de (?:comer |cenar )?(.+)$/, HER, 4], [/^(?:tengo|tenemos|tiene) (?:muchas )?ganas de (?:comer |cenar )?(.+)$/, NEED],
    [/^(?:(?:los (?:ninos|peques)|el nino|la nina) )?(?:quiere|quieren|quiero|queremos|ha pedido|han pedido)(?: comer| cenar)? (.+)$/, NEED],
    [/^(?:(?:vamos a|podemos|podriamos|voy a|y si) )?(?:hacer|haremos|hacemos|hago|hagamos|hare|preparar|preparamos|cocinar|cocinamos|cocinare|cenar|cenamos|cenaremos|cenemos|comer|comemos|comeremos|pedir|pedimos|pidamos|hay|toca) (.+)$/, NEED],
    [/^(?:pon|anade|apunta) (.+?) (?:en|al?) (?:el |la )?(?:menu|lista de (?:comidas|cenas))$/, HER, 8]],
};
// Kesilen yerleri ve baştaki/sondaki noktalamayı atar; özgün ve sade metin aynı hizada kalır
function sade(o, f, cuts) {
  let a = '', b = ''; for (let i = 0; i < f.length; i++) { const bos = /[\s\u0001\ufe0f\u200d"()¿¡]/.test(f[i]) || cuts.some(([x, y]) => i >= x && i < y); if (!bos) { a += o[i]; b += f[i]; } else if (b && !b.endsWith(' ')) { a += ' '; b += ' '; } }
  const s = /^[\s,.;:!?\-]*(?:icin )?(?:(?:lutfen|please|por favor|askim|hayatim|tatlim|love|carino|hey|anne|baba|mum|mama)[\s,!:]+)*/.exec(b)[0].length, e = /[\s,.;:!?\-]*(?:[\s,]+(?:lutfen|please|por favor|porfa))?[\s,.;:!?\-]*$/.exec(b).index; return e > s ? [a.slice(s, e), b.slice(s, e)] : ['', ''];
}
const AKSAM = now => now.slice(11) >= '21:00' ? addDays(now, 1) : now.slice(0, 10); // geç saatte “canım pilav istiyor” yarına yazılır
export function dilek(o, f, hits, ctx) {
  const { now, lang = 'tr', children = [], members = [] } = ctx, T0 = now.slice(0, 10); if (f.length > 160 || hits.some(h => h.time && !h.soft || h.recur || h.past || h.until && !h.wide)) return null;
  const ogun = [...f.matchAll(OGUN)].map(m => [m.index, m.index + m[0].length, m[0]]), ad = [...children, ...members].map(k => new RegExp(`(?<![a-z])${esc(fold(k.name))}(?![a-z'])`).exec(f)).filter(Boolean).map(m => [m.index, m.index + m[0].length]);
  const [a, b] = sade(o, f, [...hits.map(h => [h.i, h.j]), ...ogun, ...ad]); if (b.length < 2) return null; const x = { ...ctx, lang }; let s = null;
  for (const [re, ne, n] of KALIP[lang] || KALIP.en) { const m = re.exec(b); if (!m) continue; const i = b.indexOf(m[1], b.startsWith(m[1]) ? 0 : 1), y = temiz(a.slice(i, i + m[1].length)); if (ne === NEED ? yemekMi(y, x) : yemekMi(y, x) || serbest(y, n, lang)) { s = y; break; } }
  if (!s && (ogun.length || hits.some(h => /^(?:pm|night|noon)$/.test(h.part))) && yemekMi(b, x)) s = temiz(a.replace(/^(?:is|es|sera|is going to be)\s+/i, '')); // “Akşam yemeği: köfte”, “Cena: tortilla”
  if (!s) return null; const g = hits.find(h => h.date), date = g ? g.date : AKSAM(now); if (date < T0) return null;
  const ogle = /ogle|lunch|comida|almuerzo|almorzar/.test(ogun.map(m => m[2]).join(' ')); s = buyuk(s.replace(/\s+/g, ' ').slice(0, 100), lang) + (ogle ? { tr: ' (öğle)', es: ' (mediodía)', en: ' (lunch)' }[lang] || '' : '');
  return { kind: 'meal', title: s, date, sure: .8, src: o.trim(), ...(g?.wide ? { vague: true } : {}) };
}

/* ---------- yapıştırılan haftalık yemek listesi ---------- */
let RE = null; const menuRe = () => { if (RE) return RE; const G = `(?:${DRE})(?![a-z])(?: gunu)?`, TA = `\\d{1,2}(?:[./]\\d{1,2}(?:[./]\\d{2,4})?| (?:de )?(?:${MRE})(?![a-z])(?: \\d{4})?)`, ET = `(?:${G}(?:[ ,(]+${TA}\\)?)?|${TA}(?:[ ,(]+${G}\\)?)?)`; return RE = { sert: new RegExp(`(?<=^|[\\n;|•]|[.,] ?)[ \\t\\-•*·▪]*(${ET})[ \\t]*(?:[:=]+|-+(?= )|(?=\\n))`, 'g'), gevsek: new RegExp(`(?<=^|[\\n;,:] ?|(?<![a-z])(?:ve|and|y) )[ \\t\\-•*]*((?:${LONGD})(?: gunu)?) (?=[a-z])`, 'g'), kisa: new RegExp(`(?<=^|[\\n;,:] ?|(?<![a-z])(?:ve|and|y) )[ \\t\\-•*]*((?:${DRE})(?: gunu)?) (?=[a-z])`, 'g') }; };
export function menuOku(text, ctx) {
  const { now, lang = 'tr' } = ctx, f = fold(text), T0 = now.slice(0, 10), x = { ...ctx, lang }; if (f.length > 6000) return null;
  for (const tur of ['sert', 'gevsek', 'kisa']) {
    const L = [...f.matchAll(menuRe()[tur])]; if (L.length < 2) continue;
    const bas = f.slice(0, L[0].index), baslik = /yemek|\bmenu|\bmeal|dinner|\bcenas?\b|\bcomidas?\b|comedor/.test(bas); if (/ders programi|timetable|horario de clase|para(?:si)?\b|ucret|money/.test(bas)) return null; if (tur === 'kisa' && !baslik) continue;
    const ileri = /gelecek hafta|haftaya|onumuzdeki hafta|next week|proxima semana|semana que viene/.test(bas), out = [], kalan = [baslik ? '' : text.slice(0, L[0].index)], say = new Map(); let yemek = 0, saat = 0;
    L.forEach((m, n) => {
      const i = m.index + m[0].length, j = L[n + 1]?.index ?? f.length, ham = text.slice(i, j), alt = !ham.split('\n')[0].trim(), blok = alt ? /^\s*\n?((?:[^\n]*\S[^\n]*(?:\n|$))*)/.exec(ham)[1] : ham.split('\n')[0];
      kalan.push(ham.slice(ham.indexOf(blok) + blok.length)); const t = blok.split('\n').map(s => s.trim().replace(/^[\-•*·▪\s]+|[\s,;.\-|]+$/g, '')).filter(Boolean).join(', ').replace(/\s+(?:ve|and|y)$/i, ''); if (!/\p{L}{2}/u.test(t)) return;
      if (/\d{1,2}[:.]\d{2}/.test(t)) saat++; if (yemekMi(t, x) || t.split(/,/).some(p => yemekMi(p, x))) yemek++;
      const e = m[1], g = new RegExp(`^(${DRE})(?![a-z])`).exec(e), kesin = /\d/.test(e) ? scan(e, now, lang, ctx.mdy).find(h => h.date)?.date : null; let d = kesin; if (!d && g) { const k = dowOf(g[1]); d = ileri ? addDays(weekStart(T0), 7 + (k + 6) % 7) : addDays(T0, (k - dow(T0) + 7) % 7); const c = say.get(k) || 0; say.set(k, c + 1); d = addDays(d, 7 * c); }
      if (d) out.push({ kind: 'meal', title: buyuk(t.slice(0, 120), lang), date: d, sure: .85, src: t });
    });
    if (out.length < 2 || saat * 2 > out.length || !(tur !== 'sert' ? yemek >= out.length * (baslik ? .5 : 1) : baslik || yemek >= out.length * .6)) continue;
    return { liste: out.filter(y => y.date >= T0), kalan: kalan.join('\n') };
  }
  return null;
}

/* ---------- “sütü aldım”, “listeden ekmeği çıkar”, “yemek listesinden pilavı sil” ---------- */
// Türkçe eki ve çoğulu görmezden gelir: “ekmeği” = “Ekmek”, “domatesleri” = “Domates”
export function ayni(yazi, ad) {
  const w = urun(yazi), k = urun(ad); if (!w || !k) return false; if (w === k) return true; const son = k.at(-1), kok = esc(k.slice(0, -1)) + (({ k: '[kg]', t: '[td]', p: '[pb]' })[son] || esc(son));
  if (new RegExp(`^${kok}(?:l[ae]r)?(?:'?[yn]?[iu])?$`).test(w)) return true; const tek = s => [s, s.replace(/(?<=\w{2})s$/, ''), s.replace(/(?<=\w{3})es$/, '')]; return tek(w).some(x => tek(k).includes(x));
}
const parca = (w, ad) => { const l = urun(ad).split(' '); return l.length > 1 && (ayni(w, l.at(-1)) || ayni(w, l[0])); };
const DUS = [ // [kalıp, işlem, listenin adı açıkça geçiyor mu, hangi liste]
  [/^(?:alisveris )?liste(?:si)?(?:nden|den) (.+?)(?:'?y?[iu])? (?:cikar|sil|kaldir)(?:t|[iae]r misin|alim|elim)?$/, 'del', 1], [/^(.+?) (?:alisveris )?liste(?:si)?(?:nden|den) (?:cikar|sil|kaldir)(?:t|[iae]r misin|alim|elim)?$/, 'del', 1], [/^(.+?) al(?:man|may|mamiz)[ae]? ?(?:a |na )?gerek (?:yok|kalmadi)$/, 'del'],
  [/^(?:marketten |ben )?(.+?)(?: de| da)? (?:aldim|aldik|alindi|almistim|almistik)(?: bile| zaten)?$/, 'done'],
  [/^(?:remove|delete|take|cross|strike) (.+?) (?:from|off) (?:the |our |my )?(?:shopping |grocery )?list$/, 'del', 1], [/^we don't need (.+?)(?: any ?more)?$/, 'del'], [/^(?:i|we)?(?:'ve| have)? ?(?:already )?(?:just )?(?:bought|got|picked up) (?:the )?(.+?)(?: already)?$/, 'done'],
  [/^(?:quitar?|borrar?|eliminar?|sacar?|tachar?) (.+?) de la (?:lista|compra|lista de la compra)$/, 'del', 1], [/^ya no (?:hace falta|necesitamos|hay que comprar) (.+)$/, 'del'], [/^(?:ya )?(?:he|hemos|ha) comprado (?:ya )?(.+)$/, 'done'], [/^ya (?:compre|compramos|tenemos|tengo) (.+)$/, 'done'],
];
const OGLISTE = [/^yemek (?:listesinden|planindan) (.+?) (?:cikar|sil|kaldir)(?:t|[iae]r misin|alim|elim)?$/, /^(.+?) yemek (?:listesinden|planindan) (?:cikar|sil|kaldir)(?:t|[iae]r misin|alim|elim)?$/, /^(?:remove|delete|take) (.+?) (?:from|off) (?:the |our |my )?(?:meal (?:plan|list)|menu)$/, /^(?:quitar?|borrar?|eliminar?) (.+?) (?:del menu|de la lista de (?:comidas|cenas))$/];
const HEPSI = /^(?:listedeki(?:ler)?(?:i|in)? )?(?:hepsini|her ?seyi|tumunu) (?:aldim|aldik)$|^(?:i|we)?(?:'ve| have)? ?(?:got|bought) everything(?: on the list)?$|^(?:ya )?(?:lo )?(?:he|hemos) comprado todo$/;
export function listeden(text, ctx) {
  if (/\n\s*\S/.test(text.trim()) || text.length > 160) return null; const { now, lang = 'tr', items = [], meals = [] } = ctx, f0 = fold(text), hits = scan(f0, now, lang, ctx.mdy); if (hits.some(h => h.time || h.recur)) return null;
  const [a, b] = sade(text, f0, hits.map(h => [h.i, h.j])), al = m => { const i = b.indexOf(m[1], b.startsWith(m[1]) ? 0 : 1); return bol(a.slice(i, i + m[1].length)); };
  for (const re of OGLISTE) { const m = re.exec(b); if (!m) continue; const g = hits.find(h => h.date)?.date, y = al(m), r = meals.filter(x => (!g || x.date === g) && y.some(w => ayni(w, x.title) || bol(x.title).some(p => ayni(w, p) || parca(fold(w), p)))).sort((p, q) => p.date.localeCompare(q.date))[0]; return [r ? { kind: 'meal', op: 'del', ref: r.id, title: r.title, date: r.date } : { kind: 'meal', op: 'del', title: y[0] || a }]; }
  if (hits.some(h => h.date && h.date > now.slice(0, 10))) return null; if (HEPSI.test(b)) return items.length ? items.map(i => ({ kind: 'item', op: 'done', ref: i.id, title: i.title })) : null;
  for (const [re, op, sert] of DUS) {
    const m = re.exec(b); if (!m) continue; const ad = al(m), bul = w => items.find(i => ayni(w, i.title)) || items.find(i => parca(fold(w), i.title)), r = [...new Set(ad.map(bul).filter(Boolean))]; if (r.length) return r.map(i => ({ kind: 'item', op, ref: i.id, title: i.title }));
    if (sert || ad.length && ad.every(w => urunMu(w))) return [{ kind: 'item', op, title: ad[0] || a }]; // listede yok: ekran bunu söyler, iş diye eklemez
  }
  return null;
}
export const urunMu = s => { const f = urun(s), son = f.split(' ').at(-1); return f.split(' ').length < 5 && (URUN.test(son) && URUN.exec(son)[0] === son || YEMEK.test(son)); };
// “pilav için pirinç al”, “buy rice for the paella”: yalnızca ürün alışverişe gider
export function icin(o, f, ctx) {
  const m = /^\s*(.+?) icin (.+?) (?:al(?:alim|ir misin|sana|inacak|inmali)?|lazim|gerek(?:iyor|li)?)[.!?]*\s*$/.exec(f), n = m ? null : /^\s*(?:buy|get|we need|compra(?:r)?|hay que comprar|necesitamos) (.+?) (?:for|para) (?:the |a |el |la |una? )?(.+?)[.!?]*\s*$/.exec(f), [y, u] = m ? [m[1], m[2]] : n ? [n[2], n[1]] : []; if (!u || !yemekMi(y, { lang: 'tr', ...ctx })) return null;
  const i = f.indexOf(u, m ? m.index + m[1].length : 0); return bol(o.slice(i, i + u.length));
}

/* ---------- öneri ---------- */
// Yeni yemek yazarken sunulan adlar: hatırlanan ve son yazılan yemekler, önümüzdeki bir haftada olmayanlar
export function sonYemekler(d, T, n = 6) { const var_ = new Set(d.meals.filter(m => m.date >= T && m.date < addDays(T, 7)).map(m => anahtar(m.title))), out = []; for (const x of [...d.dishes, ...d.meals.filter(m => m.date < T)].sort((a, b) => (b.upd || 0) - (a.upd || 0))) { const k = anahtar(x.title); if (k && !var_.has(k)) { var_.add(k); out.push(x.title); } if (out.length >= n) break; } return out; }
