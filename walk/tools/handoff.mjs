// Package the reviewed preview without rerunning capture or encoding.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { productFor } from "../../tools/product.mjs";
import masters from "../assets/manifest.json" with { type: "json" };
import dialogue from "../locales/dialogue.json" with { type: "json" };

const { commit } = productFor("walk");
const version = process.argv[2];
if (process.argv.length !== 3 || !/^v[1-9]\d*$/.test(version)) {
  throw Error("Usage: node walk/tools/handoff.mjs v<number> (for example v3)");
}
const root = resolve(import.meta.dirname, "..");
const preview = join(root, "preview");
const exportsDir = resolve(root, "../.caffold/exports/walk");
const destination = join(exportsDir, version);
function requireUnusedVersion() {
  if (lstatSync(destination, { throwIfNoEntry: false })) throw Error("Already exists: " + destination);
}
requireUnusedVersion();

const manifest = readFileSync(join(preview, "mp4.json"));
const rows = JSON.parse(manifest);
assert.equal(rows.length, 12, "Expected twelve editions");
assert.deepEqual(rows.map((row) => row.locale).sort(), Object.keys(dialogue).sort(), "Wrong locales");
assert.equal(new Set(rows.map((row) => row.sha256)).size, 12, "Duplicate movies");
for (const row of rows) {
  const lang = row.locale;
  assert.equal(row.file, `the-third-star-${lang}.mp4`);
  assert.equal(row.vtt, `${lang}.vtt`);
  assert.equal(row.productCommit, commit, `Product pin changed for ${lang}`);
  assert.equal(row.sourceWavSha256, masters.files[`audio/${lang}.wav`].sha256, `Mix changed for ${lang}`);
}

// Keep incomplete deliveries out of the versioned path, even on a failed copy.
mkdirSync(exportsDir, { recursive: true });
const staging = mkdtempSync(join(exportsDir, `.${version}-`));
try {
  for (const row of rows) {
    for (const [name, hash] of [[row.file, row.sha256], [row.vtt, row.vttSha256]]) {
      const copy = join(staging, name);
      copyFileSync(join(preview, name), copy);
      const bytes = readFileSync(copy);
      if (name === row.file) assert.equal(bytes.length, row.bytes, `Size mismatch for ${name}`);
      assert.equal(createHash("sha256").update(bytes).digest("hex"), hash, `Hash mismatch for ${name}`);
    }
  }
  assert(manifest.equals(readFileSync(join(preview, "mp4.json"))), "Preview changed during handoff");
  writeFileSync(join(staging, "mp4.json"), manifest);
  requireUnusedVersion();
  renameSync(staging, destination);
} catch (error) {
  rmSync(staging, { recursive: true, force: true });
  throw error;
}
console.log("12 movies and 12 subtitle tracks ready for PM handoff:", join(destination, "mp4.json"));
