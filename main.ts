// Senja Cup — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library. The grader runs
// it twice; both runs must write the same bytes, so it does nothing
// time-dependent: a plain copy plus the dossier the library computes.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Write only INSIDE the output directory; never remove /output itself.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: the text budget shapes the dossier bytes, the
// rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function quickRefusals(): string[] {
  const found: string[] = [];
  if (!existsSync(join(here, 'game', 'index.html'))) {
    found.push('game/index.html is missing');
  }
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir)
      .filter((name) => !name.startsWith('.'))
      .sort();
    if (shots.length < 3 || shots.length > 4) {
      found.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    }
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > 262144) found.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
    }
  }
  return found;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  // Post-write check: the hand-in is only complete when the dossier
  // actually landed and the page is beside it.
  const dossierPath = join(out, 'dossier.json');
  if (!existsSync(dossierPath) || statSync(dossierPath).size === 0) {
    throw new Error('dossier.json was not written');
  }
  if (!existsSync(join(out, 'game', 'index.html'))) {
    throw new Error('game/index.html is missing from the output');
  }
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const found = quickRefusals();
  const lines = ['main.ts: no dossier.json written: buildDossier refuses this entry:'];
  for (const line of found) lines.push(`  ${line}`);
  lines.push(`(buildDossier stopped at: ${err.message})`);
  console.error(lines.join('\n'));
  process.exitCode = 1;
}
