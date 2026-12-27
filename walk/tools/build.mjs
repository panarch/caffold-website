// Only the shared product and font preparation steps need external dependencies.
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { productFor } from "../../tools/product.mjs";
import dialogue from "../locales/dialogue.json" with { type: "json" };

const { checkProduct } = productFor("walk");
const smoke = process.argv[2] === "--smoke";
if (process.argv.length !== (smoke ? 3 : 2)) throw Error("Usage: node walk/tools/build.mjs [--smoke]");
const cwd = resolve(import.meta.dirname, "..");
const python = process.env.PYTHON || "python3";
const jobs = Number(process.env.JOBS || 3);
if (!Number.isInteger(jobs) || jobs < 1 || jobs > 12) throw Error("JOBS must be between 1 and 12");
checkProduct();
execFileSync(process.env.FFMPEG || "ffmpeg", ["-version"]);
if (!smoke) execFileSync(python, ["-B", "-c", "import numpy"]);

const todo = Object.keys(dialogue);
async function capture() {
  while (todo.length) {
    const locale = todo.shift();
    const child = spawn(process.execPath, ["fixtures/capture.mjs", locale], { cwd, stdio: "inherit" });
    const [code] = await once(child, "exit");
    if (code !== 0) {
      todo.length = 0;
      throw Error("Capture failed for " + locale);
    }
  }
}
await Promise.all(Array.from({ length: Math.min(jobs, 3) }, capture));
execFileSync(process.execPath, ["tools/prepare.mjs"], { cwd, stdio: "inherit" });
execFileSync(process.execPath, ["tools/render.mjs", ...(smoke ? ["--smoke"] : [])], {
  cwd,
  stdio: "inherit",
});
if (!smoke) execFileSync(python, ["-B", "tools/verify.py"], { cwd, stdio: "inherit" });
