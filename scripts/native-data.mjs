// Keeps the phone app small: only the Bibles below travel inside it. The rest come from the website the first time someone opens one, and stay on the phone.
// Usage: node scripts/native-data.mjs dist/data   (part of `npm run build:native`)
import fs from 'node:fs';
import path from 'node:path';
import { TRANSLATIONS } from './canon.mjs';

const dir = process.argv[2];
if (!dir) throw new Error('usage: native-data.mjs <data folder of the build>');
const inside = new Set(TRANSLATIONS.filter((t) => t.file !== 'more').map((t) => t.id));
const file = path.join(dir, 'index.json');
const index = JSON.parse(fs.readFileSync(file, 'utf8'));
let bytes = 0;
for (const t of index.translations) {
  const f = path.join(dir, `${t.id}.json`);
  if (inside.has(t.id)) { bytes += fs.statSync(f).size; continue; }
  fs.rmSync(f);
  t.away = true;
}
fs.writeFileSync(file, JSON.stringify(index));
console.log(`${inside.size} of ${index.translations.length} Bibles go inside the app (${Math.round(bytes / 1048576)} MB before packing)`);
