import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../..',
);
const WEB_SRC = path.join(REPO_ROOT, 'apps/web/src');

const LAYER_ORDER_DECLARATION =
  '@layer tokens, base, layout, shared, feature, shell, overrides;';
const VALID_LAYERS = new Set([
  'tokens',
  'base',
  'layout',
  'shared',
  'feature',
  'shell',
  'overrides',
]);

function listCssFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listCssFiles(full));
    } else if (entry.name.endsWith('.css')) {
      results.push(full);
    }
  }
  return results.sort();
}

interface TopLevelItem {
  kind: 'layer-statement' | 'layer-block' | 'other';
  header: string;
  layerName?: string;
}

/**
 * Parse top-level CSS statements and blocks while skipping comments and quoted strings.
 */
function parseTopLevelCss(source: string): TopLevelItem[] {
  const items: TopLevelItem[] = [];
  const len = source.length;
  let i = 0;

  function skipWsAndComments() {
    while (i < len) {
      if (/\s/.test(source[i])) {
        i++;
      } else if (source[i] === '/' && source[i + 1] === '*') {
        i += 2;
        while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
          i++;
        }
        i += 2;
      } else {
        break;
      }
    }
  }

  function skipString(quote: string) {
    i++;
    while (i < len && source[i] !== quote) {
      if (source[i] === '\\') i++;
      i++;
    }
    i++;
  }

  function skipBalancedBlock() {
    // Assumes source[i] === '{'
    let depth = 0;
    while (i < len) {
      const ch = source[i];
      if (ch === '"' || ch === "'") {
        skipString(ch);
      } else if (ch === '/' && source[i + 1] === '*') {
        i += 2;
        while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
          i++;
        }
        i += 2;
      } else if (ch === '{') {
        depth++;
        i++;
      } else if (ch === '}') {
        depth--;
        i++;
        if (depth === 0) return;
      } else {
        i++;
      }
    }
    throw new Error('Unclosed CSS block');
  }

  while (i < len) {
    skipWsAndComments();
    if (i >= len) break;

    const start = i;
    let terminator = '';
    while (i < len) {
      const ch = source[i];
      if (ch === '"' || ch === "'") {
        skipString(ch);
      } else if (ch === '/' && source[i + 1] === '*') {
        i += 2;
        while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
          i++;
        }
        i += 2;
      } else if (ch === '{' || ch === ';') {
        terminator = ch;
        break;
      } else {
        i++;
      }
    }

    const header = source
      .slice(start, i)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (terminator === ';') {
      i++;
      if (/^@layer\b/.test(header)) {
        items.push({ kind: 'layer-statement', header: `${header};` });
      } else {
        items.push({ kind: 'other', header: `${header};` });
      }
    } else if (terminator === '{') {
      skipBalancedBlock();
      const layerMatch = header.match(/^@layer\s+([a-z-]+)$/);
      if (layerMatch) {
        items.push({
          kind: 'layer-block',
          header,
          layerName: layerMatch[1],
        });
      } else {
        items.push({ kind: 'other', header });
      }
    } else if (header) {
      items.push({ kind: 'other', header });
    }
  }

  return items;
}

function allowedLayersForFile(relFromWebSrc: string): ReadonlySet<string> {
  if (relFromWebSrc.startsWith('features/')) {
    return new Set(['feature', 'tokens']);
  }
  if (relFromWebSrc.startsWith('app/')) {
    return new Set(['shell']);
  }
  if (
    relFromWebSrc.startsWith('shared/components/') ||
    relFromWebSrc.startsWith('shared/coach/')
  ) {
    return new Set(['shared']);
  }
  if (relFromWebSrc.startsWith('shared/styles/')) {
    return new Set(['tokens', 'base', 'layout', 'shared', 'overrides']);
  }
  return new Set();
}

describe('CSS cascade layers architecture', () => {
  it('declares the canonical 7-layer order on line 1 of design-tokens.css', () => {
    const tokensPath = path.join(WEB_SRC, 'shared/styles/design-tokens.css');
    const firstLine = readFileSync(tokensPath, 'utf8').split(/\r?\n/, 1)[0];
    expect(firstLine.trim()).toBe(LAYER_ORDER_DECLARATION);
  });

  it('wraps every stylesheet under apps/web/src/ in approved named @layer blocks with zero unlayered rules', () => {
    const cssFiles = listCssFiles(WEB_SRC);
    expect(cssFiles.length).toBeGreaterThanOrEqual(25);

    const violations: string[] = [];

    for (const file of cssFiles) {
      const rel = path.relative(WEB_SRC, file).replace(/\\/g, '/');
      const allowed = allowedLayersForFile(rel);
      const items = parseTopLevelCss(readFileSync(file, 'utf8'));
      let layerBlockCount = 0;

      for (const item of items) {
        if (item.kind === 'layer-statement') {
          if (
            rel !== 'shared/styles/design-tokens.css' ||
            item.header !== LAYER_ORDER_DECLARATION
          ) {
            violations.push(
              `${rel}: unexpected @layer statement "${item.header}"`,
            );
          }
          continue;
        }

        if (item.kind !== 'layer-block' || !item.layerName) {
          violations.push(
            `${rel}: top-level rule outside named @layer block -> "${item.header}"`,
          );
          continue;
        }

        layerBlockCount++;
        if (!VALID_LAYERS.has(item.layerName)) {
          violations.push(`${rel}: unknown @layer "${item.layerName}"`);
        } else if (!allowed.has(item.layerName)) {
          violations.push(
            `${rel}: @layer "${item.layerName}" is not allowed here (allowed: ${[...allowed].join(', ')})`,
          );
        }
      }

      if (layerBlockCount === 0) {
        violations.push(`${rel}: contains no @layer blocks`);
      }
    }

    expect(violations).toEqual([]);
  });
});
