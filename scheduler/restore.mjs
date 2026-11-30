// Restaurar una copia de seguridad.
//   node scheduler/restore.mjs <archivo.json.gz> [colecciones separadas por coma] [--aplicar]
// Sin --aplicar solo muestra qué cambiaría (no toca nada). Con --aplicar vuelve a escribir
// cada documento tal como estaba en la copia. No borra documentos nuevos que no estén en la copia.
import admin from 'firebase-admin';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const [file, colsArg = ''] = process.argv.slice(2);
const apply = process.argv.includes('--aplicar');
if (!file) { console.log('Uso: node scheduler/restore.mjs <archivo.json.gz> [colecciones] [--aplicar]'); process.exit(1); }
const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}');
if (!sa.project_id) { console.log('Falta el secreto FIREBASE_SERVICE_ACCOUNT.'); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();

const bk = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
if (bk.project !== sa.project_id) { console.log(`La copia es de otro proyecto (${bk.project}).`); process.exit(1); }
const back = (v) => {
  if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 1 && '__ts' in v) return admin.firestore.Timestamp.fromMillis(v.__ts);
  if (Array.isArray(v)) return v.map(back);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, back(x)]));
  return v;
};
const wanted = colsArg && colsArg !== '--aplicar' ? colsArg.split(',').map((x) => x.trim()).filter(Boolean) : Object.keys(bk.collections);
console.log(`Copia del ${new Date(bk.at).toLocaleString('es-PE', { timeZone: 'America/Lima' })} · ${apply ? 'RESTAURANDO' : 'solo revisión (no se cambia nada)'}`);
for (const col of wanted) {
  const docs = bk.collections[col];
  if (!docs) { console.log(`${col}: no está en la copia`); continue; }
  const now = await db.collection(col).get();
  const cur = new Map(now.docs.map((d) => [d.id, JSON.stringify(d.data())]));
  let same = 0; let changed = 0; let missing = 0;
  for (const [id, data] of Object.entries(docs)) {
    if (!cur.has(id)) missing++; else if (cur.get(id) === JSON.stringify(data)) same++; else changed++;
  }
  console.log(`${col}: ${Object.keys(docs).length} en la copia · ${same} iguales · ${changed} distintos · ${missing} que ya no existen · ${now.size - same - changed} nuevos desde la copia`);
  if (!apply) continue;
  let batch = db.batch(); let n = 0;
  for (const [id, data] of Object.entries(docs)) {
    batch.set(db.collection(col).doc(id), back(data));
    if (++n % 400 === 0) { await batch.commit(); batch = db.batch(); }
  }
  await batch.commit();
  console.log(`  ${col}: ${n} documentos restaurados`);
}
console.log('Listo.');
