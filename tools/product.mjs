import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import lock from "../caffold.lock.json" with { type: "json" };

function git(product, ...args) {
  return execFileSync("git", args, { cwd: product, encoding: "utf8" }).trim();
}

export function productFor(project) {
  const commit = lock.commits[project];
  if (typeof commit !== "string" || !/^[a-f0-9]{40}$/.test(commit)) {
    throw Error("Expected a full Caffold Git SHA in commits." + project);
  }
  const product = resolve(import.meta.dirname, "../.cache/caffold", commit);
  const productRequire = createRequire(join(product, "frontend/package.json"));

  function checkProduct() {
    if (!existsSync(join(product, ".git"))) throw Error(`Run node tools/product.mjs ${project} from the repository root first`);
    if (git(product, "rev-parse", "HEAD") !== commit || git(product, "status", "--porcelain")) {
      throw Error("Expected a clean checkout of " + commit + " in " + product);
    }
  }

  function checkBuild(id) {
    const label = id.split(".")[0];
    if (label.length < 8 || !commit.startsWith(label)) throw Error(`Unexpected Caffold build for ${project}: ${id}`);
  }

  return { commit, product, productRequire, checkProduct, checkBuild };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const project = args.length && !args[0].startsWith("--") ? args.shift() : "site";
  const [mode, ...extra] = args;
  if (!["site", "video", "walk"].includes(project) || extra.length || ![undefined, "--build-only", "--use-prebuilt"].includes(mode)) {
    throw Error("Usage: node tools/product.mjs [site | video | walk] [--build-only | --use-prebuilt]");
  }
  const { commit, product, checkProduct } = productFor(project);
  if (mode === "--use-prebuilt" && !existsSync(join(product, "target/debug/caffold"))) {
    throw Error("Missing prebuilt server for " + commit);
  }
  mkdirSync(product, { recursive: true });
  if (!existsSync(join(product, ".git"))) git(product, "init", "--quiet");
  if (spawnSync("git", ["rev-parse", "--verify", "--quiet", "HEAD"], {cwd:product}).status === 1) {
    git(product, "fetch", "--depth=1", "--no-tags", lock.repository, commit);
    git(product, "checkout", "--detach", commit);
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
