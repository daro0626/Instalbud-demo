// Buduje f/assets/js/scena-f.js (Three.js + scena) jako jeden zminifikowany moduł ES.
// Użycie: cd f/src && npm ci && node build.mjs
import { build } from 'esbuild';
import { statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
const out = new URL('../assets/js/scena-f.js', import.meta.url).pathname;
await build({
  entryPoints: [new URL('./scena.mjs', import.meta.url).pathname],
  bundle: true, format: 'esm', minify: true, target: ['es2020', 'safari15'], outfile: out,
  legalComments: 'eof', logLevel: 'warning',
});
const raw = statSync(out).size, gz = gzipSync(readFileSync(out)).length;
console.log(`scena-f.js: ${(raw / 1024).toFixed(0)} KB, gzip ${(gz / 1024).toFixed(0)} KB`);
