import { LocalMatchResume, type LocalResumeAction } from './LocalMatchResume';
import { TrainingSummary, type TrainingProgress } from './TrainingProgress';
import type { StatsPerf } from '@/features/play-online/lichessStats';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Upload,
} from 'lucide-react';
import type { ImportedGame } from '@/shared/data';
import type { LichessNowPlayingGame } from '@/features/play-online/lichess';
import type { RecentGames } from './useRecentGames';
import {
  LichessHomeHeader,
  type LichessAccountControl,
} from '@/features/play-online/LichessAccountUI';
import { resolveResumableGame } from './gameLibraryShared';
import { Piece } from '@/shared/board/Piece';
import {
  BotMonitorIcon,
  ChallengeHandPawnIcon,
  PassAndPlayPhoneIcon,
} from '@/shared/icons';
import {
  GroupedCard,
  SectionHeading,
} from '@/shared/components/LibraryPrimitives';
import { filterUnifiedGames, mergeUnifiedGames } from './unifiedGames';
import { FeedFilterBar, UnifiedGameList } from './UnifiedGameList';
import '@/shared/styles/library-shared.css';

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
  const { resumable, canResume } = resolveResumableGame(saved, resume);
  const lichessUsername =
    lichessAccount?.status === 'signed_in'
      ? lichessAccount.profile?.username
      : undefined;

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

  return (
    <div className="desktop-home">
      <div className="desktop-home-top">
        <h1>Home</h1>
      </div>

      {lichessAccount && (
        <LichessHomeHeader
          account={lichessAccount}
          onStats={onStats}
          onResumeGame={(game) => onResumeOnlineGame?.(game)}
        />
      )}

      <LocalMatchResume actions={localResume} />

      <div className="desktop-home-hero">
        <div className="desktop-home-actions-col" aria-label="Quick start">
          <strong>Play Chess</strong>
          <button
            type="button"
            className="desktop-primary desktop-home-play-cta"
            onClick={onPlayOnline}
          >
            <ChallengeHandPawnIcon size={24} />
            Play Online
          </button>
          <button
            type="button"
            className="desktop-home-action"
            onClick={onPlayBots}
          >
            <BotMonitorIcon size={24} />
            Play Bots
          </button>
          {onPassAndPlay && (
            <button
              type="button"
              className="desktop-home-action"
              onClick={onPassAndPlay}
            >
              <PassAndPlayPhoneIcon size={24} />
              Pass &amp; Play
            </button>
          )}
          <button
            type="button"
            className="desktop-home-action"
            onClick={onImport}
          >
            <Upload size={19} aria-hidden="true" />
            Import Game
          </button>
        </div>

        <div className="desktop-home-cards" aria-label="Featured modes">
          <button
            type="button"
            className="desktop-preview-card"
            onClick={onPuzzles}
          >
            <div className="desktop-preview-card-board" aria-hidden="true">
              {MINI_PUZZLE_BOARD.map((cell, i) => {
                const dark = (Math.floor(i / 4) + (i % 4)) % 2 === 1;
                return (
                  <span
                    key={i}
                    className={`desktop-preview-sq${dark ? ' dark' : ''}`}
                  >
                    {cell && <Piece type={cell[0]} color={cell[1]} />}
                  </span>
                );
              })}
            </div>
            <div className="desktop-preview-card-meta">
              <strong>Puzzles</strong>
              <span>Lichess CC0 tactics</span>
            </div>
            <span className="desktop-preview-card-cta">
              Solve Puzzles
              <ChevronRight size={15} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            className="desktop-preview-card"
            onClick={() =>
              canResume && resume ? onResume(resumable, resume.ply) : onDemo()
            }
          >
            <div className="desktop-preview-card-board" aria-hidden="true">
              {MINI_REVIEW_BOARD.map((cell, i) => {
                const dark = (Math.floor(i / 4) + (i % 4)) % 2 === 1;
                return (
                  <span
                    key={i}
                    className={`desktop-preview-sq${dark ? ' dark' : ''}`}
                  >
                    {cell && <Piece type={cell[0]} color={cell[1]} />}
                  </span>
                );
              })}
            </div>
            <div className="desktop-preview-card-meta">
              <strong>{canResume ? 'Continue Review' : 'Game Review'}</strong>
              <span>
                {canResume && resumable
                  ? `${resumable.white} vs ${resumable.black}`
                  : 'Scholar’s Mate'}
              </span>
            </div>
            <span className="desktop-preview-card-cta">
              {canResume ? 'Resume Review' : 'Review Sample'}
              <ChevronRight size={15} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            className="desktop-preview-card"
            onClick={onOpenings}
          >
            <div className="desktop-preview-card-board" aria-hidden="true">
              {MINI_OPENINGS_BOARD.map((cell, i) => {
                const dark = (Math.floor(i / 4) + (i % 4)) % 2 === 1;
                return (
                  <span
                    key={i}
                    className={`desktop-preview-sq${dark ? ' dark' : ''}`}
                  >
                    {cell && <Piece type={cell[0]} color={cell[1]} />}
                  </span>
                );
              })}
            </div>
            <div className="desktop-preview-card-meta">
              <strong>Openings</strong>
              <span>CC0 ECO opening book</span>
            </div>
            <span className="desktop-preview-card-cta">
              Browse Openings
              <ChevronRight size={15} aria-hidden="true" />
            </span>
          </button>
        </div>
      </div>

      <div className="desktop-home-overview">
        <div className="desktop-library-list">
          <section
            className="desktop-section"
            aria-labelledby="desktop-recent-title"
          >
            <SectionHeading
              id="desktop-recent-title"
              title="Recent Games"
              count={unifiedGames.length}
              actions={
                <>
                  {recent.feeds.length > 0 && (
                    <button
                      type="button"
                      aria-label="Refresh games"
                      onClick={() => recent.refresh()}
                    >
                      <RefreshCw size={16} aria-hidden="true" />
                    </button>
                  )}
                  {recent.feeds.length > 0 && onOpenSettings && (
                    <button type="button" onClick={onOpenSettings}>
                      Accounts
                    </button>
                  )}
                  {unifiedGames.length > 0 && (
                    <button type="button" onClick={onHistory}>
                      View All
                    </button>
                  )}
                </>
              }
            />
            <FeedFilterBar
              recent={recent}
              activeFilter={feedFilter}
              onFilterChange={setFeedFilter}
            />
            {recentPreview.length > 0 ? (
              <UnifiedGameList
                items={recentPreview}
                variant="desktop"
                onOpen={onOpen}
              />
            ) : (
              <GroupedCard className="oc-empty-card">
                <p>Your played, synced, and imported games will appear here.</p>
              </GroupedCard>
            )}
          </section>
        </div>
        <TrainingSummary
          progress={progress}
          desktopIcons
          onStats={() => onStats()}
        />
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
      <div className="desktop-home-top">
        <div className="desktop-history-heading">
          <button
            type="button"
            className="desktop-secondary"
            aria-label="Back"
            onClick={onBack}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back
          </button>
          <h1>Game History</h1>
          {unifiedGames.length > 0 && <small>{unifiedGames.length}</small>}
        </div>
        <div className="desktop-history-actions">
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
          <button type="button" className="desktop-primary" onClick={onImport}>
            <Upload size={16} aria-hidden="true" />
            Import Game
          </button>
        </div>
      </div>

      <div className="desktop-history-search">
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
      ) : (
        <div className="desktop-empty-note">
          <p>
            {unifiedGames.length
              ? 'No matching games found.'
              : 'Your played, synced, and imported games will appear here.'}
          </p>
          {unifiedGames.length > 0 && (trimmed || filter !== 'all') && (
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
