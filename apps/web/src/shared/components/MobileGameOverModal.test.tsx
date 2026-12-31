import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CoachProvider } from '@/shared/coach/Coach';
import {
  buildCoachGameOverTeaser,
  clearGameOverKeyDismissed,
  computeGameOverStats,
  formatMaterialBalance,
  formatMovesCount,
  isGameOverKeyDismissed,
  markGameOverKeyDismissed,
  resetDismissedGameOverKeysForTests,
  STANDARD_START_FEN,
} from './gameOverSummary';
import {
  MobileGameOverModal,
  type MobileGameOverModalProps,
} from './MobileGameOverModal';

function renderModal(props: Partial<MobileGameOverModalProps> = {}) {
  const defaults: MobileGameOverModalProps = {
    open: true,
    onDismiss: vi.fn(),
    title: 'You Won!',
    subtitle: 'by Checkmate',
    tone: 'win',
    white: { name: 'You', avatar: { kind: 'player' } },
    black: {
      name: 'Pip',
      rating: 800,
      avatar: { kind: 'bot', botId: 'pip' },
    },
    winner: 'w',
    score: '1-0',
    initialFen: STANDARD_START_FEN,
    currentFen:
      'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4',
    movesCount: 7,
    timeControlLabel: '10 min',
    coachMessage: buildCoachGameOverTeaser({
      tone: 'win',
      reason: 'checkmate',
      movesCount: 7,
    }),
    primaryAction: {
      label: 'Game Review',
      icon: 'review',
      onClick: vi.fn(),
    },
    secondaryActions: [
      { label: 'Rematch', icon: 'rematch', onClick: vi.fn() },
      { label: 'Change Bot', icon: 'new', onClick: vi.fn() },
    ],
    historyAction: {
      label: 'View in Games',
      onClick: vi.fn(),
    },
  };
  return renderToStaticMarkup(
    <CoachProvider paused={false} game="test">
      <MobileGameOverModal {...defaults} {...props} />
    </CoachProvider>,
  );
}

describe('gameOverSummary helpers', () => {
  it('formats ply counts into human move labels', () => {
    expect(formatMovesCount(0)).toBe('0 moves');
    expect(formatMovesCount(1)).toBe('1 move');
    expect(formatMovesCount(2)).toBe('1 move');
    expect(formatMovesCount(15)).toBe('8 moves');
  });

  it('computes honest local material balance', () => {
    expect(formatMaterialBalance(STANDARD_START_FEN, STANDARD_START_FEN)).toBe(
      'Even',
    );
    // White captured Black's f7 pawn (+1)
    expect(
      formatMaterialBalance(
        STANDARD_START_FEN,
        'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4',
      ),
    ).toBe('White +1');
    // Black captured White's queen (-9)
    expect(
      formatMaterialBalance(
        STANDARD_START_FEN,
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1',
      ),
    ).toBe('Black +9');
  });

  it('builds 3 instant local stats using opening when known and time fallback otherwise', () => {
    const withTime = computeGameOverStats({
      initialFen: STANDARD_START_FEN,
      currentFen: STANDARD_START_FEN,
      movesCount: 12,
      timeControlLabel: '5+3',
      openingName: null,
    });
    expect(withTime).toEqual([
      { id: 'moves', label: 'Moves', value: '6 moves' },
      { id: 'context', label: 'Time', value: '5+3' },
      { id: 'material', label: 'Material', value: 'Even' },
    ]);

    const withOpening = computeGameOverStats({
      initialFen: STANDARD_START_FEN,
      currentFen: STANDARD_START_FEN,
      movesCount: 12,
      timeControlLabel: '5+3',
      openingName: 'Italian Game',
    });
    expect(withOpening[1]).toEqual({
      id: 'context',
      label: 'Opening',
      value: 'Italian Game',
    });
  });

  it('persists dismissed outcome keys across remounts and supports reopen', () => {
    resetDismissedGameOverKeysForTests();
    const key = 'match-1:checkmate';
    expect(isGameOverKeyDismissed(key)).toBe(false);
    expect(isGameOverKeyDismissed(null)).toBe(false);
    markGameOverKeyDismissed(key);
    expect(isGameOverKeyDismissed(key)).toBe(true);
    expect(isGameOverKeyDismissed('match-2:checkmate')).toBe(false);
    clearGameOverKeyDismissed(key);
    expect(isGameOverKeyDismissed(key)).toBe(false);
    resetDismissedGameOverKeysForTests();
  });

  it('produces encouraging teasers without fake accuracy percentages', () => {
    const samples = [
      buildCoachGameOverTeaser({
        tone: 'win',
        reason: 'checkmate',
        movesCount: 20,
      }),
      buildCoachGameOverTeaser({
        tone: 'win',
        reason: 'resign',
        movesCount: 20,
      }),
      buildCoachGameOverTeaser({
        tone: 'loss',
        reason: 'resign',
        movesCount: 20,
      }),
      buildCoachGameOverTeaser({
        tone: 'draw',
        reason: 'stalemate',
        movesCount: 40,
      }),
      buildCoachGameOverTeaser({
        tone: 'win',
        reason: 'checkmate',
        movesCount: 18,
        perspective: 'pass-and-play',
      }),
      buildCoachGameOverTeaser({
        tone: 'draw',
        reason: 'aborted',
        movesCount: 0,
        hasReview: false,
      }),
    ];
    for (const msg of samples) {
      expect(msg.length).toBeGreaterThan(20);
      expect(msg).not.toMatch(/\d+\s*%/);
      expect(msg.toLowerCase()).not.toContain('accuracy');
    }
  });
});

describe('MobileGameOverModal', () => {
  it('renders win state with winner highlight, 3D bot avatar, local stats, and actions', () => {
    const html = renderModal();
    expect(html).toContain('mobile-game-over-modal');
    expect(html).toContain('data-tone="win"');
    expect(html).toContain('You Won!');
    expect(html).toContain('by Checkmate');
    expect(html).toContain('1 - 0');
    expect(html).toContain('data-side="w" data-outcome-state="winner"');
    expect(html).toContain('data-side="b" data-outcome-state="loser"');
    expect(html).toContain('Pip');
    expect(html).toContain('800');
    expect(html).toContain('4 moves');
    expect(html).toContain('White +1');
    expect(html).toContain('Game Review');
    expect(html).toContain('Rematch');
    expect(html).toContain('Change Bot');
    expect(html).toContain('View in Games');
    expect(html).toContain('aria-label="Close game result"');
    const visibleText = html.replace(/<[^>]+>/g, ' ');
    expect(visibleText).not.toMatch(/\d+\s*%/);
  });

  it('renders draw state cleanly with neutral frames and half-point score', () => {
    const html = renderModal({
      title: 'Draw',
      subtitle: 'by Agreement',
      tone: 'draw',
      white: { name: 'White', avatar: { kind: 'player' } },
      black: { name: 'Black', avatar: { kind: 'player' } },
      winner: null,
      score: '1/2-1/2',
      currentFen: STANDARD_START_FEN,
      movesCount: 10,
      timeControlLabel: 'No Timer',
      secondaryActions: [
        { label: 'Rematch', icon: 'rematch', onClick: vi.fn() },
        { label: 'New Setup', icon: 'new', onClick: vi.fn() },
      ],
    });
    expect(html).toContain('data-tone="draw"');
    expect(html).toContain('½ - ½');
    expect(html).toContain('data-side="w" data-outcome-state="draw"');
    expect(html).toContain('data-side="b" data-outcome-state="draw"');
    expect(html).toContain('New Setup');
  });

  it('renders online loss variant with custom dialogClassName, Lichess link, and saveError', () => {
    const html = renderModal({
      dialogClassName: 'mobile-online-modal',
      title: 'You Lost',
      subtitle: 'Black wins by resignation',
      tone: 'loss',
      winner: 'b',
      score: '0-1',
      saveError: true,
      secondaryActions: [
        { label: 'New Game', icon: 'new', onClick: vi.fn() },
        { kind: 'link', label: 'Lichess', href: 'https://lichess.org/test123' },
      ],
      historyAction: undefined,
    });
    expect(html).toContain('mobile-online-modal');
    expect(html).toContain('data-tone="loss"');
    expect(html).toContain('0 - 1');
    expect(html).toContain('Could not save this game to history.');
    expect(html).toContain('href="https://lichess.org/test123"');
    expect(html).toContain('rel="noreferrer"');
    expect(html).not.toContain('View in Games');
  });

  it('declares @layer shared and reduced-motion fallbacks in its CSS module', () => {
    const cssPath = path.join(
      import.meta.dirname,
      'MobileGameOverModal.module.css',
    );
    const css = fs.readFileSync(cssPath, 'utf8');
    expect(css).toContain('@layer shared');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain("data-motion='off'");
  });
});
