import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { root } from './context.mjs';

const RULE_FILE_MAX_BYTES = 16_000;
const SKILL_DESC_MAX_CHARS = 300;
const PROGRESS_MAX_BYTES = 4_000;
const PROGRESS_TOP_BULLET_MAX_CHARS = 400;

function walkFiles(dir, predicate) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', 'previews', '.git'].includes(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, predicate));
    else if (predicate(full)) out.push(full);
  }
  return out.sort();
}

describe('OpenChess agent harness & mechanical quality gates', () => {
  it('keeps every AGENTS.md and .agents/rules/*.md well below Antigravity 24 KB truncation cap', () => {
    const ruleFiles = [
      path.join(root, 'AGENTS.md'),
      path.join(root, 'apps/web/AGENTS.md'),
      ...walkFiles(path.join(root, '.agents/rules'), (f) => f.endsWith('.md')),
    ].filter((f) => existsSync(f));

    expect(ruleFiles.length).toBeGreaterThanOrEqual(4);
    for (const file of ruleFiles) {
      const bytes = statSync(file).size;
      const rel = path.relative(root, file);
      expect(
        bytes,
        `${rel} is ${bytes} bytes (max ${RULE_FILE_MAX_BYTES} bytes to prevent 24 KB silent truncation)`,
      ).toBeLessThanOrEqual(RULE_FILE_MAX_BYTES);
    }
  });

  it('keeps PROGRESS.md compact so SessionStart snapshot never clips mid-sentence', () => {
    const progressPath = path.join(root, 'PROGRESS.md');
    const content = readFileSync(progressPath, 'utf8');
    expect(Buffer.byteLength(content, 'utf8')).toBeLessThanOrEqual(
      PROGRESS_MAX_BYTES,
    );
    const doneSection = content.split('## Done\n')[1]?.split('\n## ')[0] ?? '';
    const firstBullet = doneSection
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.startsWith('- '));
    expect(firstBullet).toBeTruthy();
    expect(firstBullet.length).toBeLessThanOrEqual(
      PROGRESS_TOP_BULLET_MAX_CHARS,
    );
  });

  it('ignores previews/ in .gitignore to prevent proprietary screenshot leaks', () => {
    const lines = readFileSync(path.join(root, '.gitignore'), 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim());
    expect(lines).toContain('previews/');
  });

  it('keeps all workspace skill descriptions concise to preserve the 20K customization budget', () => {
    const skills = walkFiles(
      path.join(root, '.agents/skills'),
      (f) => path.basename(f) === 'SKILL.md',
    );
    expect(skills.length).toBeGreaterThanOrEqual(5);
    for (const file of skills) {
      const text = readFileSync(file, 'utf8');
      const fm = text.match(/^---\n([\s\S]*?)\n---/);
      expect(
        fm,
        `${path.relative(root, file)} missing YAML frontmatter`,
      ).toBeTruthy();
      const desc = fm[1].match(/^description:\s*(.+)$/m)?.[1]?.trim() ?? '';
      expect(
        desc.length,
        `${path.relative(root, file)} empty description`,
      ).toBeGreaterThan(20);
      expect(
        desc.length,
        `${path.relative(root, file)} description too long (${desc.length} > ${SKILL_DESC_MAX_CHARS})`,
      ).toBeLessThanOrEqual(SKILL_DESC_MAX_CHARS);
    }
  });

  it('bans page.waitForTimeout in tests/browser/', () => {
    const browserFiles = walkFiles(
      path.join(root, 'tests/browser'),
      (f) => f.endsWith('.cjs') || f.endsWith('.js') || f.endsWith('.mjs'),
    );
    const hits = [];
    for (const file of browserFiles) {
      const text = readFileSync(file, 'utf8');
      if (/\bwaitForTimeout\s*\(/.test(text)) {
        hits.push(path.relative(root, file));
      }
    }
    expect(hits).toEqual([]);
  });

  it('bans inline oxlint-disable and eslint-disable comments in apps/ and packages/', () => {
    const codeFiles = [
      ...walkFiles(path.join(root, 'apps/web/src'), (f) =>
        /\.(ts|tsx)$/.test(f),
      ),
      ...walkFiles(path.join(root, 'packages'), (f) =>
        /\.(ts|tsx|mts)$/.test(f),
      ),
    ];
    const hits = [];
    for (const file of codeFiles) {
      const text = readFileSync(file, 'utf8');
      if (/(?:oxlint|eslint)-disable/.test(text)) {
        hits.push(path.relative(root, file));
      }
    }
    expect(hits).toEqual([]);
  });

  it('blocks Chess.com commercial bloat strings from apps/web/src/', () => {
    const uiFiles = walkFiles(path.join(root, 'apps/web/src'), (f) =>
      /\.(ts|tsx)$/.test(f),
    ).filter((f) => !f.endsWith('.test.ts') && !f.endsWith('.test.tsx'));
    const banned = [
      /\bFree Trial\b/i,
      /\bUpgrade to Diamond\b/i,
      /\bGo Platinum\b/i,
    ];
    const hits = [];
    for (const file of uiFiles) {
      const text = readFileSync(file, 'utf8');
      for (const re of banned) {
        if (re.test(text)) hits.push(`${path.relative(root, file)} (${re})`);
      }
    }
    expect(hits).toEqual([]);
  });
});
