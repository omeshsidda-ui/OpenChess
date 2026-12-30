import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyzeDist } from '../check-bundles.mjs';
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

function parseYamlDescription(frontmatter) {
  const lines = frontmatter.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^description:\s*(.*)$/);
    if (!match) continue;
    const inline = match[1].trim();
    if (inline && !['>', '>-', '|', '|-'].includes(inline)) {
      return inline.replace(/^["']|["']$/g, '');
    }
    const block = [];
    for (let j = i + 1; j < lines.length; j++) {
      if (/^\s+/.test(lines[j])) block.push(lines[j].trim());
      else break;
    }
    return block.join(' ').trim();
  }
  return '';
}

describe('OpenChess agent harness & mechanical quality gates', () => {
  it('keeps every AGENTS.md, .agents/rules/*.md, and SKILL.md well below Antigravity 24 KB truncation cap', () => {
    const ruleFiles = [
      path.join(root, 'AGENTS.md'),
      path.join(root, 'apps/web/AGENTS.md'),
      ...walkFiles(path.join(root, '.agents/rules'), (f) => f.endsWith('.md')),
      ...walkFiles(
        path.join(root, '.agents/skills'),
        (f) => path.basename(f) === 'SKILL.md',
      ),
    ].filter((f) => existsSync(f));

    expect(ruleFiles.length).toBeGreaterThanOrEqual(8);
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

  it('ignores previews/ and Python bytecode in .gitignore and tracks neither in Git', () => {
    const lines = readFileSync(path.join(root, '.gitignore'), 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim());
    expect(lines).toContain('previews/');
    expect(lines).toContain('__pycache__/');
    expect(lines).toContain('*.pyc');

    const tracked = execFileSync('git', ['ls-files'], {
      cwd: root,
      encoding: 'utf8',
    })
      .split(/\r?\n/)
      .filter(Boolean);
    const badTracked = tracked.filter(
      (f) =>
        f.startsWith('previews/') ||
        f.includes('__pycache__/') ||
        f.endsWith('.pyc'),
    );
    expect(badTracked).toEqual([]);
  });

  it('keeps all workspace skill descriptions concise and validates custom agent/hook configs', () => {
    const skills = walkFiles(
      path.join(root, '.agents/skills'),
      (f) => path.basename(f) === 'SKILL.md',
    );
    expect(skills.length).toBeGreaterThanOrEqual(5);
    for (const file of skills) {
      const text = readFileSync(file, 'utf8');
      const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      expect(
        fm,
        `${path.relative(root, file)} missing YAML frontmatter`,
      ).toBeTruthy();
      const desc = parseYamlDescription(fm[1]);
      expect(
        desc.length,
        `${path.relative(root, file)} empty description`,
      ).toBeGreaterThan(20);
      expect(
        desc.length,
        `${path.relative(root, file)} description too long (${desc.length} > ${SKILL_DESC_MAX_CHARS})`,
      ).toBeLessThanOrEqual(SKILL_DESC_MAX_CHARS);
    }

    // Validate custom agents frontmatter
    const agents = walkFiles(path.join(root, '.agents/agents'), (f) =>
      f.endsWith('.md'),
    );
    expect(agents.length).toBeGreaterThanOrEqual(2);
    for (const file of agents) {
      const text = readFileSync(file, 'utf8');
      const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      expect(
        fm,
        `${path.relative(root, file)} missing frontmatter`,
      ).toBeTruthy();
      expect(fm[1]).toMatch(/^name:\s+\S+/m);
      expect(parseYamlDescription(fm[1]).length).toBeGreaterThan(20);
    }

    // Validate .agents/hooks.json references existing scripts
    const hooksConfig = JSON.parse(
      readFileSync(path.join(root, '.agents/hooks.json'), 'utf8'),
    );
    const allCommands = [
      ...hooksConfig['openchess-context'].SessionStart.map((h) => h.command),
      ...hooksConfig['openchess-guards'].PreToolUse.flatMap((g) =>
        g.hooks.map((h) => h.command),
      ),
    ];
    for (const cmd of allCommands) {
      const match = cmd.match(/\.\/hooks\/[\w.-]+\.mjs/);
      expect(
        match,
        `Hook command should use relative ./hooks/*.mjs: ${cmd}`,
      ).toBeTruthy();
      const scriptPath = path.join(root, '.agents', match[0]);
      expect(existsSync(scriptPath), `Missing hook script: ${scriptPath}`).toBe(
        true,
      );
    }
  });

  it('enforces a matching .oxlintrc.json isolation override for every peer feature directory', () => {
    const featuresDir = path.join(root, 'apps/web/src/features');
    const peerFeatures = readdirSync(featuresDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name !== 'home')
      .map((d) => d.name)
      .sort();

    const oxlint = JSON.parse(
      readFileSync(path.join(root, '.oxlintrc.json'), 'utf8'),
    );
    const overrideFiles = oxlint.overrides.flatMap((o) => o.files ?? []);
    const missing = peerFeatures.filter(
      (name) =>
        !overrideFiles.some((pat) =>
          pat.includes(`apps/web/src/features/${name}/`),
        ),
    );
    expect(
      missing,
      `Peer features missing no-restricted-imports override in .oxlintrc.json: ${missing.join(', ')}`,
    ).toEqual([]);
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
      /\bDiamond Membership\b/i,
      /\bPlatinum Membership\b/i,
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

  it('check-bundles.mjs catches planted puzzles.json leaks, .onnx files, and /OpenChess/ subpath chunks', () => {
    const tmp = mkdtempSync(path.join(tmpdir(), 'openchess-bundle-test-'));
    try {
      mkdirSync(path.join(tmp, 'assets'), { recursive: true });
      writeFileSync(
        path.join(tmp, 'index.html'),
        '<!doctype html><script type="module" src="/OpenChess/assets/index.js"></script><link rel="modulepreload" href="/OpenChess/assets/vendor.js">',
      );
      writeFileSync(path.join(tmp, 'assets/index.js'), 'console.log("ok");');
      writeFileSync(path.join(tmp, 'assets/vendor.js'), 'export const v = 1;');

      const clean = analyzeDist(tmp);
      expect(clean.ok).toBe(true);
      expect(clean.initialChunks).toHaveLength(2);

      // Plant puzzles.json leak inside a modulepreload chunk
      writeFileSync(
        path.join(tmp, 'assets/vendor.js'),
        'export const p = {"id":"009tE","fen":"6k1/6pp/p1N2p2/1pP2bP1/5P2/8/PPP5/3K4"};',
      );
      const leaked = analyzeDist(tmp);
      expect(leaked.ok).toBe(false);
      expect(leaked.violations.some((v) => v.includes('puzzles.json'))).toBe(
        true,
      );

      // Plant .onnx binary in dist/
      writeFileSync(path.join(tmp, 'assets/vendor.js'), 'export const v = 1;');
      writeFileSync(path.join(tmp, 'assets/voice.onnx'), 'fake-onnx');
      const withOnnx = analyzeDist(tmp);
      expect(withOnnx.ok).toBe(false);
      expect(withOnnx.violations.some((v) => v.includes('.onnx'))).toBe(true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
