import { LocalMatchResume, type LocalResumeAction } from './LocalMatchResume';
import { TrainingSummary, type TrainingProgress } from './TrainingProgress';
import type { PassAndPlayControl } from '@/features/pass-and-play/usePassAndPlay';
import type { StatsPerf } from '@/features/play-online/lichessStats';
import { onlineEntry } from '@/features/play-online/onlineEntry';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import {
  BoardSettingsSection,
  CoachReviewSettingsSection,
  GameplaySettingsSection,
  MobileSettingsSheet,
} from '@/shared/components/AppSettings';
import {
  GroupedCard,
  SectionHeading,
  TopHeader,
} from '@/shared/components/LibraryPrimitives';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChartNoAxesCombined,
  ChevronRight,
  Compass,
  Copy,
  Crown,
  Grid2X2,
  Info,
  Moon,
  Play,
  RefreshCw,
  Search,
  Settings,
  Share2,
  Sun,
  Trash2,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import { encodeShare, type ImportedGame } from '@/shared/data';
import type { LichessNowPlayingGame } from '@/features/play-online/lichess';
import type { LibraryPage } from '@/app/useMobileFlow';
import {
  MobileLichessHomeHeader,
  MobileLichessSettingsGroup,
  type LichessAccountControl,
} from '@/features/play-online/LichessAccountUI';
import type { OnlineSeekConfig } from '@/features/play-online/MobilePlayOnline';
import type { LichessGameControl } from '@/features/play-online/PlayOnlinePanel';
import { PublicUsernamesManager } from './RecentGames';
import type { RecentGames } from './useRecentGames';
import {
  COMING_SOON_FEATURES,
  IMPORT_SOURCES,
  KnightIcon,
  MOBILE_TABS,
  PLAY_HUB_MODES,
  PlayModeLabel,
  type ComingSoonFeatureId,
} from '@/app/navConfig';
import {
  SampleGamesItems,
  resolveResumableGame,
} from './gameLibraryShared';
import { filterUnifiedGames, mergeUnifiedGames } from './unifiedGames';
import { FeedFilterBar, UnifiedGameList } from './UnifiedGameList';
import { ComingSoonCard } from '@/app/ComingSoonCard';
import type {
  BotGameControl,
  PlayBotsStep,
} from '@/shared/board/playBoardShared';
import { AboutOpenChess } from '@/shared/components/AboutOpenChess';
import wordmark from '@/shared/assets/openchess-wordmark.webp';
import './mobile-games.css';
import '@/shared/styles/library-shared.css';
import '@/features/review/mobile-sheet.css';

const PassAndPlaySetup = lazy(() =>
  import('@/features/pass-and-play/PassAndPlaySetup').then((m) => ({
    default: m.PassAndPlaySetup,
  })),
);
const MobilePlayOnlineSetup = lazy(() =>
  import('@/features/play-online/MobilePlayOnline').then((m) => ({
    default: m.MobilePlayOnlineSetup,
  })),
);
const MobileOpeningsView = lazy(() =>
  import('@/features/openings/OpeningsExplorer').then((m) => ({
    default: m.MobileOpeningsView,
  })),
);
const PlayBotsSetup = lazy(() =>
  import('@/features/bots/PlayBotsSetup').then((m) => ({
    default: m.PlayBotsSetup,
  })),
);
const PlayBotsOptionsSheet = lazy(() =>
  import('@/features/bots/PlayBotsSetup').then((m) => ({
    default: m.PlayBotsOptionsSheet,
  })),
);

function prefetchMobileTab(target: LibraryPage) {
  if (target === 'puzzles') {
    void import('@/features/puzzles/MobilePuzzleHub');
    void import('@/features/puzzles/PuzzlePath');
  } else if (target === 'review') {
    void import('@/features/review/MobileSummary');
    void import('@/features/review/MobileGuided');
  }
}

type Props = {
  boardSounds: BoardSoundsControl;
  localResume: LocalResumeAction[];
  focusedGameId?: string;
  recent: RecentGames;
  page: LibraryPage;
  progress: TrainingProgress;
  onStats: (perf?: StatsPerf) => void;
  statsView?: React.ReactNode;
  comingSoon?: ComingSoonFeatureId;
  botGame: BotGameControl;
  passAndPlay: PassAndPlayControl;
  onEnterPassAndPlay(): void;
  onStartBotGame(): void;
  lichessAccount: LichessAccountControl;
  lichessGame: LichessGameControl;
  onlineSeekConfig: OnlineSeekConfig;
  onOnlineSeekConfigChange(next: OnlineSeekConfig): void;
  onEnterOnlineLive(): void;
  onResumeOnlineGame(game: LichessNowPlayingGame | null): void;
  optionsGameId?: string;
  onOptions(gameId: string): void;
  onDelete(gameId: string): Promise<void>;
  saved: ImportedGame[];
  onPage(page: LibraryPage): void;
  onComingSoon(feature: ComingSoonFeatureId): void;
  onExploreMode(): void;
  onExploreOpeningLine(pgn: string, ply: number, flipped?: boolean): void;
  onBack(): void;
  onOpen(game: ImportedGame): void;
  onDemo(): void;
  onImport(source?: 'chess.com' | 'lichess' | 'paste'): void;
  onThemeChange(): void;
  theme: 'light' | 'dark';
  resume: { id: string; ply: number } | null;
  onResume(entry: ImportedGame | undefined, ply: number): void;
};

const titles: Partial<Record<LibraryPage, string>> = {
  review: 'Review',
  'play-bots': 'Play Bots',
  'pass-and-play': 'Pass & Play',
  stats: 'Profile & Stats',
  history: 'Games',
  openings: 'Openings',
  more: 'More',
  accounts: 'Accounts & Sync',
  board: 'Board & Gameplay',
  'review-coach': 'Review & Coach',
  about: 'About OpenChess',
};

function MobileSpotlightCard({
  resume,
  resumeGame,
  onResume,
  onDemo,
}: {
  resume: { id: string; ply: number } | null;
  resumeGame?: ImportedGame;
  onResume: (entry: ImportedGame | undefined, ply: number) => void;
  onDemo: () => void;
}) {
  return (
    <button
      type="button"
      className="oc-spotlight"
      onClick={() => (resume ? onResume(resumeGame, resume.ply) : onDemo())}
    >
      <strong>{resume ? 'Continue Review' : 'Game Review'}</strong>
      <span>
        {resumeGame
          ? `${resumeGame.white} vs ${resumeGame.black}`
          : 'Scholar’s Mate'}
      </span>
      <b>
        {resume ? 'Resume' : 'Try sample'}
        <ChevronRight size={17} aria-hidden="true" />
      </b>
    </button>
  );
}

function MobileResumeReviewBanner({
  resumeGame,
  onResume,
}: {
  resumeGame?: ImportedGame;
  onResume: () => void;
}) {
  return (
    <section className="oc-game-group" aria-label="In-progress review">
      <div className="game-line">
        <button type="button" onClick={onResume}>
          <Play size={18} aria-hidden="true" />
          <span className="players">
            <strong>Continue Review</strong>
            <small>
              {resumeGame
                ? `${resumeGame.white} vs ${resumeGame.black}`
                : 'Scholar’s Mate'}
            </small>
          </span>
          <span className="game-chevron" aria-hidden="true">
            <ChevronRight size={18} />
          </span>
        </button>
      </div>
    </section>
  );
}

function BoardPreferences({
  boardSounds,
  theme,
  onThemeChange,
}: Pick<Props, 'boardSounds' | 'theme' | 'onThemeChange'>) {
  return (
    <div className="mobile-settings-page">
      <GameplaySettingsSection
        boardSounds={boardSounds}
        theme={theme}
        onThemeChange={onThemeChange}
      />
      <BoardSettingsSection showPreview />
    </div>
  );
}

function GameOptions({
  game,
  canDelete,
  onClose,
  onOpen,
  onDelete,
}: {
  game: ImportedGame;
  canDelete: boolean;
  onClose(): void;
  onOpen(): void;
  onDelete: Props['onDelete'];
}) {
  const [status, setStatus] = useState('');
  const [confirm, setConfirm] = useState(false);
  async function copy(link: boolean) {
    try {
      const url = new URL(location.href);
      if (link) url.hash = await encodeShare(game.pgn);
      await navigator.clipboard.writeText(link ? url.href : game.pgn);
      setStatus(link ? 'Game link copied.' : 'PGN copied.');
    } catch {
      setStatus('Could not copy this game.');
    }
  }
  async function remove() {
    try {
      await onDelete(game.id);
    } catch {
      setStatus('Could not delete this game.');
    }
  }
  return (
    <dialog
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      className="mobile-sheet"
      aria-label="Game options"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="mobile-sheet-actions">
        <div className="mobile-sheet-header">
          <strong>
            {game.white} vs {game.black}
          </strong>
          <button
            type="button"
            className="mobile-sheet-close"
            aria-label="Close options"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        {confirm ? (
          <>
            <p>Delete the game and its saved review from this browser?</p>
            <button type="button" onClick={() => void remove()}>
              <Trash2 />
              Delete permanently
            </button>
            <button type="button" onClick={onClose}>
              Cancel
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={onOpen}>
              <Play />
              Open review
            </button>
            <button type="button" onClick={() => void copy(true)}>
              <Share2 />
              Copy game link
            </button>
            <button type="button" onClick={() => void copy(false)}>
              <Copy />
              Copy PGN
            </button>
            {canDelete && (
              <button type="button" onClick={() => setConfirm(true)}>
                <Trash2 />
                Delete game
              </button>
            )}
          </>
        )}
        <span role="status">{status}</span>
      </section>
    </dialog>
  );
}

export function MobileGames(p: Props) {
  const { page, saved, onPage, onImport, boardSounds } = p;
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState(false);
  const [filter, setFilter] = useState('all');
  const [homeFeedFilter, setHomeFeedFilter] = useState('all');
  const [playStep, setPlayStep] = useState<PlayBotsStep>('pick');
  const [openingsSettingsOpen, setOpeningsSettingsOpen] = useState(false);

  const home = page === 'games';
  const history = page === 'history';
  const isTopTab =
    page === 'games' ||
    page === 'review' ||
    page === 'history' ||
    page === 'more';

  const { resumable: resumeGame, canResume } = resolveResumableGame(
    saved,
    p.resume,
  );
  const resume = canResume ? p.resume : null;

  const lichessUsername =
    p.lichessAccount.status === 'signed_in'
      ? p.lichessAccount.profile?.username
      : undefined;

  const unifiedGames = useMemo(
    () =>
      mergeUnifiedGames({
        saved,
        recent: p.recent,
        lichessUsername,
      }),
    [saved, p.recent, lichessUsername],
  );

  const homeFilteredGames = useMemo(
    () =>
      filterUnifiedGames(
        unifiedGames,
        '',
        p.recent.feeds.length >= 2 ? homeFeedFilter : 'all',
      ).slice(0, 4),
    [unifiedGames, p.recent.feeds.length, homeFeedFilter],
  );

  const historyGames = useMemo(
    () => filterUnifiedGames(unifiedGames, search ? query : '', filter),
    [unifiedGames, search, query, filter],
  );

  const optionsTarget = useMemo(
    () =>
      p.optionsGameId
        ? unifiedGames.find((item) => item.game.id === p.optionsGameId)
        : undefined,
    [p.optionsGameId, unifiedGames],
  );

  useEffect(() => {
    if (!p.focusedGameId) window.scrollTo(0, 0);
  }, [page, p.comingSoon, p.focusedGameId]);

  useEffect(() => {
    if (page !== 'play-bots' || p.botGame.status !== 'setup') {
      setPlayStep('pick');
    }
  }, [page, p.botGame.status]);

  const online = onlineEntry(
    p.lichessAccount.status,
    !!p.lichessAccount.profile,
  );
  const choosingFriend =
    page === 'play-online' &&
    !online.gate &&
    p.onlineSeekConfig.subView === 'friend';

  function goBack() {
    if (choosingFriend) {
      p.onOnlineSeekConfigChange({ ...p.onlineSeekConfig, subView: 'seek' });
    } else {
      p.onBack();
    }
  }

  const pageTitle =
    page === 'coming-soon'
      ? COMING_SOON_FEATURES[p.comingSoon ?? 'endgames'].title
      : page === 'play-online'
        ? online.heading
        : titles[page];

  const isTabCurrent = (target: LibraryPage) => {
    if (target === page) return true;
    if (
      target === 'games' &&
      (page === 'play-bots' ||
        page === 'play-online' ||
        page === 'pass-and-play')
    )
      return true;
    if (
      target === 'review' &&
      (page === 'openings' ||
        (page === 'coming-soon' && p.comingSoon === 'endgames'))
    )
      return true;
    if (
      target === 'more' &&
      (page === 'stats' ||
        page === 'accounts' ||
        page === 'board' ||
        page === 'review-coach' ||
        page === 'about')
    )
      return true;
    return false;
  };

  const linkedAccountSummary = useMemo(() => {
    if (lichessUsername) {
      const extraFeeds = p.recent.feeds.filter(
        (f) => f.source !== 'lichess',
      ).length;
      return extraFeeds > 0
        ? `@${lichessUsername} +${extraFeeds}`
        : `@${lichessUsername}`;
    }
    return p.recent.feeds.length
      ? `${p.recent.feeds.length} linked`
      : 'Optional';
  }, [lichessUsername, p.recent.feeds]);

  const headerRight = history ? (
    <>
      {p.recent.feeds.length > 0 && (
        <button
          type="button"
          aria-label="Refresh games"
          onClick={() => p.recent.refresh()}
        >
          <RefreshCw size={19} aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        aria-label="Import game"
        onClick={() => onImport()}
      >
        <Upload size={19} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={search ? 'Close search' : 'Search games'}
        aria-expanded={search}
        onClick={() => setSearch(!search)}
      >
        {search ? <X /> : <Search />}
      </button>
    </>
  ) : page === 'openings' ? (
    <>
      <BoardSoundsButton sounds={boardSounds} />
      <button
        type="button"
        aria-label="Settings"
        onClick={() => setOpeningsSettingsOpen(true)}
      >
        <Settings size={19} aria-hidden="true" />
      </button>
    </>
  ) : undefined;

  return (
    <main
      className={page === 'pass-and-play' ? 'library pass-library' : 'library'}
    >
      <TopHeader
        onBack={isTopTab && !p.focusedGameId ? undefined : goBack}
        title={
          home ? (
            <img src={wordmark} width={134} height={40} alt="OpenChess" />
          ) : (
            pageTitle
          )
        }
        right={headerRight}
      />

      {home && (
        <div className="mobile-home-stack">
          <MobileLichessHomeHeader
            account={p.lichessAccount}
            onStats={p.onStats}
            onResumeGame={p.onResumeOnlineGame}
          />
          <LocalMatchResume actions={p.localResume} />
          {resume && (
            <MobileResumeReviewBanner
              resumeGame={resumeGame}
              onResume={() => p.onResume(resumeGame, resume.ply)}
            />
          )}

          <section aria-label="Play modes" className="mobile-home-play-section">
            <div className="mobile-mode-list">
              {PLAY_HUB_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className={
                    mode.id === 'play-online'
                      ? 'play-mode is-primary'
                      : 'play-mode'
                  }
                  onPointerDown={() => {
                    if (mode.id === 'play-bots')
                      void import('@/features/bots/PlayBotsSetup');
                    else if (mode.id === 'play-online')
                      void import('@/features/play-online/MobilePlayOnline');
                  }}
                  onFocus={() => {
                    if (mode.id === 'play-bots')
                      void import('@/features/bots/PlayBotsSetup');
                    else if (mode.id === 'play-online')
                      void import('@/features/play-online/MobilePlayOnline');
                  }}
                  onClick={() => {
                    if (mode.id === 'play-bots') onPage('play-bots');
                    else if (mode.id === 'play-online') onPage('play-online');
                    else onPage('pass-and-play');
                  }}
                >
                  <PlayModeLabel mode={mode} />
                </button>
              ))}
            </div>
          </section>

          <TrainingSummary progress={p.progress} onStats={() => p.onStats()} />

          <section aria-labelledby="mobile-recent-heading">
            <SectionHeading
              id="mobile-recent-heading"
              title="Recent Games"
              count={unifiedGames.length}
              actions={
                <>
                  {p.recent.feeds.length > 0 && (
                    <button
                      type="button"
                      aria-label="Refresh games"
                      onClick={() => p.recent.refresh()}
                    >
                      <RefreshCw size={16} aria-hidden="true" />
                    </button>
                  )}
                  {p.recent.feeds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onPage('accounts')}
                    >
                      Accounts
                    </button>
                  )}
                  {unifiedGames.length > 0 && (
                    <button type="button" onClick={() => onPage('history')}>
                      View All
                    </button>
                  )}
                </>
              }
            />
            <FeedFilterBar
              recent={p.recent}
              activeFilter={homeFeedFilter}
              onFilterChange={setHomeFeedFilter}
            />
            {homeFilteredGames.length > 0 ? (
              <UnifiedGameList
                items={homeFilteredGames}
                variant="mobile"
                onOpen={p.onOpen}
              />
            ) : (
              <GroupedCard className="oc-empty-card">
                <p>
                  Your played and reviewed games appear here on this device.
                </p>
                <button
                  type="button"
                  className="oc-inline-link"
                  onClick={() => onPage('review')}
                >
                  Import or try a sample in Review
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </GroupedCard>
            )}
          </section>
        </div>
      )}

      {history && (
        <>
          {(search || filter !== 'all') && (
            <div className="game-search">
              <input
                autoFocus={search}
                type="search"
                id="library-player-search"
                name="player-filter"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Search players"
                aria-label="Search players"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select
                aria-label="Game source"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All games</option>
                <option value="bot">vs Bots</option>
                <option value="pass-and-play">Pass &amp; Play</option>
                <option value="paste">PGN / FEN</option>
                <option value="chess.com">Chess.com</option>
                <option value="lichess">Lichess</option>
              </select>
            </div>
          )}
          <FeedFilterBar
            recent={p.recent}
            activeFilter={filter}
            onFilterChange={setFilter}
          />
          {historyGames.length > 0 ? (
            <UnifiedGameList
              items={historyGames}
              variant="mobile"
              focusedGameId={p.focusedGameId}
              showOptions
              onOpen={p.onOpen}
              onMobileOptions={(game) => p.onOptions(game.id)}
            />
          ) : (
            <div className="no-games">
              <KnightIcon size={52} />
              <h2>
                {unifiedGames.length ? 'No matching games' : 'No games yet'}
              </h2>
              <p>
                {unifiedGames.length
                  ? 'Try another player or source.'
                  : 'Play a match or import a PGN to build your archive.'}
              </p>
              {unifiedGames.length > 0 ? (
                <button
                  type="button"
                  className="reset-search"
                  onClick={() => {
                    setQuery('');
                    setFilter('all');
                  }}
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  className="reset-search"
                  onClick={() => onImport()}
                >
                  Import Game
                </button>
              )}
            </div>
          )}
        </>
      )}

      {page === 'stats' && p.statsView}

      {page === 'pass-and-play' && (
        <Suspense fallback={null}>
          <PassAndPlaySetup
            game={p.passAndPlay}
            variant="mobile"
            onEnter={p.onEnterPassAndPlay}
          />
        </Suspense>
      )}

      {page === 'play-bots' && (
        <div className="mobile-play-setup-wrap">
          <Suspense fallback={null}>
            <PlayBotsSetup
              botGame={p.botGame}
              step={playStep}
              onStepChange={setPlayStep}
              variant="mobile"
              onStart={p.onStartBotGame}
              onContinue={p.onStartBotGame}
            />
          </Suspense>
        </div>
      )}

      {page === 'play-online' && (
        <Suspense fallback={null}>
          <MobilePlayOnlineSetup
            account={p.lichessAccount}
            game={p.lichessGame}
            config={p.onlineSeekConfig}
            onConfigChange={p.onOnlineSeekConfigChange}
            theme={p.theme}
            onEnterLive={p.onEnterOnlineLive}
            onPlayBots={() => onPage(online.fallback ?? 'play-bots')}
          />
        </Suspense>
      )}

      {page === 'coming-soon' && (
        <ComingSoonCard
          featureId={p.comingSoon ?? 'endgames'}
          variant="mobile"
          onPlayBots={() => onPage('play-bots')}
          onGameReview={() => onPage('review')}
        />
      )}

      {page === 'review' && (
        <>
          <MobileSpotlightCard
            resume={resume}
            resumeGame={resumeGame}
            onResume={p.onResume}
            onDemo={p.onDemo}
          />
          <SectionHeading title="Import Game" />
          <div className="oc-sources">
            {IMPORT_SOURCES.map(({ id, label, renderIcon }) => (
              <button key={id} type="button" onClick={() => onImport(id)}>
                {renderIcon()}
                {label}
              </button>
            ))}
          </div>
          <SectionHeading title="Learn & Analyze" />
          <GroupedCard className="ios-group">
            <button type="button" className="pref" onClick={p.onExploreMode}>
              <Compass />
              Analysis / Explore
              <ChevronRight />
            </button>
            <button
              type="button"
              className="pref"
              onPointerDown={() =>
                void import('@/features/openings/OpeningsExplorer')
              }
              onFocus={() =>
                void import('@/features/openings/OpeningsExplorer')
              }
              onClick={() => onPage('openings')}
            >
              <BookOpen />
              Openings
              <ChevronRight />
            </button>
            <button
              type="button"
              className="pref"
              onClick={() => p.onComingSoon('endgames')}
            >
              <Crown />
              <span>Endgames</span>
              <span className="oc-soon-pill">Soon</span>
              <ChevronRight className="ios-chevron" />
            </button>
          </GroupedCard>
          <SectionHeading title="Sample Games" />
          <GroupedCard className="oc-game-group">
            <SampleGamesItems onOpen={p.onOpen} />
          </GroupedCard>
        </>
      )}

      {page === 'openings' && (
        <Suspense fallback={null}>
          <MobileOpeningsView
            onExploreLine={p.onExploreOpeningLine}
            boardSounds={boardSounds}
          />
        </Suspense>
      )}

      {page === 'more' && (
        <div className="mobile-more-menu">
          <SectionHeading title="Profile & Accounts" />
          <GroupedCard className="ios-group">
            <button type="button" className="pref" onClick={() => p.onStats()}>
              <BarChart3 aria-hidden="true" />
              <span>Profile &amp; Stats</span>
              <ChevronRight className="ios-chevron" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pref"
              onClick={() => onPage('accounts')}
            >
              <UserRound aria-hidden="true" />
              <span>Accounts &amp; Sync</span>
              <small className="ios-row-value">{linkedAccountSummary}</small>
              <ChevronRight className="ios-chevron" aria-hidden="true" />
            </button>
          </GroupedCard>

          <SectionHeading title="Preferences" />
          <GroupedCard className="ios-group">
            <label className="pref">
              {p.theme === 'dark' ? <Moon /> : <Sun />}
              Dark mode
              <input
                type="checkbox"
                role="switch"
                checked={p.theme === 'dark'}
                onChange={p.onThemeChange}
              />
            </label>
            <button
              type="button"
              className="pref"
              onClick={() => onPage('board')}
            >
              <Grid2X2 aria-hidden="true" />
              <span>Board &amp; Gameplay</span>
              <ChevronRight className="ios-chevron" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pref"
              onClick={() => onPage('review-coach')}
            >
              <ChartNoAxesCombined aria-hidden="true" />
              <span>Review &amp; Coach</span>
              <ChevronRight className="ios-chevron" aria-hidden="true" />
            </button>
          </GroupedCard>

          <SectionHeading title="OpenChess" />
          <GroupedCard className="ios-group">
            <button
              type="button"
              className="pref"
              onClick={() => onPage('about')}
            >
              <Info aria-hidden="true" />
              <span>About OpenChess</span>
              <ChevronRight className="ios-chevron" aria-hidden="true" />
            </button>
          </GroupedCard>
        </div>
      )}

      {page === 'accounts' && (
        <div className="mobile-settings-page">
          <MobileLichessSettingsGroup
            account={p.lichessAccount}
            onDisconnect={() => {
              p.lichessGame.leaveGame();
              p.lichessGame.stopEventStream();
            }}
          />
          <div className="mobile-settings-recent-wrap">
            <PublicUsernamesManager recent={p.recent} onImport={p.onImport} />
          </div>
        </div>
      )}

      {page === 'board' && (
        <BoardPreferences
          boardSounds={boardSounds}
          theme={p.theme}
          onThemeChange={p.onThemeChange}
        />
      )}

      {page === 'review-coach' && (
        <div className="mobile-settings-page">
          <CoachReviewSettingsSection />
        </div>
      )}

      {page === 'about' && <AboutOpenChess />}

      <footer className="library-footer">
        {page === 'play-bots' &&
          (p.botGame.canContinue ? (
            <div className="library-footer-cta">
              <button
                type="button"
                className="review-game-secondary"
                onClick={() => {
                  if (p.botGame.resumePlay()) p.onStartBotGame();
                }}
              >
                Continue Game
              </button>
              <button
                type="button"
                className="review-game"
                onClick={() => setPlayStep('options')}
              >
                Choose
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="review-game"
              onClick={() => setPlayStep('options')}
            >
              Choose
            </button>
          ))}
        <nav aria-label="Main">
          {MOBILE_TABS.map(([target, label, Icon]) => (
            <button
              key={target}
              type="button"
              aria-current={isTabCurrent(target) ? 'page' : undefined}
              onPointerDown={() => prefetchMobileTab(target)}
              onFocus={() => prefetchMobileTab(target)}
              onClick={() => {
                if (target !== page) onPage(target);
                else window.scrollTo(0, 0);
              }}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
      </footer>

      {page === 'play-bots' && (
        <Suspense fallback={null}>
          <PlayBotsOptionsSheet
            botGame={p.botGame}
            open={playStep === 'options'}
            theme={p.theme}
            onClose={() => setPlayStep('pick')}
            onStart={p.onStartBotGame}
          />
        </Suspense>
      )}
      {page === 'openings' && (
        <MobileSettingsSheet
          open={openingsSettingsOpen}
          onClose={() => setOpeningsSettingsOpen(false)}
          boardSounds={boardSounds}
          theme={p.theme}
          onThemeChange={p.onThemeChange}
        />
      )}
      {optionsTarget && (
        <GameOptions
          game={optionsTarget.game}
          canDelete={optionsTarget.isSaved}
          onClose={p.onBack}
          onDelete={p.onDelete}
          onOpen={() => p.onOpen(optionsTarget.game)}
        />
      )}
    </main>
  );
}
