// Mesaj okuma motoru: karışık bir mesajı etkinlik, iş ve alışveriş kalemine ayırır.
// Tamamı telefonda çalışır; hiçbir metin dışarı gönderilmez. Türkçe, İspanyolca, İngilizce.
import { ymd, toDate, addDays, dow, weekStart, addMonths, daysInMonth } from './tarih.js'; import { dilek, menuOku, listeden, icin, urunMu } from './yemek.js'; import { virgul, urunListe } from './soz.js'; // karşılıklı kullanım: yemek.js ve soz.js bunları yalnızca çağrılınca kullanır

// Harfleri sadeleştirir ama uzunluğu değiştirmez; böylece bulunan yer özgün metinde de aynı yerdir.
const MAP = { 'İ': 'i', 'I': 'i', 'ı': 'i', 'ş': 's', 'Ş': 's', 'ğ': 'g', 'Ğ': 'g', 'ü': 'u', 'Ü': 'u', 'ö': 'o', 'Ö': 'o', 'ç': 'c', 'Ç': 'c', 'â': 'a', 'î': 'i', 'û': 'u', 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ñ': 'n', 'Á': 'a', 'É': 'e', 'Í': 'i', 'Ó': 'o', 'Ú': 'u', 'Ñ': 'n', '’': "'", '‘': "'", '`': "'", '´': "'", '“': '"', '”': '"', '–': '-', '—': '-', '\u00a0': ' ' };
export const fold = s => { let o = ''; for (const c of s) { const m = MAP[c]; if (m) o += m; else if (c.length > 1) o += '\u0001\u0001'; else { const l = c.toLowerCase(); o += l.length === 1 ? l : c; } } return o; };

const MON = [['ocak', 'ocag', 'enero', 'ene', 'january', 'jan'], ['subat', 'sub', 'febrero', 'feb', 'february'], ['mart', 'marzo', 'march', 'mar'], ['nisan', 'nis', 'abril', 'abr', 'april', 'apr'], ['mayis', 'mayo', 'may'], ['haziran', 'haz', 'junio', 'june', 'jun'], ['temmuz', 'tem', 'julio', 'july', 'jul'], ['agustos', 'agu', 'agosto', 'august', 'aug', 'ago'], ['eylul', 'eyl', 'septiembre', 'setiembre', 'september', 'sept', 'sep'], ['ekim', 'eki', 'octubre', 'october', 'oct'], ['kasim', 'kas', 'noviembre', 'november', 'nov'], ['aralik', 'aralig', 'ara', 'diciembre', 'dic', 'december', 'dec']];
const DOW = [['pazar', 'domingo', 'dom', 'sunday', 'sun'], ['pazartesi', 'pzt', 'lunes', 'lun', 'monday', 'mon'], ['sali', 'sal', 'martes', 'tuesday', 'tues', 'tue'], ['carsamba', 'cars', 'car', 'miercoles', 'mie', 'wednesday', 'wed'], ['persembe', 'pers', 'per', 'jueves', 'jue', 'thursday', 'thurs', 'thu'], ['cuma', 'viernes', 'vie', 'friday', 'fri'], ['cumartesi', 'cmt', 'sabado', 'sab', 'saturday', 'sat']];
const alt = t => t.flat().sort((a, b) => b.length - a.length).join('|');
export const MRE = alt(MON), DRE = alt(DOW), LONGD = alt(DOW.map(x => x.filter(w => w.length > 3)));
const monOf = w => MON.findIndex(x => x.includes(w)); export const dowOf = w => DOW.findIndex(x => x.includes(w));
// Türkçe ek: 'da, 'ye, 'ında, günü … (kesme işaretli ya da sık ekler)
const SUF = "(?:'[a-z]{1,7}|(?:leri|lari|nda|nde|ya|ye|a|e|da|de|ta|te|in|i|yi|dan|den|tan|ten|ki)(?![a-z]))?";
// Ay adına bitişik yazılan ek: “2 şubatta”, “9 ocağa”, “15 ocaktan”
const MX = `(${MRE})(?:(?<=oca[kg]|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|arali[kg])(?:[td][ae](?:n|ki)?|[aeiu])(?![a-z]))?`;
// Sayının önündeki ya da ardındaki gün adı: “Mon 11 - Fri 15 Jan”, “18 Ocak pazartesiden 22 Ocak cumaya”
const DX = `(?:(?:${DRE})\\.?(?: gunu)?,? )?`, WX = `(?:,? \\(?(?:${DRE})\\)?(?: gun(?:u|ku|unden|une))?(?:'?(?:dan|den|tan|ten|ya|ye|a|e))?(?![a-z]))?`;
const NUMW = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, onbir: 11, 'on bir': 11, oniki: 12, 'on iki': 12, 'on uc': 13, 'on dort': 14, 'on bes': 15, 'on alti': 16, 'on yedi': 17, 'on sekiz': 18, 'on dokuz': 19, yirmi: 20, 'yirmi bir': 21, 'yirmi iki': 22, 'yirmi uc': 23, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, a: 1, an: 1, un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
const TRH = 'on bir|on iki|on uc|on dort|on bes|on alti|on yedi|on sekiz|on dokuz|yirmi bir|yirmi iki|yirmi uc|yirmi|onbir|oniki|bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on', TRHD = 'on birde|on ikide|on ucte|on dortte|on beste|on altida|on yedide|on sekizde|on dokuzda|yirmi birde|yirmi ikide|yirmi ucte|yirmide|onbirde|onikide|birde|ikide|ucte|dortte|beste|altida|yedide|sekizde|dokuzda|onda';
const ENH = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve', ESH = 'una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce';
const num = w => /^\d+$/.test(w) ? +w : NUMW[w.trim()] ?? null;

// Kavramlar: tür, simge ve üç dilde kısa ad
export const CONCEPTS = [
  ['dentist', 'health', '🦷', ['Diş hekimi', 'Dentista', 'Dentist'], 'dis hekimi|dis doktoru|disci|dentist|dentista|ortodon|orthodon|dis kontrol|dis tarama'],
  ['vaccine', 'health', '💉', ['Aşı', 'Vacuna', 'Vaccine'], '\\basi(?:si|lari|lar)?\\b|vacuna|vaccin|\\bjabs?\\b|booster'],
  ['doctor', 'health', '🩺', ['Doktor', 'Médico', 'Doctor'], 'doktor|pediatr|cocuk hastaliklari|muayene|hastane|kontrol randevu|medico|hospital|doctor\\b|\\bgp\\b|check-?up|revision medica|goz (?:doktoru|muayene)|oftalmolog|optician|tahlil|analisis de sangre|blood test|terap|fizyoterapi|psikolog|logopeda|speech'],
  ['parents', 'school', '👩‍🏫', ['Veli toplantısı', 'Reunión de padres', 'Parents’ meeting'], "veli toplanti|veli gorusme|ogretmen gorusme|reunion de (?:padres|familias)|tutoria|parents?'? ?(?:evening|meeting|night)|parent[- ]teacher|pta meeting|curriculum evening"],
  ['costume', 'school', '🎭', ['Kostüm günü', 'Día de disfraces', 'Costume day'], 'kostum|kiyafet gunu|pijama gunu|renkli gun|disfra|pijama|pyjama|pajama|costume|dress-?up|world book day|crazy hair|non-?uniform|wear (?:red|blue|green|yellow)'],
  ['trip', 'school', '🚌', ['Okul gezisi', 'Excursión', 'School trip'], '\\bgezi|excursion|school trip|field trip|class trip|museum trip|trip to the (?:zoo|museum|farm|theatre|library|park|beach)|muze(?:ye| gezi)|salida (?:escolar|al)|outing'],
  ['show', 'school', '🎶', ['Gösteri', 'Función', 'Show'], 'gosteri|musamere|konser|resital|yil sonu|funcion|festival|concierto|recital|concert|school play|nativity|assembly|toren|mezuniyet|graduacion|graduation|actuacion'],
  ['exam', 'school', '📝', ['Sınav', 'Examen', 'Exam'], 'sinav|yazili\\b|\\bquiz|examen|\\bexam|spelling test|maths? test|prueba de'],
  ['holiday', 'school', '🏖️', ['Tatil', 'Festivo', 'Day off'], '\\btatil|okul yok|okullar kapali|festivo|no hay (?:cole|clase)|vacaciones|half[- ]term|no school|school (?:is )?closed|inset day|bank holiday|teacher training day'],
  ['swim', 'activity', '🏊', ['Yüzme', 'Natación', 'Swimming'], 'yuzme|natacion|piscina|swim'],
  ['football', 'activity', '⚽', ['Futbol', 'Fútbol', 'Football'], 'futbol|football|soccer|\\bmac(?:i|imiz|lari)?\\b|partido|\\bmatch\\b'],
  ['music', 'activity', '🎹', ['Müzik dersi', 'Clase de música', 'Music lesson'], 'piyano|keman|gitar|bateri|muzik dersi|piano|violin|guitarra|guitar|solfeo|music lesson|koro\\b|coro\\b|choir'],
  ['dance', 'activity', '🩰', ['Dans', 'Baile', 'Dance'], 'bale\\b|\\bdans\\b|ballet|baile|danza|dance|jimnastik|gimnasia|gymnast'],
  ['sport', 'activity', '🥋', ['Antrenman', 'Entrenamiento', 'Training'], 'antrenman|judo|karate|tekvando|taekwondo|basket|voleybol|tenis\\b|tennis|entrenamiento|training|practice|padel|satranc|ajedrez|chess|robotik|robotica|coding club|scouts'],
  ['birthday', 'social', '🎂', ['Doğum günü', 'Cumpleaños', 'Birthday'], 'dogum gunu|dogumgunu|cumple|birthday|bday'],
  ['party', 'social', '🎉', ['Parti', 'Fiesta', 'Party'], '\\bparti|fiesta|\\bparty|kermes|mercadillo|playdate|sleepover|oyun bulusmasi'],
  ['pickup', 'school', '🏫', ['Okuldan alma', 'Recogida del cole', 'School pickup'], '(?:okuldan|kresten|anaokulundan|servisten|kurstan) (?:al|kim al)|okul cikisi|recoge[a-z]* (?:a |del )|recogida|pick[- ]?up|pick (?:him|her|them|[a-z]+) up|collect (?:from|[a-z]+ from)'],
  ['dropoff', 'school', '🎒', ['Okula bırakma', 'Llevar al cole', 'School drop-off'], '(?:okula|krese|anaokuluna|kursa) (?:birak|gotur)|llevar (?:a [a-z]+ )?al cole|drop[- ]?off|drop (?:him|her|them|[a-z]+) (?:off|at)'],
  ['dinner', 'social', '🍽️', ['Yemek', 'Cena', 'Dinner'], 'aksam yemegi|yemege|\\bcena|\\bcomida (?:con|en|familiar)|dinner|lunch with|brunch|barbecue|\\bbbq\\b|mangal'],
  ['travel', 'social', '✈️', ['Yolculuk', 'Viaje', 'Trip'], 'ucus|ucak|\\bvuelo|\\bflight|tren bileti|\\bviaje|seyahat|havaalan|aeropuerto|airport'],
  ['meeting', 'other', '👥', ['Toplantı', 'Reunión', 'Meeting'], 'toplanti|reunion|meeting|gorusme\\b|\\bcita\\b|randevu|appointment|appt'],
  ['home', 'other', '🔧', ['Usta/teslimat', 'Técnico/entrega', 'Repair/delivery'], '\\busta(?:si)?\\b|servis gelecek|kombi|tesisat|kargo|teslimat|fontanero|electricista|tecnico|\\bentrega\\b|plumber|electrician|delivery|boiler'],
  ['class', 'school', '📚', ['Etkinlik', 'Actividad', 'Class event'], 'kutuphane gunu|okuma gunu|fen deneyi|proje teslim|spor gunu|sports day|library day|show and tell|dia de(?:l| la)? (?:deporte|libro|paz|madre|padre)|biblioteca|open day|bilim senligi|senlik|senligi|\\bders(?:i|leri)?\\b|clase de|\\blesson|fotograf cekimi|photo day|foto de clase|school photos?'],
].map(([id, type, icon, names, re]) => ({ id, type, icon, names, re: new RegExp(re) }));

const ACT = new RegExp(["\\bgetir(?!il)|\\bgetirin|gonder(?:in|iniz|mey|ilme|il|elim|ir|sin|\\b)|imzala|\\bode(?:me|yin|nme|n|yelim|r)?\\b|yatir(?:in|il|ma|al)|doldur|\\bara(?:yin|yalim|mayi|r misin|sin)?\\b|hazirla|unutma|\\balin(?:acak|mali|sin|iz)?\\b|\\bal(?:mayi|alim|ir misin|sana|sin|mak|inacak)\\b|teslim et|kaydol|kayit yap|\\byap(?:tir|ilacak|mayi|alim)\\b|cevapla|sor(?:mayi|alim)?\\b|yika|\\blazim\\b|\\bgerekiyor\\b|paketle|satin al|rezervasyon yap|randevu al|goturmeyi|rica ol|rica ed|\\bekle(?:t|yin)\\b|iade|bildirmeniz|bildirin|giydir|\\bkoyun(?:uz)?\\b|\\b(?!gelir|katilir|ister|olur|bulusur|gider)[a-z]+r m[iu]s[iu]n(?:[iu]z)?\\b",
  "\\bbring\\b|\\bbuy\\b|\\bsign\\b|\\bpay\\b|\\bsend\\b|\\bcall\\b|\\bfill\\b|\\breturn\\b|\\bbook\\b(?! (?:day|club|fair|week|bag|review|report))|\\bneeded\\b|\\border\\b|don't forget|do not forget|remember to|remind|need(?:s)? to|please (?:make|ensure|complete|let|collect|check|label|read|practi[cs]e|charge|print)|(?<!\\b(?:can|may) )\\bwear\\b|\\bpack\\b|\\bcomplete\\b|\\brsvp\\b|\\bwash\\b|\\bregister\\b|\\brenew\\b|\\breply\\b|\\bbake\\b|\\bget\\b|\\bpost\\b|\\bemail\\b",
  "\\btraer\\b|\\btraed\\b|\\btraiga|\\bllevar\\b|\\bllevad\\b|\\bcomprar?\\b|\\bcompra\\b|\\bfirmar?\\b|\\bpagar?\\b|\\benviar?\\b|\\bllamar?\\b|\\brellenar\\b|no olvid|recordad|recordar|hay que|\\bpedir\\b|\\breservar\\b|\\bentregar\\b|\\bdevolver\\b|\\bpreparar\\b|\\bconfirmar\\b|\\blavar\\b|\\binscribir|\\brenovar\\b|\\bcoger\\b|\\bdeben\\b|hace falta|se necesita"].join('|'));
const DEAD = /(?:'?(?:y?[ae]|n[ae]|(?:in|un|sin)[ae]))? (?:kadar|dek)\b|\ben gec\b|\bson (?:gun|tarih|odeme|teslim)|\bteslim tarihi|\bdue date|\bby (?!the way)|\bno later than\b|\bdeadline\b|\bdue\b(?! to\b)|\bbefore\b|\bantes de(?:l)?\b|\bhasta el\b|\bcomo (?:tarde|muy tarde)\b|\bfecha limite\b|\bplazo\b|\boncesinde\b/;
const CANCEL = /iptal|ertelen|cancel|suspend|aplaz|postpon|called off|no habra|yapilmayacak|olmayacak/;
const MOVED = /ertelen|aplaz|postpon|moved to|\balindi\b|se cambia|\bpasa al\b|chang(?:ed|ing)(?: (?:to|from)\b| {2,})|reschedul|switched(?: (?:to|from)\b| {2,})|tasindi|kaydirildi|moved\b|\badelanta(?:do|da|n)?\b|brought forward/;
// “Yarın bale yok” · “no hay extraescolares” · “no football training”: plan değil, planın olmayacağı haberi
const ACTIV = /extraescolar|comedor|\bclub\b|\bkurs(?:u|lar|lari)?\b|\betut|\bservis|\bders(?:i|ler|leri)?\b|practice|\blessons?\b|\bclass(?:es)?\b|\bclases?\b/;
const none = (q, con) => { if (con?.id === 'holiday') return false; const m = /(\S+(?: +(?!sorun|problem|gerek|acele|haber|bilgi|vakit|zaman|degis)\S+)?) +yok(?:tur|mus)?(?![a-z])/.exec(q) || /\bno (?:hay|habra|tenemos|tiene|tienen) (?!problema|prisa|duda)([^,.;:]+)/.exec(q) || /(?:^|[,:;] ?|\b(?:there(?:'s| is| are| will be)|we have|is|has) )no (?!need|problem|longer|later|more|one|idea|worries|rush|doubt)([^,.;:]+)/.exec(q.trim()); return !!m && (!!con?.re.test(m[1]) || ACTIV.test(m[1])); };
// Olmuş bitmiş şeyler plan değildir: “geçen cumaki gezinin fotoğrafları”, “la función fue preciosa”, “formu imzaladım”
const DONE = /\b(?:[a-z]{3,}(?:ydi|ydu|yordu|mistik|mistim)|(?!yardim|kendim)[a-z]{2,}[aeiulnr]d[iu][mk]|(?:gitti|yapti|etti|cikti|unuttu|konustu|bulustu|calisti|aldi)[mk]|guzeldi|harikaydi|muhtesemdi|vardi|yoktu|(?:gecti|gitti|geldi|bitti|yapildi|eglendi|sevdi|kutladi|katildi|yukledi|paylasti)(?:ler|lar|niz)?)\b|\b(?:was|were|went|had|enjoyed|loved|won|scored|has been|have been)\b|\b(?:fue|fueron|estuvo|estuvieron|estuvimos|hubo|tuvo|tuvimos|fuimos|hicimos|pasamos|pasaron|vinieron|disfrutaron|disfrutamos|nos encanto|les encanto|nos gusto|les gusto|ha sido|han sido|ha estado)\b/;
const PRAISE = /guzeldi|harikaydi|muhtesemdi|cok eglen|\b(?:lovely|great|amazing|brilliant|fantastic|wonderful|fab|fabulous|awesome|fun|a success)\b|precios[oa]s?\b|genial(?:es)?\b|estupend|maravill|bonit[oa]|increible|divertid|un exito/;
function over(f, rest, hits, now, con, act) {
  const dates = hits.filter(h => h.date), times = hits.some(h => h.time), v = DONE.exec(rest); if (CANCEL.test(rest) || MOVED.test(rest)) return false;
  if (hits.some(h => h.past) && !dates.length && !act) return true;
  if (!v || times) return false; if (PRAISE.test(rest) && !dates.some(h => h.i > v.index)) return true;
  return !act && dates.every(h => h.date <= now.slice(0, 10)) && (!!con || dates.length > 0 || /d[iu][mk]\b|ti[mk]\b|tu[mk]\b/.test(v[0]));
}

/* ---------- zaman ifadeleri ---------- */
const LEADW = "on|at|by|before|until|till|from|for|due(?: on| by)?|el|los|las|a partir del?|desde(?: el)?|a|antes del?|para(?: el)?|de|del|en|no later than|en gec|son gun|son tarih|starting(?: from| on)?|beginning(?: on)?|as of";
const LEAD = new RegExp(`(?:(?<![a-z])(?:${LEADW}|hasta(?: el)?)[:\\s]+)+$`), LEADTR = new RegExp(`(?:(?<![a-z])(?:${LEADW})[:\\s]+)+$`); // Türkçede “hasta” bağlaç değildir
const DATEW = new RegExp(`\\d|(?<![a-z])(?:${DRE})(?![a-z])|yarin|bugun|manana|hafta|week|semana`); // kırpılınca geriye gerçekten bir tarih kalmalı
const DAYMON = new RegExp(`^\\s*\\d{1,2}(?:[./-]\\d|(?:st|nd|rd|th)?\\.? (?:of |de )?(?:${MRE}))`); // “her perşembe 14 Ocak’tan …”: gün adı tekrara ait, sayı ayrı tarihtir
const PASTD = new RegExp(`\\b(?:(?:gecen|gectigimiz) (?:(?:${DRE})(?: gunku| gunu| aksami?)?|hafta(?: ?sonu)?|ay|yil|sene|gun|aksam|gece|sefer)(?:ki|nki|ler(?:de)?|nda(?:ki)?)?|dun(?:ku)?(?: (?:aksam|gece|sabah)(?:ki)?)?|evvelsi gun|last (?:night|week(?:end)?|month|year|term|(?:${DRE})(?!(?: of| in)\\b))(?:'s)?|yesterday(?:'s)?|ayer|anoche|anteayer|(?:el |la )?(?:${DRE}|semana|mes|curso|fin de semana|finde) pasad[oa]|(?:el |la )?pasad[oa] (?:${DRE}|semana|mes|fin de semana))(?![a-z])`, 'g');
export function scan(f, now, lang, mdy) {
  const T0 = now.slice(0, 10), Y = +T0.slice(0, 4), hits = [], used = [];
  const free = (i, j) => !used.some(([a, b]) => i < b && j > a);
  const add = (i, j, o) => { if (!free(i, j)) { const u = used.filter(([a, b]) => i < b && j > a).sort((x, y) => x[0] - y[0])[0]; if (o.date && u && u[0] > i + 1 && free(i, u[0]) && DATEW.test(f.slice(i, u[0]))) j = u[0]; else if (o.date && u && u[0] <= i && u[1] < j && free(u[1], j) && DAYMON.test(f.slice(u[1], j))) i = u[1]; else return false; } used.push([i, j]); hits.push({ i, j, ...o }); return true; };
  const each = (re, fn) => { re.lastIndex = 0; for (let m; (m = re.exec(f));) { if (!m[0]) { re.lastIndex++; continue; } const r = fn(m); if (r) { let [i, j] = r.at || [m.index, m.index + m[0].length]; delete r.at; while (i < j && /\s/.test(f[i])) i++; add(i, j, r); } } };
  const mk = (d, m, y) => { if (m < 1 || m > 12 || d < 1) return null; let yy = y ? (y < 100 ? 2000 + y : y) : Y; if (d > daysInMonth(yy, m)) return null; let s = `${yy}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; if (!y && s < addDays(T0, -45)) s = `${yy + 1}${s.slice(4)}`; return s; };
  const coming = (k) => { const n = (k - dow(T0) + 7) % 7; return addDays(T0, n || 7); };
  const nextWk = (k) => addDays(weekStart(T0), 7 + (k + 6) % 7);

  each(PASTD, () => ({ past: true })); // “geçen cuma”, “last Friday”, “el viernes pasado” gelecek cuma sanılmasın

  /* tekrar */
  const DL = `(?:${LONGD})(?:leri|lari|s)?`, LISTD = `${DL}(?:(?:\\s*,\\s*|\\s*(?:ve|and|y|&|\\/|-)\\s*)${DL})*`;
  const days = s => [...s.matchAll(new RegExp(`(?:${LONGD})`, 'g'))].map(m => dowOf(m[0])).filter((x, i, a) => a.indexOf(x) === i).sort();
  const wk = s => { const d = days(s); let b = null; for (const k of d) { const c = coming(k), c0 = k === dow(T0) ? T0 : c; if (!b || c0 < b) b = c0; } return { recur: { f: 'w', d }, date: b }; };
  each(/\b(?:hafta ici(?: her ?gun)?|every weekday|weekdays|de lunes a viernes|entre semana)\b/g, () => { let d = T0; while ([0, 6].includes(dow(d))) d = addDays(d, 1); return { recur: { f: 'w', d: [1, 2, 3, 4, 5] }, date: d }; });
  each(new RegExp(`\\b(?:(?:iki|2) haftada bir|every other|every (?:two|2) weeks on|cada (?:dos|2) semanas(?: los| el)?) (${LISTD})(?: gun(?:u|leri))?`, 'g'), m => { const r = wk(m[1]); r.recur.n = 2; return r; });
  each(new RegExp(`\\b(?:her hafta|her|every week on|every|each|cada|todos los|todas las) (${LISTD})(?: gun(?:u|leri))?`, 'g'), m => wk(m[1]));
  each(new RegExp(`\\b(${LISTD}) gunleri\\b`, 'g'), m => wk(m[1]));
  each(new RegExp(`\\b((?:${LONGD})(?:(?:\\s*[,/-]\\s*|\\s+(?:ve |and |y )?)(?:${LONGD})){2,})\\b`, 'g'), m => wk(m[1]));
  each(new RegExp(`\\b(?:${LONGD})(?:lari|leri)\\b`, 'g'), m => wk(m[0]));
  each(new RegExp(`\\bon ((?:${LONGD})s(?:(?:\\s*,\\s*|\\s*and\\s*)(?:${LONGD})s)*)\\b`, 'g'), m => wk(m[1]));
  each(new RegExp(`\\blos (${LISTD})\\b(?! (?:dia|que))`, 'g'), m => wk(m[1]));
  each(/\b(?:her ayin|every month on the|el dia|cada mes el) (\d{1,2})(?:'?[a-z]{1,5})?(?: de cada mes)?/g, m => /^el dia/.test(m[0]) && !/cada mes/.test(m[0]) ? null : (() => { let d = mk(+m[1], +T0.slice(5, 7)); if (d && d < T0) d = addMonths(d, 1); return d && { recur: { f: 'm' }, date: d }; })());
  each(/\b(?:her (?:gun|sabah|aksam|gece)|every ?(?:day|morning|evening|night)|daily|todos los dias|todas las (?:mananas|tardes|noches)|cada (?:dia|noche|manana))\b/g, m => ({ recur: { f: 'd' }, date: T0, part: /sabah|morning|manana/.test(m[0]) ? 'am' : /aksam|evening|tarde/.test(m[0]) ? 'pm' : /gece|night|noche/.test(m[0]) ? 'night' : null }));
  each(/\b(?:(?:iki|2) haftada bir|every other week|every (?:two|2) weeks|fortnightly|cada (?:dos|2) semanas)\b/g, () => ({ recur: { f: 'w', n: 2 } }));
  each(/\b(?:her hafta(?! sonu)|haftada bir|haftalik|weekly|every week|cada semana|semanalmente|todas las semanas)\b/g, () => ({ recur: { f: 'w' } }));
  each(/\b(?:her ay|ayda bir|monthly|every month|cada mes|mensualmente)\b/g, () => ({ recur: { f: 'm' } }));
  each(/\b(?:her yil|her sene|yearly|every year|cada ano)\b/g, () => ({ recur: { f: 'y' } }));

  /* saat */
  const H = (h, mi = 0, part) => { if (/^0\d$/.test(h) && !part) part = 'am'; h = +h; mi = +mi || 0; if (h > 24 || mi > 59) return null; if (h === 24) h = 0; return { h, mi, part }; };
  const PART = { sabah: 'am', sabahi: 'am', 'sabah saat': 'am', 'de la manana': 'am', 'in the morning': 'am', am: 'am', 'a.m.': 'am', 'ogleden sonra': 'pm', 'ogleden sonra saat': 'pm', aksam: 'pm', 'aksam saat': 'pm', aksami: 'pm', 'de la tarde': 'pm', 'in the afternoon': 'pm', 'in the evening': 'pm', pm: 'pm', 'p.m.': 'pm', gece: 'night', 'gece saat': 'night', 'de la noche': 'night', 'at night': 'night', ogle: 'noon', oglen: 'noon' };
  const pre = '(?:(sabah|ogleden sonra|aksam|gece|oglen|ogle)(?: saat)? )?', post = '(?:\\s*(am|pm|a\\.m\\.|p\\.m\\.)(?![a-z])|\\s+(de la manana|de la tarde|de la noche|in the morning|in the afternoon|in the evening|at night))?', hS = "(?:\\s?hs?\\b)?", loc = "(?:'?(?:te|ta|de|da|den|dan|ten|tan|e|a|ye|ya|i|u|si)(?![a-z])" + (lang === 'tr' ? '| (?:te|ta|de|da|e|a|ye|ya)(?![a-z])' : '') + ')?';
  // aralık: 10:00-12:00, 10.00 - 12.00 arası, de 10 a 12, from 10 to 12
  each(new RegExp(`${pre}\\b(?:saat |from |de |entre las |between |a las )?(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm)?${hS}\\s*(?:-|ile|ila|to|a las|a|y las|y|and|until|hasta las)\\s*(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm)?${hS}(?![\\d./])${loc}(?: arasi(?:nda)?| saatleri(?: arasinda)?)?`, 'g'), m => {
    const strong = m[3] || m[6] || m[4] || m[7] || /saat|from|between|entre las|a las/.test(m[0]); if (!strong) return null;
    if (/^\s*\d{1,2}\s*-\s*\d{1,2}$/.test(m[0].trim())) return null;
    if (m[3] && !m[6] && +m[3] <= 12 && /\./.test(m[0]) && !/:/.test(m[0])) return null;
    if (/a las/.test(m[0]) && !/^\s*(?:de |desde |entre )/.test(m[0]) && !m[3]) return null; const a = H(m[2], m[3], m[4] || PART[m[1]]), b = H(m[5], m[6], m[7] || PART[m[1]]); if (!a || !b) return null; if (!m[4] && m[7] === 'pm' && a.h < 12 && a.h <= b.h) a.part = 'pm'; return { time: a, till: b };
  });
  each(new RegExp(`${pre}\\b(?:saat(?:i|ler)?:? |at |a las |a la |sobre las |hora: ?|time: ?|@ ?)?(\\d{1,2})[:.](\\d{2})(?!\\d|[./]\\d)${hS}${post}${loc}`, 'g'), m => {
    const kw = /saat|\bat |a las|a la |hora|time|@/.test(m[0]) || m[1] || m[4] || m[5] || /['](?:t|d|e|a)/.test(m[0]) || /:/.test(m[0]) || /\dh/.test(m[0]);
    if (!kw && +m[3] >= 1 && +m[3] <= 12 && m[3].length === 2 && +m[2] >= 1 && +m[2] <= 31) return null; // 14.01 → tarih
    const t = H(m[2], m[3], PART[m[1]] || PART[m[4]] || PART[m[5]]); return t && { time: t };
  });
  each(new RegExp(`${pre}\\b(?:saat |at |a las |a la )?(\\d{1,2}|${TRH})(?:'?[a-z]{1,3})? bucuk(?:ta)?\\b`, 'g'), m => { const t = H(num(m[2]), 30, PART[m[1]]); return t && { time: t }; });
  each(new RegExp(`\\b(?:saat )?(\\d{1,2}|${TRH})(?:'?[yn]?[iu])? (\\d{1,2}|ceyrek|on|yirmi|bes) gec(?:e|iyor)\\b`, 'g'), m => { const mi = m[2] === 'ceyrek' ? 15 : m[2] === 'yirmi' ? 20 : num(m[2]); const t = H(num(m[1]), mi); return t && { time: t }; });
  each(new RegExp(`\\b(?:saat )?(\\d{1,2}|${TRH})(?:'?[yn]?[ea])? (\\d{1,2}|ceyrek|on|yirmi|bes) (?:kala|var)\\b`, 'g'), m => { const mi = m[2] === 'ceyrek' ? 15 : m[2] === 'yirmi' ? 20 : num(m[2]); const t = H(num(m[1]) - 1 || 12, 60 - mi); return t && { time: t }; });
  each(new RegExp(`\\b(?:at )?half (?:past )?(\\d{1,2}|${ENH})${post}`, 'g'), m => { const t = H(num(m[1]), 30, PART[m[2]] || PART[m[3]]); return t && { time: t }; });
  each(new RegExp(`\\b(?:at )?(?:a )?quarter (past|to) (\\d{1,2}|${ENH})${post}`, 'g'), m => { const h = num(m[2]); const t = m[1] === 'past' ? H(h, 15, PART[m[3]]) : H(h - 1 || 12, 45, PART[m[3]]); return t && { time: t }; });
  each(new RegExp(`\\ba las? (\\d{1,2}|${ESH})(?: (y media|y cuarto|menos cuarto|y \\d{1,2}))?${hS}${post}`, 'g'), m => { let h = num(m[1]), mi = 0; if (m[2] === 'y media') mi = 30; else if (m[2] === 'y cuarto') mi = 15; else if (m[2] === 'menos cuarto') { h = h - 1 || 12; mi = 45; } else if (m[2]) mi = +m[2].slice(2); const t = H(h, mi, PART[m[3]] || PART[m[4]]); return t && { time: t }; });
  each(new RegExp(`\\b(\\d{1,2})\\s?(am|pm|a\\.m\\.|p\\.m\\.)(?![a-z])`, 'g'), m => { const t = H(m[1], 0, PART[m[2]]); return t && { time: t }; });
  each(/\b(\d{1,2})\s?h\b/g, m => { const t = H(m[1], 0); return t && { time: t }; });
  each(new RegExp(`${pre}\\bsaat (\\d{1,2}|${TRH})(?!\\d|[:.]\\d)${loc}`, 'g'), m => { const t = H(num(m[2]), 0, PART[m[1]]); return t && { time: t }; });
  each(new RegExp(`${pre}\\bsaat (${TRHD})\\b`, 'g'), m => { const t = H(num(m[2].replace(/(te|ta|de|da)$/, '')), 0, PART[m[1]]); return t && { time: t }; });
  each(new RegExp(`\\b(sabah|ogleden sonra|aksam|gece|oglen|ogle) (\\d{1,2}|${TRHD})(?!\\d|[:.]\\d| (?:gun|hafta|ay|kisi|tane|adet|yas))${loc}`, 'g'), m => { const h = /^\d/.test(m[2]) ? +m[2] : num(m[2].replace(/(te|ta|de|da)$/, '')); const t = H(h, 0, PART[m[1]]); return t && { time: t }; });
  if (lang === 'tr') each(new RegExp(`(?<=(?<![a-z])(?:yarin|bugun|gunu|pazartesi|sali|carsamba|persembe|cuma|cumartesi|pazar) )(${TRHD})(?![a-z']| (?:bir|biri|ikisi|ucu)(?![a-z]))`, 'g'), m => { const t = H(num(m[1].replace(/(te|ta|de|da)$/, '')), 0); return t && { time: t }; }); // “yarın on birde toplantı”
  each(/(?<=[,\s])(ucte|dortte|beste|altida|yedide|sekizde|dokuzda)(?=\s*(?:[.,!?]|$))/g, m => { const t = H(num(m[1].replace(/(te|ta|de|da)$/, '')), 0); return t && { time: t }; });
  each(/\b(\d{1,2})'(?:te|ta|de|da|e|a|ye|ya)\b(?! kadar)/g, m => { if (/(?:ayin|ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik) ?$/.test(f.slice(0, m.index))) return null; const t = H(m[1], 0); return t && t.h && { time: t }; });
  each(new RegExp(`\\bat (\\d{1,2}|${ENH})(?!\\d|[:.]\\d|\\s?(?:st|nd|rd|th|%))\\b`, 'g'), m => { const t = H(num(m[1]), 0); return t && t.h && { time: t }; });
  each(/\b(?:at |a )?(?:noon|midday|mediodia|oglen|ogle vakti|al mediodia)\b/g, () => ({ time: { h: 12, mi: 0, part: 'noon' }, soft: true }));

  /* tarih */
  const wd = `(?:\\s*,?\\s*\\(?(?:${DRE})\\)?(?: gun(?:u|ku|une))?(?:'?(?:ya|ye|a|e|dan|den|ki))?(?![a-z]))?`, wdPre = `(?:(?:${DRE})(?: gunu)?\\.?,?\\s+)?`, yr = '(?:,? (?:de |del )?(20\\d\\d))?', ord = '(?:st|nd|rd|th)?';
  // aralıklar
  const TO = '\\s*(?:-|ile|ila|al|to|through|thru|until|till|hasta el)\\s*';
  each(new RegExp(`\\b(?:del? |desde el |from )?${DX}(\\d{1,2})${ord}(?: de (${MRE}))?${TO}${DX}(\\d{1,2})${ord} (?:de |of )?${MX}${yr}${SUF}${WX}(?: tarihleri| haftasi)?(?: arasi(?:nda)?)?(?![a-z])`, 'g'), m => { const mo = monOf(m[4]) + 1, a = mk(+m[1], m[2] ? monOf(m[2]) + 1 : mo, +m[5] || 0), b = mk(+m[3], mo, +m[5] || 0); return a && b && b >= a && { date: a, until: b }; });
  each(new RegExp(`\\b(?:between |entre el )${DX}(\\d{1,2})${ord}(?: de)?(?: (${MRE}))?${WX} (?:and|y)(?: el)? ${DX}(\\d{1,2})${ord} (?:de |of )?${MX}${yr}(?![a-z])`, 'g'), m => { const mo = monOf(m[4]) + 1, a = mk(+m[1], m[2] ? monOf(m[2]) + 1 : mo, +m[5] || 0), b = mk(+m[3], mo, +m[5] || 0); return a && b && b >= a && { date: a, until: b }; });
  each(new RegExp(`\\b(\\d{1,2})(?: ${MX})?(?:'[a-z]{2,4})?${WX} (\\d{1,2}) ${MX}(?:'[a-z]{1,3})?${WX} (?:kadar|dek)(?![a-z])`, 'g'), m => { if (!/[a-z]*[td][ae]n \d/.test(m[0])) return null; const mo = monOf(m[4]) + 1, a = mk(+m[1], m[2] ? monOf(m[2]) + 1 : mo, 0), b = mk(+m[3], mo, 0); return a && b && b >= a && { date: a, until: b }; });
  each(new RegExp(`\\b${DX}(\\d{1,2})${ord} (?:de )?(${MRE})${WX}${TO}${DX}(\\d{1,2})${ord} (?:de )?${MX}${yr}${SUF}${WX}(?: tarihleri)?(?: arasi(?:nda)?)?(?![a-z])`, 'g'), m => { const a = mk(+m[1], monOf(m[2]) + 1, 0); let b = mk(+m[3], monOf(m[4]) + 1, +m[5] || 0); if (a && b && b < a) b = `${+b.slice(0, 4) + 1}${b.slice(4)}`; return a && b && { date: a, until: b }; });
  each(new RegExp(`\\b(${MRE})\\.? (\\d{1,2})${ord}\\s*(?:-|to)\\s*(\\d{1,2})${ord}${yr}\\b`, 'g'), m => { const mo = monOf(m[1]) + 1, a = mk(+m[2], mo, +m[4] || 0), b = mk(+m[3], mo, +m[4] || 0); return a && b && b >= a && { date: a, until: b }; });
  each(/\b(20\d\d)-(\d{2})-(\d{2})\b/g, m => { const d = mk(+m[3], +m[2], +m[1]); return d && { date: d }; });
  each(new RegExp(`\\b${wdPre}(\\d{1,2})[./-](\\d{1,2})[./-](\\d{4}|\\d{2})(?!\\d)${SUF}${wd}`, 'g'), m => { let a = +m[1], b = +m[2]; if ((mdy && b > 12) || (mdy && a <= 12) || b > 12) [a, b] = [b, a]; const d = mk(a, b, +m[3]); return d && { date: d }; });
  each(new RegExp(`\\b${wdPre}(?:el |the |on )?(\\d{1,2})${ord}\\.? (?:of |de )?${MX}\\b\\.?${yr}${SUF}${wd}`, 'g'), m => { if (/^\s*(?:mar|may|ara|sal|per|car)$/.test(m[2]) && lang === 'tr' && m[2] !== 'mar') return null; const d = mk(+m[1], monOf(m[2]) + 1, +m[3] || 0); return d && { date: d }; });
  each(new RegExp(`\\b${wdPre}(${MRE})\\.? (\\d{1,2})${ord}\\b(?![:.]\\d)${yr}`, 'g'), m => { const d = mk(+m[2], monOf(m[1]) + 1, +m[3] || 0); return d && { date: d }; });
  each(new RegExp(`\\b${wdPre}(\\d{1,2})[./](\\d{1,2})(?![\\d./:]|\\s?(?:[ap]m|[ap]\\.m)\\b)${SUF}${wd}`, 'g'), m => { let a = +m[1], b = +m[2]; if (m[2].length === 1 && /\./.test(m[0]) && !/^\d+\.\d+$/.test(m[0].trim())) return null; if (mdy || b > 12) [a, b] = [b, a]; const d = mk(a, b); return d && { date: d }; });
  each(/\b(gelecek|onumuzdeki|bu)? ?ayin (\d{1,2})(?:'?[a-z]{1,6})?\b/g, m => { let d = mk(+m[2], +T0.slice(5, 7)); if (!d) return null; if (/gelecek|onumuzdeki/.test(m[1] || '')) d = addMonths(d, 1); else if (d < T0) return { date: addMonths(d, 1), vague: m[1] === 'bu' }; return { date: d }; });
  each(new RegExp(`\\b(?:el )?(${DRE}),? (\\d{1,2})(?:st|nd|rd|th)?(?![\\d:./]|\\s?(?:am|pm|h\\b)|'|-)`, 'g'), m => { for (let n = 0; n < 7; n++) { const b = addMonths(T0.slice(0, 8) + '01', n), d = +m[2] >= 1 && +m[2] <= daysInMonth(+b.slice(0, 4), +b.slice(5, 7)) ? b.slice(0, 8) + m[2].padStart(2, '0') : null; if (d && d >= T0 && dow(d) === dowOf(m[1])) return { date: d }; } return null; });
  each(/\b(?:el dia|(?:on|to|by|before|from|until) the|el) (\d{1,2})(?:st|nd|rd|th)?\b(?! (?:time|class|half|year|grade|floor|birthday|gun|dias|days|personas|people|euros|anos)|[:.]\d)/g, m => { if (/ the /.test(m[0]) && !/(?:st|nd|rd|th)$/.test(m[0])) return null; let d = mk(+m[1], +T0.slice(5, 7)); if (!d) return null; if (d < T0) d = addMonths(d, 1); return { date: d }; });
  const PARTW = '(?: (sabah|sabahi|ogleden sonra|aksam|aksami|gece|gecesi|ogle|oglen|morning|afternoon|evening|night|por la manana|por la tarde|por la noche|a la tarde))?', partOf = w => !w ? null : /sabah|morning|manana/.test(w) ? 'am' : /ogleden|afternoon/.test(w) ? 'aft' : /aksam|evening/.test(w) ? 'pm' : /tarde/.test(w) ? 'aft' : /gece|night|noche/.test(w) ? 'night' : 'noon';
  each(new RegExp(`\\b(?:obur gun|oburgun|yarindan sonra(?:ki gun)?|the day after tomorrow|day after tomorrow|pasado manana)${PARTW}\\b`, 'g'), m => ({ date: addDays(T0, 2), part: partOf(m[1]) }));
  each(new RegExp(`\\b(?:yarin(?:a|ki|dan)?|tomorrow|(?<!(?:la|de la|por la|esta|de) )manana)${PARTW}\\b`, 'g'), m => ({ date: addDays(T0, 1), part: partOf(m[1]) }));
  each(/\b(?:bu (?:aksam|gece|sabah)|tonight|this (?:evening|morning|afternoon)|esta (?:tarde|noche|manana))\b/g, m => ({ date: T0, part: /sabah|morning|manana/.test(m[0]) ? 'am' : /afternoon|tarde/.test(m[0]) ? 'aft' : /gece|tonight/.test(m[0]) ? 'night' : 'pm' }));
  each(new RegExp(`\\b(?:bugun(?:ku)?|today|hoy)${PARTW}\\b`, 'g'), m => ({ date: T0, part: partOf(m[1]) }));
  each(/\b(\d{1,2}|bir|iki|uc|dort|bes|a|two|three|four|five|una?|dos|tres|cuatro|cinco) (gun|hafta|ay) sonra(?:ya)?\b/g, m => { const n = num(m[1]); return { date: m[2] === 'gun' ? addDays(T0, n) : m[2] === 'hafta' ? addDays(T0, 7 * n) : addMonths(T0, n) }; });
  each(/\b(?:in|within|en|dentro de) (\d{1,2}|a|one|two|three|four|five|una?|dos|tres|cuatro|cinco) (days?|weeks?|months?|dias?|semanas?|mes(?:es)?)\b/g, m => { const n = num(m[1]), u = m[2]; return { date: /^d/.test(u) ? addDays(T0, n) : /^(?:w|s)/.test(u) ? addDays(T0, 7 * n) : addMonths(T0, n) }; });
  each(new RegExp(`\\b(?:haftaya|gelecek hafta|gelecek|next week(?: on)?|next|la (?:proxima|semana que viene)(?: semana)?(?:,? el)?) (${DRE})(?: gunu)?${SUF}${PARTW}(?![a-z])`, 'g'), m => { const k = dowOf(m[1]); return { date: nextWk(k), part: partOf(m[2]), vague: /^next (?!week)/.test(m[0]) && nextWk(k) !== coming(k) }; });
  each(new RegExp(`\\b(${DRE}) (?:next week|de la (?:proxima semana|semana que viene))(?![a-z])`, 'g'), m => ({ date: nextWk(dowOf(m[1])) }));
  each(new RegExp(`\\b(?:onumuzdeki|bu|this(?: coming)?|coming|el proximo|proximo|este|el) (${DRE})(?: gunu| gunku)?${SUF}(?: que viene)?${PARTW}(?![a-z])`, 'g'), m => { const k = dowOf(m[1]); return { date: /^(?:bu|this|este) /.test(m[0]) && k === dow(T0) ? T0 : coming(k), part: partOf(m[2]) }; });
  each(/\b(?:(?:gelecek hafta|onumuzdeki hafta|haftaya) boyunca|(?:all|throughout|the whole of) next week|next week,? all week|(?:durante )?toda la (?:semana que viene|proxima semana))\b/g, () => ({ date: nextWk(1), until: nextWk(5) }));
  each(/\b(?:bu hafta boyunca|(?:all|throughout) this week|all week|(?:durante )?toda (?:la|esta) semana)\b/g, () => { const u = addDays(weekStart(T0), 4); return { date: T0, until: u > T0 ? u : null }; });
  each(/\b(?:haftaya|gelecek hafta(?:ya)?|onumuzdeki hafta|next week|la (?:proxima semana|semana que viene))\b/g, m => ({ date: /^haftaya/.test(m[0]) ? addDays(T0, 7) : nextWk(1), wide: true }));
  each(/\b(?:(?:bu |this |este |at the |el )?(?:hafta ?sonu|weekend|fin de semana))(?:nda)?\b/g, () => { const s = dow(T0) === 0 ? T0 : addDays(T0, (6 - dow(T0) + 7) % 7); return { date: s, until: dow(s) === 6 ? addDays(s, 1) : null, wide: true }; });
  each(/\b(?:bu hafta(?!\s?son)|this week(?!end)|esta semana)(?:ki)?\b/g, () => ({ week: true }));
  each(/\b(?:gelecek ay|onumuzdeki ay|next month|el (?:proximo mes|mes que viene))\b/g, () => ({ date: addMonths(T0.slice(0, 8) + '01', 1), wide: true }));
  each(new RegExp(`(?<![a-z])(${DRE})(?: gunu| gunku| aksami| sabahi)?${SUF}${PARTW}(?![a-z])`, 'g'), m => { const w = m[1]; if (w.length <= 3 && !/^(?:pzt|cmt|mon|tue|wed|thu|fri|sat|sun|lun|mie|jue|vie|sab|dom)$/.test(w)) return null; if (/^(?:sat|sun|mon|dom|sab|per|car|sal)$/.test(w) && !/[.,:]|^$/.test(f[m.index + w.length] || '')) { if (!/^\s*[\d-]/.test(f.slice(m.index + w.length))) return null; } return { date: coming(dowOf(w)), part: /aksami/.test(m[0]) ? 'pm' : /sabahi/.test(m[0]) ? 'am' : partOf(m[2]) }; });
  each(/\b(?:por la manana|in the morning|sabahleyin|sabah)\b/g, () => ({ part: 'am', loose: true }));
  each(/\b(?:por la tarde|in the afternoon|ogleden sonra)\b/g, () => ({ part: 'aft', loose: true }));
  each(/\b(?:por la noche|in the evening|aksamleyin|aksam(?:a|i|ki)?)\b(?! yemegi)/g, () => ({ part: 'pm', loose: true }));
  if (hits.filter(h => h.date).length > 1) { const k = hits.findIndex(h => h.date && /^\s*(?:23 nisan|19 mayis|29 ekim|30 agustos|10 kasim|15 temmuz|1 mayis)(?![a-z'])/.test(f.slice(h.i, h.j)) && /^\s+[a-z]{4,}/.test(f.slice(h.j))); if (k >= 0) hits.splice(k, 1); }
  for (const h of hits) { // “…a kadar”, “antes del …” gibi bağlaçlar başlıkta kalmasın
    const m = /^\s*(?:(?:tarihine|gunune|saatine)? ?(?:kadar|dek)|itibaren|arasinda|arasi|tarihlerinde|tarihinde|gunu|saatinde|saatlerinde|saatleri arasinda)\b/.exec(f.slice(h.j)); if (m) { h.j += m[0].length; if (/kadar|dek/.test(m[0])) h.til = true; if (/itibaren/.test(m[0])) h.from = true; }
    const q = (lang === 'tr' ? LEADTR : LEAD).exec(f.slice(0, h.i)); if (q) { h.i -= q[0].length; if (/until|till|hasta/.test(q[0])) h.til = true; if (/from|starting|beginning|as of|partir|desde/.test(q[0])) h.from = true; }
    if (h.date) { const n = /(?:(?<![a-z])(?:onumuzdeki|gelecek|bu|(?:el )?proximo|next|this(?: coming)?|coming|este)\s+)$/.exec(f.slice(0, h.i)); if (n) h.i -= n[0].length; } // “el próximo martes 12”: kesin gün varsa sıfat başlıkta kalmasın
  }
  return hits.sort((a, b) => a.i - b.i);
}
const PH = { am: '09:00', aft: '15:00', pm: '19:00', night: '21:00', noon: '12:00' };
function clock(t, part) {
  let { h, mi } = t; const p = t.part || part;
  if (h > 12) return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
  if (p === 'am') h = h === 12 ? 0 : h; else if (p === 'pm' || p === 'aft') h = h === 12 ? 12 : h + 12; else if (p === 'night') h = h === 12 ? 0 : h >= 6 ? h + 12 : h; else if (p === 'noon') h = h < 6 ? h + 12 : h; else if (h >= 1 && h <= 7) h += 12; // “saat 3” ailede öğleden sonra demektir
  return `${String(h % 24).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
}

/* ---------- bölme ---------- */
const ABBR = /(?:\b(?:dr|sn|av|prof|doc|sk|cad|no|tel|st|mr|mrs|ms|sr|sra|dra|avda|ej|vb|vs|yrd|mah|apt|kat|op|uzm)|\b\d{1,2}|\ba\.m|\bp\.m)$/;
function segments(raw) {
  const out = []; let pos = 0;
  for (const line of raw.split('\n')) {
    let a = 0; const f = fold(line);
    for (let i = 0; i < line.length; i++) {
      const c = line[i], n = line[i + 1];
      const end = (/\p{Extended_Pictographic}|\ufe0f/u.test(line.slice(i - 1, i + 1)) && c >= '\udc00' && c <= '\udfff' && /^\s+\p{Lu}/u.test(line.slice(i + 1))) || (c === '.' || c === '!' || c === '?' || c === ';' || c === '…') && (n === undefined || /\s/.test(n));
      if (!end) continue;
      if (c === '.') { const b = f.slice(a, i); if (ABBR.test(b) && !(/\d$/.test(b) && /[:.]\d\d$/.test(b))) { const nx = line.slice(i + 1).trim()[0]; if (!/\d$/.test(b) || (nx && nx === nx.toLowerCase())) continue; } }
      out.push({ s: pos + a, t: line.slice(a, i + 1), line: pos }); a = i + 1;
    }
    if (a < line.length) out.push({ s: pos + a, t: line.slice(a), line: pos });
    pos += line.length + 1;
  }
  return out.filter(x => /[\p{L}\d]/u.test(x.t));
}

/* ---------- başlık ---------- */
const NOISE = [
  /^\s*(?:sayin|degerli|sevgili|kiymetli) (?:veli(?:lerimiz|ler|miz)?|aile(?:lerimiz|ler)?|anne ?baba(?:lar)?)[,!:]?\s*/, /^\s*(?:dear|hi|hello|hey|hola|buenos dias|buenas(?: tardes)?|queridas?|queridos|estimad[oa]s|merhaba(?:lar)?|selam(?:lar)?|gunaydin|iyi (?:gunler|aksamlar)|good (?:morning|evening|afternoon))(?![a-z])(?: (?:parents?|families|all|everyone|familias|padres|a todos|todos|arkadaslar|herkese|carers|and carers|canim|askim|there|team|love|cielo|carino))*[,!:.]?\s*/,
  /^\s*(?:hatirlatma|duyuru|onemli|bilgilendirme|reminder|just a (?:quick )?reminder(?: that)?|please note(?: that)?|note|fyi|aviso|recordatorio|importante|recordad(?: que)?|os recordamos que|les recordamos que|we (?:would like|want) to remind you that|remember(?: that)?(?! to))\s*[:!,-]?\s*/, /^\s*(?:bu arada|ayrica|also|by the way|btw|and|y|ve|ademas|tambien|por cierto|asimismo|bir de|lutfen|please|por favor|unutmadan|aman|canim|askim)[,:]?\s+/,
  /^\s*(?:arkadaslar|gencler|kizlar|chicos|chicas|guys|folks)(?!\s*(?:gel|bize|ugra))[,!:]?\s+(?=\S+\s+\S)/, /[,.]?\s*(?:haberiniz olsun|bilginiz olsun|bilginize|para que lo sepais|just so you know)[.!]*\s*$/, /[,.]?\s*(?:(?:at )?(?:the )?same time|saat(?:i)? ayni|ayni saatte?|(?:a )?la misma hora)\s*$/,
  /^\s*(?:(?:los|las) (?:ninos|ninas|peques|alumnos)(?: y (?:las )?ninas)? (?:deben|deberan|tienen que|necesitan)|(?:all |the )*(?:children|kids|pupils|students) (?:should|must|(?:will )?need to|are asked to))\s+/,
  /[,.]?\s*(?:unutma(?:yalim|yin|yiniz)?|don't forget|do not forget|no (?:te |os )?olvid(?:es|eis|ar|en))[!.]*\s*$/, /[,.]?\s*(?:lutfen|please|por favor|tesekkurler|tesekkur ederiz|thanks|thank you|gracias|sevgiler|saygilar(?:imizla|imla)?)[!.]*\s*$/,
  /\s*\b(?:yapilacaktir|yapilacak|gerceklestirilecektir|gerceklestirilecek|duzenlenecektir|duzenlenecek|gerceklesecektir|olacaktir|olacak|baslayacaktir|baslayacak|baslar|basliyor|vardir|var(?: unutma)?|varmis|mevcuttur|planlanmistir|planlanmaktadir)[.!]*\s*$/,
  /\s*\b(?:will (?:be held|take place|be|start)|takes? place|is|are|starts?(?: back)?|runs?|se celebrara|tendra lugar|sera|empieza|es|will be on|hay)[.!:]*\s*$/,
  /^\s*(?:hay que|tengo que|tenemos que|debemos|debeis|que(?= \S+[aei]r\b))\s+/, /^\s*(?:can you|could you|would you|can someone|puedes|podrias|puede alguien)\s+(?:please )?/, /^\s*(?:needs?|necesita|there(?:'s| is| will be)|there are|we(?:'ve| have)(?: got)?|(?:i|you) have|i've got|habra|hay|tenemos|tengo|tienes|tiene|has|have|it's|it is|es(?: el| la)?|la clase ira de|benim|bizim|sizin|our|the|we're having|we are having|(?:he|she) has|your child(?:'s)?)\s+/,
  /^\s*(?:lutfen )?(?:takvime|listeye|programa) ekle[:,]?\s*/, /^\s*(?:add|create|schedule|new|put|anade|anadir|crea|pon|apunta|ekle|hatirlat|remind me (?:to|about)|recuerdame|recuerdame que|bana hatirlat|i need to|we need to|need to|remember to|make sure (?:to|you)|hay que|tengo que|tenemos que|debemos|debeis)[:,]?\s+/, /\s+(?:ekle(?:r misin)?|takvime ekle|hatirlat(?:ir misin)?|to (?:the |my )?calendar|al calendario|en el calendario)[.!?]*\s*$/,
  /^\s*(?:an?|un|una|unos|bir|el|la|los|las|the)\s+(?=\S+\s*\S*)/, /^\s*(?:on|at|el|la|de|del|by|for|para|a|en|in|before|antes del?|hasta el|due|from|gunu|tarihinde|tarihi|icin|saat)\s+(?=\S)/, /\s+(?:arasi|olan|bu)\s*$/, /^\s*(?:bu|arasi)\s+(?=\S)/, /\s+(?:on|at|el|los|las|a|de|del|by|in|en|for|para|tarihinde|saat|saatinde|from|the|and|y|ve|ile|icin|tarihine|kadar|en gec|son gun|antes|before|due|before the|this|next|every|cada)\s*$/, /^\s*(?:gunu|tarihinde|kadar|en gec|son gun|olan)\s+/];
function title(seg, f, cuts, kids) {
  for (const c of kids.kids || []) { const m = c.re.exec(f); if (!m) continue; const a = f.slice(0, m.index), z = f.slice(m.index + m[0].length); const lead = /^[\s\W]*$/.test(cuts.reduce((x, [i, j]) => x.map((ch, k) => k >= i && k < j ? ' ' : ch), a.split('')).join('')); const gen = /(?:'(?:in|un|nin|nun|s)|(?:nin|nun))$/.test(m[0]) || m[0] === fold(c.name), tail = /(?:\b(?:for|de|para|with|icin)\s+)$/.exec(a);
    if (lead && gen) cuts = [...cuts, [m.index, m.index + m[0].length + (/^'s/.test(z) ? 2 : 0)]]; else if (tail && /^[\s\W]*$/.test(cuts.reduce((x, [i, j]) => x.map((ch, k) => k + m.index + m[0].length >= i && k + m.index + m[0].length < j ? ' ' : ch), z.split('')).join(''))) cuts = [...cuts, [tail.index, m.index + m[0].length]]; }
  // zaman ifadelerini ve etiketlenen çocuk adlarını çıkar
  let keep = seg.split(''), g = f.split('');
  for (const [i, j] of cuts) for (let k = i; k < j; k++) { keep[k] = ' '; g[k] = ' '; }
  let s = keep.join(''), q = g.join('');
  const cut = (re, w = '') => { const m = re.exec(q); if (!m || !m[0]) return false; s = s.slice(0, m.index) + w + s.slice(m.index + m[0].length); q = q.slice(0, m.index) + w + q.slice(m.index + m[0].length); return true; };
  const trim = () => { for (;;) { const a = q.length; cut(/\(\s*\)/); cut(/\s{2,}/, ' '); cut(/\s+(?=[,.;:!?)])/); cut(/^[\s,.;:!?)\-•*·>&/"'“”|#]+/); cut(/[\s,.;:!(\-•*·>&/"'“”|]+$/); cut(/,\s*,/, ','); cut(/([\s,]*)\bve\b\s*$/); if (q.length === a) break; } };
  cut(/\b(?:runs?|running|is|are|will be|takes? place)(?=\s{3,}\S)/); // “Book fair runs … after school”
  trim(); for (let n = 0; n < 6; n++) { const a = q; for (const re of NOISE) { cut(re); trim(); } if (kids.lang !== 'tr') { cut(/\s+(?:hasta|al|(?:but )?still)\s*$/); trim(); } if (a === q) break; }
  cut(/\s*\b(?:iptal(?: oldu| edildi| edilmistir)?|ertelendi|(?:is |has been |was )?(?:cancell?ed|postponed)|se aplaza|called off|(?:has been |have been |has |have |was |is )?(?:moved|changed|switched|rescheduled)(?: from)?(?: to)?|(?:se )?pasa al|(?:queda |ha sido |esta )?(?:cancelad[oa]|suspendid[oa]|aplazad[oa])(?: al?)?|yapilmayacak(?:tir)?|alindi|tasindi|kaydirildi)\s*$/); cut(/^\s*(?:se (?:ha |han )?(?:cancela(?:do)?|suspend(?:e|ido)|aplaza(?:do)?|adelanta(?:do)?|cambia(?:do)?)|cancell?ed|iptal|no habra)\s*:?\s*(?:el |la |los |las )?/); trim();
  cut(/\?$/); trim();
  // Resmî okul dili → kısa emir: “Öğrencilerimizin yanlarında su getirmesi rica olunur” → “Su getir”
  cut(/^(?:cocuk(?:lar)?(?:imiz)?in(?:izin)?|cocuklarimizin|cocugunuzun|ogrencilerimizin|ogrencilerin|velilerimizin)\s+/); trim(); cut(/^(?:yanlarinda|yaninda|yanlarina|beraberlerinde)\s+/); trim();
  const po = /(\S+?)m([ae])(?:si|leri|lari|niz|mizi?)?(?:ni|nin|n)?\s+(?:onemle )?(?:rica (?:ederiz|olunur|ediyoruz|ederim)|gerekiyor|gerekmektedir|gerek|beklenmektedir)$/.exec(q);
  if (po) { let v = po[1]; const w = v.replace(/(?:(?<=l)[iu]n|(?<=[bcdfghjkmnprstvyz])[iu]l|(?<=[aeiou])n)$/, ''); if (w.length > 1 && !/^(?:kat|ayr)$/.test(w)) v = w; s = s.slice(0, po.index + v.length); q = q.slice(0, po.index + v.length); if (/^ed$/.test(v)) { s = s.slice(0, -1) + 't'; q = q.slice(0, -1) + 't'; } if (v !== po[1]) { const g = /(?:'n[iu]n|(?<=[iu])n)(?=\s(?:(?:iade|teslim) )?\S+$)/.exec(q); if (g) { s = s.slice(0, g.index) + s.slice(g.index + g[0].length); q = q.slice(0, g.index) + q.slice(g.index + g[0].length); } } trim(); }
  const im = /(?<=\s)(getir|gonder|doldur|imzala|hazirla|yatir|ode|teslim et|giy|giydir)(?:sinler|sin|iniz|in|yin|yiniz|elim|alim|yelim|yalim|ecekler|ecegiz)$/.exec(q); if (im) { s = s.slice(0, im.index + im[1].length); q = q.slice(0, im.index + im[1].length); }
  if (!s) return '';
  return s[0].toLocaleUpperCase('tr' === kids.lang ? 'tr' : undefined) + s.slice(1);
}

// Bir cümlede iki ayrı plan: “Karne günü 22 Ocak, yarıyıl tatili 25 Ocak” · “… var, önlük getirelim”
function clauses(sg, now, lang, mdy) {
  const f = fold(sg.t), hits = scan(f, now, lang, mdy); if (!hits.length) return [sg];
  const bare = (a, b) => f.slice(a, b).split('').map((c, k) => hits.some(h => k + a >= h.i && k + a < h.j) ? ' ' : c).join('').replace(/[^a-z]+/g, ' ').trim();
  const bye = /,?\s+(?:(?:haftaya|yarin|pazartesi|cumaya) )?(?:gorusuruz|gorusmek uzere)|,\s+(?:see you|nos vemos|hasta (?:luego|pronto|la proxima|el|la))\b.*$/.exec(f); if (bye && bye.index > 6) return clauses({ ...sg, t: sg.t.slice(0, bye.index) }, now, lang, mdy);
  const cutAt = []; let from = 0;
  for (const m of f.matchAll(/,\s+(?:ve |and |y )?|\s+-\s+|\s+(?:ve|and|y)\s+/g)) {
    const i = m.index, j = i + m[0].length; if (hits.some(h => i >= h.i && i < h.j)) continue;
    const L = hits.filter(h => h.i >= from && h.j <= i), R = hits.filter(h => h.i >= j), bl = bare(from, i), br = bare(j, f.length);
    if (L.some(h => h.date) && R.some(h => h.date) && bl.length > 3 && br.length > 3 && (/,/.test(m[0]) || R.some(h => h.time))) { cutAt.push(j); from = j; continue; }
    if (/,/.test(m[0]) && L.length && !R.length && ACT.test(br) && !/^(?:unutma|don't forget|no olvid|no te olvid|lutfen|please)/.test(br) && /\b(?:var|olacak|olacaktir|yapilacak(?:tir)?|gidiyoruz|gidecegiz)$/.test(bl) && br.split(' ').length > 1) { cutAt.push(j); from = j; continue; }
    if (/,/.test(m[0]) && L.some(h => h.date) && !R.length && bl.length > 3 && !ACT.test(bl) && !/(?:c[ae]g|[iu]yor)[iu]m$/.test(bl) && br.split(' ').length > 1 && EMIR.test(br)) { cutAt.push(j); from = j; }
  }
  if (!cutAt.length) return [sg]; const out = []; let a = 0;
  for (const c of [...cutAt, sg.t.length]) { out.push({ ...sg, s: sg.s + a, t: sg.t.slice(a, c).replace(/[,\s-]+$/, '') }); a = c; } return out;
}
const EMIR = /^(?:please |and |so )?(?:bring|wear|pack|send|pay|rsvp|return|sign|remember to|don't forget to|make sure)\b|^(?:por favor |y )?(?:traer|traed|traigan|llevar|llevad|venid|pagar|firmar|enviar|preparar|acordaos)\b|(?<!\b(?:gel|katil|iste|ol|bulus|gid)[ieu]?)r m[iu]s[iu]n(?:[iu]z)?$|\b(?:getir|gonder|giydir|hazirla|ver|koy|imzala)y?[iu]n(?:[iu]z)?$|\b(?:getir|giy)sin(?:ler)?$/;
const POLITE = /katilim(?:iniz)?i? (?:rica|bekl)|bekliyoruz|bekleriz|bilgilerinize|see you (?:there|then|soon)|os esperamos|les esperamos|look forward|everyone welcome|all welcome|iyi eglenceler|tesekkur|onemle duyurulur/;

/* ---------- ana giriş ---------- */
const nameRe = n => new RegExp(`(?<![a-z])${fold(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:'[a-z]{1,5}|(?:nin|nun|in|un|yi|yu|i|u|ya|ye|a|e)(?![a-z]))?(?![a-z])`);
export function read(raw, ctx) {
  const { now, children = [], members = [], me = null, lang = 'tr', mdy = false } = ctx;
  let text = virgul(raw.replace(/\r/g, '').replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g, ''), ctx);
  // WhatsApp dışa aktarma başlıkları ve e-posta üst bilgileri
  text = text.replace(/^\[?\d{1,2}[./]\d{1,2}[./]\d{2,4},? \d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?: ?[ap]\.?m\.?)?\]?(?: -)? [^:\n]{1,40}: /gim, '')
    .replace(/^(?:from|to|cc|date|sent|de|para|fecha|enviado|kimden|kime|tarih|gonderen|gönderen|gönderme tarihi)\s*: .*[@\d].*$/gim, '').replace(/^(?:subject|asunto|konu)\s*: ?(?:(?:re|fwd?|ynt|rv|ilt)\s*: ?)*/gim, '').replace(/https?:\/\/\S+/g, ' ');
  // “sütü aldım”, “listeden sütü çıkar”; “sütü aldım, yumurta lazım”: düşenler ayrılır, kalan okunur
  { const p = text.length < 300 && !/\n\s*\S/.test(text.trim()) ? text.split(/[,;.!]\s+/) : [], r = p.length > 1 && p.length < 9 ? p.map(x => listeden(x, ctx)) : [], dus = r.length && r.every(Boolean) ? null : listeden(text, ctx); if (dus) return dus;
    if (r.some(Boolean)) { const kalan = p.filter((_, i) => !r[i]).join(', '); return [...new Map(r.flatMap(x => x || []).map(x => [x.ref || x.title, x])).values(), ...(kalan.trim() ? read(kalan, ctx) : [])]; }
  }
  const menu = menuOku(text, ctx); if (menu) return [...menu.liste, ...(/\S/.test(menu.kalan) ? read(menu.kalan, ctx).filter(x => x.date) : [])].slice(0, 20);
  const ye = t => { if (t.length > 160) return null; const f = fold(t); return dilek(t, f, scan(f, now, lang, mdy), ctx); };
  // “Akşama pilav yapalım, pirinç al”: yemekten sonrası ayrı cümle
  const ayir = x => { if (x.t.length < 240) for (const m of x.t.matchAll(/,\s+/g)) if (ye(x.t.slice(0, m.index)) && (!ye(x.t) || urunListe(x.t.slice(m.index + m[0].length), ctx)) || urunListe(x.t.slice(0, m.index), ctx) && urunListe(x.t.slice(m.index + m[0].length), ctx)) return [{ ...x, t: x.t.slice(0, m.index) }, { ...x, s: x.s + m.index + m[0].length, t: x.t.slice(m.index + m[0].length) }]; return [x]; };
  const segs = segments(text).flatMap(ayir).flatMap(x => ye(x.t) ? [x] : clauses(x, now, lang, mdy)), items = [];
  const C = children.map(c => ({ id: c.id, name: c.name, re: nameRe(c.name) })), L = { lang, kids: C }, P = members.map(c => ({ id: c.id, re: nameRe(c.name) }));
  let head = null, last = null, lastLine = -1, gone = null;
  for (const sg of segs) {
    const f = fold(sg.t), hits = scan(f, now, lang, mdy);
    const dates = hits.filter(h => h.date), times = hits.filter(h => h.time), rec = hits.find(h => h.recur), part = hits.find(h => h.part)?.part;
    const cut = hits.map(h => [h.i, h.j]), T0 = now.slice(0, 10), yemek = dilek(sg.t, f, hits, ctx); if (yemek) { items.push(yemek); last = null; continue; }
    const kids = C.filter(c => c.re.test(f)), own = P.find(p => p.re.test(f)) || (/(?<![a-z])(?:ben (?:al|got|bir|ara|gid|yap|hal|ilg)|i'll|i will|i can|yo (?:lo|la|me|voy|recojo|llevo)|bende\b)/.test(f) ? { id: me } : null);
    const rest = f.split('').map((c, k) => cut.some(([i, j]) => k >= i && k < j) ? ' ' : c).join('');
    const con = CONCEPTS.find(c => c.re.test(rest)) || null, act = ACT.test(con ? rest.replace(/\byapilacak\b/g, '') : rest); // “aşı yapılacak” bize düşen bir iş değil
    // “her çarşamba, 6 Ocak’tan itibaren” · “todos los martes hasta el 30 de junio”: tekrarın başı ve sonu
    if (rec) { const one = dates.filter(h => !h.recur), a = one.find(h => h.from), z = one.find(h => h.til); if (a || z) { let b = a?.date || rec.date || T0; for (let n = 0; n < 7 && rec.recur.d && !rec.recur.d.includes(dow(b)); n++) b = addDays(b, 1); rec.date = b; if (z && z.date > b) rec.recur.u = z.date; dates.splice(0, dates.length, rec); } }
    // “tatil 2 Şubat’a kadar”: son gün değil, süren bir dönem
    if (con?.id === 'holiday' && !act && dates.length === 1 && dates[0].til && !dates[0].until && !/odev|homework|deberes/.test(rest)) { const b = last?.date && lastLine === sg.line && last.date < dates[0].date ? addDays(last.date, 1) : T0; Object.assign(dates[0], { date: b, until: dates[0].date > b ? dates[0].date : null }); }
    const span = !!dates.length && dates.every(h => h.until || h.recur), no = none(rest, con);
    const dead = DEAD.test(f) && !(span && !/\b(?:by|due)\b|son (?:gun|tarih)|en gec|plazo|limite|deadline/.test(rest)) && (dates.length > 0 || /en gec|deadline|son (?:gun|tarih)|fecha limite|due/.test(f));
    if (over(f, rest, hits, now, con, act)) { gone = { line: sg.line, date: dates[0]?.date === T0 ? T0 : null, kids: kids.map(k => k.id) }; continue; }
    const words = rest.replace(/[^\p{L}\d]+/gu, ' ').trim();

    // Alışveriş: “süt, ekmek ve yumurta al”, “add milk to the list”, “compra leche y pan”
    if (!hits.some(h => h.date && h.date !== now.slice(0, 10)) && !con && !times.length) { const it = shopping(sg.t, f, ctx, segs.length === 1); if (it) { for (const t of it) items.push({ kind: 'item', title: t, sure: .9, src: sg.t.trim() }); last = null; continue; } }
    // Yalnızca tarih olan satır, altındaki satırların başlığıdır
    if (dates.length && !con && words.replace(/\b(?:gunu|tarihinde|tarihli|haftasi|program|programi|plan|horario|schedule|week of|semana del)\b/g, '').trim().length < 3) { if (last && lastLine === sg.line && !last.date) { stamp(last, dates[0], times[0], part, rec); last = null; continue; } head = { d: dates[0], t: times[0], part }; last = null; continue; }
    if (!words || (/^(?:(?:cok |many |much |muchas |mil )?(?:tesekkur|thanks|gracias)|saygilar|sevgiler|thank you|un saludo|saludos|regards|best|kind regards|kolay gelsin|iyi (?:gunler|aksamlar|tatiller|haftalar))/.test(words))) continue;
    // Selamlama satırı
    if (!hits.length && !act && !con && /^(?:sayin|degerli|sevgili|dear|hola|hi|hello|merhaba|queridas|estimad|buenos|good|gunaydin|selam)/.test(words) && words.split(' ').length < 6) continue;
    if (!hits.length && POLITE.test(f)) continue;
    if (!con && !act && !times.length && words.split(' ').length < 5 && /gorusuruz|gorusmek uzere|gorusuyoruz|\bsee (?:you|u|ya)\b|nos vemos|hasta (?:luego|pronto|manana|entonces)|\btalk (?:soon|then)\b/.test(f)) continue; // “haftaya görüşürüz” plan değildir
    if (!dates.length && !times.length && /^(?:haftalik )?(?:program|plan|horario|schedule|agenda|takvim|duyurular?|notlar|notes)$/.test(words)) continue;
    if (!hits.length && /(?:sinif ogretmeni|ogretmeniniz|okul (?:yonetimi|idaresi|mudurlugu)|class teacher|tutora?|headteacher|la direccion)\s*$/.test(words)) continue;

    const same = last && !dates.length && (last.date || head);
    // Tarihsiz saat cümlesi önceki etkinliği tamamlar: “Gezi perşembe. Otobüs 08:30'da kalkacak.”
    if (same && last.kind === 'event' && times.length && !con && !act) { if (!last.time) { last.time = clock(times[0].time, part); if (times[0].till) last.endTime = clock(times[0].till, part); last.allDay = false; } last.note = join(last.note, sg.t); continue; }
    if (/(?:^|\b)(?:yer|adres|konum|mekan|place|location|address|venue|where|lugar|direccion|donde)\s*:/.test(f) && last) { last.place = sg.t.slice(f.indexOf(':') + 1).trim().replace(/[.,]$/, ''); continue; }

    const useHead = !dates.length && head && (con || act || times.length || words.length > 2) ? head : null;
    let d = dates[0] || useHead?.d || null;
    if (!d && !rec && times.length && last?.date && !last.recur) d = { date: last.date };
    if (!d && !rec && !times.length && con && (CANCEL.test(rest) || MOVED.test(rest))) { items.push(last = { kind: 'event', title: title(sg.t, f, cut, L) || con.names[2], date: null, time: null, allDay: true, childIds: kids.map(k => k.id), ownerId: null, type: con.type, icon: con.icon, concept: con.id, sure: .7, src: sg.t.trim(), cancel: true }); continue; }
    if (!d && !rec && !times.length) {
      if (act && !/^(?:ps|not)\b/.test(words)) { // “Yanlarında su getirsinler” → önceki etkinliğin gününe iş
        const g = gone?.line === sg.line ? gone : null, due = last?.date || g?.date || null; const t = { kind: 'task', title: title(sg.t, f, cut, L), date: due, time: null, childIds: kids.length ? kids.map(k => k.id) : last?.childIds || g?.kids || [], ownerId: own?.id ?? null, type: con?.type || last?.type || 'other', icon: null, sure: due ? .7 : .65, src: sg.t.trim(), linked: !!due };
        if (t.title) items.push(t); continue;
      }
      if (con && !CANCEL.test(f)) { const it = { kind: segs.length === 1 || !last ? 'task' : null, title: title(sg.t, f, cut, L), date: null, time: null, childIds: kids.map(k => k.id), ownerId: own?.id ?? null, type: con.type, icon: con.icon, concept: con.id, sure: .4, src: sg.t.trim(), nodate: true }; if (last?.kind) { last.note = join(last.note, sg.t); continue; } it.kind = 'event'; items.push(it); last = it; lastLine = sg.line; continue; }
      if (last && last.kind === 'event') { last.note = join(last.note, sg.t); continue; }
      if (segs.length === 1) { const t = title(sg.t, f, cut, L); if (t) items.push({ kind: 'task', title: t, date: null, time: null, childIds: kids.map(k => k.id), ownerId: own?.id ?? null, type: 'other', icon: null, sure: .5, src: sg.t.trim() }); }
      continue;
    }
    const list = dates.length > 1 && !dates.some(x => x.until) && !act && !dead && /\b(?:ve|and|y)\b|,/.test(f.slice(dates[0].j, dates[1].i)) && f.slice(dates[0].j, dates[1].i).replace(/\b(?:ve|and|y)\b|[,\s]/g, '').length < 3 ? dates : [d];
    for (const dd of list) {
      const it = { kind: 'event', title: title(sg.t, f, cut, L), date: null, time: null, allDay: true, childIds: kids.map(k => k.id), ownerId: own?.id ?? null, type: con?.type || 'other', icon: con?.icon || null, concept: con?.id || null, sure: .6, src: sg.t.trim() };
      stamp(it, dd, times[0] || (useHead ? useHead.t : null), part || (useHead ? useHead.part : null), rec, now);
      const appt = con && ['dentist', 'doctor', 'vaccine', 'meeting', 'parents'].includes(con.id);
      if (dead || (act && (!con || (!times.length && !['costume', 'trip', 'birthday', 'pickup', 'dropoff', 'holiday', 'show', 'exam'].includes(con.id)) || /randevu al|\bbook\b(?! (?:day|club|fair|week|bag|review|report))|\bcall\b|\bara(?:yin|yalim|mayi)?\b|\bllamar\b|\breservar\b|\bpedir cita\b/.test(rest)))) it.kind = 'task';
      if (dead && appt && times.length && !act) it.kind = 'event';
      if (no) { it.kind = 'event'; it.cancel = it.yok = true; } // takvimde eşi yoksa haber olarak eklenir
      else if (CANCEL.test(rest) || MOVED.test(rest)) { it.cancel = !MOVED.test(rest) || !dates.length; it.moved = MOVED.test(rest) && dates.length > 0; if (it.moved && dates.length > 1) stamp(it, dates[dates.length - 1], times[times.length - 1], part, null, now); }
      if (!it.title || it.title.length < 3 || (con && it.title.length > 60)) it.title = con ? con.names[['tr', 'es', 'en'].indexOf(lang)] || con.names[2] : it.title || sg.t.trim().slice(0, 60);
      if (it.kind === 'event') { const c = /^(.*?\S)(\s+(?:var|is|es))?\s*,\s+/i.exec(it.title); if (c && c[1].length > 3 && (c[2] || (it.title.length > 40 && con?.re.test(fold(c[1]))))) it.title = c[1]; }
      if (it.title.length > 70) it.title = it.title.slice(0, 67).replace(/\s+\S*$/, '') + '…';
      it.sure = Math.min(.98, .55 + (con ? .2 : 0) + (dates.length ? .15 : 0) + (times.length ? .1 : 0) - (dd?.vague ? .2 : 0) - (dd?.wide ? .15 : 0)); if (dd?.vague) it.vague = true;
      items.push(it); last = it; lastLine = sg.line;
    }
  }
  for (const i of items) if (i.kind === 'event' && i.src && i.src.length > i.title.length + 22) i.note = i.src + (i.note ? ' ' + i.note : ''); // özgün cümle notta dursun
  return items.filter(i => i.kind && i.title).slice(0, items.some(i => i.kind === 'item') ? 60 : 20);
}
const join = (a, b) => (a ? a + ' ' : '') + b.trim();
function stamp(it, d, t, part, rec, now) {
  const r = rec?.recur || d?.recur || null; let date = d?.date || rec?.date || null;
  if (!date && now) { date = now.slice(0, 10); if (t && !r) { const c = clock(t.time, part || d?.part); if (c <= now.slice(11, 16)) date = addDays(date, 1); } }
  it.date = date; if (d?.until) it.endDate = d.until;
  const p = part || d?.part;
  if (t) { it.time = clock(t.time, p); if (t.till) { it.endTime = clock(t.till, t.till.part ? null : p); if (it.endTime <= it.time) delete it.endTime; } it.allDay = false; }
  else if (p && !it.endDate) { it.time = PH[p]; it.allDay = false; it.guess = true; }
  if (r) { it.recur = { ...r }; if (r.f === 'w' && !r.d) it.recur.d = [dow(date)]; }
}
function shopping(o, f, ctx, tek) {
  const ur = urunListe(o, ctx, tek), ust = x => x[0].toLocaleUpperCase(ctx.lang === 'tr' ? 'tr' : undefined) + x.slice(1); if (ur) return ur.map(ust).slice(0, 50);
  const ic = icin(o, f, ctx); if (ic?.length) return ic.map(ust);
  let m = /^\s*(?:(?:alisveris )?listesine |(?:alisveris )?listeye )(.+?)(?: ekle(?:r misin)?)?[.!]*\s*$/.exec(f) || /^\s*(.+?) (?:alisveris )?listes?ine ekle[.!]*\s*$/.exec(f) || /^\s*(?:add|put) (.+?) (?:to|on) (?:the |my |our )?(?:shopping |grocery )?list[.!]*\s*$/.exec(f) || /^\s*(?:anade|anadir|pon|apunta) (.+?) (?:a|en) la lista(?: de la compra)?[.!]*\s*$/.exec(f)
    || /^\s*(?:marketten |eve )(.+?) al(?:ir misin|sana|alim|inacak)?[.!?]*\s*$/.exec(f) || /^\s*(?:buy|get|(?:we )?need(?: more| some)?(?= [^,]+(?:,| and ))|we need|we're out of|we are out of|out of|we've run out of|run out of|necesitamos|compra(?:r)?|hay que comprar) (.+?)[.!]*\s*$/.exec(f) || /^\s*((?:[^,.\s][^,.]{1,23},\s*)+[^,.]{2,30}?(?: (?:ve|and|y) [^,.]{2,24})?) (?:al(?:ir misin|sana|alim|inacak)?|lazim|bitti|bitmis)[.!?]*\s*$/.exec(f) || /^\s*((?:\S+ ){0,2}\S+) (?:lazim|bitti|bitmis)[.!]*\s*$/.exec(f) || /^\s*(sut|ekmek|yumurta|su|peynir|meyve|sebze|deterjan|bez|mama)(?:( ve \S+)*) al(?:ir misin|sana|alim)?[.!?]*\s*$/.exec(f) || /^\s*(?:falta|faltan) (.+?)[.!]*\s*$/.exec(f) || (x => x && x[1].split(/\s+ve\s+/).every(urunMu) ? x : null)(/^\s*(.+?) al(?:ir misin|sana|alim|inacak)?[.!?]*\s*$/.exec(f));
  if (!m) return null; const body = m[1] + (m[2] && /^ ve/.test(m[2]) ? m[2] : ''); const i = f.indexOf(body); if (i < 0 || body.length > (body.includes(',') ? 900 : 160)) return null;
  if (/\b(?:hediye|gift|present|regalo|kostum|costume|bilet|ticket|entradas)\b/.test(body)) return null;
  const s = o.slice(i, i + body.length);
  return s.split(/\s*,\s*|\s+(?:ve|and|y|&|ile)\s+/i).map(x => x.trim().replace(/^(?:some|a|an|the|biraz|unos|unas|un|una|el|la|los|las)\s+/i, '')).filter(x => x.length > 1).map(ust).slice(0, 50);
}
