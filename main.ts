// DealHound v2 — the hand-in program (Node 22, standard library only).
//
// What it does: it takes the site in app/ and the screenshots in screenshots/
// from this repository and hands them in at /output, plus a dossier.json that
// the vendored make.fun library writes from those files. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The site itself is plain static files: app/index.html opens in desktop
// Chrome and on a phone and works with no network request, and every deal it
// shows lives in its own app/data.js. vendor/makefun-frontend.ts is the kit's
// copy, unchanged — the scorer rebuilds the dossier with its own copy and
// compares the two byte for byte, so this file must not be edited.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// The repository root is the directory this file lives in.
const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Fail loudly, before writing anything, when a piece of the entry is missing.
function requireEntry(relativePath) {
  const fullPath = join(repoRoot, relativePath);
  if (!existsSync(fullPath)) {
    throw new Error(`DealHound v2 is missing ${relativePath} — refusing to hand in half an entry.`);
  }
  return fullPath;
}

// The scorer refuses any screenshot over 256 KiB, so check the cap here and
// fail with a plain message instead of handing in an entry it would refuse.
const SHOT_MAX_BYTES = 262144;
function requireShotsWithinCap(directory) {
  for (const name of readdirSync(directory)) {
    const fullPath = join(directory, name);
    if (!statSync(fullPath).isFile()) continue;
    const size = statSync(fullPath).size;
    if (size > SHOT_MAX_BYTES) {
      throw new Error(`Screenshot ${name} is ${size} bytes, over the 256 KiB cap.`);
    }
  }
}

function countFiles(directory) {
  let total = 0;
  for (const name of readdirSync(directory)) {
    const fullPath = join(directory, name);
    total += statSync(fullPath).isDirectory() ? countFiles(fullPath) : 1;
  }
  return total;
}

const appDir = requireEntry("app");
const shotsDir = requireEntry("screenshots");
requireEntry("app/index.html");
if (countFiles(shotsDir) < 3) {
  throw new Error("DealHound v2 needs at least 3 screenshots — refusing to hand in half an entry.");
}
requireShotsWithinCap(shotsDir);

// Hand the site and its screenshots in, exactly as they are in the repository.
mkdirSync(outputDir, { recursive: true });
cpSync(appDir, join(outputDir, "app"), { recursive: true });
mkdirSync(join(outputDir, "screenshots"), { recursive: true });
cpSync(shotsDir, join(outputDir, "screenshots"), { recursive: true });

// The dossier is the entry's summary: its screenshots, the first load's files
// and bytes, and the site's source. It is written by the vendored library from
// the handed-in files, never by hand, and the caps below are the scorer's own:
// at most 4 screenshots of 256 KiB, at most 993 app files of 16 MiB, and a
// dossier text of 160 KiB.
writeFileSync(
  join(outputDir, "dossier.json"),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
