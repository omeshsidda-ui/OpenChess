import { ArrowRight, ChevronRight, ClipboardPaste, Upload } from 'lucide-react';
import type { ImportedGame, Provider } from '../data';
import type { RecentGames } from '../useRecentGames';
import { RecentList } from './RecentGames';
import knight from './openchess-knight.webp';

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
  return (
    <>
      <h1>Home</h1>
      <section className="desktop-home-intro">
        <div>
          <h2>Review your game</h2>
          <p>
            See where the position changed, learn from the coach, and retry the
            moves that mattered.
          </p>
          <div className="desktop-home-actions">
            <button className="desktop-primary" onClick={onImport}>
              <Upload size={18} /> Review a game
            </button>
            {resume && (resumable || resume.id === 'openchess-demo') && (
              <button
                className="desktop-secondary"
                onClick={() => onResume(resumable, resume.ply)}
              >
                Continue review <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
        <img src={knight} alt="" width={126} height={126} />
      </section>
      <section className="desktop-home-sources" aria-label="Import sources">
        <button onClick={onImport}>
          <ClipboardPaste size={17} /> Paste PGN or FEN
        </button>
        <button onClick={() => onProvider('chess.com')}>Chess.com</button>
        <button onClick={() => onProvider('lichess')}>Lichess</button>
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
          className="desktop-game-list"
          aria-labelledby="desktop-saved-title"
        >
          <h2 id="desktop-saved-title">Saved games</h2>
          {saved.length ? (
            saved.map((entry) => (
              <button key={entry.id} onClick={() => onOpen(entry)}>
                <strong>
                  {entry.white} vs {entry.black}
                </strong>
                <span>{entry.result}</span>
                <ChevronRight size={16} />
              </button>
            ))
          ) : (
            <p>Your imported games will appear here.</p>
          )}
        </section>
        <section
          className="desktop-game-list"
          aria-labelledby="desktop-example-title"
        >
          <h2 id="desktop-example-title">Sample game</h2>
          <button onClick={onDemo}>
            <strong>Scholar’s Mate</strong>
            <ChevronRight size={16} />
          </button>
        </section>
      </div>
    </>
  );
}
