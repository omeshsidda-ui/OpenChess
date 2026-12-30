import { LocalMatchResume, type LocalResumeAction } from './LocalMatchResume';
import { TrainingSummary, type TrainingProgress } from './TrainingProgress';
import type { StatsPerf } from '@/features/play-online/lichessStats';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  Upload,
} from 'lucide-react';
import type { ImportedGame } from '@/shared/data';
import {
  LICHESS_SEEK_POOLS,
  type LichessNowPlayingGame,
  type LichessSeekPoolPreset,
} from '@/features/play-online/lichess';
import type { RecentGames } from './useRecentGames';
import {
  LichessResumeBanner,
  LichessWdlRecord,
  type LichessAccountControl,
} from '@/features/play-online/LichessAccountUI';
import { resolveResumableGame } from './gameLibraryShared';
import { Piece } from '@/shared/board/Piece';
import {
  DailyPuzzleCalendarIcon,
  NeutralPawnAvatar,
  OpeningsBoardIcon,
  PassAndPlayPhoneIcon,
  PlayBotsCharacterIcon,
  RatingCategoryIcon,
  StreakFlameIcon,
  WoodTierPuzzleBadge,
  type RatingIconKind,
} from '@/shared/icons';
import { formatRatingTileDisplay } from './MobileHomeRatings';
import { formatFriendStatus, useLocalFriends } from './useLocalFriends';
import { filterUnifiedGames, mergeUnifiedGames } from './unifiedGames';
import { FeedFilterBar, UnifiedGameList } from './UnifiedGameList';
import styles from './DesktopHome.module.css';
import '@/shared/styles/library-shared.css';

type DesktopRatingTile = {
  key: 'rapid' | 'bullet' | 'blitz' | 'correspondence' | 'classical' | 'puzzle';
  label: string;
  statsPerf: StatsPerf;
  icon: RatingIconKind;
};

const DESKTOP_RATING_TILES: readonly DesktopRatingTile[] = [
  { key: 'rapid', label: 'Rapid', statsPerf: 'rapid', icon: 'rapid' },
  { key: 'bullet', label: 'Bullet', statsPerf: 'bullet', icon: 'bullet' },
  { key: 'blitz', label: 'Blitz', statsPerf: 'blitz', icon: 'blitz' },
  {
    key: 'correspondence',
    label: 'Daily',
    statsPerf: 'correspondence',
    icon: 'correspondence',
  },
  {
    key: 'classical',
    label: 'Classical',
    statsPerf: 'classical',
    icon: 'classical',
  },
  { key: 'puzzle', label: 'Puzzles', statsPerf: 'puzzle', icon: 'puzzle' },
];

const QUICK_SEEK_PRESETS: readonly {
  label: string;
  pool: LichessSeekPoolPreset;
}[] = [
  { label: '10 min', pool: LICHESS_SEEK_POOLS[0] },
  { label: '10+5', pool: LICHESS_SEEK_POOLS[1] },
  { label: '15+10', pool: LICHESS_SEEK_POOLS[2] },
];

const MINI_REVIEW_BOARD: readonly (readonly [string, 'w' | 'b'] | null)[] = [
  ['r', 'b'],
  null,
  ['b', 'b'],
  ['k', 'b'],
  ['p', 'b'],
  ['p', 'b'],
  ['q', 'w'],
  null,
  null,
  null,
  ['b', 'w'],
  null,
  ['p', 'w'],
  ['p', 'w'],
  null,
  ['k', 'w'],
];

const MINI_OPENINGS_BOARD: readonly (readonly [string, 'w' | 'b'] | null)[] = [
  null,
  null,
  ['n', 'b'],
  null,
  null,
  ['p', 'b'],
  null,
  null,
  null,
  ['b', 'w'],
  ['p', 'w'],
  null,
  null,
  ['n', 'w'],
  null,
  null,
];

const MINI_PUZZLE_BOARD: readonly (readonly [string, 'w' | 'b'] | null)[] = [
  null,
  null,
  ['k', 'b'],
  null,
  ['p', 'b'],
  ['p', 'b'],
  null,
  null,
  null,
  null,
  ['r', 'w'],
  null,
  null,
  null,
  ['k', 'w'],
  null,
];

export function DesktopHome({
  localResume,
  recent,
  saved,
  resume,
  lichessAccount,
  onResumeOnlineGame,
  progress,
  onStats,
  onPlayOnline,
  onQuickSeek,
  onChallengeFriend,
  onPlayBots,
  onPassAndPlay,
  onOpenings,
  onPuzzles,
  onHistory,
  onResume,
  onImport,
  onOpenSettings,
  onOpen,
  onDemo,
}: {
  localResume: LocalResumeAction[];
  recent: RecentGames;
  saved: ImportedGame[];
  resume: { id: string; ply: number } | null;
  lichessAccount?: LichessAccountControl;
  onResumeOnlineGame?: (game: LichessNowPlayingGame | null) => void;
  progress: TrainingProgress;
  onStats: (perf?: StatsPerf) => void;
  onPlayOnline: () => void;
  onQuickSeek?: (pool: LichessSeekPoolPreset) => void;
  onChallengeFriend?: (username?: string) => void;
  onPlayBots: () => void;
  onPassAndPlay?: () => void;
  onOpenings: () => void;
  onPuzzles: () => void;
  onHistory: () => void;
  onResume: (entry: ImportedGame | undefined, ply: number) => void;
  onImport: () => void;
  onOpenSettings?: () => void;
  onOpen: (entry: ImportedGame) => void;
  onDemo: () => void;
}) {
  const [feedFilter, setFeedFilter] = useState('all');
  const [selectedPoolId, setSelectedPoolId] = useState<
    LichessSeekPoolPreset['id']
  >(QUICK_SEEK_PRESETS[0].pool.id);
  const [addFriendOpen, setAddFriendOpen] = useState(false);
  const [friendInput, setFriendInput] = useState('');
  const [friendError, setFriendError] = useState('');

  const { resumable, canResume } = resolveResumableGame(saved, resume);
  const signedIn =
    lichessAccount?.status === 'signed_in' && Boolean(lichessAccount.profile);
  const lichessUsername = signedIn
    ? lichessAccount?.profile?.username
    : undefined;

  const { friends, addFriend } = useLocalFriends(
    lichessAccount?.following ?? [],
    signedIn,
    lichessUsername,
  );

  const selectedPool =
    QUICK_SEEK_PRESETS.find((p) => p.pool.id === selectedPoolId)?.pool ??
    QUICK_SEEK_PRESETS[0].pool;

  const unifiedGames = useMemo(
    () =>
      mergeUnifiedGames({
        saved,
        recent,
        lichessUsername,
      }),
    [saved, recent, lichessUsername],
  );

  const recentPreview = useMemo(
    () =>
      filterUnifiedGames(
        unifiedGames,
        '',
        recent.feeds.length >= 2 ? feedFilter : 'all',
      ).slice(0, 5),
    [unifiedGames, recent.feeds.length, feedFilter],
  );

  function handleAddFriendSubmit(event: React.FormEvent) {
    event.preventDefault();
    const res = addFriend(friendInput);
    if (!res.ok) {
      setFriendError(res.error ?? 'Invalid username.');
      return;
    }
    setFriendInput('');
    setFriendError('');
    setAddFriendOpen(false);
  }

  return (
    <div
      className={`desktop-home ${styles.home}${signedIn ? ' lichess-home-strip' : ''}`}
    >
      <header className={styles.topBar}>
        {signedIn && lichessAccount?.profile ? (
          <div className={styles.profileIdentity}>
            <h1 className={styles.srOnly}>Home</h1>
            <span className={styles.profileAvatar} aria-hidden="true">
              <NeutralPawnAvatar size={32} radius={3} />
            </span>
            {lichessAccount.profile.title && (
              <span className={styles.profileTitle}>
                {lichessAccount.profile.title}
              </span>
            )}
            <button
              type="button"
              className={styles.profileName}
              onClick={() => onStats()}
            >
              @{lichessAccount.profile.username}
            </button>
            {lichessAccount.stats && (
              <LichessWdlRecord stats={lichessAccount.stats} showTotal />
            )}
          </div>
        ) : (
          <h1 className={styles.topHeading}>Home</h1>
        )}

        <div className={styles.topMeta}>
          {progress.streak > 0 && (
            <button
              type="button"
              className={styles.streakBadge}
              onClick={() => onStats()}
            >
              <StreakFlameIcon size={16} aria-hidden="true" />
              <span>{progress.streak}d streak</span>
            </button>
          )}
        </div>
      </header>

      {signedIn && lichessAccount && (
        <LichessResumeBanner
          stats={lichessAccount.stats}
          activeGame={lichessAccount.activeGame}
          variant="desktop"
          onResumeGame={(game) => onResumeOnlineGame?.(game)}
        />
      )}

      <LocalMatchResume actions={localResume} />

      <div className={`desktop-home-hero ${styles.hero}`}>
        <div className={styles.quickCol} aria-label="Quick start">
          <strong className={styles.quickTitle}>
            {signedIn ? 'Play Online' : 'Play Chess'}
          </strong>

          {signedIn && (
            <div
              className={styles.poolChips}
              role="group"
              aria-label="Quick time control"
            >
              {QUICK_SEEK_PRESETS.map(({ label, pool }) => {
                const active = pool.id === selectedPool.id;
                return (
                  <button
                    key={pool.id}
                    type="button"
                    aria-pressed={active}
                    className={`${styles.poolChip}${active ? ` ${styles.poolChipActive}` : ''}`}
                    onClick={() => setSelectedPoolId(pool.id)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            className={`desktop-primary desktop-home-play-cta ${styles.primaryCta}`}
            onClick={() =>
              signedIn && onQuickSeek
                ? onQuickSeek(selectedPool)
                : onPlayOnline()
            }
          >
            {signedIn ? 'Start Game' : 'Play Online'}
          </button>

          <button
            type="button"
            className={styles.actionBtn}
            onClick={onPlayBots}
          >
            <span className={styles.actionIcon} aria-hidden="true">
              <PlayBotsCharacterIcon size={24} />
            </span>
            <span>Play Bots</span>
          </button>

          {onPassAndPlay && (
            <button
              type="button"
              className={styles.actionBtn}
              onClick={onPassAndPlay}
            >
              <span className={styles.actionIcon} aria-hidden="true">
                <PassAndPlayPhoneIcon size={22} />
              </span>
              <span>Pass &amp; Play</span>
            </button>
          )}

          <button type="button" className={styles.actionBtn} onClick={onImport}>
            <span className={styles.actionIcon} aria-hidden="true">
              <span className={styles.importIconBadge}>
                <Upload size={14} strokeWidth={2.4} />
              </span>
            </span>
            <span>Import Game</span>
          </button>
        </div>

        <div className={styles.cardsGrid} aria-label="Featured modes">
          <button
            type="button"
            className={styles.featureCard}
            onClick={onPuzzles}
          >
            <div className={styles.miniBoard} aria-hidden="true">
              {MINI_PUZZLE_BOARD.map((cell, i) => {
                const dark = (Math.floor(i / 4) + (i % 4)) % 2 === 1;
                return (
                  <span
                    key={i}
                    className={`${styles.miniSq}${dark ? ` ${styles.miniSqDark}` : ''}`}
                  >
                    {cell && <Piece type={cell[0]} color={cell[1]} />}
                  </span>
                );
              })}
            </div>
            <div className={styles.cardMeta}>
              <span className={styles.cardIcon} aria-hidden="true">
                <WoodTierPuzzleBadge size={30} level={progress.level} />
              </span>
              <span className={styles.cardText}>
                <strong>Puzzles</strong>
                <span>Lichess CC0 tactics</span>
              </span>
            </div>
            <span className={styles.cardCta}>
              Solve Puzzles
              <ChevronRight size={15} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            className={styles.featureCard}
            onClick={() =>
              canResume && resume ? onResume(resumable, resume.ply) : onDemo()
            }
          >
            <div className={styles.miniBoard} aria-hidden="true">
              {MINI_REVIEW_BOARD.map((cell, i) => {
                const dark = (Math.floor(i / 4) + (i % 4)) % 2 === 1;
                return (
                  <span
                    key={i}
                    className={`${styles.miniSq}${dark ? ` ${styles.miniSqDark}` : ''}`}
                  >
                    {cell && <Piece type={cell[0]} color={cell[1]} />}
                  </span>
                );
              })}
            </div>
            <div className={styles.cardMeta}>
              <span className={styles.cardIcon} aria-hidden="true">
                <DailyPuzzleCalendarIcon size={28} />
              </span>
              <span className={styles.cardText}>
                <strong>{canResume ? 'Continue Review' : 'Game Review'}</strong>
                <span>
                  {canResume && resumable
                    ? `${resumable.white} vs ${resumable.black}`
                    : 'Scholar’s Mate'}
                </span>
              </span>
            </div>
            <span className={styles.cardCta}>
              {canResume ? 'Resume Review' : 'Review Sample'}
              <ChevronRight size={15} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            className={styles.featureCard}
            onClick={onOpenings}
          >
            <div className={styles.miniBoard} aria-hidden="true">
              {MINI_OPENINGS_BOARD.map((cell, i) => {
                const dark = (Math.floor(i / 4) + (i % 4)) % 2 === 1;
                return (
                  <span
                    key={i}
                    className={`${styles.miniSq}${dark ? ` ${styles.miniSqDark}` : ''}`}
                  >
                    {cell && <Piece type={cell[0]} color={cell[1]} />}
                  </span>
                );
              })}
            </div>
            <div className={styles.cardMeta}>
              <span className={styles.cardIcon} aria-hidden="true">
                <OpeningsBoardIcon size={28} />
              </span>
              <span className={styles.cardText}>
                <strong>Openings</strong>
                <span>CC0 ECO opening book</span>
              </span>
            </div>
            <span className={styles.cardCta}>
              Browse Openings
              <ChevronRight size={15} aria-hidden="true" />
            </span>
          </button>
        </div>
      </div>

      <div className={styles.overview}>
        <section
          className={styles.recentPanel}
          aria-labelledby="desktop-recent-title"
        >
          <div className={styles.panelHeader}>
            <div className={styles.panelTitleGroup}>
              <h2 id="desktop-recent-title" className={styles.panelTitle}>
                Recent Games
              </h2>
              {unifiedGames.length > 0 && (
                <span className={styles.panelCount}>{unifiedGames.length}</span>
              )}
            </div>
            <div className={styles.panelActions}>
              {recent.feeds.length > 0 && (
                <button
                  type="button"
                  className={styles.panelActionBtn}
                  aria-label="Refresh games"
                  onClick={() => recent.refresh()}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                </button>
              )}
              {recent.feeds.length > 0 && onOpenSettings && (
                <button
                  type="button"
                  className={styles.panelActionBtn}
                  onClick={onOpenSettings}
                >
                  Accounts
                </button>
              )}
              {unifiedGames.length > 0 && (
                <button
                  type="button"
                  className={styles.panelActionBtn}
                  onClick={onHistory}
                >
                  View All
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {recent.feeds.length > 0 && (
            <div className={styles.recentFilterWrap}>
              <FeedFilterBar
                recent={recent}
                activeFilter={feedFilter}
                onFilterChange={setFeedFilter}
              />
            </div>
          )}

          {recentPreview.length > 0 ? (
            <UnifiedGameList
              items={recentPreview}
              variant="desktop"
              onOpen={onOpen}
            />
          ) : (
            <div className={styles.recentEmpty}>
              <p>Your played, synced, and imported games will appear here.</p>
              <button
                type="button"
                className={styles.panelActionBtn}
                onClick={onImport}
              >
                Import PGN
              </button>
            </div>
          )}
        </section>

        <aside className={styles.rightRail} aria-label="Player overview">
          <section
            className={styles.railCard}
            aria-label="Lichess player stats"
          >
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Ratings</h2>
              <button
                type="button"
                className={styles.panelActionBtn}
                onClick={() => onStats()}
              >
                View All
              </button>
            </div>
            <div className={styles.ratingsGrid}>
              {DESKTOP_RATING_TILES.map(({ key, label, statsPerf, icon }) => {
                const perf = signedIn
                  ? lichessAccount?.ratings?.[key]
                  : undefined;
                const display = formatRatingTileDisplay(perf, label);
                const prog =
                  display.played && perf?.prog
                    ? {
                        text:
                          perf.prog > 0 ? `+${perf.prog}` : String(perf.prog),
                        tone: perf.prog > 0 ? 'pos' : 'neg',
                      }
                    : null;
                return (
                  <button
                    key={key}
                    type="button"
                    className={styles.ratingTile}
                    data-perf={key}
                    onClick={() => onStats(statsPerf)}
                  >
                    <span className={styles.ratingIcon} aria-hidden="true">
                      <RatingCategoryIcon kind={icon} size={22} />
                    </span>
                    <span className={styles.ratingCopy}>
                      <span className={styles.ratingValueRow}>
                        <strong>
                          {display.played ? display.primary : '—'}
                        </strong>
                        {prog && (
                          <em
                            className={
                              prog.tone === 'pos'
                                ? styles.progPos
                                : styles.progNeg
                            }
                          >
                            {prog.text}
                          </em>
                        )}
                      </span>
                      <span className={styles.ratingLabel}>{label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className={styles.railCard} aria-label="Friends">
            <div className={styles.panelHeader}>
              <div className={styles.panelTitleGroup}>
                <h2 className={styles.panelTitle}>Friends</h2>
                {signedIn && friends.length > 0 && (
                  <span className={styles.panelCount}>{friends.length}</span>
                )}
              </div>
              {signedIn && (
                <button
                  type="button"
                  className={styles.panelActionBtn}
                  onClick={() => {
                    setAddFriendOpen((v) => !v);
                    setFriendError('');
                  }}
                >
                  <Plus size={14} aria-hidden="true" />
                  Add
                </button>
              )}
            </div>

            {signedIn ? (
              <>
                {addFriendOpen && (
                  <>
                    <form
                      className={styles.friendAddForm}
                      onSubmit={handleAddFriendSubmit}
                    >
                      <input
                        type="text"
                        className={styles.friendAddInput}
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="Lichess username"
                        aria-label="Add friend Lichess username"
                        value={friendInput}
                        onChange={(e) => {
                          setFriendInput(e.target.value);
                          if (friendError) setFriendError('');
                        }}
                      />
                      <button type="submit" className={styles.friendAddSubmit}>
                        Add
                      </button>
                    </form>
                    {friendError && (
                      <p className={styles.friendError} role="alert">
                        {friendError}
                      </p>
                    )}
                  </>
                )}

                {friends.length > 0 ? (
                  <div className={styles.friendsBody}>
                    {friends.slice(0, 4).map((friend) => (
                      <div className={styles.friendRow} key={friend.id}>
                        <span className={styles.friendAvatarWrap}>
                          <NeutralPawnAvatar size={30} radius={5} />
                          {friend.online && (
                            <span
                              className={styles.onlineDot}
                              aria-label="Online"
                            />
                          )}
                        </span>
                        <span className={styles.friendCopy}>
                          <strong>
                            {friend.title ? `${friend.title} ` : ''}
                            {friend.username}
                          </strong>
                          <small>{formatFriendStatus(friend)}</small>
                        </span>
                        <button
                          type="button"
                          className={styles.friendChallengeBtn}
                          aria-label={`Challenge ${friend.username}`}
                          onClick={() =>
                            onChallengeFriend
                              ? onChallengeFriend(friend.username)
                              : onPlayOnline()
                          }
                        >
                          Challenge
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={styles.friendsEmpty}>
                    <p>
                      Add a Lichess username to challenge friends directly from
                      Home.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className={styles.friendsEmpty}>
                <p>
                  Connect your free Lichess account to see friends and send
                  1-click challenges.
                </p>
                <button
                  type="button"
                  className={styles.connectBtn}
                  onClick={onPlayOnline}
                >
                  Connect Lichess
                </button>
              </div>
            )}
          </section>

          <TrainingSummary progress={progress} onStats={() => onStats()} />
        </aside>
      </div>
    </div>
  );
}

export function DesktopHistory({
  focusedGameId,
  recent,
  saved,
  lichessUsername,
  onBack,
  onImport,
  onPlayBots,
  onDemo,
  onOpenSettings,
  onOpen,
  onDelete,
}: {
  focusedGameId?: string;
  recent: RecentGames;
  saved: ImportedGame[];
  lichessUsername?: string;
  onBack: () => void;
  onImport: () => void;
  onPlayBots?: () => void;
  onDemo?: () => void;
  onOpenSettings?: () => void;
  onOpen: (entry: ImportedGame) => void;
  onDelete?: (id: string) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const trimmed = query.trim().toLowerCase();

  const unifiedGames = useMemo(
    () =>
      mergeUnifiedGames({
        saved,
        recent,
        lichessUsername,
      }),
    [saved, recent, lichessUsername],
  );

  const filtered = useMemo(
    () => filterUnifiedGames(unifiedGames, query, filter),
    [unifiedGames, query, filter],
  );

  return (
    <div className="desktop-home">
      <div className={`desktop-home-top ${styles.historyHeader}`}>
        <div className="desktop-history-heading">
          <button
            type="button"
            className={`desktop-secondary ${styles.historyBackBtn}`}
            aria-label="Back"
            onClick={onBack}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back
          </button>
          <h1>Game History</h1>
          {unifiedGames.length > 0 && <small>{unifiedGames.length}</small>}
        </div>
        <div className={`desktop-history-actions ${styles.historyActions}`}>
          {recent.feeds.length > 0 && (
            <button
              type="button"
              className="desktop-secondary"
              aria-label="Refresh games"
              onClick={() => recent.refresh()}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Refresh
            </button>
          )}
          {recent.feeds.length > 0 && onOpenSettings && (
            <button
              type="button"
              className="desktop-secondary"
              onClick={onOpenSettings}
            >
              Accounts
            </button>
          )}
          <button
            type="button"
            className={`desktop-primary ${styles.historyImportBtn}`}
            onClick={onImport}
          >
            <Upload size={16} aria-hidden="true" />
            Import Game
          </button>
        </div>
      </div>

      <div className={`desktop-history-search ${styles.historySearch}`}>
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          aria-label="Search players"
          placeholder="Search players"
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

      <FeedFilterBar
        recent={recent}
        activeFilter={filter}
        onFilterChange={setFilter}
      />

      {filtered.length ? (
        <UnifiedGameList
          items={filtered}
          variant="desktop"
          focusedGameId={focusedGameId}
          showOptions
          onOpen={onOpen}
          onDelete={onDelete}
        />
      ) : unifiedGames.length === 0 ? (
        <div className={`desktop-empty-note ${styles.historyEmpty}`}>
          <span className={styles.historyEmptyIcon} aria-hidden="true">
            <OpeningsBoardIcon size={48} />
          </span>
          <h2>No games yet</h2>
          <p>
            Play a bot, connect Lichess, or import a PGN to start reviewing your
            games.
          </p>
          <div className={styles.historyEmptyActions}>
            {onPlayBots && (
              <button
                type="button"
                className="desktop-primary"
                onClick={onPlayBots}
              >
                Play Bots
              </button>
            )}
            <button
              type="button"
              className={onPlayBots ? 'desktop-secondary' : 'desktop-primary'}
              onClick={onImport}
            >
              <Upload size={15} aria-hidden="true" />
              Import Game
            </button>
            {onDemo && (
              <button
                type="button"
                className="desktop-secondary"
                onClick={onDemo}
              >
                Review Sample
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className={`desktop-empty-note ${styles.historyNoMatch}`}>
          <p>No matching games found.</p>
          {(trimmed || filter !== 'all') && (
            <button
              type="button"
              className="desktop-secondary"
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
    </div>
  );
}
