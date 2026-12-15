import { useState } from 'react';
import {
  ArrowLeft,
  Bot,
  ChartNoAxesCombined,
  ChevronRight,
  History,
  Search,
  Star,
  Timer,
  Upload,
} from 'lucide-react';
import type { ImportedGame, Provider } from '../data';
import type { LichessNowPlayingGame } from '../lichess';
import type { RecentGames } from '../useRecentGames';
import {
  LichessHomeHeader,
  type LichessAccountControl,
} from './LichessAccountUI';
import {
  IMPORT_SOURCES,
  SAMPLE_GAMES,
} from './navConfig';
import { Piece } from './Piece';
import { RecentList } from './RecentGames';
import './library-shared.css';

const MINI_REVIEW_BOARD: readonly (readonly [string, 'w' | 'b'] | null)[] = [
  ['r', 'b'], null, ['b', 'b'], ['k', 'b'],
  ['p', 'b'], ['p', 'b'], ['q', 'w'], null,
  null, null, ['b', 'w'], null,
  ['p', 'w'], ['p', 'w'], null, ['k', 'w'],
];

const MINI_OPENINGS_BOARD: readonly (readonly [string, 'w' | 'b'] | null)[] = [
  null, null, ['n', 'b'], null,
  null, ['p', 'b'], null, null,
  null, ['b', 'w'], ['p', 'w'], null,
  null, ['n', 'w'], null, null,
];

const MINI_PUZZLE_BOARD: readonly (readonly [string, 'w' | 'b'] | null)[] = [
  null, null, ['k', 'b'], null,
  ['p', 'b'], ['p', 'b'], null, null,
  null, null, ['r', 'w'], null,
  null, null, ['k', 'w'], null,
];

export function DesktopHome({
  recent,
  saved,
  resume,
  lichessAccount,
  onResumeOnlineGame,
  onPlay,
  onOpenings,
  onPuzzles,
  onHistory,
  onResume,
  onImport,
  onProvider,
  onOpen,
  onDemo,
}: {
  recent: RecentGames;
  saved: ImportedGame[];
  resume: { id: string; ply: number } | null;
  lichessAccount?: LichessAccountControl;
  onResumeOnlineGame?: (game: LichessNowPlayingGame | null) => void;
  onPlay: () => void;
  onOpenings: () => void;
  onPuzzles: () => void;
  onHistory: () => void;
  onResume: (entry: ImportedGame | undefined, ply: number) => void;
  onImport: () => void;
  onProvider: (source: Provider) => void;
  onOpen: (entry: ImportedGame) => void;
  onDemo: () => void;
}) {
  const resumable = saved.find((entry) => entry.id === resume?.id);
  const canResume = Boolean(
    resume && (resumable || resume.id === 'openchess-demo'),
  );
  const homeSaved = saved.slice(0, 4);
  return (
    <div className="desktop-home">
      <div className="desktop-home-top">
        <h1>Home</h1>
        <span className="desktop-home-pill">Local · Free · Unlimited</span>
      </div>

      {lichessAccount && (
        <LichessHomeHeader
          account={lichessAccount}
          onResumeGame={(game) => onResumeOnlineGame?.(game)}
        />
      )}

      <div className="desktop-home-hero">
        <div className="desktop-home-actions-col" aria-label="Quick start">
          <button
            type="button"
            className="desktop-primary desktop-home-play-cta"
            onClick={onPlay}
          >
            <Bot size={18} aria-hidden="true" />
            Play Bots
          </button>
          <button
            type="button"
            className="desktop-home-action"
            onClick={() =>
              canResume && resume ? onResume(resumable, resume.ply) : onDemo()
            }
          >
            <ChartNoAxesCombined size={18} aria-hidden="true" />
            <span>{canResume ? 'Continue Review' : 'Game Review'}</span>
          </button>
          <button
            type="button"
            className="desktop-home-action"
            onClick={onHistory}
          >
            <History size={18} aria-hidden="true" />
            <span>Game History</span>
          </button>
          <button
            type="button"
            className="desktop-home-action"
            onClick={onImport}
          >
            <Upload size={18} aria-hidden="true" />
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
            <span className="desktop-preview-card-cta primary">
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

      <section aria-labelledby="desktop-import-title">
        <h2 id="desktop-import-title">Import Sources</h2>
        <div className="oc-sources oc-sources-compact">
          {IMPORT_SOURCES.map(({ id, label, renderIcon }) => (
            <button
              key={id}
              onClick={() => (id === 'paste' ? onImport() : onProvider(id))}
            >
              {renderIcon()}
              {label}
            </button>
          ))}
        </div>
      </section>

      <div className="desktop-library-list">
        <RecentList
          recent={recent}
          saved={saved}
          all
          reviewPill
          onImport={onProvider}
          onOpen={onOpen}
        />

        <section
          className="desktop-section"
          aria-labelledby="desktop-saved-title"
        >
          <div className="desktop-section-heading">
            <h2 id="desktop-saved-title">Game History</h2>
            {saved.length > 0 && <small>{saved.length}</small>}
            {saved.length > 0 && (
              <button
                type="button"
                className="desktop-section-link"
                onClick={onHistory}
              >
                View All
              </button>
            )}
          </div>
          {homeSaved.length ? (
            <div
              className="oc-game-group desktop-history-group"
              role="region"
              aria-label="Saved games"
            >
              <div className="desktop-table-head" aria-hidden="true">
                <span></span>
                <span>Players</span>
                <span>Result</span>
                <span>Accuracy</span>
                <span></span>
              </div>
              {homeSaved.map((entry) => (
                <div className="game-line" key={entry.id}>
                  <button onClick={() => onOpen(entry)}>
                    <Timer />
                    <span className="players matchup">
                      <strong>{entry.white}</strong>
                      <strong>{entry.black}</strong>
                    </span>
                    {entry.accuracy &&
                      (entry.accuracy.white != null ||
                        entry.accuracy.black != null) && (
                        <span
                          className="game-accuracy"
                          aria-label="White and Black accuracy"
                        >
                          {[entry.accuracy.white, entry.accuracy.black].map(
                            (score, i) => (
                              <span key={i}>
                                {score == null ? '—' : score.toFixed(1) + '%'}
                              </span>
                            ),
                          )}
                        </span>
                      )}
                    <span className="score" data-result={entry.result}>
                      {entry.result === '*' ? '—' : entry.result}
                    </span>
                    <span className="desktop-review-pill">Review</span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="desktop-empty-note">
              Your imported and bot games will appear here.
            </p>
          )}
        </section>

        <section
          className="desktop-section"
          aria-labelledby="desktop-example-title"
        >
          <h2 id="desktop-example-title">Sample Games</h2>
          <div className="oc-game-group">
            <div className="game-line">
              <button aria-label="Scholar’s Mate" onClick={onDemo}>
                <span className="sample-piece">
                  <Piece type="k" color="w" />
                </span>
                <span className="players">
                  <strong>Scholar’s Mate</strong>
                  <small aria-hidden="true">4 moves</small>
                </span>
                <span className="review-star" aria-hidden="true">
                  <Star size={20} fill="currentColor" />
                </span>
              </button>
            </div>
            {SAMPLE_GAMES.map(({ title, game, count, piece }) => (
              <div className="game-line" key={title}>
                <button aria-label={title} onClick={() => onOpen(game)}>
                  <span className="sample-piece">
                    <Piece type={piece} color="w" />
                  </span>
                  <span className="players">
                    <strong>{title}</strong>
                    <small aria-hidden="true">{count} moves</small>
                  </span>
                  <span className="review-star" aria-hidden="true">
                    <Star size={20} fill="currentColor" />
                  </span>
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function DesktopHistory({
  recent,
  saved,
  onBack,
  onImport,
  onProvider,
  onOpen,
}: {
  recent: RecentGames;
  saved: ImportedGame[];
  onBack: () => void;
  onImport: () => void;
  onProvider: (source: Provider) => void;
  onOpen: (entry: ImportedGame) => void;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const trimmed = query.trim().toLowerCase();
  const filtered = saved.filter(
    (entry) =>
      (filter === 'all' || entry.source === filter) &&
      (!trimmed ||
        [entry.white, entry.black]
          .join(' ')
          .toLowerCase()
          .includes(trimmed)),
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
          {saved.length > 0 && <small>{saved.length}</small>}
        </div>
        <button className="desktop-primary" onClick={onImport}>
          <Upload size={16} aria-hidden="true" />
          Import Game
        </button>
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
          <option value="paste">PGN / FEN</option>
          <option value="chess.com">Chess.com</option>
          <option value="lichess">Lichess</option>
        </select>
      </div>

      {!trimmed && filter === 'all' && (
        <RecentList
          recent={recent}
          saved={saved}
          all
          reviewPill
          onImport={onProvider}
          onOpen={onOpen}
        />
      )}

      {filtered.length ? (
        <div
          className="oc-game-group desktop-history-group"
          role="region"
          aria-label="Saved games"
        >
          <div className="desktop-table-head" aria-hidden="true">
            <span></span>
            <span>Players</span>
            <span>Result</span>
            <span>Accuracy</span>
            <span></span>
          </div>
          {filtered.map((entry) => (
            <div className="game-line" key={entry.id}>
              <button onClick={() => onOpen(entry)}>
                <Timer />
                <span className="players matchup">
                  <strong>{entry.white}</strong>
                  <strong>{entry.black}</strong>
                </span>
                {entry.accuracy &&
                  (entry.accuracy.white != null ||
                    entry.accuracy.black != null) && (
                    <span
                      className="game-accuracy"
                      aria-label="White and Black accuracy"
                    >
                      {[entry.accuracy.white, entry.accuracy.black].map(
                        (score, i) => (
                          <span key={i}>
                            {score == null ? '—' : score.toFixed(1) + '%'}
                          </span>
                        ),
                      )}
                    </span>
                  )}
                <span className="score" data-result={entry.result}>
                  {entry.result === '*' ? '—' : entry.result}
                </span>
                <span className="desktop-review-pill">Review</span>
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="desktop-empty-note">
          {saved.length
            ? 'No matching games found.'
            : 'Your imported and bot games will appear here.'}
        </p>
      )}
    </div>
  );
}
