import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../..',
);

describe('iOS standalone PWA mobile navigation shell regression guard', () => {
  it('sizes mobile standalone root height to 100vh in base-board.css', () => {
    const css = readFileSync(
      path.join(REPO_ROOT, 'apps/web/src/shared/styles/base-board.css'),
      'utf8',
    );
    expect(css).toMatch(/#root\s*\{\s*height:\s*100%;\s*\}/);
    expect(css).toMatch(
      /@media\s*\(max-width:\s*680px\)\s*and\s*\(display-mode:\s*standalone\)[\s\S]*?height:\s*100vh;/,
    );
  });

  it('anchors .oc-mobile-tabbar absolutely inside .oc-mobile-shell and uses document-flow 100% height in standalone mode', () => {
    const css = readFileSync(
      path.join(REPO_ROOT, 'apps/web/src/app/mobile-nav.css'),
      'utf8',
    );
    expect(css).toMatch(
      /\.oc-mobile-tabbar\.library-footer\s*\{[^}]*position:\s*absolute;[^}]*bottom:\s*0;/,
    );
    expect(css).toMatch(
      /@media\s*\(display-mode:\s*standalone\),\s*\(display-mode:\s*fullscreen\)\s*\{[\s\S]*?\.oc-mobile-shell\s*\{[^}]*position:\s*relative;[^}]*height:\s*100%;/,
    );
  });
});
