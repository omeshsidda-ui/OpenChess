import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { getPuzzlePathProgress, PUZZLE_TIERS } from './puzzles';
import { PuzzleCelebrationModal } from './PuzzleCelebrationModal';
import { PuzzleTierRoadmapSheet } from './PuzzleTierRoadmapSheet';

describe('PuzzleCelebrationModal', () => {
  it('renders level-up, tier-up, and prestige variants with milestone copy and actions', () => {
    const levelHtml = renderToStaticMarkup(
      <PuzzleCelebrationModal
        open
        kind="level"
        tier={PUZZLE_TIERS[0]}
        level={2}
        prestige={0}
        pointsEarned={42}
        totalPoints={42}
        targetRating={693}
        onClose={vi.fn()}
        onViewRoadmap={vi.fn()}
      />,
    );
    expect(levelHtml).toContain('puzzle-celebration-modal');
    expect(levelHtml).toContain('data-kind="level"');
    expect(levelHtml).toContain('Level Up');
    expect(levelHtml).toContain('Wood · Level 2');
    expect(levelHtml).toContain('+42 XP');
    expect(levelHtml).toContain('View 8-Tier Roadmap');

    const tierHtml = renderToStaticMarkup(
      <PuzzleCelebrationModal
        open
        kind="tier"
        tier={PUZZLE_TIERS[1]}
        previousTier={PUZZLE_TIERS[0]}
        level={1}
        prestige={0}
        pointsEarned={35}
        totalPoints={810}
        targetRating={900}
        onClose={vi.fn()}
      />,
    );
    expect(tierHtml).toContain('data-kind="tier"');
    expect(tierHtml).toContain('Tier Promotion');
    expect(tierHtml).toContain('Stone Tier!');
    expect(tierHtml).toContain('Promoted from Wood to Stone');

    const prestigeHtml = renderToStaticMarkup(
      <PuzzleCelebrationModal
        open
        kind="prestige"
        tier={PUZZLE_TIERS[0]}
        level={1}
        prestige={1}
        pointsEarned={60}
        totalPoints={23710}
        targetRating={680}
        onClose={vi.fn()}
      />,
    );
    expect(prestigeHtml).toContain('data-kind="prestige"');
    expect(prestigeHtml).toContain('Prestige 1!');
    expect(prestigeHtml).toContain('Full Path Mastered');
  });

  it('declares @layer feature and reduced-motion fallbacks in PuzzleCelebrationModal.module.css', () => {
    const css = fs.readFileSync(
      path.join(import.meta.dirname, 'PuzzleCelebrationModal.module.css'),
      'utf8',
    );
    expect(css).toContain('@layer feature');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain("data-motion='off'");
  });
});

describe('PuzzleTierRoadmapSheet', () => {
  it('renders all 8 puzzle tiers with completed, current, locked, and prestige states', () => {
    // 860 XP -> Wood completed (800), Stone Lv 2 current (60 pts/level)
    const progress = getPuzzlePathProgress(860);
    const html = renderToStaticMarkup(
      <PuzzleTierRoadmapSheet open progress={progress} onClose={vi.fn()} />,
    );
    expect(html).toContain('Puzzle Tiers');
    for (const tier of PUZZLE_TIERS) {
      expect(html).toContain(`data-tier-row="${tier.id}"`);
      expect(html).toContain(tier.name);
    }
    expect(html).toContain('data-tier-row="wood" data-tier-state="completed"');
    expect(html).toContain('data-tier-row="stone" data-tier-state="current"');
    expect(html).toContain('data-tier-row="bronze" data-tier-state="locked"');
    expect(html).toContain('data-testid="prestige-roadmap-card"');
    expect(html).toContain('Prestige Mastery');
  });

  it('wraps PuzzleTierRoadmapSheet.module.css in @layer feature', () => {
    const css = fs.readFileSync(
      path.join(import.meta.dirname, 'PuzzleTierRoadmapSheet.module.css'),
      'utf8',
    );
    expect(css).toContain('@layer feature');
  });
});
