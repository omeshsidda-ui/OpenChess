import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, BookOpen, Clipboard, Globe, X } from 'lucide-react';
import {
  importChessComGames,
  importLichessGames,
  type ImportedGame,
} from './data';
import './import.css';

type Tab = 'paste' | 'lichess' | 'chess.com' | 'saved';

interface Props {
  saved: ImportedGame[];
  onClose(): void;
  onDemo(): void;
  onOpen(pgn: string, game?: ImportedGame): string;
}

const tabs: { id: Tab; label: string }[] = [
  { id: 'paste', label: 'PGN / FEN' },
  { id: 'lichess', label: 'Lichess' },
  { id: 'chess.com', label: 'Chess.com' },
  { id: 'saved', label: 'Saved games' },
];

export function ImportDialog({ saved, onClose, onDemo, onOpen }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const inFlight = useRef<AbortController | null>(null);
  const [tab, setTab] = useState<Tab>('paste');
  const [input, setInput] = useState('');
  const [username, setUsername] = useState('');
  const [games, setGames] = useState<ImportedGame[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
    return () => inFlight.current?.abort();
  }, []);

  function chooseTab(next: Tab) {
    inFlight.current?.abort();
    setTab(next);
    setGames([]);
    setError('');
    setLoading(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (tab === 'paste') {
      setError(onOpen(input));
      return;
    }
    if (tab === 'saved') return;
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setLoading(true);
    setGames([]);
    try {
      const load = tab === 'lichess' ? importLichessGames : importChessComGames;
      const results = await load(username, {
        signal: controller.signal,
        onGame: (game) => {
          if (!controller.signal.aborted)
            setGames((previous) =>
              previous.length >= 40 ? previous : [...previous, game],
            );
        },
      });
      if (!results.length && !controller.signal.aborted)
        setError('No recent public games were found.');
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(cause instanceof Error ? cause.message : 'Import failed.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  const entries = tab === 'saved' ? saved : games;

  return (
    <dialog
      className="import-dialog"
      ref={dialog}
      aria-labelledby="import-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="import-shell">
        <header className="import-header">
          <h2 id="import-title">Import game</h2>
          <button
            type="button"
            className="import-icon"
            onClick={onClose}
            aria-label="Close import"
          >
            <X size={20} />
          </button>
        </header>
        <div className="import-tabs" aria-label="Import source">
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => chooseTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {tab !== 'saved' && (
          <form
            onSubmit={(event) => void submit(event)}
            className="import-form"
          >
            {tab === 'paste' ? (
              <label className="import-field">
                <span>
                  <Clipboard size={15} /> Paste PGN or FEN
                </span>
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  required
                  maxLength={100_000}
                  placeholder={
                    '[White "Player one"]\n[Black "Player two"]\n\n1. e4 e5 2. Nf3 Nc6'
                  }
                />
              </label>
            ) : (
              <label className="import-field">
                <span>
                  <Globe size={15} />{' '}
                  {tab === 'lichess' ? 'Lichess' : 'Chess.com'} username
                </span>
                <input
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  type="text"
                  required
                  maxLength={50}
                  autoComplete="off"
                />
              </label>
            )}
            <button type="submit" className="import-primary" disabled={loading}>
              {loading
                ? 'Loading games…'
                : tab === 'paste'
                  ? 'Open game'
                  : 'Find games'}{' '}
              <ArrowRight size={17} />
            </button>
          </form>
        )}
        {error && (
          <p role="alert" className="import-error">
            {error}
          </p>
        )}
        {tab !== 'paste' && entries.length > 0 && (
          <ul className="import-games">
            {entries.map((entry, index) => (
              <li key={`${entry.id}-${index}`}>
                <button
                  type="button"
                  onClick={() => setError(onOpen(entry.pgn, entry))}
                >
                  <span>
                    {entry.white} <small>vs</small> {entry.black}
                  </span>
                  <span className="import-result">
                    {entry.result} <ArrowRight size={15} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {tab === 'saved' && entries.length === 0 && (
          <p className="import-empty">
            Opened games appear here on this device.
          </p>
        )}
        <button type="button" className="import-demo" onClick={onDemo}>
          <BookOpen size={16} /> Open demo game
        </button>
      </section>
    </dialog>
  );
}
