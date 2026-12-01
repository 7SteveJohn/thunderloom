// Assemble the static Thunderloom entry without depending on a build tool or the network.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const source = fileURLToPath(new URL('.', import.meta.url));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
if (destination === resolve(source)) throw new Error('Choose an output directory other than the source repository.');
mkdirSync(destination, { recursive: true });
// Keep the output mount itself in place. Replace only the two directories we own.
for (const folder of ['game', 'screenshots']) {
  const target = join(destination, folder);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  const original = join(source, folder);
  if (existsSync(original)) cpSync(original, target, { recursive: true });
  else mkdirSync(target, { recursive: true });
}
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  const dossier = buildDossier(destination, caps);
  writeFileSync(join(destination, 'dossier.json'), dossier);
  console.log(`Thunderloom packaged: game/, ${readdirSync(join(destination, 'screenshots')).length} screenshots, dossier.json`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // Keep an earlier dossier from looking like the result of a failed build.
  rmSync(join(destination, 'dossier.json'), { force: true });
  console.error(`Thunderloom package refused: ${error.message}`);
  console.error('Add the real browser captures to screenshots/ and run the packager again.');
  process.exitCode = 1;
}
