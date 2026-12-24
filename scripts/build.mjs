import { mkdirSync, readFileSync, watch, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { bundle } from "lightningcss";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = resolve(rootDir, "src");
const distDir = resolve(rootDir, "dist");
const BUDGET_GZIP_BYTES = 12 * 1024; // 12 KB strict v0.1 CSS budget
const JS_BUDGET_GZIP_BYTES = 4 * 1024; // 4 KB strict optional JS helper budget
const isWatch = process.argv.includes("--watch");

const entries = [
  { input: "src/index.css", output: "dist/bubblecore.css", enforceBudget: true },
  { input: "src/tokens.css", output: "dist/tokens.css", enforceBudget: false },
  { input: "src/core.css", output: "dist/core.css", enforceBudget: false },
];

function stripJsComments(source) {
  // Remove block/line comments safely while preserving strings, templates, and regexes
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => line.replace(/^\s*\/\/.*$/, "").trim())
    .filter(Boolean)
    .join("\n");
}

function runBuild({ exitOnFail = true } = {}) {
  mkdirSync(distDir, { recursive: true });

  let failed = false;
  console.log("\nBubbleCore CSS Build Report");
  console.log("---------------------------------------------------------");
  console.log(
    `${"Output".padEnd(24)} ${"Raw".padStart(10)} ${"Gzip".padStart(10)} ${"Budget".padStart(10)}`
  );
  console.log("---------------------------------------------------------");

  for (const entry of entries) {
    let result;
    try {
      result = bundle({
        filename: resolve(rootDir, entry.input),
        minify: true,
        sourceMap: false,
      });
    } catch (err) {
      console.error(`Build error in ${entry.input}:`, err?.message ?? err);
      if (exitOnFail) {
        process.exit(1);
      }
      return;
    }

    const outPath = resolve(rootDir, entry.output);
    writeFileSync(outPath, result.code);

    const rawBytes = result.code.byteLength;
    const gzipBytes = gzipSync(result.code).byteLength;
    const budgetLabel = entry.enforceBudget
      ? gzipBytes < BUDGET_GZIP_BYTES
        ? "OK (<12KB)"
        : "EXCEEDED"
      : "-";

    if (entry.enforceBudget && gzipBytes >= BUDGET_GZIP_BYTES) {
      failed = true;
    }

    console.log(
      `${entry.output.padEnd(24)} ${(rawBytes / 1024).toFixed(2).padStart(7)} KB ${(gzipBytes / 1024).toFixed(2).padStart(7)} KB ${budgetLabel.padStart(10)}`
    );
  }

  // Optional progressive-enhancement JS physics helper
  const jsSrc = readFileSync(resolve(rootDir, "src/physics.js"), "utf8");
  const jsOut = Buffer.from(stripJsComments(jsSrc), "utf8");
  writeFileSync(resolve(rootDir, "dist/physics.js"), jsOut);
  const jsRaw = jsOut.byteLength;
  const jsGzip = gzipSync(jsOut).byteLength;
  const jsOk = jsGzip < JS_BUDGET_GZIP_BYTES;
  if (!jsOk) failed = true;
  console.log(
    `${"dist/physics.js".padEnd(24)} ${(jsRaw / 1024).toFixed(2).padStart(7)} KB ${(jsGzip / 1024).toFixed(2).padStart(7)} KB ${(jsOk ? "OK (<4KB)" : "EXCEEDED").padStart(10)}`
  );

  console.log("---------------------------------------------------------\n");

  if (failed) {
    console.error(
      `Error: build exceeded budget (CSS < ${BUDGET_GZIP_BYTES / 1024} KB, JS < ${JS_BUDGET_GZIP_BYTES / 1024} KB gzipped).`
    );
    if (exitOnFail) {
      process.exit(1);
    }
  }
}

runBuild({ exitOnFail: !isWatch });

if (isWatch) {
  let timer;
  console.log("Watching src/ for changes...");

  watch(srcDir, { recursive: true }, (_eventType, filename) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (filename) {
        console.log(`Change detected: src/${filename}`);
      }
      runBuild({ exitOnFail: false });
    }, 100);
  });
}
