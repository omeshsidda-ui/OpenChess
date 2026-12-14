import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from './BoardSoundsButton';
import { CoachAvatar, CoachSettings, useLesson } from './Coach';
import { LayerOptions, CoachText, type Visuals } from './VisualCoaching';
import { LineText, LineControls, type ReplayControls } from './LineControls';
import React, { useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { EvalChart } from './EvalChart';
import { PhaseAccuracy } from './PhaseAccuracy';
import type { ReviewReport } from '@openchess/review-engine';
import { ReviewBoard } from './ReviewBoard';
import { Piece } from './Piece';
import { ReviewStrengthSelect } from './ReviewStrengthSelect';
import { SummaryComparison } from './SummaryComparison';
import {
  DESKTOP_NAV,
  DESKTOP_NAV_GROUPS,
  GUIDED_TOOL_ICONS,
  PLAY_HUB_MODES,
  type ComingSoonFeatureId,
  type DesktopNavGroup,
} from './navConfig';
import { ComingSoonCard } from './ComingSoonCard';
import {
  OpeningsPanel,
  useOpeningsExplorer,
} from './OpeningsExplorer';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Flag,
  History,
  Lightbulb,
  Moon,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  Star,
  Sun,
  Undo2,
  Upload,
} from 'lucide-react';
import {
  BotClock,
  PlayBotsSetup,
  pairBotMoves,
  usePlayBoardInteraction,
  type BotGameControl,
  type PlayBotsStep,
} from './PlayBotsSetup';
import { BotAvatar } from './bots/BotAvatar';
import {
  MOVE_LABELS,
  getMoveLabelMeta,
  isHighlightLabel,
  isMistakeLabel,
  normalizeMoveLabel,
  renderMoveLabelIcon,
  type ReviewMoveLabel,
} from './moveLabels';
import { MobileSheet } from './MobileSheet';
import { SkillMarker, Takeaways } from './Skills';
import type { SkillsProgress } from '../useSkills';
import type { DesktopScreen } from '../useDesktopFlow';
import type { PuzzleMode, PuzzleView, PuzzlesControl } from '../usePuzzles';
import { DesktopPuzzlesWorkspace } from './PuzzlesPanel';
import { PuzzlePathView } from './PuzzlePath';
import {
  PuzzleBrowseView,
  PuzzleHistoryView,
  PuzzleThemesView,
} from './PuzzleBrowse';
import knight from './openchess-knight.webp';
import wordmark from './openchess-wordmark.webp';
import './review.css';

export type MoveNode = {
  id: string;
  parentId: string | null;
  children: readonly string[];
  fen: string;
  san: string | null;
  uci: string | null;
};
export type MoveReview = {
  label: string;
  coach: string;
  bestMove: string | null;
  loss: number | null;
};
export type ReviewData = {
  rating?: ReviewReport['rating'];
  phases: ReviewReport['phases'];
  moves: Readonly<Record<string, MoveReview>>;
  turningPoints: readonly string[];
  accuracy: { white: number | null; black: number | null };
};
export type ReviewWorkspaceProps = {
  boardSounds?: BoardSoundsControl;
  visuals?: Visuals;
  flipped?: boolean;
  nodes: Readonly<Record<string, MoveNode>>;
  currentId: string;
  mainline: readonly string[];
  review: ReviewData;
  evaluation?: {
    cp: number | null;
    mate: number | null;
    pv?: readonly string[];
  };
  evaluations?: Readonly<
    Record<string, { cp: number | null; mate: number | null }>
  >;
  white?: string;
  black?: string;
  opening?: string;
  recap?: string;
  skills: SkillsProgress;
  notice?: string;
  isRetrying?: boolean;
  isReplaying?: boolean;
  coachingActions: readonly {
    kind: 'played' | 'alternative';
    label: string;
    onClick: () => void;
  }[];
  coachingReplay?: ReplayControls;
  retryAction: { label: string; onClick: () => void };
  onExitRetry: () => void;
  onHint?: () => void;
  onRevealRetry?: () => void;
  analysisStatus?: string;
  analysisProgress?: number;
  analysisError?: string | null;
  onExplore?: () => void;
  onAnalyze?: () => void;
  onCancel?: () => void;
  theme: 'dark' | 'light';
  onNavigate: (id: string) => void;
  onMove: (uci: string) => boolean;
  onRetry: () => void;
  onThemeChange: () => void;
  onImport: () => void;
  onShare: () => void;
};

type MoveFilter =
  'All moves' | 'Key moves' | 'Highlights' | 'Mistakes' | ReviewMoveLabel;

const PRESET_FILTERS = [
  'All moves',
  'Key moves',
  'Highlights',
  'Mistakes',
] as const;

const formatEval = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
type DesktopWorkspaceProps = ReviewWorkspaceProps & {
  screen: DesktopScreen;
  comingSoon?: ComingSoonFeatureId;
  gameId: string;
  importOpen?: boolean;
  home: React.ReactNode;
  historyView: React.ReactNode;
  botGame: BotGameControl;
  puzzles: PuzzlesControl;
  onHome: () => void;
  onPlayHub: () => void;
  onPlayBots: () => void;
  onPuzzles: (options?: { view?: PuzzleView; mode?: PuzzleMode }) => void;
  onExplorePuzzlePosition: () => void;
  onHistory: () => void;
  onOpenings: () => void;
  onExploreMode: () => void;
  onExploreOpeningLine: (pgn: string, ply: number) => void;
  onComingSoon: (id: ComingSoonFeatureId) => void;
  onReview: () => void;
  onBack: () => void;
  onStart: () => void;
  onGuidedMove: (id: string) => void;
  onNextKey: () => void;
  hasNextKey: boolean;
  onFlip: () => void;
  settings: (dismiss: () => void) => React.ReactNode;
  showTakeaways: boolean;
};

export function ReviewWorkspace(p: DesktopWorkspaceProps) {
  const guided = p.screen === 'guided';
  const home = p.screen === 'home';
  const historyScreen = p.screen === 'history';
  const comingSoonScreen = p.screen === 'coming-soon';
  const playHub = p.screen === 'play';
  const playBots = p.screen === 'play-bots';
  const puzzlesScreen = p.screen === 'puzzles';
  const openingsScreen = p.screen === 'openings';
  const [promotion, setPromotion] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [selected, setSelected] = useState<string | null>(null),
    [filter, setFilter] = useState<MoveFilter>('All moves'),
    [playing, setPlaying] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  const [playStep, setPlayStep] = useState<PlayBotsStep>('pick');
  const [openMenu, setOpenMenu] = useState<{
    id: DesktopNavGroup['id'];
    top: number;
    left: number;
  } | null>(null);
  const closeMenuTimer = useRef<number | undefined>(undefined);
  const settings = useRef<HTMLDialogElement>(null);
  const reviewTitle = useRef<HTMLHeadingElement>(null);
  const shouldFocusTitle = useRef(false);
  const openings = useOpeningsExplorer();

  React.useEffect(() => {
    setShowSkills(false);
    setOpenMenu(null);
    settings.current?.close();
  }, [p.screen, p.comingSoon]);

  React.useEffect(() => {
    if (!playBots || p.botGame.status !== 'setup') {
      setPlayStep('pick');
    }
  }, [playBots, p.botGame.status]);

  React.useEffect(() => {
    return () => {
      if (closeMenuTimer.current !== undefined) {
        window.clearTimeout(closeMenuTimer.current);
      }
    };
  }, []);

  const moveList = useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const list = moveList.current;
    const active = list?.querySelector<HTMLElement>('.current');
    if (!list || !active) return;
    const frame = list.getBoundingClientRect();
    const row = active.getBoundingClientRect();
    if (row.bottom > frame.bottom)
      list.scrollTop += row.bottom - frame.bottom + 4;
    if (row.top < frame.top) list.scrollTop += row.top - frame.top - 4;
  }, [p.currentId, filter, guided]);
  const node = p.nodes[p.currentId] || p.nodes[p.mainline[0]];
  const chess = useMemo(() => {
    try {
      return new Chess(node?.fen);
    } catch {
      return new Chess();
    }
  }, [node?.fen]);
  const index = Math.max(0, p.mainline.indexOf(p.currentId));
  const move = p.review.moves[p.currentId];
  const lesson = useLesson(
    move?.coach || (index === 0 ? p.recap : undefined),
    p.currentId,
    !guided || playing || !!promotion,
  );
  const moveMeta = getMoveLabelMeta(move?.label);
  const alternative = useMemo(() => {
    const uci = move?.bestMove;
    const parent = node.parentId && p.nodes[node.parentId];
    if (!uci || !parent || uci === node.uci) return null;
    try {
      return new Chess(parent.fen).move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4],
      }).san;
    } catch {
      return null;
    }
  }, [move?.bestMove, node, p.nodes]);
  const evalValue =
    p.evaluation?.mate != null
      ? p.evaluation.mate > 0 ||
        (p.evaluation.mate === 0 && chess.turn() === 'b')
        ? 3
        : -3
      : (p.evaluation?.cp || 0) / 100;
  const whiteShare = Math.max(0, Math.min(100, 50 + (evalValue / 6) * 100));
  const evalLabel =
    p.evaluation?.mate != null
      ? `#${p.evaluation.mate}`
      : p.evaluation?.cp != null
        ? formatEval(evalValue)
        : '—';
  const destinations = selected
    ? chess
        .moves({ square: selected as Square, verbose: true })
        .map((m) => m.to)
    : [];
  const navigate = (i: number) =>
    p.onNavigate(p.mainline[Math.min(p.mainline.length - 1, Math.max(0, i))]);
  React.useEffect(() => {
    if (!playing) return;
    if (!guided || p.coachingReplay || p.isRetrying) {
      setPlaying(false);
      return;
    }
    if (index >= p.mainline.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => navigate(index + 1), 900);
    return () => clearTimeout(timer);
  }, [playing, guided, index, p.mainline, p.coachingReplay, p.isRetrying]);
  const attemptMove = (from: string, to: string) => {
    if (p.isReplaying || promotion) return false;
    const moves = chess.moves({ square: from as Square, verbose: true });
    const move = moves.find((candidate) => candidate.to === to);
    if (!move) return false;
    setSelected(null);
    if (move.promotion) {
      setPromotion({ from, to });
      return false;
    }
    return p.onMove(from + to);
  };
  const clickSquare = (square: string) => {
    if (p.isReplaying || promotion) return;
    if (selected && destinations.includes(square as Square)) {
      attemptMove(selected, square);
    } else {
      const piece = chess.get(square as Square);
      setSelected(piece?.color === chess.turn() ? square : null);
    }
  };
  React.useEffect(() => {
    setSelected(null);
    setPromotion(null);
  }, [p.currentId, p.coachingReplay?.explore !== undefined]);
  React.useEffect(() => {
    if (!guided || p.importOpen) return;
    const handle = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.defaultPrevented ||
        p.coachingReplay ||
        target?.closest(
          'input, textarea, select, [contenteditable=true], [role=dialog]',
        ) ||
        document.querySelector('dialog[open], [role=dialog]')
      )
        return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        p.onNavigate(node?.parentId || p.mainline[Math.max(0, index - 1)]);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        p.onNavigate(node.children[0] || node.id);
      } else if (event.key === 'Home') {
        event.preventDefault();
        navigate(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        navigate(p.mainline.length - 1);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [guided, p.importOpen, p.currentId, p.mainline, p.coachingReplay, node]);
  const line = useMemo(
    () =>
      p.mainline
        .slice(1)
        .map((id) => p.nodes[id])
        .filter(Boolean),
    [p.mainline, p.nodes],
  );
  const displayed = line.filter((n) => {
    const label = p.review.moves[n.id]?.label;
    if (filter === 'All moves') return true;
    if (filter === 'Key moves')
      return p.review.turningPoints.includes(n.id) || isHighlightLabel(label);
    if (filter === 'Highlights') return isHighlightLabel(label);
    if (filter === 'Mistakes') return isMistakeLabel(label);
    return normalizeMoveLabel(label) === filter;
  });
  const movePairs = new Map<string, MoveNode[]>();
  for (const item of displayed) {
    const number = p.nodes[item.parentId!].fen.split(' ')[5];
    const pair = movePairs.get(number) ?? [];
    pair.push(item);
    movePairs.set(number, pair);
  }
  const selectedLabelFilter = normalizeMoveLabel(filter) ?? '';
  const renderFilterControls = () => (
    <>
      {PRESET_FILTERS.map((f) => (
        <button
          key={f}
          type="button"
          onClick={() => setFilter(f)}
          className={filter === f ? 'active' : ''}
        >
          {f}
        </button>
      ))}
      <select
        aria-label="Filter by move type"
        className={selectedLabelFilter ? 'active' : ''}
        value={selectedLabelFilter}
        onChange={(event) =>
          setFilter((event.target.value as ReviewMoveLabel | '') || 'All moves')
        }
      >
        <option value="">All types</option>
        {MOVE_LABELS.map((item) => (
          <option key={item.key} value={item.key}>
            {item.label}
          </option>
        ))}
      </select>
    </>
  );
  const openSettings = () => settings.current?.showModal();
  const dismissSettings = () => settings.current?.close();
  const changeScreen = (action: () => void) => {
    shouldFocusTitle.current = true;
    action();
  };
  React.useEffect(() => {
    if (!shouldFocusTitle.current) return;
    shouldFocusTitle.current = false;
    reviewTitle.current?.focus();
  }, [p.screen]);
  const playerName = (color: 'w' | 'b') =>
    color === 'w' ? p.white || 'White' : p.black || 'Black';
  const playerBadge = (color: 'w' | 'b') => (
    <span className={`desktop-player-icon side-${color}`} aria-hidden="true">
      <Piece color={color} type="p" />
    </span>
  );
  const playerBar = (color: 'w' | 'b', bottom = false) => (
    <div className={`player${bottom ? ' white-player' : ''}`}>
      {playerBadge(color)}
      <strong title={playerName(color)}>{playerName(color)}</strong>
      {playerName(color) !== (color === 'w' ? 'White' : 'Black') && (
        <small>{color === 'w' ? 'White' : 'Black'}</small>
      )}
    </div>
  );
  const retryAvailable =
    move?.bestMove &&
    move.loss != null &&
    move.loss >= 7 &&
    move.label !== 'book';
  const skillsCount = new Set(p.skills.moments.map((moment) => moment.skill))
    .size;
  const currentNotation = !p.mainline.includes(p.currentId)
    ? `Variation · ${node.san || 'move'}`
    : index
      ? `${p.nodes[node.parentId!].fen.split(' ')[5]}${p.nodes[node.parentId!].fen.split(' ')[1] === 'w' ? '.' : '...'} ${node.san}`
      : 'Start';
  const summaryMoments = p.review.turningPoints
    .filter((id) => p.mainline.includes(id))
    .slice(0, 3);
  const chart = (
    <EvalChart
      variant="desktop"
      mainline={p.mainline}
      nodes={p.nodes}
      evaluations={p.evaluations}
      review={p.review}
      currentId={guided ? p.currentId : undefined}
      moments={summaryMoments}
      onSelect={guided ? p.onNavigate : p.onGuidedMove}
      inert={Boolean(p.coachingReplay)}
      emptyText="Evaluation appears after analysis"
    />
  );
  const status = (
    <div className="analysis-status">
      <span role="status" aria-live="polite">
        {p.analysisError ||
          (p.analysisStatus
            ? `${p.analysisStatus}${p.analysisProgress != null ? ` · ${Math.round(p.analysisProgress * 100)}%` : ''}`
            : '')}
      </span>
      <div className="analysis-actions">
        {['sweeping', 'refining'].includes(p.analysisStatus || '') ? (
          <button onClick={p.onCancel}>Cancel</button>
        ) : (
          p.onAnalyze && (
            <>
              <ReviewStrengthSelect className="review-strength" />
              <button onClick={p.onAnalyze}>Analyze game</button>
            </>
          )
        )}
      </div>
    </div>
  );
  const playMovesRef = useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!playBots) return;
    const el = playMovesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [playBots, p.botGame.moves.length]);
  const playBoard = usePlayBoardInteraction(
    p.botGame.fen,
    !playBots ||
      p.botGame.status !== 'playing' ||
      p.botGame.turn !== p.botGame.playerColor,
    p.botGame.playPlayerMove,
  );
  const hubChess = useMemo(() => new Chess(), []);
  const playFlipped =
    p.botGame.status === 'setup'
      ? p.botGame.sideChoice === 'black'
      : p.botGame.flipped;
  const playPairs = useMemo(
    () => pairBotMoves(p.botGame.moves),
    [p.botGame.moves],
  );
  const playTopColor: 'w' | 'b' = playFlipped ? 'w' : 'b';
  const playBottomColor: 'w' | 'b' = playFlipped ? 'b' : 'w';
  const playTopIsPlayer =
    p.botGame.status === 'setup'
      ? p.botGame.sideChoice === 'black' && playTopColor === 'b'
      : playTopColor === p.botGame.playerColor;
  const displayedPlayBot =
    p.botGame.status === 'setup' ? p.botGame.selectedBot : p.botGame.activeBot;
  const lastPlayMove = p.botGame.moves.at(-1);
  const lastPlayParentFen =
    p.botGame.moves.length >= 2
      ? p.botGame.moves[p.botGame.moves.length - 2].fen
      : undefined;

  const isGroupActive = (groupId: DesktopNavGroup['id']) => {
    if (groupId === 'play') {
      return (
        playHub ||
        playBots ||
        historyScreen ||
        (comingSoonScreen &&
          (p.comingSoon === 'play-online' || p.comingSoon === 'pass-and-play'))
      );
    }
    if (groupId === 'puzzles') {
      return puzzlesScreen;
    }
    return (
      p.screen === 'summary' ||
      p.screen === 'guided' ||
      openingsScreen ||
      (comingSoonScreen && p.comingSoon === 'endgames')
    );
  };

  const openGroupFlyout = (
    groupId: DesktopNavGroup['id'],
    el: HTMLElement,
  ) => {
    if (closeMenuTimer.current !== undefined) {
      window.clearTimeout(closeMenuTimer.current);
      closeMenuTimer.current = undefined;
    }
    const rect = el.getBoundingClientRect();
    const sidebar = el.closest('.desktop-sidebar')?.getBoundingClientRect();
    setOpenMenu({
      id: groupId,
      top: Math.max(12, Math.min(rect.top, window.innerHeight - 260)),
      left: (sidebar?.right ?? rect.right) - 2,
    });
  };

  const scheduleCloseFlyout = () => {
    if (closeMenuTimer.current !== undefined) {
      window.clearTimeout(closeMenuTimer.current);
    }
    closeMenuTimer.current = window.setTimeout(() => {
      setOpenMenu(null);
    }, 120);
  };

  const handleGroupPrimary = (groupId: DesktopNavGroup['id']) => {
    setOpenMenu(null);
    if (groupId === 'play') p.onPlayHub();
    else if (groupId === 'puzzles') p.onPuzzles({ view: 'path' });
    else p.onReview();
  };

  const handleSubmenuItem = (itemId: string) => {
    setOpenMenu(null);
    if (itemId === 'play-bots') p.onPlayBots();
    else if (itemId === 'play-online') p.onComingSoon('play-online');
    else if (itemId === 'pass-and-play') p.onComingSoon('pass-and-play');
    else if (itemId === 'history') p.onHistory();
    else if (itemId === 'puzzles') p.onPuzzles({ view: 'path' });
    else if (itemId === 'daily-puzzle') p.onPuzzles({ view: 'solve', mode: 'daily' });
    else if (itemId === 'puzzles-by-theme') p.onPuzzles({ view: 'themes' });
    else if (itemId === 'review') p.onReview();
    else if (itemId === 'explore') p.onExploreMode();
    else if (itemId === 'openings') p.onOpenings();
    else if (itemId === 'import') p.onImport();
    else if (itemId === 'endgames') p.onComingSoon('endgames');
  };

  const activeFlyoutGroup = openMenu
    ? DESKTOP_NAV_GROUPS.find((g) => g.id === openMenu.id)
    : undefined;

  const activeComingSoonId: ComingSoonFeatureId =
    p.comingSoon ?? 'play-online';

  return (
    <div className={`review-app desktop-shell ${p.theme}`} inert={p.importOpen}>
      <aside className="desktop-sidebar" aria-label="Sidebar">
        <button
          className="desktop-brand"
          aria-label="OpenChess home"
          aria-current={home ? 'page' : undefined}
          onClick={p.onHome}
        >
          <img
            className="desktop-wordmark"
            src={wordmark}
            width={128}
            height={38}
            alt=""
          />
          <img
            className="desktop-knight"
            src={knight}
            width={30}
            height={30}
            alt=""
          />
        </button>
        <nav aria-label="Main navigation">
          {DESKTOP_NAV_GROUPS.map((group) => {
            const Icon = group.Icon;
            const current = isGroupActive(group.id);
            const expanded = openMenu?.id === group.id;
            return (
              <div
                key={group.id}
                className="desktop-nav-group"
                onMouseEnter={(e) => openGroupFlyout(group.id, e.currentTarget)}
                onMouseLeave={scheduleCloseFlyout}
              >
                <button
                  type="button"
                  className={`desktop-nav-btn nav-${group.id}`}
                  aria-label={group.label}
                  aria-current={current ? 'page' : undefined}
                  aria-expanded={expanded}
                  aria-haspopup="menu"
                  onClick={() => handleGroupPrimary(group.id)}
                  onFocus={(e) => openGroupFlyout(group.id, e.currentTarget)}
                >
                  <Icon size={19} className="desktop-nav-icon" />
                  <span>{group.label}</span>
                </button>
              </div>
            );
          })}
        </nav>
        <div className="desktop-preferences">
          <button
            className="theme-btn"
            aria-label={
              p.theme === 'dark'
                ? 'Switch to light theme'
                : 'Switch to dark theme'
            }
            onClick={p.onThemeChange}
          >
            {p.theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            <span>{p.theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
          <button aria-label={DESKTOP_NAV.settings.label} onClick={openSettings}>
            <DESKTOP_NAV.settings.Icon size={19} />
            <span>{DESKTOP_NAV.settings.label}</span>
          </button>
        </div>
      </aside>
      {activeFlyoutGroup && openMenu && (
        <div
          className="desktop-submenu"
          role="menu"
          aria-label={`${activeFlyoutGroup.label} menu`}
          style={{ top: `${openMenu.top}px`, left: `${openMenu.left}px` }}
          onMouseEnter={() => {
            if (closeMenuTimer.current !== undefined) {
              window.clearTimeout(closeMenuTimer.current);
              closeMenuTimer.current = undefined;
            }
          }}
          onMouseLeave={scheduleCloseFlyout}
        >
          {activeFlyoutGroup.items.map((item) => {
            const SubIcon = item.Icon;
            return (
              <React.Fragment key={item.id}>
                {item.dividerBefore && (
                  <div className="desktop-submenu-divider" role="separator" />
                )}
                <button
                  type="button"
                  role="menuitem"
                  className="desktop-submenu-item"
                  onClick={() => handleSubmenuItem(item.id)}
                >
                  <SubIcon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <em className="desktop-submenu-badge">{item.badge}</em>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      )}
      <dialog
        ref={settings}
        className="desktop-settings"
        aria-labelledby="desktop-settings-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) dismissSettings();
        }}
      >
        <div className="desktop-settings-body">
          <header>
            <h2 id="desktop-settings-title">Settings</h2>
            <button onClick={dismissSettings}>Done</button>
          </header>
          <div className="desktop-settings-options">
            {!home && !historyScreen && !comingSoonScreen && (
              <button
                onClick={() => {
                  if (openingsScreen) openings.setFlipped(!openings.flipped);
                  else if (puzzlesScreen) p.puzzles.flipBoard();
                  else p.onFlip();
                }}
              >
                Flip board
              </button>
            )}
            {p.boardSounds && (
              <BoardSoundsButton sounds={p.boardSounds} showLabel />
            )}
            <ReviewStrengthSelect className="review-strength" />
            <CoachSettings />
            {p.visuals && <LayerOptions visuals={p.visuals} />}
          </div>
          {p.settings(dismissSettings)}
        </div>
      </dialog>
      {showSkills && (
        <MobileSheet
          {...p}
          desktop
          kind="skills"
          onClose={() => setShowSkills(false)}
        />
      )}
      {home ? (
        <main className="desktop-library">
          {p.notice && <p role="status">{p.notice}</p>}
          {p.home}
        </main>
      ) : historyScreen ? (
        <main className="desktop-library">{p.historyView}</main>
      ) : comingSoonScreen ? (
        <main className="desktop-library desktop-coming-soon-page">
          <div className="desktop-coming-soon-header">
            <button
              type="button"
              className="desktop-secondary"
              onClick={p.onBack}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back
            </button>
          </div>
          <ComingSoonCard
            featureId={activeComingSoonId}
            variant="desktop"
            onPlayBots={p.onPlayBots}
            onGameReview={p.onReview}
          />
        </main>
      ) : puzzlesScreen ? (
        p.puzzles.view === 'solve' ? (
          <DesktopPuzzlesWorkspace
            puzzles={p.puzzles}
            boardSounds={p.boardSounds}
            theme={p.theme}
            reviewTitleRef={reviewTitle}
            onBack={() => {
              p.puzzles.stopStormClock();
              p.puzzles.setView(
                p.puzzles.mode === 'theme'
                  ? 'themes'
                  : p.puzzles.mode === 'path'
                    ? 'path'
                    : 'browse',
              );
            }}
            onOpenSettings={openSettings}
            onExplorePosition={p.onExplorePuzzlePosition}
          />
        ) : p.puzzles.view === 'browse' ? (
          <PuzzleBrowseView
            puzzles={p.puzzles}
            theme={p.theme}
            variant="desktop"
          />
        ) : p.puzzles.view === 'themes' ? (
          <PuzzleThemesView
            puzzles={p.puzzles}
            theme={p.theme}
            variant="desktop"
          />
        ) : p.puzzles.view === 'history' ? (
          <PuzzleHistoryView
            puzzles={p.puzzles}
            theme={p.theme}
            variant="desktop"
          />
        ) : (
          <PuzzlePathView
            puzzles={p.puzzles}
            theme={p.theme}
            variant="desktop"
            onBack={p.onBack}
          />
        )
      ) : playHub ? (
        <main className="desktop-workspace">
          <section className="board-column" aria-label="Chess board">
            <div className="player play-player">
              <span className="desktop-player-icon side-b" aria-hidden="true">
                <Piece color="b" type="p" />
              </span>
              <strong>Opponent</strong>
            </div>
            <div className="board-wrap play-no-rail">
              <div className="board-area">
                <ReviewBoard
                  flipped={false}
                  showRanks
                  className="chessboard"
                  chess={hubChess}
                  move={null}
                  badge={null}
                  locked
                  selected={null}
                  destinations={[]}
                  onSquare={() => {}}
                  onDrop={() => false}
                />
              </div>
            </div>
            <div className="player play-player white-player">
              <span className="desktop-player-icon side-w" aria-hidden="true">
                <Piece color="w" type="p" />
              </span>
              <strong>You</strong>
            </div>
          </section>
          <section
            className="desktop-review-card"
            aria-labelledby="desktop-play-hub-title"
          >
            <header className="desktop-review-header">
              <button aria-label="Back" onClick={p.onBack}>
                <ArrowLeft size={19} />
              </button>
              <h1 id="desktop-play-hub-title" tabIndex={-1} ref={reviewTitle}>
                Play Chess
              </h1>
              {p.boardSounds && <BoardSoundsButton sounds={p.boardSounds} />}
              <button aria-label="Play settings" onClick={openSettings}>
                <Settings size={18} />
              </button>
            </header>
            <div className="desktop-play-hub">
              <div className="desktop-play-hub-list">
                {PLAY_HUB_MODES.map((mode) => {
                  const Icon = mode.Icon;
                  const isBots = mode.id === 'play-bots';
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      className={`desktop-play-mode-card${isBots ? ' is-live' : ''}`}
                      onClick={() => {
                        if (mode.id === 'play-bots') p.onPlayBots();
                        else p.onComingSoon(mode.id);
                      }}
                    >
                      <span
                        className={`desktop-play-mode-icon mode-${mode.id}`}
                        aria-hidden="true"
                      >
                        <Icon size={22} />
                      </span>
                      <span className="desktop-play-mode-copy">
                        <span className="desktop-play-mode-row">
                          <strong>{mode.title}</strong>
                          {mode.badge && (
                            <span className="oc-soon-pill">
                              <Clock size={11} aria-hidden="true" />
                              {mode.badge}
                            </span>
                          )}
                        </span>
                        <small>{mode.subtitle}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="desktop-play-hub-footer">
                <button type="button" onClick={p.onHistory}>
                  <History size={16} aria-hidden="true" />
                  <span>Game History</span>
                </button>
              </div>
            </div>
          </section>
        </main>
      ) : playBots ? (
        <main className="desktop-workspace">
          <section className="board-column" aria-label="Chess board">
            <div className="player play-player">
              <span
                className={`desktop-player-icon side-${playTopColor}${playTopIsPlayer ? '' : ' is-bot'}`}
                aria-hidden="true"
              >
                {playTopIsPlayer ? (
                  <Piece color={playTopColor} type="p" />
                ) : (
                  <BotAvatar botId={displayedPlayBot.id} />
                )}
              </span>
              <strong>
                {playTopIsPlayer
                  ? 'You'
                  : `${displayedPlayBot.name} (${displayedPlayBot.elo})`}
              </strong>
              {!playTopIsPlayer && p.botGame.botThinking && (
                <small>Thinking…</small>
              )}
              {p.botGame.status !== 'setup' && p.botGame.clocks && (
                <BotClock
                  ms={p.botGame.clocks[playTopColor]}
                  active={
                    p.botGame.status === 'playing' &&
                    p.botGame.turn === playTopColor
                  }
                />
              )}
            </div>
            <div className="board-wrap play-no-rail">
              <div className="board-area">
                <ReviewBoard
                  flipped={playFlipped}
                  showRanks
                  className="chessboard"
                  chess={playBoard.chess}
                  move={lastPlayMove?.uci ?? null}
                  parentFen={lastPlayParentFen}
                  badge={null}
                  arrow={p.botGame.hint?.uci}
                  locked={
                    p.botGame.status !== 'playing' ||
                    p.botGame.turn !== p.botGame.playerColor ||
                    Boolean(playBoard.promotion)
                  }
                  selected={playBoard.selected}
                  destinations={playBoard.destinations}
                  onSquare={playBoard.clickSquare}
                  onDrop={playBoard.attemptMove}
                />
              </div>
            </div>
            <div className="player play-player white-player">
              <span
                className={`desktop-player-icon side-${playBottomColor}${!playTopIsPlayer ? '' : ' is-bot'}`}
                aria-hidden="true"
              >
                {!playTopIsPlayer ? (
                  <Piece color={playBottomColor} type="p" />
                ) : (
                  <BotAvatar botId={displayedPlayBot.id} />
                )}
              </span>
              <strong>
                {!playTopIsPlayer
                  ? 'You'
                  : `${displayedPlayBot.name} (${displayedPlayBot.elo})`}
              </strong>
              {playTopIsPlayer && p.botGame.botThinking && (
                <small>Thinking…</small>
              )}
              {p.botGame.status !== 'setup' && p.botGame.clocks && (
                <BotClock
                  ms={p.botGame.clocks[playBottomColor]}
                  active={
                    p.botGame.status === 'playing' &&
                    p.botGame.turn === playBottomColor
                  }
                />
              )}
            </div>
            {playBoard.promotion && (
              <div
                className="promotion-overlay"
                role="dialog"
                aria-label="Choose promotion piece"
              >
                <div className="promotion-box">
                  <strong>Promote pawn</strong>
                  <div>
                    {['q', 'r', 'b', 'n'].map((piece) => (
                      <button
                        key={piece}
                        aria-label={`Promote to ${{ q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[piece]}`}
                        onClick={() => playBoard.choosePromotion(piece)}
                      >
                        <Piece type={piece} color={playBoard.chess.turn()} />
                      </button>
                    ))}
                  </div>
                  <button onClick={playBoard.cancelPromotion}>Cancel</button>
                </div>
              </div>
            )}
          </section>
          <section
            className="desktop-review-card"
            aria-labelledby="desktop-play-title"
          >
            <header className="desktop-review-header">
              <button
                aria-label="Back"
                onClick={() => {
                  if (p.botGame.status === 'setup' && playStep === 'options') {
                    setPlayStep('pick');
                  } else {
                    p.onBack();
                  }
                }}
              >
                <ArrowLeft size={19} />
              </button>
              <h1 id="desktop-play-title" tabIndex={-1} ref={reviewTitle}>
                Play Bots
              </h1>
              {p.boardSounds && <BoardSoundsButton sounds={p.boardSounds} />}
              <button aria-label="Play settings" onClick={openSettings}>
                <Settings size={18} />
              </button>
            </header>
            {p.botGame.status === 'setup' ? (
              <PlayBotsSetup
                botGame={p.botGame}
                step={playStep}
                onStepChange={setPlayStep}
                variant="desktop"
              />
            ) : (
              <div className="desktop-play-live">
                {p.botGame.outcome ? (
                  <div className="play-outcome-card" role="status">
                    <div className="play-outcome-top">
                      <strong>{p.botGame.outcome.termination}</strong>
                      <span className="play-outcome-result">
                        {p.botGame.outcome.result}
                      </span>
                    </div>
                    <h2>{p.botGame.outcome.message}</h2>
                    <div className="play-outcome-actions">
                      <button
                        type="button"
                        className="desktop-primary"
                        onClick={p.botGame.reviewFinishedGame}
                      >
                        Review Game
                      </button>
                      <div className="play-outcome-row">
                        <button
                          type="button"
                          className="desktop-secondary"
                          onClick={p.botGame.rematch}
                        >
                          Rematch
                        </button>
                        <button
                          type="button"
                          className="desktop-secondary"
                          onClick={p.botGame.leavePlay}
                        >
                          New Bot
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`play-status-banner${p.botGame.botThinking ? ' thinking' : ''}`}
                    role="status"
                  >
                    <span>
                      {p.botGame.botThinking
                        ? `${p.botGame.activeBot.name} is thinking…`
                        : p.botGame.turn === p.botGame.playerColor
                          ? 'Your turn'
                          : `${p.botGame.activeBot.name} to move`}
                    </span>
                  </div>
                )}
                {p.botGame.hint && (
                  <div className="play-hint-banner" role="status">
                    Hint: {p.botGame.hint.san}
                  </div>
                )}
                <div
                  className="desktop-play-moves"
                  ref={playMovesRef}
                  aria-label="Game moves"
                >
                  {playPairs.length ? (
                    playPairs.map((pair) => (
                      <div className="move-pair" key={pair.number}>
                        <span className="move-number">{pair.number}.</span>
                        {pair.white && (
                          <span className="move-row move-w">
                            <strong>{pair.white.san}</strong>
                          </span>
                        )}
                        {pair.black && (
                          <span className="move-row move-b">
                            <strong>{pair.black.san}</strong>
                          </span>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="empty">Make your move on the board.</p>
                  )}
                </div>
                <div className="desktop-play-actions">
                  <button type="button" onClick={p.botGame.flipBoard}>
                    <RefreshCw size={17} aria-hidden="true" />
                    <span>Flip</span>
                  </button>
                  <button
                    type="button"
                    disabled={!p.botGame.canHint || p.botGame.hintLoading}
                    onClick={p.botGame.requestHint}
                  >
                    <Lightbulb size={17} aria-hidden="true" />
                    <span>{p.botGame.hintLoading ? 'Hint…' : 'Hint'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!p.botGame.canTakeback}
                    onClick={p.botGame.takeback}
                  >
                    <Undo2 size={17} aria-hidden="true" />
                    <span>Takeback</span>
                  </button>
                  <button
                    type="button"
                    className="danger"
                    disabled={p.botGame.status !== 'playing'}
                    onClick={p.botGame.resign}
                  >
                    <Flag size={17} aria-hidden="true" />
                    <span>Resign</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </main>
      ) : openingsScreen ? (
        <main className="desktop-workspace">
          <section className="board-column" aria-label="Chess board">
            <div className="player play-player">
              <span
                className={`desktop-player-icon side-${openings.flipped ? 'w' : 'b'}`}
                aria-hidden="true"
              >
                <Piece color={openings.flipped ? 'w' : 'b'} type="p" />
              </span>
              <strong>{openings.flipped ? 'White' : 'Black'}</strong>
            </div>
            <div className="board-wrap play-no-rail">
              <div className="board-area">
                <ReviewBoard
                  flipped={openings.flipped}
                  showRanks
                  className="chessboard"
                  chess={openings.chess}
                  move={openings.steps.at(-1)?.uci ?? null}
                  parentFen={
                    openings.steps.length >= 2
                      ? openings.steps[openings.steps.length - 2].fen
                      : undefined
                  }
                  badge={null}
                  selected={openings.selected}
                  destinations={openings.destinations}
                  onSquare={openings.clickSquare}
                  onDrop={openings.attemptMove}
                />
              </div>
            </div>
            <div className="player play-player white-player">
              <span
                className={`desktop-player-icon side-${openings.flipped ? 'b' : 'w'}`}
                aria-hidden="true"
              >
                <Piece color={openings.flipped ? 'b' : 'w'} type="p" />
              </span>
              <strong>{openings.flipped ? 'Black' : 'White'}</strong>
            </div>
          </section>
          <section
            className="desktop-review-card"
            aria-labelledby="desktop-openings-title"
          >
            <header className="desktop-review-header">
              <button aria-label="Back" onClick={p.onBack}>
                <ArrowLeft size={19} />
              </button>
              <h1 id="desktop-openings-title" tabIndex={-1} ref={reviewTitle}>
                Openings
              </h1>
              {p.boardSounds && <BoardSoundsButton sounds={p.boardSounds} />}
              <button aria-label="Settings" onClick={openSettings}>
                <Settings size={18} />
              </button>
            </header>
            <div className="desktop-play-card-body">
              <OpeningsPanel
                state={openings}
                variant="desktop"
                onExploreLine={p.onExploreOpeningLine}
              />
            </div>
          </section>
        </main>
      ) : (
        <main className="desktop-workspace">
          <section className="board-column" aria-label="Chess board">
            {playerBar(p.flipped ? 'w' : 'b')}
            <div className="board-wrap">
              <div
                className="eval-rail"
                aria-label={`White evaluation ${evalLabel}`}
              >
                <div className={p.flipped ? 'rail flipped' : 'rail'}>
                  <div
                    className="rail-white"
                    style={{
                      height: `${whiteShare}%`,
                    }}
                  />
                  <b
                    data-black={evalValue < 0}
                    style={{
                      bottom: `${Math.max(7, Math.min(93, whiteShare))}%`,
                    }}
                  >
                    {evalLabel}
                  </b>
                </div>
              </div>
              <div
                className="board-area"
                data-verdict={
                  !p.isRetrying && !p.coachingReplay ? moveMeta?.key : undefined
                }
              >
                <ReviewBoard
                  flipped={p.flipped}
                  showRanks
                  className="chessboard"
                  chess={chess}
                  move={node.uci}
                  parentFen={
                    node.parentId ? p.nodes[node.parentId]?.fen : undefined
                  }
                  badge={
                    !p.isRetrying && !p.coachingReplay && moveMeta
                      ? renderMoveLabelIcon(moveMeta.key, 15)
                      : node.uci
                        ? '•'
                        : null
                  }
                  visuals={p.isRetrying ? undefined : p.visuals}
                  arrow={
                    guided && !p.isRetrying && !selected
                      ? p.evaluation?.pv?.[0]
                      : undefined
                  }
                  locked={Boolean(p.isReplaying || promotion)}
                  selected={selected}
                  destinations={destinations}
                  onSquare={clickSquare}
                  onDrop={attemptMove}
                />
              </div>
            </div>

            {playerBar(p.flipped ? 'b' : 'w', true)}
            {promotion && (
              <div
                className="promotion-overlay"
                role="dialog"
                aria-label="Choose promotion piece"
              >
                <div className="promotion-box">
                  <strong>Promote pawn</strong>
                  <div>
                    {['q', 'r', 'b', 'n'].map((piece) => (
                      <button
                        key={piece}
                        aria-label={`Promote to ${{ q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[piece]}`}
                        onClick={() => {
                          p.onMove(promotion.from + promotion.to + piece);
                          setPromotion(null);
                        }}
                      >
                        <Piece type={piece} color={chess.turn()} />
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setPromotion(null)}>Cancel</button>
                </div>
              </div>
            )}
          </section>
          <section
            className="desktop-review-card"
            aria-labelledby="desktop-review-title"
          >
            <header className="desktop-review-header has-import">
              <button aria-label="Back" onClick={p.onBack}>
                <ArrowLeft size={19} />
              </button>
              <h1 id="desktop-review-title" tabIndex={-1} ref={reviewTitle}>
                Game Review
              </h1>
              <button
                type="button"
                aria-label="Import game"
                title="Import game"
                onClick={p.onImport}
              >
                <Upload size={18} />
              </button>
              {p.boardSounds && <BoardSoundsButton sounds={p.boardSounds} />}
              <button aria-label="Review settings" onClick={openSettings}>
                <Settings size={18} />
              </button>
            </header>
            {guided ? (
              <div className="desktop-guided">
                <div className="desktop-guided-top">
                  <div
                    className="desktop-coach"
                    data-verdict={!p.coachingReplay ? moveMeta?.key : undefined}
                  >
                    <CoachAvatar />
                    <div className="desktop-coach-bubble">
                      <div className="desktop-coach-title">
                        {moveMeta && !p.coachingReplay && !p.isRetrying && (
                          <i className="move-label-badge" aria-hidden="true">
                            {renderMoveLabelIcon(moveMeta.key, 14)}
                          </i>
                        )}
                        <h2>
                          {p.coachingReplay?.title ??
                            (p.isRetrying
                              ? 'Try the position again'
                              : moveMeta
                                ? `${node.san} · ${moveMeta.label}`
                                : 'Move insight')}
                        </h2>
                        {!p.coachingReplay && (
                          <strong className="desktop-eval-pill">
                            {evalLabel}
                          </strong>
                        )}
                      </div>
                      <p className="current-move">{currentNotation}</p>
                      <div className="desktop-coach-copy">
                        {p.notice && !p.coachingReplay?.explore && (
                          <p className="notice" role="status">
                            {p.notice}
                          </p>
                        )}
                        {p.coachingReplay ? (
                          <LineText
                            line={p.coachingReplay}
                            visuals={p.visuals}
                          />
                        ) : (
                          <>
                            <p>
                              {lesson && !p.isRetrying ? (
                                <CoachText text={lesson} visuals={p.visuals} />
                              ) : (
                                move?.coach ||
                                'Step through the game to see how the position changed.'
                              )}
                            </p>
                            {!p.isRetrying &&
                            alternative &&
                            move?.loss &&
                            move.loss >= 5 &&
                            move.label !== 'book' ? (
                              <p>
                                Try <strong>{alternative}</strong> instead.
                              </p>
                            ) : null}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {p.coachingReplay ? (
                    <LineControls line={p.coachingReplay} />
                  ) : p.isRetrying ? (
                    <div className="desktop-retry-actions">
                      <button
                        className="desktop-primary"
                        onClick={p.retryAction.onClick}
                      >
                        {p.retryAction.label}
                      </button>
                      {p.onHint && <button onClick={p.onHint}>Hint</button>}
                      {p.onRevealRetry && (
                        <button onClick={p.onRevealRetry}>Reveal move</button>
                      )}
                      <button onClick={p.onExitRetry}>Exit retry</button>
                    </div>
                  ) : (
                    <div className="desktop-next">
                      {retryAvailable && (
                        <button className="desktop-primary" onClick={p.onRetry}>
                          <RotateCcw size={16} /> Retry mistake
                        </button>
                      )}
                      <button
                        className={
                          retryAvailable
                            ? 'desktop-secondary'
                            : 'desktop-primary'
                        }
                        onClick={p.onNextKey}
                      >
                        <ArrowRight size={16} />
                        {p.hasNextKey ? 'Next' : 'Finish review'}
                      </button>
                    </div>
                  )}
                </div>
                <div
                  className="desktop-notation"
                  inert={Boolean(p.coachingReplay)}
                >
                  <div className="moves-heading">
                    <h2>Moves</h2>
                    <details className="desktop-move-filters">
                      <summary>Filter moves</summary>
                      <div className="filters">{renderFilterControls()}</div>
                    </details>
                  </div>
                  <div
                    className="move-list"
                    ref={moveList}
                    aria-label="Game moves"
                  >
                    {movePairs.size ? (
                      [...movePairs].map(([number, pair]) => (
                        <div className="move-pair" key={number}>
                          <span className="move-number">{number}.</span>
                          {pair.map((item) => {
                            const color =
                              p.nodes[item.parentId!].fen.split(' ')[1];
                            const grade = getMoveLabelMeta(
                              p.review.moves[item.id]?.label,
                            );
                            return (
                              <button
                                key={item.id}
                                className={`move-row move-${color}${item.id === p.currentId ? ' current' : ''}`}
                                aria-current={
                                  item.id === p.currentId ? 'step' : undefined
                                }
                                data-verdict={grade?.key}
                                title={grade?.label}
                                onClick={() => p.onNavigate(item.id)}
                              >
                                {grade && (
                                  <i
                                    className="move-label-badge"
                                    role="img"
                                    aria-label={grade.label}
                                  >
                                    {renderMoveLabelIcon(grade.key, 11)}
                                  </i>
                                )}
                                <strong>{item.san}</strong>
                                <SkillMarker progress={p.skills} id={item.id} />
                              </button>
                            );
                          })}
                        </div>
                      ))
                    ) : (
                      <p className="empty">No moves in this view.</p>
                    )}
                  </div>
                </div>
                {chart}
                <div className="desktop-review-footer">
                  {!p.coachingReplay && node.children.length > 1 && (
                    <div className="variations" aria-label="Available lines">
                      {node.children.map((id, branch) => (
                        <button key={id} onClick={() => p.onNavigate(id)}>
                          {branch === 0 ? 'Main line' : 'Variation'} ·{' '}
                          {p.nodes[id].san}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="controls" inert={Boolean(p.coachingReplay)}>
                    <button aria-label="First move" onClick={() => navigate(0)}>
                      <ChevronsLeft />
                    </button>
                    <button
                      aria-label="Previous move"
                      onClick={() =>
                        p.onNavigate(node.parentId || p.mainline[0])
                      }
                    >
                      <ChevronLeft />
                    </button>
                    <button
                      aria-label={playing ? 'Pause' : 'Play moves'}
                      onClick={() => setPlaying(!playing)}
                    >
                      {playing ? (
                        <span aria-hidden="true">Ⅱ</span>
                      ) : (
                        <Play fill="currentColor" size={16} />
                      )}
                    </button>
                    <button
                      aria-label="Next move"
                      onClick={() => p.onNavigate(node.children[0] || node.id)}
                    >
                      <ChevronRight />
                    </button>
                    <button
                      aria-label="Last move"
                      onClick={() => navigate(p.mainline.length - 1)}
                    >
                      <ChevronsRight />
                    </button>
                  </div>
                  <div className="desktop-review-tools">
                    {(['played', 'alternative'] as const).map((kind) => {
                      const action = p.coachingActions.find(
                        (item) => item.kind === kind,
                      );
                      const Icon = GUIDED_TOOL_ICONS[kind];
                      return (
                        <button
                          key={kind}
                          aria-label={action?.label}
                          disabled={
                            !action || p.isRetrying || Boolean(p.coachingReplay)
                          }
                          onClick={action?.onClick}
                        >
                          <Icon size={17} />
                          <span>{kind === 'played' ? 'Show' : 'Best'}</span>
                        </button>
                      );
                    })}
                    <button onClick={() => setShowSkills(true)}>
                      <GUIDED_TOOL_ICONS.skills size={17} fill="currentColor" />
                      <span>Skills</span>
                    </button>
                    <button onClick={p.onShare}>
                      <GUIDED_TOOL_ICONS.share size={17} />
                      <span>Share</span>
                    </button>
                    <button
                      aria-label="Explore position"
                      onClick={p.onExplore}
                      disabled={p.isRetrying || Boolean(p.coachingReplay)}
                    >
                      <GUIDED_TOOL_ICONS.explore size={17} />
                      <span>Explore</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="desktop-summary" key={p.gameId}>
                  {p.showTakeaways && <Takeaways {...p} />}
                  <div className="desktop-coach">
                    <CoachAvatar />
                    <div className="desktop-coach-bubble">
                      <div className="desktop-coach-copy">
                        <p className="game-recap">
                          {p.recap ||
                            'Analyze this game to see how the position changed and where each player had chances.'}
                        </p>
                      </div>
                    </div>
                  </div>
                  {chart}
                  <SummaryComparison
                    nodes={p.nodes}
                    mainline={p.mainline}
                    review={p.review}
                    white={p.white}
                    black={p.black}
                    variant="desktop"
                    skillsSlot={
                      <div className="desktop-skill-total">
                        <button onClick={() => setShowSkills(true)}>
                          <Star size={17} fill="currentColor" /> Skills
                          <span>{p.skills.ready ? skillsCount : '—'}</span>
                        </button>
                      </div>
                    }
                  />
                  <div className="desktop-phase-stats">
                    <PhaseAccuracy
                      phases={p.review.phases}
                      rating={p.review.rating}
                      desktop
                    />
                  </div>
                  {p.opening && <p className="opening">{p.opening}</p>}
                  {!p.showTakeaways && <Takeaways {...p} />}
                </div>
                <div className="desktop-summary-footer">
                  {status}
                  <button
                    className="desktop-primary"
                    onClick={() => changeScreen(p.onStart)}
                  >
                    Start review <ArrowRight size={18} />
                  </button>
                </div>
              </>
            )}
          </section>
        </main>
      )}
    </div>
  );
}
