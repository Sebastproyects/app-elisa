// Copia de seguridad: guarda TODAS las colecciones de Firestore en un archivo .json.gz.
// La corre GitHub Actions una vez al día; el archivo queda guardado 60 días en la pestaña Actions.
import admin from 'firebase-admin';
import { writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}');
if (!sa.project_id) { console.log('Falta el secreto FIREBASE_SERVICE_ACCOUNT.'); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();

// Fechas de Firestore → texto, para poder volver a escribirlas igual al restaurar.
const plain = (v) => {
  if (v instanceof admin.firestore.Timestamp) return { __ts: v.toMillis() };
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  return v;
};

const out = { project: sa.project_id, at: Date.now(), collections: {} };
for (const col of await db.listCollections()) {
  const snap = await col.get();
  out.collections[col.id] = Object.fromEntries(snap.docs.map((d) => [d.id, plain(d.data())]));
  console.log(`${col.id}: ${snap.size} documentos`);
}
const day = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
mkdirSync('backup', { recursive: true });
const gz = gzipSync(JSON.stringify(out));
writeFileSync(`backup/elisa-${day}.json.gz`, gz);
console.log(`Copia lista: backup/elisa-${day}.json.gz (${Math.round(gz.length / 1024)} KB)`);
