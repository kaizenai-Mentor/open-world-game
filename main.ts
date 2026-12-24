// Saltmere Vale hand-in (Node 22, standard library only).
//
// The game itself is the static site under game/ — open game/index.html in a
// desktop browser, or run `node serve.ts` and visit http://localhost:8080.
// This program is what the grader runs: it copies game/ and screenshots/
// beside this file into the output directory and writes dossier.json there
// with the vendored make.fun library, byte for byte as the gate rebuilds it.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition: dossier text, screenshot count and
// size, and the game/ tree's entry count, total bytes and path length.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Saltmere Vale handed in: game/, screenshots/ and dossier.json written to ' + out);
} catch (err) {
  // A refusal here means the gate would refuse the same files; surface the
  // library's own reason locally, where it can still be fixed.
  console.error('Saltmere Vale hand-in refused: ' + (err instanceof Error ? err.message : String(err)));
  process.exitCode = 1;
}
