// Шаг build: собирает статику в dist/ и подставляет версию кэша в sw.js.
// Версию и окружение берём из переменных окружения (их задаёт CI):
//   CACHE_VERSION — обычно git SHA коммита;
//   APP_ENV       — production / staging / development.
import { mkdir, cp, rm, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setCacheVersion } from './lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

// что копируем в сборку
const ASSETS = [
  'index.html',
  'offline.html',
  'manifest.json',
  'sw.js',
  'css',
  'js',
  'icons',
  'data',
];

const version = process.env.CACHE_VERSION || `build-${Date.now()}`;
const appEnv = process.env.APP_ENV || 'development';

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const asset of ASSETS) {
  await cp(path.join(root, asset), path.join(dist, asset), { recursive: true });
}

// подставляем версию кэша в собранный sw.js
const swPath = path.join(dist, 'sw.js');
const sw = await readFile(swPath, 'utf8');
await writeFile(swPath, setCacheVersion(sw, version));

console.log(`[build] APP_ENV=${appEnv}  CACHE_VERSION=${version}  →  dist/`);
