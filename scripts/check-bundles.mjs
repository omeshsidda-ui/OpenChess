import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const MAX_ENTRY_GZIP_KB = 150;
export const MAX_INITIAL_JS_GZIP_KB = 280;

const LAZY_ONLY_SENTINELS = [
  {
    label: 'puzzles.json dataset',
    sentinel: '6k1/6pp/p1N2p2/1pP2bP1/5P2/8/PPP5/3K4',
  },
  {
    label: 'puzzles.json entry id',
    sentinel: '"009tE"',
  },
  {
    label: 'openings positions.json dataset',
    sentinel: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R',
  },
  {
    label: 'Stockfish WASM bundle',
    sentinel: 'stockfish-19-lite-single',
  },
  {
    label: 'ONNX / phonemizer voice runtime',
    sentinel: 'onnxruntime',
  },
  {
    label: 'Coach phonemizer dictionary',
    sentinel: 'phonemizer',
  },
];

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

function resolveAssetRel(rawUrl) {
  const clean = rawUrl.split(/[?#]/)[0];
  if (clean.startsWith('./')) return clean.slice(2);
  if (clean.startsWith('/OpenChess/')) return clean.slice('/OpenChess/'.length);
  return clean.replace(/^\//, '');
}

function extractInitialJsAssets(html) {
  const entryMatch =
    html.match(/<script\b[^>]*\btype="module"[^>]*\bsrc="([^"]+\.js)"/i) ||
    html.match(/<script\b[^>]*\bsrc="([^"]+\.js)"[^>]*\btype="module"/i) ||
    html.match(/<script\b[^>]*\bsrc="([^"]+\.js)"/i);

  const entry = entryMatch ? resolveAssetRel(entryMatch[1]) : null;
  const preloads = [];
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/\brel="modulepreload"/i.test(tag)) continue;
    const hrefMatch = tag.match(/\bhref="([^"]+\.js)"/i);
    if (hrefMatch) preloads.push(resolveAssetRel(hrefMatch[1]));
  }
  return { entry, preloads: [...new Set(preloads)] };
}

export function analyzeDist(distDir) {
  const resolvedDist = path.resolve(distDir);
  if (!existsSync(resolvedDist)) {
    throw new Error(
      `Build output not found at ${resolvedDist}. Run pnpm build first.`,
    );
  }

  const allFiles = walk(resolvedDist);
  const relFiles = allFiles.map((f) =>
    path.relative(resolvedDist, f).replace(/\\/g, '/'),
  );
  const violations = [];

  // 1. Zero .onnx voice models bundled inside static dist/
  const onnxFiles = relFiles.filter((f) => f.endsWith('.onnx'));
  if (onnxFiles.length) {
    violations.push(
      `Bundled .onnx files are forbidden: ${onnxFiles.join(', ')}`,
    );
  }

  // 2. Inspect entry JS + all modulepreload JS chunks referenced by index.html
  const indexHtmlPath = path.join(resolvedDist, 'index.html');
  let entryChunk = null;
  let entryRawKb = 0;
  let entryGzipKb = 0;
  let initialTotalGzipKb = 0;
  const initialChunks = [];

  if (!existsSync(indexHtmlPath)) {
    violations.push('Missing index.html in dist/');
  } else {
    const html = readFileSync(indexHtmlPath, 'utf8');
    const { entry, preloads } = extractInitialJsAssets(html);
    if (!entry) {
      violations.push('Could not locate entry JS script tag in index.html');
    } else {
      entryChunk = entry;
      const orderedInitial = [entry, ...preloads.filter((p) => p !== entry)];
      let totalGzipBytes = 0;

      for (const rel of orderedInitial) {
        const fullPath = path.join(resolvedDist, rel);
        if (!existsSync(fullPath)) {
          violations.push(
            `Initial JS chunk "${rel}" referenced in index.html does not exist.`,
          );
          continue;
        }
        const buf = readFileSync(fullPath);
        const gzipBytes = gzipSync(buf).length;
        const gzipKb = +(gzipBytes / 1024).toFixed(1);
        totalGzipBytes += gzipBytes;
        initialChunks.push({
          chunk: rel,
          rawKb: +(buf.length / 1024).toFixed(1),
          gzipKb,
        });

        if (rel === entry) {
          entryRawKb = +(buf.length / 1024).toFixed(1);
          entryGzipKb = gzipKb;
          if (gzipKb > MAX_ENTRY_GZIP_KB) {
            violations.push(
              `Entry chunk ${rel} is ${gzipKb} KB gzip (limit: ${MAX_ENTRY_GZIP_KB} KB). Keep heavy features lazy-loaded.`,
            );
          }
        }

        const text = buf.toString('utf8');
        for (const { label, sentinel } of LAZY_ONLY_SENTINELS) {
          if (text.includes(sentinel)) {
            violations.push(
              `Initial chunk ${rel} eagerly bundles ${label} (matched sentinel "${sentinel}"). Keep it lazy-loaded.`,
            );
          }
        }
      }

      initialTotalGzipKb = +(totalGzipBytes / 1024).toFixed(1);
      if (initialTotalGzipKb > MAX_INITIAL_JS_GZIP_KB) {
        violations.push(
          `Total initial JS (entry + modulepreload) is ${initialTotalGzipKb} KB gzip (limit: ${MAX_INITIAL_JS_GZIP_KB} KB).`,
        );
      }
    }
  }

  return {
    ok: violations.length === 0,
    violations,
    entryChunk,
    entryRawKb,
    entryGzipKb,
    initialTotalGzipKb,
    maxEntryGzipKb: MAX_ENTRY_GZIP_KB,
    maxInitialGzipKb: MAX_INITIAL_JS_GZIP_KB,
    initialChunks,
    onnxCount: onnxFiles.length,
  };
}

const isMain =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  const report = analyzeDist(process.argv[2] || 'apps/web/dist');
  console.log(JSON.stringify(report));
  if (!report.ok) {
    for (const v of report.violations) console.error(`BUNDLE VIOLATION: ${v}`);
    process.exit(1);
  }
}
