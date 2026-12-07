// Senja Cup r3 — the hand-in program. Copies game/ and screenshots/ into
// the output directory and writes dossier.json with buildDossier from the
// kit's vendor/makefun-game.ts. Node 22, standard library only, no network,
// and the same bytes on every run.

import {
  cpSync, existsSync, mkdirSync, readdirSync, rmSync, readFileSync,
  statSync, writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const rootDir = resolve(import.meta.dirname);
const gameDir = join(rootDir, 'game');
const shotsDir = join(rootDir, 'screenshots');

function die(message) {
  console.error(`senja-cup r3 main.ts: ${message}`);
  process.exit(1);
}

function isImage(bytes) {
  // JPEG starts FF D8 FF; PNG starts with its 8-byte signature.
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  return bytes.length > 8 && png.every((b, i) => bytes[i] === b);
}

function checkShots() {
  if (!existsSync(shotsDir)) die('screenshots/ is missing');
  const names = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
  if (names.length < 3 || names.length > 4) {
    die(`screenshots/ holds ${names.length} images, need 3 or 4`);
  }
  for (const name of names) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name)) die(`screenshots/${name}: name not allowed`);
    const path = join(shotsDir, name);
    const bytes = readFileSync(path);
    if (bytes.length > 262144) die(`screenshots/${name}: ${bytes.length} bytes, over the 256 KiB cap`);
    if (!isImage(bytes)) die(`screenshots/${name}: not a PNG or JPEG`);
  }
  return names;
}

function checkGame() {
  if (!existsSync(join(gameDir, 'index.html'))) die('game/index.html is missing');
  if (statSync(join(gameDir, 'index.html')).size > 1048576) die('game/index.html is over the 1 MiB cap');
  let entries = 0;
  let total = 0;
  (function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      entries += 1;
      const path = join(dir, entry.name);
      if (entry.isSymbolicLink()) die(`${path}: a symbolic link (game/ holds plain files only)`);
      if (entry.isDirectory()) walk(path);
      else total += statSync(path).size;
    }
  })(gameDir);
  if (entries > 993) die(`game/ holds ${entries} entries, over the 993 cap`);
  if (total > 50331648) die(`game/ is ${total} bytes, over the 48 MiB cap`);
}

const shots = checkShots();
checkGame();
if (!existsSync(join(rootDir, 'vendor', 'makefun-game.ts'))) die('vendor/makefun-game.ts is missing');

mkdirSync(outDir, { recursive: true });
rmSync(join(outDir, 'game'), { recursive: true, force: true });
rmSync(join(outDir, 'screenshots'), { recursive: true, force: true });
rmSync(join(outDir, 'dossier.json'), { force: true });

cpSync(gameDir, join(outDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`senja-cup r3 main.ts: ${shots.length} screenshots, game/ and dossier.json (${dossier.length} bytes) -> ${outDir}`);
