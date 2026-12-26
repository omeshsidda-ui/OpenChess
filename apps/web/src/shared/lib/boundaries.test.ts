import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../..',
);
const WEB_SRC = path.join(REPO_ROOT, 'apps/web/src');
const FEATURES_DIR = path.join(WEB_SRC, 'features');
const SHARED_DIR = path.join(WEB_SRC, 'shared');
const PACKAGES_DIR = path.join(REPO_ROOT, 'packages');

function listFiles(dir: string, exts: RegExp): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'dist' || entry.name === 'node_modules') continue;
      results.push(...listFiles(full, exts));
    } else if (exts.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');
}

function extractImportSpecifiers(source: string): string[] {
  const clean = stripComments(source);
  const specifiers: string[] = [];
  const pattern =
    /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const match of clean.matchAll(pattern)) {
    const spec = match[1] ?? match[2];
    if (spec) specifiers.push(spec);
  }
  return specifiers;
}

function resolveToRepoRelative(
  fromFile: string,
  specifier: string,
): string | null {
  if (specifier.startsWith('@/')) {
    return `apps/web/src/${specifier.slice(2)}`;
  }
  if (specifier.startsWith('.')) {
    return path
      .relative(REPO_ROOT, path.resolve(path.dirname(fromFile), specifier))
      .replace(/\\/g, '/');
  }
  return null;
}

describe('module dependency boundaries', () => {
  it('declares an explicit .oxlintrc.json override for every directory in apps/web/src/features/', () => {
    const featureDirs = readdirSync(FEATURES_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    const oxlintConfig = JSON.parse(
      readFileSync(path.join(REPO_ROOT, '.oxlintrc.json'), 'utf8'),
    ) as {
      overrides?: Array<{
        files?: string[];
        rules?: Record<string, unknown>;
      }>;
    };

    const overrides = oxlintConfig.overrides ?? [];
    for (const feature of featureDirs) {
      const expectedGlob = `**/apps/web/src/features/${feature}/**/*.{ts,tsx}`;
      const match = overrides.find(
        (override) =>
          override.files?.includes(expectedGlob) &&
          override.rules?.['no-restricted-imports'] !== undefined,
      );
      expect(
        match,
        `Missing .oxlintrc.json no-restricted-imports override for features/${feature}`,
      ).toBeDefined();
    }
  });

  it('has zero upward or cross-feature static or dynamic imports', () => {
    const violations: string[] = [];
    const tsFiles = [
      ...listFiles(PACKAGES_DIR, /\.(ts|tsx|mts)$/),
      ...listFiles(SHARED_DIR, /\.(ts|tsx)$/),
      ...listFiles(FEATURES_DIR, /\.(ts|tsx)$/),
    ];

    for (const file of tsFiles) {
      const relFile = path.relative(REPO_ROOT, file).replace(/\\/g, '/');
      const specifiers = extractImportSpecifiers(readFileSync(file, 'utf8'));

      for (const spec of specifiers) {
        // Temporary Commit 1 allowance until Commit 2 promotes shared CSS into shared/styles/
        if (spec.endsWith('.css')) continue;

        const target = resolveToRepoRelative(file, spec);
        if (!target) continue;

        if (relFile.startsWith('packages/')) {
          if (target.startsWith('apps/')) {
            violations.push(`${relFile} -> ${spec}`);
          }
          continue;
        }

        if (relFile.startsWith('apps/web/src/shared/')) {
          if (
            target.startsWith('apps/web/src/features/') ||
            target.startsWith('apps/web/src/app/')
          ) {
            violations.push(`${relFile} -> ${spec}`);
          }
          continue;
        }

        const featMatch = relFile.match(/^apps\/web\/src\/features\/([^/]+)\//);
        if (!featMatch) continue;
        const featureName = featMatch[1];

        if (target.startsWith('apps/web/src/app/')) {
          violations.push(`${relFile} -> ${spec}`);
          continue;
        }

        if (featureName !== 'home') {
          const targetFeat = target.match(
            /^apps\/web\/src\/features\/([^/]+)(?:\/|$)/,
          );
          if (targetFeat && targetFeat[1] !== featureName) {
            violations.push(`${relFile} -> ${spec}`);
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
