import { LocalMatchResume, type LocalResumeAction } from './LocalMatchResume';
import type { TrainingProgress } from './TrainingProgress';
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
import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import { prefetchMobileScreen } from '@/shared/lib/screenPrefetch';
import {
  ChevronRight,
  Copy,
  Moon,
  Play,
  RefreshCw,
  Search,
  Settings,
  Share2,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { encodeShare, type ImportedGame } from '@/shared/data';
import type { LichessNowPlayingGame } from '@/features/play-online/lichess';
import type { LibraryPage } from '@/shared/lib/navigationTypes';
import {
  LichessResumeBanner,
  type LichessAccountControl,
} from '@/features/play-online/LichessAccountUI';
import type { OnlineSeekConfig } from '@/features/play-online/MobilePlayOnline';
import type { LichessGameControl } from '@/features/play-online/PlayOnlinePanel';
import { MobileLichessSettings } from '@/features/play-online/MobileLichessSettings';
import { MobilePublicGameLookup } from './RecentGames';
import accountsStyles from './MobileAccounts.module.css';
import type { RecentGames } from './useRecentGames';
import {
  EndgamesKingCrownIcon,
  ExploreBoardCompassIcon,
  FriendsDuoIcon,
  GameHistoryArchiveIcon,
  GameReviewMagnifierIcon,
  KnightIcon,
  OpeningsBoardIcon,
  OpeningsBookIcon,
  StatsBarsIcon,
} from '@/shared/icons';
import {
  COMING_SOON_FEATURES,
  IMPORT_SOURCES,
  type ComingSoonFeatureId,
} from '@/shared/lib/appCatalog';
import { SampleGamesItems, resolveResumableGame } from './gameLibraryShared';
import { filterUnifiedGames, mergeUnifiedGames } from './unifiedGames';
import { FeedFilterBar, UnifiedGameList } from './UnifiedGameList';
import { ComingSoonCard } from '@/shared/components/ComingSoonCard';
import type { BotGameControl, PlayBotsStep } from '@/features/bots/useBotGame';
import { AboutOpenChess } from '@/shared/components/AboutOpenChess';
import { MobileHomeFriends } from './MobileHomeFriends';
import { MobileHomeHeader } from './MobileHomeHeader';
import { MobileHomeHero } from './MobileHomeHero';
import { MobileHomePlayDock } from './MobileHomePlayDock';
import { MobileHomeRatings } from './MobileHomeRatings';
import { MobileHomeSignedOut } from './MobileHomeSignedOut';
import { MobilePlayHub } from './MobilePlayHub';
import { usePreventTopPull } from './usePreventTopPull';
import homeHistoryStyles from './MobileHomeHistory.module.css';
import './mobile-games.css';
import '@/shared/styles/library-shared.css';
import '@/shared/styles/mobile-sheet.css';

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
  onDailyPuzzle(): void;
  onPopToReview(): void;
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
  play: 'Play',
  train: 'Train',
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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { requestClose } = useDialogMotion(dialogRef, true, onClose);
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
      ref={dialogRef}
      className="mobile-sheet"
      aria-label="Game options"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div className="mobile-sheet-handle" aria-hidden="true" />
      <section className="mobile-sheet-actions">
        <div className="mobile-sheet-header">
          <strong>
            {game.white} vs {game.black}
          </strong>
          <button
            type="button"
            className="mobile-sheet-close"
            aria-label="Close options"
            onClick={() => requestClose()}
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
            <button type="button" onClick={() => requestClose()}>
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
  const [friendsSheetOpen, setFriendsSheetOpen] = useState(false);

  const home = page === 'games';
  const history = page === 'history';
  const isTopTab = page === 'games' || page === 'train' || page === 'more';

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

  if (
    (page !== 'play-bots' || p.botGame.status !== 'setup') &&
    playStep !== 'pick'
  ) {
    setPlayStep('pick');
  }

  const online = onlineEntry(
    p.lichessAccount.status,
    !!p.lichessAccount.profile,
  );

  function goBack() {
    p.onBack();
  }

  const pageTitle =
    page === 'coming-soon'
      ? COMING_SOON_FEATURES[p.comingSoon ?? 'endgames'].title
      : page === 'play-online'
        ? online.gate
          ? online.heading
          : 'Play a Friend'
        : titles[page];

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
      <button type="button" aria-label="Import game" onClick={() => onImport()}>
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

  const homeMainRef = useRef<HTMLElement>(null);
  const homeScrollRef = useRef<HTMLDivElement>(null);
  usePreventTopPull(homeScrollRef, home);

  const isRootView = isTopTab && !p.focusedGameId;
  const isSignedInLichess =
    p.lichessAccount.status === 'signed_in' &&
    p.lichessAccount.profile !== null;

  function openFriendChallenge(friendUsername?: string) {
    p.onOnlineSeekConfigChange({
      ...p.onlineSeekConfig,
      subView: 'friend',
      friendUsername: friendUsername ?? '',
    });
    onPage('play-online');
  }

  function openHomeReview() {
    if (resume) {
      p.onResume(resumeGame, resume.ply);
    } else {
      onPage('review');
    }
  }

  const showHomeHistory =
    isSignedInLichess || unifiedGames.length > 0 || p.recent.feeds.length > 0;

  return (
    <main
      ref={homeMainRef}
      className={[
        'library',
        home ? 'is-mobile-home' : '',
        page === 'pass-and-play' ? 'pass-library' : '',
        isRootView ? 'is-root-tab' : 'is-drilldown',
      ]
        .filter(Boolean)
        .join(' ')}
      data-scrolled={home ? 'false' : undefined}
    >
      {home ? (
        <MobileHomeHeader
          signedIn={isSignedInLichess}
          username={lichessUsername}
          streak={p.progress.streak}
          onProfile={() => onPage('profile')}
          onSignIn={() => onPage('play-online')}
          onPuzzles={() => onPage('puzzles')}
          onFriends={() => setFriendsSheetOpen(true)}
        />
      ) : (
        <TopHeader
          onBack={isRootView ? undefined : goBack}
          title={pageTitle}
          right={headerRight}
        />
      )}

      {home && (
        <>
          <div
            ref={homeScrollRef}
            className="mobile-home-scroll"
            data-pane-scroll="true"
            onScroll={(event) => {
              const main = homeMainRef.current;
              if (!main) return;
              const next = event.currentTarget.scrollTop > 4 ? 'true' : 'false';
              if (main.dataset.scrolled !== next) main.dataset.scrolled = next;
            }}
          >
            <div className="mobile-home-stack">
              {isSignedInLichess && (
                <LichessResumeBanner
                  stats={p.lichessAccount.stats}
                  activeGame={p.lichessAccount.activeGame}
                  variant="mobile"
                  onResumeGame={p.onResumeOnlineGame}
                />
              )}
              <LocalMatchResume actions={p.localResume} />
              {resume && (
                <MobileResumeReviewBanner
                  resumeGame={resumeGame}
                  onResume={() => p.onResume(resumeGame, resume.ply)}
                />
              )}

              {isSignedInLichess ? (
                <>
                  <MobileHomeHero
                    progress={p.progress}
                    resume={resume}
                    resumeGame={resumeGame}
                    onPuzzles={() => onPage('puzzles')}
                    onDailyPuzzle={p.onDailyPuzzle}
                    onPlayBots={() => onPage('play-bots')}
                    onReview={openHomeReview}
                    onOpenings={() => onPage('openings')}
                  />
                  <MobileHomeRatings
                    account={p.lichessAccount}
                    onStats={p.onStats}
                  />
                  <MobileHomeFriends
                    account={p.lichessAccount}
                    recentGames={unifiedGames}
                    onChallengeFriend={openFriendChallenge}
                    sheetOpen={friendsSheetOpen}
                    onSheetOpenChange={setFriendsSheetOpen}
                  />
                </>
              ) : (
                <MobileHomeSignedOut
                  progress={p.progress}
                  resume={resume}
                  resumeGame={resumeGame}
                  onPuzzles={() => onPage('puzzles')}
                  onPlayBots={() => onPage('play-bots')}
                  onReview={openHomeReview}
                  onOpenings={() => onPage('openings')}
                />
              )}

              {showHomeHistory && (
                <section aria-labelledby="mobile-recent-heading">
                  <div className={homeHistoryStyles.sectionHead}>
                    <div className={homeHistoryStyles.sectionTitle}>
                      <h2 id="mobile-recent-heading">Game History</h2>
                      {unifiedGames.length > 0 && (
                        <small>{unifiedGames.length}</small>
                      )}
                    </div>
                    <div className={homeHistoryStyles.sectionRight}>
                      {p.recent.feeds.length > 0 && (
                        <button
                          type="button"
                          className={homeHistoryStyles.toolBtn}
                          aria-label="Refresh games"
                          onClick={() => p.recent.refresh()}
                        >
                          <RefreshCw size={16} aria-hidden="true" />
                        </button>
                      )}
                      {p.recent.feeds.length > 0 && !isSignedInLichess && (
                        <button
                          type="button"
                          className={homeHistoryStyles.toolBtn}
                          onClick={() => onPage('accounts')}
                        >
                          Accounts
                        </button>
                      )}
                      <span className={homeHistoryStyles.accuracyLabel}>
                        Accuracy
                      </span>
                    </div>
                  </div>
                  <FeedFilterBar
                    recent={p.recent}
                    activeFilter={homeFeedFilter}
                    onFilterChange={setHomeFeedFilter}
                  />
                  {homeFilteredGames.length > 0 ? (
                    <>
                      <UnifiedGameList
                        items={homeFilteredGames}
                        variant="mobile"
                        compactHome
                        onOpen={p.onOpen}
                      />
                      <button
                        type="button"
                        className={homeHistoryStyles.viewAllBtn}
                        onClick={() => onPage('history')}
                      >
                        View All Games
                      </button>
                    </>
                  ) : (
                    <GroupedCard className="oc-empty-card">
                      <p>
                        Your played and reviewed games appear here on this
                        device.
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
              )}
            </div>
          </div>

          <MobileHomePlayDock onPlay={() => onPage('play')} />
        </>
      )}

      {page === 'play' && (
        <MobilePlayHub
          account={p.lichessAccount}
          game={p.lichessGame}
          config={p.onlineSeekConfig}
          theme={p.theme}
          onConfigChange={p.onOnlineSeekConfigChange}
          onEnterOnlineLive={p.onEnterOnlineLive}
          onConnectLichess={() => onPage('play-online')}
          onPlayFriend={() => openFriendChallenge()}
          onPlayBots={() => onPage('play-bots')}
          onPassAndPlay={() => onPage('pass-and-play')}
        />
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

      {page === 'train' && (
        <ComingSoonCard
          featureId="train"
          variant="mobile"
          onPlayBots={() => onPage('play-bots')}
          onGameReview={() => onPage('review')}
        />
      )}

      {page === 'coming-soon' && (
        <ComingSoonCard
          featureId={p.comingSoon ?? 'endgames'}
          variant="mobile"
          onPlayBots={() => onPage('play-bots')}
          onGameReview={p.onPopToReview}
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
            <button
              type="button"
              className="pref"
              onClick={() => onPage('history')}
            >
              <GameHistoryArchiveIcon size={20} />
              Game History
              <ChevronRight />
            </button>
            <button type="button" className="pref" onClick={p.onExploreMode}>
              <ExploreBoardCompassIcon size={20} />
              Analysis / Explore
              <ChevronRight />
            </button>
            <button
              type="button"
              className="pref"
              onPointerDown={() => void prefetchMobileScreen('openings')}
              onFocus={() => void prefetchMobileScreen('openings')}
              onClick={() => onPage('openings')}
            >
              <OpeningsBookIcon size={20} />
              Openings
              <ChevronRight />
            </button>
            <button
              type="button"
              className="pref"
              onClick={() => p.onComingSoon('endgames')}
            >
              <EndgamesKingCrownIcon size={20} />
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
            <button
              type="button"
              className="pref"
              onClick={() => onPage('history')}
            >
              <GameHistoryArchiveIcon size={20} />
              <span>Game History</span>
              <ChevronRight className="ios-chevron" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pref"
              onClick={() => onPage('review')}
            >
              <GameReviewMagnifierIcon size={20} />
              <span>Game Review</span>
              <ChevronRight className="ios-chevron" aria-hidden="true" />
            </button>
            <button type="button" className="pref" onClick={() => p.onStats()}>
              <StatsBarsIcon size={20} />
              <span>Stats</span>
              <ChevronRight className="ios-chevron" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pref"
              onClick={() => onPage('accounts')}
            >
              <FriendsDuoIcon size={20} />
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
              <OpeningsBoardIcon size={20} />
              <span>Board &amp; Gameplay</span>
              <ChevronRight className="ios-chevron" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pref"
              onClick={() => onPage('review-coach')}
            >
              <GameReviewMagnifierIcon size={20} />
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
              <KnightIcon size={20} />
              <span>About OpenChess</span>
              <ChevronRight className="ios-chevron" aria-hidden="true" />
            </button>
          </GroupedCard>
        </div>
      )}

      {page === 'accounts' && (
        <div className={accountsStyles.page}>
          <MobileLichessSettings
            key={p.lichessAccount.token}
            account={p.lichessAccount}
            onDisconnect={() => {
              p.lichessGame.leaveGame();
              p.lichessGame.stopEventStream();
            }}
          />
          <MobilePublicGameLookup
            recent={p.recent}
            connectedUsername={p.lichessAccount.profile?.username}
            autoSync={p.lichessAccount.autoSync}
            onImport={p.onImport}
          />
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

      {page === 'play-bots' && (
        <div className="play-bots-sticky-footer">
          {p.botGame.canContinue ? (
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
          )}
        </div>
      )}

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
