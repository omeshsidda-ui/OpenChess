import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { mainline, parseGame } from '@openchess/core';
import { MobileSummary } from './MobileSummary';
import { MobileGuided } from './MobileGuided';
import { ReviewWorkspace, type ReviewWorkspaceProps } from './ReviewWorkspace';
import { createBotGameController } from '../useBotGame';
import type { PuzzlesControl } from '../usePuzzles';
import {
  defaultPuzzleStats,
  getPuzzlePathProgress,
  stormComboProgress,
} from '../puzzles';
import {
  MOVE_LABELS,
  countMoveLabels,
  getMoveLabelMeta,
  isHighlightLabel,
  isMistakeLabel,
  normalizeMoveLabel,
  renderMoveLabelIcon,
  type ReviewMoveLabel,
} from './moveLabels';

function buildFixture(labels: readonly string[]): ReviewWorkspaceProps {
  const tree = parseGame(
    '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 *',
  );
  const line = mainline(tree).map((node) => node.id);
  const moves: Record<string, ReviewWorkspaceProps['review']['moves'][string]> =
    {};
  line.slice(1).forEach((id, idx) => {
    const label = labels[idx] ?? 'good';
    moves[id] = {
      label,
      coach: `Coach note for ${label}`,
      bestMove: idx === 0 ? 'e2e4' : null,
      loss: label === 'blunder' ? 22 : label === 'mistake' ? 9 : 0,
    };
  });
  const evaluations: Record<
    string,
    { cp: number | null; mate: number | null }
  > = {};
  line.forEach((id, idx) => {
    evaluations[id] = { cp: idx * 25, mate: null };
  });
  return {
    skills: {
      enabled: true,
      toggle: () => {},
      counts: undefined,
      storageError: false,
      byMove: new Map(),
      current: undefined,
      moments: [],
      claimed: undefined,
      ready: false,
    },
    nodes: tree.nodes,
    currentId: line[1],
    mainline: line,
    review: {
      phases: [],
      moves,
      turningPoints: [line[1], line[2]],
      accuracy: { white: 92.4, black: 84.1 },
    },
    evaluation: { cp: 45, mate: null, pv: ['e2e4'] },
    evaluations,
    white: 'Alice',
    black: 'Bob',
    coachingActions: [],
    retryAction: { label: 'Reveal move', onClick: () => {} },
    onExitRetry: () => {},
    theme: 'dark',
    onNavigate: () => {},
    onMove: () => true,
    onRetry: () => {},
    onThemeChange: () => {},
    onImport: () => {},
    onShare: () => {},
  };
}

describe('moveLabels', () => {
  it('defines all ten labels with distinct icons and normalized lookup', () => {
    expect(MOVE_LABELS.map((m) => m.key)).toEqual([
      'brilliant',
      'great',
      'best',
      'excellent',
      'good',
      'book',
      'inaccuracy',
      'mistake',
      'miss',
      'blunder',
    ]);
    expect(normalizeMoveLabel('BRILLIANT')).toBe('brilliant');
    expect(normalizeMoveLabel('Great')).toBe('great');
    expect(normalizeMoveLabel('unscored')).toBeNull();
    expect(normalizeMoveLabel('unknown')).toBeNull();
    expect(getMoveLabelMeta('brilliant')?.verdict).toBe('brilliant');
    expect(getMoveLabelMeta('great')?.verdict).toBe('a great move');
    expect(isHighlightLabel('brilliant')).toBe(true);
    expect(isHighlightLabel('great')).toBe(true);
    expect(isHighlightLabel('best')).toBe(false);
    expect(isMistakeLabel('inaccuracy')).toBe(true);
    expect(isMistakeLabel('blunder')).toBe(true);
    expect(isMistakeLabel('great')).toBe(false);

    const renderedIcons = MOVE_LABELS.map((m) =>
      renderToStaticMarkup(<>{renderMoveLabelIcon(m.key)}</>),
    );
    expect(new Set(renderedIcons).size).toBe(10);
  });

  it('counts scored moves by label and ignores unscored entries', () => {
    const { scored, counts } = countMoveLabels([
      'brilliant',
      'great',
      'unscored',
      'best',
      'brilliant',
      undefined,
    ]);
    expect(scored).toBe(4);
    expect(counts.brilliant).toBe(2);
    expect(counts.great).toBe(1);
    expect(counts.best).toBe(1);
    expect(counts.blunder).toBe(0);
  });
});

describe('UI integration for all ten move labels', () => {
  const allTen: ReviewMoveLabel[] = [
    'brilliant',
    'great',
    'best',
    'excellent',
    'good',
    'book',
    'inaccuracy',
    'mistake',
    'miss',
    'blunder',
  ];

  it('renders brilliant and great counts, chart hits, and key moments in MobileSummary', () => {
    const props = buildFixture(allTen);
    const html = renderToStaticMarkup(
      <MobileSummary
        {...props}
        theme="light"
        onBack={() => {}}
        onStart={() => {}}
        onMore={() => {}}
      />,
    );
    expect(html).toContain('mobile-summary light');
    expect(html).toContain('ms-grade brilliant');
    expect(html).toContain('ms-grade great');
    expect(html).toContain('ms-chart-hit brilliant marked');
    expect(html).toContain('ms-chart-hit great marked');
    expect(html).toContain('>!!<');
    expect(html).toContain('>!<');
  });

  it('renders brilliant and great verdicts and badges in MobileGuided', () => {
    const props = buildFixture(allTen);
    const brilliantHtml = renderToStaticMarkup(
      <MobileGuided
        {...props}
        flipped={false}
        hasNextKey={true}
        onSkills={() => {}}
        onBack={() => {}}
        onMoves={() => {}}
        onNextKey={() => {}}
        onMore={() => {}}
      />,
    );
    expect(brilliantHtml).toContain('data-verdict="brilliant"');
    expect(brilliantHtml).toContain('e4 is brilliant');
    expect(brilliantHtml).toContain(
      'class="last-badge" aria-hidden="true">!!</span>',
    );

    const greatHtml = renderToStaticMarkup(
      <MobileGuided
        {...props}
        currentId={props.mainline[2]}
        flipped={false}
        hasNextKey={true}
        onSkills={() => {}}
        onBack={() => {}}
        onMoves={() => {}}
        onNextKey={() => {}}
        onMore={() => {}}
      />,
    );
    expect(greatHtml).toContain('data-verdict="great"');
    expect(greatHtml).toContain('e5 is a great move');
    expect(greatHtml).toContain(
      'class="last-badge" aria-hidden="true">!</span>',
    );
  });

  it('renders desktop summary counts, verdict badges, and all ten filter options in ReviewWorkspace', () => {
    const props = buildFixture(allTen);
    const noop = () => {};
    const controller = createBotGameController();
    const botState = controller.getState();
    const botGame = {
      ...botState,
      setBotId: controller.setBotId,
      setSideChoice: controller.setSideChoice,
      setTimeControlId: controller.setTimeControlId,
      setMode: controller.setMode,
      flipBoard: controller.flipBoard,
      startGame: controller.startGame,
      playPlayerMove: controller.playPlayerMove,
      takeback: controller.takeback,
      requestHint: controller.requestHint,
      resign: controller.resign,
      rematch: controller.rematch,
      pausePlay: controller.pausePlay,
      resumePlay: controller.resumePlay,
      leavePlay: controller.leavePlay,
      reviewFinishedGame: controller.reviewFinishedGame,
    };
    const puzzles: PuzzlesControl = {
      pack: null,
      packLoaded: false,
      error: null,
      stats: defaultPuzzleStats(),
      pathProgress: getPuzzlePathProgress(0),
      view: 'path',
      setView: noop,
      mode: 'path',
      themeFilter: 'all',
      puzzle: null,
      themes: [],
      status: 'idle',
      steps: [],
      viewCursor: 0,
      currentFen: '',
      lastMoveUci: null,
      lastParentFen: undefined,
      solverColor: 'w',
      flipped: false,
      hintSquare: undefined,
      ratingDelta: null,
      pointsEarned: null,
      levelUpBanner: null,
      feedback: '',
      dailySolvedToday: false,
      dailyPreviewPuzzle: null,
      ratedPreviewPuzzle: null,
      streakRun: 0,
      streakSkipsLeft: 1,
      stormRemainingMs: 180_000,
      stormScore: 0,
      stormCombo: 0,
      stormBestCombo: 0,
      stormMistakes: 0,
      stormFlash: null,
      stormComboState: stormComboProgress(0),
      boardLocked: true,
      openPuzzles: async () => {},
      launchMode: async () => {},
      selectMode: noop,
      selectTheme: noop,
      nextPuzzle: noop,
      playMove: () => false,
      retry: noop,
      requestHint: noop,
      showSolution: noop,
      seekStep: noop,
      flipBoard: noop,
      getExplorationInput: () => null,
      replayHistoryPuzzle: async () => {},
      stopStormClock: noop,
    };
    const workspace = {
      ...props,
      gameId: 'fixture',
      home: null,
      historyView: null,
      botGame,
      puzzles,
      settings: () => null,
      onHome: noop,
      onPlayHub: noop,
      onPlayBots: noop,
      onPuzzles: noop,
      onExplorePuzzlePosition: noop,
      onHistory: noop,
      onOpenings: noop,
      onExploreMode: noop,
      onExploreOpeningLine: noop,
      onComingSoon: noop,
      onReview: noop,
      onBack: noop,
      onStart: noop,
      onGuidedMove: noop,
      onNextKey: noop,
      hasNextKey: true,
      onFlip: noop,
      showTakeaways: false,
    };
    const summary = renderToStaticMarkup(<ReviewWorkspace {...workspace} screen="summary" />);
    const html = renderToStaticMarkup(<ReviewWorkspace {...workspace} screen="guided" />);
    controller.dispose();
    expect(summary).toContain('desktop-grades');
    expect(summary).toContain('data-verdict="brilliant"');
    expect(html).toContain('e4 · Brilliant');
    expect(html).toContain('>Highlights<');
    expect(html).toContain('aria-label="Filter by move type"');
    for (const item of MOVE_LABELS) {
      expect(html).toContain(
        `<option value="${item.key}">${item.label}</option>`,
      );
    }
  });
});
