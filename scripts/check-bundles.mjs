import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const distDir = path.resolve(process.argv[2] || 'apps/web/dist');
const MAX_ENTRY_GZIP_KB = 150;

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

if (!existsSync(distDir)) {
  throw new Error(
    `Build output not found at ${distDir}. Run pnpm build first.`,
  );
}

const allFiles = walk(distDir);
const relFiles = allFiles.map((f) =>
  path.relative(distDir, f).replace(/\\/g, '/'),
);
const violations = [];

// 1. Zero .onnx voice models bundled inside static dist/
const onnxFiles = relFiles.filter((f) => f.endsWith('.onnx'));
if (onnxFiles.length) {
  violations.push(`Bundled .onnx files are forbidden: ${onnxFiles.join(', ')}`);
}

// 2. Inspect initial entry JS referenced directly in index.html
const indexHtmlPath = path.join(distDir, 'index.html');
if (!existsSync(indexHtmlPath)) {
  violations.push('Missing index.html in dist/');
} else {
  const html = readFileSync(indexHtmlPath, 'utf8');
  const scriptMatch = html.match(/<script[^>]+src="([^"]+\.js)"/);
  if (!scriptMatch) {
    violations.push('Could not locate entry JS script tag in index.html');
  } else {
    const entryRel = scriptMatch[1].replace(/^\.\//, '').replace(/^\//, '');
    const entryPath = path.join(distDir, entryRel);
    const buf = readFileSync(entryPath);
    const text = buf.toString('utf8');
    const gzipKb = +(gzipSync(buf).length / 1024).toFixed(1);

    if (gzipKb > MAX_ENTRY_GZIP_KB) {
      violations.push(
        `Entry chunk ${entryRel} is ${gzipKb} KB gzip (limit: ${MAX_ENTRY_GZIP_KB} KB). Keep heavy features lazy-loaded.`,
      );
    }

    // Ensure heavy CC0 puzzle pack & opening index stay lazy, never inlined in entry chunk
    if (
      text.includes('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R') &&
      buf.length > 400_000
    ) {
      violations.push(
        `Entry chunk ${entryRel} appears to inline large puzzle/opening datasets (${buf.length} bytes).`,
      );
    }

    console.log(
      JSON.stringify({
        ok: violations.length === 0,
        entryChunk: entryRel,
        entryRawKb: +(buf.length / 1024).toFixed(1),
        entryGzipKb: gzipKb,
        maxEntryGzipKb: MAX_ENTRY_GZIP_KB,
        onnxCount: onnxFiles.length,
      }),
    );
  }
}

if (violations.length) {
  for (const v of violations) console.error(`BUNDLE VIOLATION: ${v}`);
  process.exit(1);
}
