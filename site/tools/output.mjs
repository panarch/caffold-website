import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const sha256 = data => createHash("sha256").update(data).digest("hex");

// Use the same URL paths and ordering on every build machine.
export function fileHashes(root) {
  const files = readdirSync(root, {recursive:true, withFileTypes:true})
    .filter(entry => entry.isFile())
    .map(entry => relative(root, join(entry.parentPath, entry.name)).split(sep).join("/"))
    .sort();
  return Object.fromEntries(files.map(file => [file, sha256(readFileSync(join(root, file)))]));
}

export const assetId = hashes => sha256(JSON.stringify(hashes));
