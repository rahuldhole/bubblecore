import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { bundle } from "lightningcss";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = resolve(rootDir, "dist");
const BUDGET_GZIP_BYTES = 12 * 1024; // 12 KB strict v0.1 budget

const entries = [
  { input: "src/index.css", output: "dist/bubblecore.css", enforceBudget: true },
  { input: "src/tokens.css", output: "dist/tokens.css", enforceBudget: false },
  { input: "src/core.css", output: "dist/core.css", enforceBudget: false },
];

mkdirSync(distDir, { recursive: true });

let failed = false;
console.log("\nBubbleCore CSS Build Report");
console.log("---------------------------------------------------------");
console.log(
  `${"Output".padEnd(24)} ${"Raw".padStart(10)} ${"Gzip".padStart(10)} ${"Budget".padStart(10)}`
);
console.log("---------------------------------------------------------");

for (const entry of entries) {
  const result = bundle({
    filename: resolve(rootDir, entry.input),
    minify: true,
    sourceMap: false,
  });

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

console.log("---------------------------------------------------------\n");

if (failed) {
  console.error(
    `Error: dist/bubblecore.css exceeded the ${BUDGET_GZIP_BYTES / 1024} KB gzipped budget.`
  );
  process.exit(1);
}
