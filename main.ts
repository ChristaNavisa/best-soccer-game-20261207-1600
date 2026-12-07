// Senja Cup — the hand-in program: copies game/ and screenshots/ to the
// output directory and writes dossier.json with buildDossier.
// Runs on Node 22, standard library only, no network, deterministic output.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const rootDir = resolve(import.meta.dirname);

function fail(message) {
  console.error(`senja-cup main.ts: ${message}`);
  process.exit(1);
}

if (!existsSync(join(rootDir, 'game', 'index.html'))) fail('game/index.html is missing');
if (!existsSync(join(rootDir, 'screenshots'))) fail('screenshots/ is missing');

const shots = readdirSync(join(rootDir, 'screenshots')).filter((n) => !n.startsWith('.'));
if (shots.length < 3 || shots.length > 4) fail(`screenshots/ holds ${shots.length} images, need 3 or 4`);
for (const name of shots) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name)) fail(`screenshots/${name}: name not allowed`);
  const bytes = statSync(join(rootDir, 'screenshots', name)).size;
  if (bytes > 262144) fail(`screenshots/${name}: ${bytes} bytes, over the 256 KiB cap`);
}
// The gate refuses symbolic links under game/: fail early with a clear reason.
(function checkNoLinks(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink() || lstatSync(path).isSymbolicLink()) fail(`${path}: a symbolic link (game/ holds plain files only)`);
    if (entry.isDirectory()) checkNoLinks(path);
  }
})(join(rootDir, 'game'));
if (statSync(join(rootDir, 'game', 'index.html')).size > 1048576) fail('game/index.html is over the 1 MiB cap');

mkdirSync(outDir, { recursive: true });
rmSync(join(outDir, 'game'), { recursive: true, force: true });
rmSync(join(outDir, 'screenshots'), { recursive: true, force: true });
rmSync(join(outDir, 'dossier.json'), { force: true });

cpSync(join(rootDir, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(rootDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`senja-cup main.ts: wrote ${shots.length} screenshots, game/ and dossier.json (${dossier.length} bytes) to ${outDir}`);
