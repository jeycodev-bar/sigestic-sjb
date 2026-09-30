// scripts/migrar-zod-v4.mjs
//
// Uso:
//   node scripts/migrar-zod-v4.mjs
//
// Reemplaza, en todos los api/src/**/*.schema.ts:
//   z.string().uuid(...)      -> z.uuid(...)
//   z.string().email(...)     -> z.email(...)
//   z.string().url(...)       -> z.url(...)
//   z.string().datetime(...)  -> z.iso.datetime(...)
//   z.nativeEnum(X)           -> z.enum(X)
//
// Es una migración mecánica 1:1 documentada por Zod v4 — segura de aplicar
// en bloque porque no cambia la forma del valor validado ni de los errores
// (a diferencia de flatten() -> treeifyError(), que sí cambia el shape del
// resultado y requiere revisar el código que lo consume a mano).

import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..', 'api', 'src');

const REEMPLAZOS = [
  [/z\.string\(\)\.uuid\(/g, 'z.uuid('],
  [/z\.string\(\)\.email\(/g, 'z.email('],
  [/z\.string\(\)\.url\(/g, 'z.url('],
  [/z\.string\(\)\.datetime\(/g, 'z.iso.datetime('],
  [/z\.nativeEnum\(/g, 'z.enum('],
];

function archivosSchema(dir) {
  const resultado = [];
  for (const entry of readdirSync(dir)) {
    const ruta = join(dir, entry);
    if (statSync(ruta).isDirectory()) {
      resultado.push(...archivosSchema(ruta));
    } else if (entry.endsWith('.schema.ts')) {
      resultado.push(ruta);
    }
  }
  return resultado;
}

let totalCambios = 0;

for (const ruta of archivosSchema(ROOT)) {
  const original = readFileSync(ruta, 'utf8');
  let actualizado = original;

  for (const [patron, reemplazo] of REEMPLAZOS) {
    actualizado = actualizado.replace(patron, reemplazo);
  }

  if (actualizado !== original) {
    writeFileSync(ruta, actualizado, 'utf8');
    const cambios = REEMPLAZOS.reduce(
      (acc, [patron]) => acc + (original.match(patron)?.length ?? 0),
      0,
    );
    totalCambios += cambios;
    console.log(`✓ ${ruta.replace(ROOT, 'src')} (${cambios} reemplazos)`);
  }
}

console.log(`\nTotal: ${totalCambios} reemplazos aplicados.`);
console.log('Revisa el diff (git diff) antes de commitear — es mecánico pero siempre vale la pena mirar.');
