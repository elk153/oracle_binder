// D-097: fails when the main chunk (the JavaScript every visit downloads
// before Home shows) grows above its budget. Run after `npm run build`:
//
//   npm run size
//
// The main chunk is the module script dist/index.html loads. Its size is
// measured gzipped (zlib level 9), since that is what travels; Vite's own
// build output prints a figure about 1 % higher for the same file.
//
// Raising the budget is a decision, not a fix: first run `npm run analyze`
// and see whether the new code can load on demand (lazy pages, lazy parts
// such as the card popovers and forms, per-language strings). If it cannot,
// raise MAIN_CHUNK_BUDGET_KB here and record why in DECISIONS.md (D-097).
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

/** Gzip size limit of the main chunk, in kB (1 kB = 1000 bytes, as Vite reports). */
const MAIN_CHUNK_BUDGET_KB = 270;

const html = readFileSync("dist/index.html", "utf8");
const entry = /<script type="module"[^>]*\ssrc="\/([^"]+\.js)"/.exec(html)?.[1];
if (!entry) {
  console.error("No module script in dist/index.html. Run `npm run build` first.");
  process.exit(1);
}

const gzipKb = gzipSync(readFileSync(`dist/${entry}`), { level: 9 }).length / 1000;
const summary = `Main chunk ${entry}: ${gzipKb.toFixed(1)} kB gzip (budget ${MAIN_CHUNK_BUDGET_KB} kB).`;
if (gzipKb > MAIN_CHUNK_BUDGET_KB) {
  console.error(`${summary} Over budget: see scripts/check-bundle-size.ts.`);
  process.exit(1);
}
console.log(summary);
