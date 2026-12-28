// Görüntüden okunan yazı gerçekten plana dönüşüyor mu?
import { readFileSync } from 'node:fs'; import { join } from '../../app/www/js/satir.js'; import { read } from '../../app/www/js/oku.js';
const [f, lang, ...want] = process.argv.slice(2), txt = join(JSON.parse(readFileSync(f, 'utf8'))); console.log(txt, '\n');
const got = read(txt, { now: '2026-12-28T12:00', lang, children: [], members: [] }).map(i => `${i.kind} ${i.date} ${i.time || ''}`.trim()); console.log(read(txt, { now: '2026-12-28T12:00', lang }).map(i => i.title)); for (const w of want) if (!got.includes(w)) { console.error('EKSİK', w, got); process.exit(1); } console.log('tamam', got);
