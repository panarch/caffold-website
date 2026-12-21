import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import lock from "../caffold.lock.json" with { type: "json" };

const { repository, commit } = lock;
export { commit };
if (!/^[a-f0-9]{40}$/.test(commit)) throw Error("Expected a full Caffold Git SHA");
export const product = resolve(import.meta.dirname, "../.cache/caffold", commit);
export const productRequire = createRequire(join(product, "frontend/package.json"));

function git(...args) {
  return execFileSync("git", args, { cwd: product, encoding: "utf8" }).trim();
}

export function checkProduct() {
  if (!existsSync(join(product, ".git"))) throw Error("Run node tools/product.mjs from the repository root first");
  if (git("rev-parse", "HEAD") !== commit || git("status", "--porcelain")) {
    throw Error("Expected a clean checkout of " + commit + " in " + product);
  }
}

export function checkBuild(id) {
  const label = id.split(".")[0];
  if (label.length < 8 || !commit.startsWith(label)) throw Error("Unexpected Caffold build " + id);
}

if (import.meta.main) {
  const [mode, ...extra] = process.argv.slice(2);
  if (extra.length || ![undefined, "--build-only", "--use-prebuilt"].includes(mode)) {
    throw Error("Usage: node tools/product.mjs [--build-only | --use-prebuilt]");
  }
  if (mode === "--use-prebuilt" && !existsSync(join(product, "target/debug/caffold"))) {
    throw Error("Missing prebuilt server for " + commit);
  }
  mkdirSync(product, { recursive: true });
  if (!existsSync(join(product, ".git"))) git("init", "--quiet");
  if (spawnSync("git", ["rev-parse", "--verify", "--quiet", "HEAD"], {cwd:product}).status === 1) {
    git("fetch", "--depth=1", "--no-tags", repository, commit);
    git("checkout", "--detach", commit);
  }
  checkProduct();
  const frontend = join(product, "frontend");
  // The directory is specific to this commit. Reinstalling on every run
  // touches frontend/ and makes Cargo mint a new timestamped build ID.
  if (!existsSync(join(frontend, "node_modules/.package-lock.json"))) {
    execFileSync("npm", ["ci", "--prefer-offline", "--no-fund", "--no-audit"], { cwd: frontend, stdio: "inherit" });
  }
  if (mode !== "--build-only") {
    execFileSync(process.execPath, ["node_modules/playwright/cli.js", "install", "chromium"], { cwd: frontend, stdio: "inherit" });
  }
  if (mode !== "--use-prebuilt") {
    execFileSync("cargo", ["build", "--locked", "-p", "caffold", "--bin", "caffold", "--target-dir", "target"], {
      cwd: product, stdio: "inherit"
    });
  }
  checkProduct();
  console.log("Prepared Caffold", commit);
}
