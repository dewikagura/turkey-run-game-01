// Gobble Dash — hand-in program (Node 22, standard library only).
// It gathers the game and its screenshots from beside this file, drops them
// into the output directory the grader provides, and writes the dossier the
// judge reads, using the vendored make.fun library. The program never touches
// the network and writes the same bytes on every run.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const rootDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces: keep the hand-in inside them or refuse.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  throw new Error(`gobble-dash hand-in: ${message}`);
}

function countGameFiles(dir, prefix = 'game') {
  let files = 0;
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const rel = `${prefix}/${name}`;
    const st = statSync(path);
    if (rel.length > CAPS.game_path_max_bytes) fail(`game path too long: ${rel}`);
    if (st.isDirectory()) {
      const sub = countGameFiles(path, rel);
      files += sub.files;
      bytes += sub.bytes;
    } else if (st.isFile()) {
      files += 1;
      bytes += st.size;
    } else {
      fail(`not a plain file: ${rel}`);
    }
  }
  return { files, bytes };
}

const gameDir = join(rootDir, 'game');
const shotsDir = join(rootDir, 'screenshots');
if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) fail('game/ is missing');
if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) fail('screenshots/ is missing');

const gameCount = countGameFiles(gameDir);
if (gameCount.files > CAPS.game_max_files) fail(`game/ holds ${gameCount.files} files, over the 993 cap`);
if (gameCount.bytes > CAPS.game_max_bytes) fail(`game/ is ${gameCount.bytes} bytes, over the 48 MiB cap`);
const indexStat = statSync(join(gameDir, 'index.html'));
if (indexStat.size > 1024 * 1024) fail('game/index.html is over the 1 MiB cap');

const shotNames = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
if (shotNames.length < 3 || shotNames.length > CAPS.screenshots.max) {
  fail(`screenshots/ holds ${shotNames.length} images, need 3 or 4`);
}
for (const name of shotNames) {
  const st = statSync(join(shotsDir, name));
  if (st.size > CAPS.screenshots.max_bytes) fail(`screenshot ${name} is over the 256 KiB cap`);
}

mkdirSync(outDir, { recursive: true });
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

// buildDossier reads the copied tree back and writes the canonical dossier;
// the gate rebuilds it from the same files and compares byte for byte.
const dossier = buildDossier(outDir, CAPS);
writeFileSync(join(outDir, 'dossier.json'), dossier);

