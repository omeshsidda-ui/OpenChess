import { ChevronRight, Star, Timer } from 'lucide-react';
import type { ImportedGame, Provider } from '../data';
import type { RecentGames } from '../useRecentGames';
import { IMPORT_SOURCES, SAMPLE_GAMES } from './navConfig';
import { Piece } from './Piece';
import { RecentList } from './RecentGames';
import './library-shared.css';

export function DesktopHome({
  recent,
  saved,
  resume,
  onResume,
  onImport,
  onProvider,
  onOpen,
  onDemo,
}: {
  recent: RecentGames;
  saved: ImportedGame[];
  resume: { id: string; ply: number } | null;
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
  return (
    <div className="desktop-home">
      <div className="desktop-home-top">
        <h1>Home</h1>
        <button className="desktop-primary" onClick={onImport}>
          Review a Game
        </button>
      </div>
      <button
        className="oc-spotlight desktop-spotlight"
        onClick={() =>
          canResume && resume ? onResume(resumable, resume.ply) : onDemo()
        }
      >
        <strong>{canResume ? 'Continue Review' : 'Game Review'}</strong>
        <span>
          {canResume && resumable
            ? `${resumable.white} vs ${resumable.black}`
            : 'Scholar’s Mate'}
        </span>
        <b>
          {canResume ? 'Resume' : 'Try sample'}
          <ChevronRight size={17} />
        </b>
      </button>

      <section aria-labelledby="desktop-import-title">
        <h2 id="desktop-import-title">Import Game</h2>
        <div className="oc-sources">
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
          </div>
          {saved.length ? (
            <div className="oc-game-group" role="region" aria-label="Saved games">
              {saved.map((entry) => (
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
                    <span className="review-star" aria-hidden="true">
                      <Star size={20} fill="currentColor" />
                    </span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="desktop-empty-note">
              Your imported games will appear here.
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
