import { TrainingSummary, type TrainingProgress } from './TrainingProgress';
import type { StatsPerf } from '@/features/play-online/lichessStats';
import { onlineEntry } from '@/features/play-online/onlineEntry';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { CoachSettings } from '@/shared/coach/Coach';
import { lazy, Suspense, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Crown,
  Ellipsis,
  ExternalLink,
  FileText,
  Gauge,
  Grid2X2,
  History,
  Info,
  Moon,
  Play,
  Search,
  Settings,
  Share2,
  Star,
  Sun,
  Timer,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { encodeShare, type ImportedGame } from '@/shared/data';
import { writeStorageItem } from '@/shared/lib/safeStorage';
import type { LichessNowPlayingGame } from '@/features/play-online/lichess';
import type { LibraryPage } from '@/app/useMobileFlow';
import {
  MobileLichessHomeHeader,
  MobileLichessSettingsGroup,
  type LichessAccountControl,
} from '@/features/play-online/LichessAccountUI';
import type { OnlineSeekConfig } from '@/features/play-online/MobilePlayOnline';
import { Piece } from '@/shared/board/Piece';
import type { LichessGameControl } from '@/features/play-online/PlayOnlinePanel';
import { RecentList } from './RecentGames';
import { ReviewStrengthSelect } from '@/shared/lib/ReviewStrengthSelect';
import type { RecentGames } from './useRecentGames';
import {
  COMING_SOON_FEATURES,
  IMPORT_SOURCES,
  KnightIcon,
  MOBILE_TABS,
  PLAY_HUB_MODES,
  type ComingSoonFeatureId,
} from '@/app/navConfig';
import {
  SampleGamesItems,
  SavedGameAccuracy,
  filterSavedGames,
  resolveResumableGame,
} from './gameLibraryShared';
import { ComingSoonCard } from '@/app/ComingSoonCard';
import type { BotGameControl, PlayBotsStep } from '@/shared/board/playBoardShared';
import wordmark from '@/shared/assets/openchess-wordmark.webp';
import './mobile-games.css';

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
  import('@/features/bots/PlayBotsSetup').then((m) => ({ default: m.PlayBotsSetup })),
);
const PlayBotsOptionsSheet = lazy(() =>
  import('@/features/bots/PlayBotsSetup').then((m) => ({ default: m.PlayBotsOptionsSheet })),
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
  recent: RecentGames;
  page: LibraryPage;
  progress: TrainingProgress;
  onStats: (perf?: StatsPerf) => void;
  statsView?: React.ReactNode;
  comingSoon?: ComingSoonFeatureId;
  botGame: BotGameControl;
  onStartBotGame(): void;
  lichessAccount: LichessAccountControl;
  lichessGame: LichessGameControl;
  onlineSeekConfig: OnlineSeekConfig;
  onOnlineSeekConfigChange(next: OnlineSeekConfig): void;
  onEnterOnlineLive(): void;
  onResumeOnlineGame(game: LichessNowPlayingGame | null): void;
  options?: ImportedGame;
  onOptions(gameId: string): void;
  onDelete(gameId: string): Promise<void>;
  saved: ImportedGame[];
  onPage(page: LibraryPage): void;
  onComingSoon(feature: ComingSoonFeatureId): void;
  onExploreMode(): void;
  onExploreOpeningLine(pgn: string, ply: number): void;
  onBack(): void;
  onOpen(game: ImportedGame): void;
  onDemo(): void;
  onImport(source?: 'chess.com' | 'lichess' | 'paste'): void;
  onThemeChange(): void;
  theme: 'light' | 'dark';
  resume: { id: string; ply: number } | null;
  onResume(entry: ImportedGame | undefined, ply: number): void;
};

const project = 'https://github.com/omeshsidda-ui/OpenChess';
const source = import.meta.env.DEV
  ? project
  : import.meta.env.BASE_URL + 'source.html';
const licenses = import.meta.env.DEV
  ? project + '/blob/main/THIRD_PARTY_NOTICES.md'
  : import.meta.env.BASE_URL + 'THIRD_PARTY_LICENSES.txt';
const titles: Partial<Record<LibraryPage, string>> = {
  review: 'Review',
  play: 'Play',
  'play-bots': 'Play Bots',
  stats: 'Profile & Stats',
  history: 'Games',
  openings: 'Openings',
  settings: 'Settings',
  board: 'Board & Sounds',
  usernames: 'Usernames',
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
      className="spotlight"
      onClick={() => (resume ? onResume(resumeGame, resume.ply) : onDemo())}
    >
      <strong>{resume ? 'Continue Review' : 'Game Review'}</strong>
      <span>
        {resumeGame
          ? resumeGame.white + ' vs ' + resumeGame.black
          : 'Scholar’s Mate'}
      </span>
      <b>
        {resume ? 'Resume' : 'Try sample'}
        <ChevronRight size={17} />
      </b>
    </button>
  );
}

function OpenChessLinksGroup({ onAbout }: { onAbout: () => void }) {
  return (
    <>
      <h2>OpenChess</h2>
      <div className="ios-group">
        <button className="pref" onClick={onAbout}>
          <Info />
          About OpenChess
          <ChevronRight />
        </button>
        <a className="pref" href={source}>
          <ExternalLink />
          Source code
          <ChevronRight />
        </a>
        <a className="pref" href={licenses}>
          <FileText />
          Third-party licenses
          <ChevronRight />
        </a>
      </div>
    </>
  );
}

function BoardPreferences({ boardSounds }: Pick<Props, 'boardSounds'>) {
  const [prefs, setPrefs] = useState(() => ({
    ...document.documentElement.dataset,
  }));
  function set(key: string, value: string) {
    document.documentElement.dataset[key] = value;
    writeStorageItem('openchess-' + key, value);
    setPrefs({ ...prefs, [key]: value });
  }
  return (
    <>
      <div className="board-sample" aria-hidden="true">
        {[...'rnbqkbnrpppppppp'].map((type, i) => (
          <span key={i}>
            <Piece color="b" type={type} />
          </span>
        ))}
      </div>
      <label className="pref">
        Board color
        <select
          value={prefs.board ?? 'green'}
          onChange={(e) => set('board', e.target.value)}
        >
          <option value="green">Green</option>
          <option value="blue">Blue</option>
          <option value="wood">Wood</option>
        </select>
      </label>
      <label className="pref" data-board-sounds-toggle>
        Board sounds
        <input
          type="checkbox"
          role="switch"
          checked={boardSounds.enabled}
          onChange={boardSounds.toggle}
        />
      </label>
      {Object.entries({
        coordinates: 'Show coordinates',
        motion: 'Move animation',
        highlight: 'Highlight last move',
        hints: 'Show legal moves',
      }).map(([key, label]) => (
        <label className="pref" key={key}>
          {label}
          <input
            type="checkbox"
            role="switch"
            checked={prefs[key] !== 'off'}
            onChange={(e) => set(key, e.target.checked ? 'on' : 'off')}
          />
        </label>
      ))}
    </>
  );
}

function GameOptions({
  game,
  onClose,
  onOpen,
  onDelete,
}: {
  game: ImportedGame;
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
          <button aria-label="Close options" onClick={onClose}>
            <X />
          </button>
        </div>
        {confirm ? (
          <>
            <p>Delete the game and its saved review from this browser?</p>
            <button onClick={remove}>
              <Trash2 />
              Delete permanently
            </button>
            <button onClick={onClose}>Cancel</button>
          </>
        ) : (
          <>
            <button onClick={onOpen}>
              <Play />
              Open review
            </button>
            <button onClick={() => copy(true)}>
              <Share2 />
              Copy game link
            </button>
            <button onClick={() => copy(false)}>
              <Copy />
              Copy PGN
            </button>
            <button onClick={() => setConfirm(true)}>
              <Trash2 />
              Delete game
            </button>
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
  const [playStep, setPlayStep] = useState<PlayBotsStep>('pick');
  const options = p.options;
  const connected = p.recent.feeds.length > 0;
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
  const games = home
    ? saved.slice(0, 4)
    : search
      ? filterSavedGames(saved, query, filter)
      : saved;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page, p.comingSoon]);

  useEffect(() => {
    if (page !== 'play-bots' || p.botGame.status !== 'setup') {
      setPlayStep('pick');
    }
  }, [page, p.botGame.status]);

  const online = onlineEntry(p.lichessAccount.status, !!p.lichessAccount.profile);
  const pageTitle =
    page === 'coming-soon'
      ? COMING_SOON_FEATURES[p.comingSoon ?? 'pass-and-play'].title
      : page === 'play-online'
        ? online.heading
        : titles[page];

  const isTabCurrent = (target: LibraryPage) => {
    if (target === page) return true;
    if (
      target === 'games' &&
      (page === 'stats' || page === 'play' ||
        page === 'play-bots' ||
        page === 'play-online' ||
        (page === 'coming-soon' && p.comingSoon === 'pass-and-play'))
    )
      return true;
    if (
      target === 'review' &&
      page === 'coming-soon' &&
      p.comingSoon === 'endgames'
    )
      return true;
    if (
      target === 'more' &&
      (page === 'settings' ||
        page === 'board' ||
        page === 'usernames' ||
        page === 'about' ||
        page === 'openings')
    )
      return true;
    return false;
  };

  return (
    <main className="library">
      <header className="library-header">
        {isTopTab ? (
          <span />
        ) : (
          <button aria-label="Go back" onClick={p.onBack}>
            <ArrowLeft />
          </button>
        )}
        <h1>
          {page === 'games' || page === 'more' ? (
            <img src={wordmark} width={134} height={40} alt="OpenChess" />
          ) : (
            pageTitle
          )}
        </h1>
        {history ? (
          <button
            aria-label={search ? 'Close search' : 'Search games'}
            aria-expanded={search}
            onClick={() => setSearch(!search)}
          >
            {search ? <X /> : <Search />}
          </button>
        ) : home ? (
          <button aria-label="About OpenChess" onClick={() => onPage('about')}>
            <Info size={21} />
          </button>
        ) : (
          <span />
        )}
      </header>
      {home && (
        <>
          <MobileLichessHomeHeader
            account={p.lichessAccount}
            onStats={p.onStats}
            onResumeGame={p.onResumeOnlineGame}
          />
          {(!connected || resume) && (
            <MobileSpotlightCard
              resume={resume}
              resumeGame={resumeGame}
              onResume={p.onResume}
              onDemo={p.onDemo}
            />
          )}
          <TrainingSummary progress={p.progress} onStats={() => p.onStats()} />
          <RecentList {...p} />
          <h2>Import Game</h2>
          <div className="sources">
            {IMPORT_SOURCES.map(({ id, label, renderIcon }) => (
              <button key={id} onClick={() => onImport(id)}>
                {renderIcon()}
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      {history && !search && <RecentList {...p} all />}
      {history && search && (
        <div className="game-search">
          <input
            autoFocus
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
            <option value="paste">PGN / FEN</option>
            <option value="chess.com">Chess.com</option>
            <option value="lichess">Lichess</option>
          </select>
        </div>
      )}
      {home && (!connected || saved.length > 0) && (
        <h2>
          {saved.length ? 'Game History' : 'Sample Games'}
          {saved.length > 0 && (
            <>
              <small>{saved.length}</small>
              <button onClick={() => onPage('history')}>View All</button>
            </>
          )}
        </h2>
      )}
      {(home || history) &&
        games.map((g) => (
          <div className="game-line" key={g.id}>
            <button onClick={() => p.onOpen(g)}>
              <Timer />
              <span className="players matchup">
                <strong>{g.white}</strong>
                <strong>{g.black}</strong>
              </span>
              <SavedGameAccuracy accuracy={g.accuracy} />
              <span className="score" data-result={g.result}>
                {g.result === '*' ? '—' : g.result}
              </span>
              <span className="review-star">
                <Star size={20} fill="currentColor" />
              </span>
            </button>
            {history && (
              <button
                aria-label={'Options for ' + g.white + ' vs ' + g.black}
                onClick={() => p.onOptions(g.id)}
              >
                <Ellipsis />
              </button>
            )}
          </div>
        ))}
      {home && !connected && !saved.length && (
        <SampleGamesItems onOpen={p.onOpen} />
      )}
      {history && !games.length && (!connected || search) && (
        <div className="no-games">
          <BookOpen size={44} />
          <h2>{saved.length ? 'No matching games' : 'No games yet'}</h2>
          <p>
            {saved.length
              ? 'Try another player or source.'
              : 'Your imported games will appear here.'}
          </p>
          {saved.length > 0 && (
            <button
              className="reset-search"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}
      {page === 'stats' && p.statsView}
      {page === 'play' && (
        <div className="mobile-play-hub">
          <div className="mobile-mode-list">
            {PLAY_HUB_MODES.map((mode) => {
              const Icon = mode.Icon;
              const isLive =
                mode.id === 'play-bots' || mode.id === 'play-online';
              return (
                <button
                  key={mode.id}
                  type="button"
                  className={`mobile-mode-card${isLive ? ' is-live' : ''}${mode.id === 'play-online' ? ' is-primary' : ''}`}
                  onPointerDown={() => {
                    if (mode.id === 'play-bots') void import('@/features/bots/PlayBotsSetup');
                    else if (mode.id === 'play-online')
                      void import('@/features/play-online/MobilePlayOnline');
                  }}
                  onFocus={() => {
                    if (mode.id === 'play-bots') void import('@/features/bots/PlayBotsSetup');
                    else if (mode.id === 'play-online')
                      void import('@/features/play-online/MobilePlayOnline');
                  }}
                  onClick={() => {
                    if (mode.id === 'play-bots') onPage('play-bots');
                    else if (mode.id === 'play-online') onPage('play-online');
                    else p.onComingSoon(mode.id);
                  }}
                >
                  <span
                    className={`desktop-play-mode-icon mode-${mode.id}`}
                    aria-hidden="true"
                  >
                    <Icon size={22} />
                  </span>
                  <span className="mobile-mode-copy">
                    <span className="desktop-play-mode-row">
                      <strong>{mode.title}</strong>
                      {!isLive && mode.badge && (
                        <span className="oc-soon-pill">
                          <Clock size={11} aria-hidden="true" />
                          {mode.badge}
                        </span>
                      )}
                    </span>
                    <small>{mode.subtitle}</small>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <div className="ios-group">
            <button className="pref" onClick={() => onPage('history')}>
              <History />
              Game History
              <ChevronRight />
            </button>
          </div>
        </div>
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
          featureId={p.comingSoon ?? 'pass-and-play'}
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
          <h2>Learn &amp; Analyze</h2>
          <div className="ios-group">
            <button className="pref" onClick={p.onExploreMode}>
              <Compass />
              Analysis / Explore
              <ChevronRight />
            </button>
            <button
              className="pref"
              onPointerDown={() => void import('@/features/openings/OpeningsExplorer')}
              onFocus={() => void import('@/features/openings/OpeningsExplorer')}
              onClick={() => onPage('openings')}
            >
              <BookOpen />
              Openings
              <ChevronRight />
            </button>
            <button
              className="pref"
              onClick={() => p.onComingSoon('endgames')}
            >
              <Crown />
              <span>Endgames</span>
              <span className="oc-soon-pill">Soon</span>
              <ChevronRight className="ios-chevron" />
            </button>
          </div>
          <h2>Import Game</h2>
          <div className="sources">
            {IMPORT_SOURCES.map(({ id, label, renderIcon }) => (
              <button key={id} onClick={() => onImport(id)}>
                {renderIcon()}
                {label}
              </button>
            ))}
          </div>
          <h2>Sample Games</h2>
          <SampleGamesItems onOpen={p.onOpen} />
        </>
      )}
      {page === 'openings' && (
        <Suspense fallback={null}>
          <MobileOpeningsView onExploreLine={p.onExploreOpeningLine} />
        </Suspense>
      )}
      {page === 'more' && (
        <div className="mobile-more-menu">
          <h2>Account &amp; Appearance</h2>
          <div className="ios-group">
            <button className="pref" onClick={() => onPage('usernames')}>
              <UserRound />
              <span>Usernames / Profile</span>
              <small className="ios-row-value">
                {p.recent.feeds.length
                  ? `${p.recent.feeds.length} linked`
                  : 'Optional'}
              </small>
              <ChevronRight className="ios-chevron" />
            </button>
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
            <button className="pref" onClick={() => onPage('board')}>
              <Grid2X2 />
              Board &amp; Sounds
              <ChevronRight />
            </button>
          </div>
          <h2>Learn &amp; Tools</h2>
          <div className="ios-group">
            <button className="pref" onClick={p.onExploreMode}>
              <Compass />
              Analysis / Explore
              <ChevronRight />
            </button>
            <button
              className="pref"
              onPointerDown={() => void import('@/features/openings/OpeningsExplorer')}
              onFocus={() => void import('@/features/openings/OpeningsExplorer')}
              onClick={() => onPage('openings')}
            >
              <BookOpen />
              Openings
              <ChevronRight />
            </button>
            <button className="pref" onClick={() => onPage('settings')}>
              <Settings />
              Settings
              <ChevronRight />
            </button>
          </div>
          <OpenChessLinksGroup onAbout={() => onPage('about')} />
        </div>
      )}
      {page === 'usernames' && <RecentList {...p} manageOnly />}
      {page === 'settings' && (
        <div className="mobile-settings-page">
          <MobileLichessSettingsGroup
            account={p.lichessAccount}
            onDisconnect={() => {
              p.lichessGame.leaveGame();
              p.lichessGame.stopEventStream();
            }}
          />
          <div className="mobile-settings-recent-wrap">
            <RecentList {...p} manageOnly />
          </div>
          <h2>Appearance</h2>
          <div className="ios-group">
            <label className="pref">
              {p.theme === 'dark' ? <Moon /> : <Sun />}Dark mode
              <input
                type="checkbox"
                role="switch"
                checked={p.theme === 'dark'}
                onChange={p.onThemeChange}
              />
            </label>
            <button className="pref" onClick={() => onPage('board')}>
              <Grid2X2 />
              Board
              <ChevronRight />
            </button>
          </div>
          <h2>Analysis</h2>
          <div className="ios-group">
            <ReviewStrengthSelect
              className="pref"
              icon={<Gauge aria-hidden="true" />}
            />
            <CoachSettings />
          </div>
          <OpenChessLinksGroup onAbout={() => onPage('about')} />
        </div>
      )}
      {page === 'board' && <BoardPreferences boardSounds={boardSounds} />}
      {page === 'about' && (
        <>
          <div className="about">
            <KnightIcon />
            <h2>OpenChess</h2>
            <p>
              Free, open-source chess review. Games and analysis stay in this
              browser. Username imports contact the selected provider. Lichess
              games may also use cloud evaluations. OpenChess is independent and
              unaffiliated with Chess.com or Lichess.
            </p>
          </div>
          <a className="pref" href={source}>
            Source code
            <ExternalLink />
          </a>
          <a
            className="pref"
            href={
              import.meta.env.DEV
                ? 'https://www.gnu.org/licenses/gpl-3.0.html'
                : import.meta.env.BASE_URL + 'LICENSE'
            }
          >
            GPLv3 license
            <ExternalLink />
          </a>
        </>
      )}
      <footer className="library-footer">
        {home && (
          <button
            className="review-game mobile-home-play"
            onPointerDown={() => {
              void import('@/features/bots/PlayBotsSetup');
              void import('@/features/play-online/MobilePlayOnline');
            }}
            onFocus={() => {
              void import('@/features/bots/PlayBotsSetup');
              void import('@/features/play-online/MobilePlayOnline');
            }}
            onClick={() => onPage('play')}
          >
            Play
          </button>
        )}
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
        {(history || page === 'review') && (
          <button className="review-game" onClick={() => onImport()}>
            Review a Game
          </button>
        )}
        <nav aria-label="Main">
          {MOBILE_TABS.map(([target, label, Icon]) => (
            <button
              key={target}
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
      {options && (
        <GameOptions
          game={options}
          onClose={p.onBack}
          onDelete={p.onDelete}
          onOpen={() => p.onOpen(options)}
        />
      )}
    </main>
  );
}
