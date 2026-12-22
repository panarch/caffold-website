import { spawn } from "node:child_process";
import { once } from "node:events";
import { availableParallelism } from "node:os";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { languages } from "../.build/app/content.js";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    jobs: { type: "string" }, locale: { type: "string" },
    sample: { type: "boolean" }, light: { type: "boolean" }, dark: { type: "boolean" },
    laptop: { type: "boolean" }, phone: { type: "boolean" },
  },
});
const { jobs, locale, ...flags } = values;
if (jobs !== undefined && (!/^[1-9]\d*$/.test(jobs) || !Number.isSafeInteger(Number(jobs)))) {
  throw Error("--jobs must be a positive integer");
}
if (locale !== undefined && !languages.includes(locale)) throw Error("Unsupported locale " + locale);

// Each locale owns its output paths. Keep all groups and themes for it in one process.
const pending = locale ? [locale] : [...languages];
const count = pending.length;
const limit = Math.min(count, jobs === undefined ? availableParallelism() : Number(jobs));
const args = [...positionals, ...Object.keys(flags).map(name => "--" + name)];
const active = new Set();
const started = performance.now();
let completed = 0;

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    process.exitCode = signal === "SIGINT" ? 130 : 143;
    for (const child of active) child.kill(signal);
  });
}

async function worker() {
  while (pending.length && !process.exitCode) {
    const lang = pending.shift();
    const child = spawn(process.execPath, ["tools/capture.mjs", "--locale=" + lang, ...args]);
    active.add(child);
    for (const stream of ["stdout", "stderr"]) {
      createInterface({ input: child[stream] }).on("line", line => {
        process[stream].write(`[${lang}] ${line}\n`);
      });
    }
    try {
      const [code, signal] = await once(child, "close");
      if (code !== 0) throw Error(signal ?? "exit " + code);
      console.log(`[${lang}] Finished (${++completed}/${count})`);
    } catch (error) {
      console.error(`[${lang}] Capture failed (${error.message})`);
      process.exitCode ||= 1;
    } finally {
      active.delete(child);
    }
  }
}

console.log(`Capturing ${pending.join(", ")} with ${limit} worker${limit === 1 ? "" : "s"}`);
await Promise.all(Array.from({ length: limit }, worker));
if (pending.length) console.error(`Skipped ${pending.join(", ")}`);
console.log(`Finished ${completed}/${count} in ${((performance.now() - started) / 1000).toFixed(1)}s`);
