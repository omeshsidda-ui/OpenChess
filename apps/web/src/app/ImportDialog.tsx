import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from 'react';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Clipboard,
  Globe,
  Loader2,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  importChessComGames,
  importLichessGames,
  type ImportedGame,
} from '@/shared/data';
import { SAMPLE_GAMES } from './navConfig';
import type { RecentGames } from '@/features/home/useRecentGames';
import './import.css';

export type Tab = 'paste' | 'lichess' | 'chess.com' | 'saved';

const MAX_PGN_BYTES = 100_000;

interface Props {
  recent: RecentGames;
  saved: ImportedGame[];
  initialTab?: Tab;
  onClose(): void;
  onDemo(): void;
  onOpen(pgn: string, game?: ImportedGame): string;
}

interface GameMeta {
  whiteElo?: string;
  blackElo?: string;
  date?: string;
  timeControl?: string;
}

const tabs: { id: Tab; label: string }[] = [
  { id: 'paste', label: 'PGN / FEN' },
  { id: 'lichess', label: 'Lichess' },
  { id: 'chess.com', label: 'Chess.com' },
  { id: 'saved', label: 'Saved games' },
];

function getUtf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === 'function') return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error ?? new Error('Read failed'));
    reader.readAsText(file);
  });
}

function readPgnTag(pgn: string, tag: string): string | undefined {
  const match = pgn.match(new RegExp(`^\\[${tag}\\s+"([^"]*)"\\]`, 'm'));
  const value = match?.[1]?.trim();
  return value ? value : undefined;
}

function formatTimeControl(raw?: string): string | undefined {
  if (!raw || raw === '-' || raw === '?') return undefined;
  const match = raw.match(/^(\d+)(?:\+(\d+))?$/);
  if (!match) return raw;
  const baseSeconds = Number(match[1]);
  const inc = match[2] ? Number(match[2]) : 0;
  if (!Number.isFinite(baseSeconds) || baseSeconds <= 0) return raw;
  const minutes =
    baseSeconds >= 60 && baseSeconds % 60 === 0
      ? `${baseSeconds / 60}`
      : `${Math.round((baseSeconds / 60) * 10) / 10}`;
  return `${minutes}+${inc}`;
}

function parseGameMeta(pgn: string): GameMeta {
  const whiteElo = readPgnTag(pgn, 'WhiteElo');
  const blackElo = readPgnTag(pgn, 'BlackElo');
  const rawDate = readPgnTag(pgn, 'Date');
  const date =
    rawDate && !rawDate.includes('?') ? rawDate.replace(/\./g, '-') : undefined;
  const timeControl = formatTimeControl(readPgnTag(pgn, 'TimeControl'));

  return {
    whiteElo: whiteElo && whiteElo !== '?' ? whiteElo : undefined,
    blackElo: blackElo && blackElo !== '?' ? blackElo : undefined,
    date,
    timeControl,
  };
}

export function ImportDialog({
  saved,
  recent,
  initialTab = 'paste',
  onClose,
  onDemo,
  onOpen,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { requestClose } = useDialogMotion(dialog, true, onClose);
  const inFlight = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const prevInitialTab = useRef<Tab>(initialTab);

  const [tab, setTab] = useState<Tab>(initialTab);
  const [input, setInput] = useState('');
  const [fileName, setFileName] = useState('');
  const [dragging, setDragging] = useState(false);
  const feedsRef = useRef(recent.feeds);
  useEffect(() => {
    feedsRef.current = recent.feeds;
  }, [recent.feeds]);

  const usernameFor = (key: Tab) =>
    recent.feeds.find((f) => f.source === key)?.username ?? '';
  const [username, setUsername] = useState(() => usernameFor(initialTab));
  const [remember, setRemember] = useState(false);
  const [games, setGames] = useState<ImportedGame[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const chooseTab = useCallback((next: Tab) => {
    inFlight.current?.abort();
    setTab(next);
    setRemember(false);
    setUsername(
      feedsRef.current.find((f) => f.source === next)?.username ?? '',
    );
    setGames([]);
    setError('');
    setLoading(false);
  }, []);

  useEffect(() => {
    return () => inFlight.current?.abort();
  }, []);

  useEffect(() => {
    if (prevInitialTab.current !== initialTab) {
      prevInitialTab.current = initialTab;
      chooseTab(initialTab);
    }
  }, [initialTab, chooseTab]);

  function handleClose() {
    inFlight.current?.abort();
    requestClose();
  }

  async function loadPgnFile(file: File | undefined) {
    if (!file) return;
    setError('');
    if (
      file.name &&
      /\.[a-z0-9]+$/i.test(file.name) &&
      !/\.(pgn|txt)$/i.test(file.name)
    ) {
      setError('Select a .pgn or .txt file.');
      return;
    }
    if (file.size === 0) {
      setError('Selected file is empty.');
      return;
    }
    if (file.size > MAX_PGN_BYTES) {
      setError('File exceeds the 100,000 byte limit.');
      return;
    }
    try {
      const text = await readFileAsText(file);
      if (/\0/.test(text)) {
        setError('Selected file is not valid PGN text.');
        return;
      }
      if (getUtf8ByteLength(text) > MAX_PGN_BYTES) {
        setError('File exceeds the 100,000 byte limit.');
        return;
      }
      if (!text.trim()) {
        setError('Selected file is empty.');
        return;
      }
      setInput(text);
      setFileName(file.name);
      textareaRef.current?.focus();
    } catch {
      setError('Could not read the selected file.');
    }
  }

  async function handleClipboardPaste() {
    setError('');
    if (!navigator.clipboard?.readText) {
      setError('Clipboard paste is unavailable here.');
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setError('Clipboard is empty.');
        return;
      }
      if (getUtf8ByteLength(text) > MAX_PGN_BYTES) {
        setError('Clipboard content exceeds the 100,000 byte limit.');
        return;
      }
      setInput(text);
      setFileName('');
      textareaRef.current?.focus();
    } catch {
      setError('Clipboard access was denied.');
    }
  }

  function handleClearInput() {
    setInput('');
    setFileName('');
    setError('');
    if (fileInput.current) fileInput.current.value = '';
    textareaRef.current?.focus();
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    void loadPgnFile(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (tab === 'paste') {
      if (getUtf8ByteLength(input) > MAX_PGN_BYTES) {
        setError('PGN exceeds the 100,000 byte limit.');
        return;
      }
      setError(onOpen(input));
      return;
    }
    if (tab === 'saved') return;
    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      setError('Enter a username.');
      return;
    }
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setLoading(true);
    setGames([]);
    try {
      const load = tab === 'lichess' ? importLichessGames : importChessComGames;
      const results = await load(trimmedUsername, {
        signal: controller.signal,
        limit: remember ? 5 : undefined,
        onGame: (game) => {
          if (!remember && !controller.signal.aborted)
            setGames((previous) =>
              previous.length >= 40 ? previous : [...previous, game],
            );
        },
      });
      if (remember && results.length && !controller.signal.aborted) {
        await recent.remember(tab, trimmedUsername, results);
        if (!controller.signal.aborted) setGames(results);
      }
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
  const inputBytes = input ? getUtf8ByteLength(input) : 0;

  return (
    <dialog
      className="import-dialog"
      ref={dialog}
      aria-labelledby="import-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <section className="import-shell">
        <header className="import-header">
          <h2 id="import-title">Import game</h2>
          <button
            type="button"
            className="import-icon"
            onClick={handleClose}
            aria-label="Close import"
          >
            <X size={18} />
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

        <div className="import-body">
          {tab !== 'saved' && (
            <form
              onSubmit={(event) => void submit(event)}
              className="import-form"
              autoComplete="off"
            >
              {tab === 'paste' ? (
                <div
                  className={`import-field${dragging ? ' is-dragging' : ''}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (!dragging) setDragging(true);
                  }}
                  onDragLeave={(event) => {
                    if (
                      !event.currentTarget.contains(
                        event.relatedTarget as Node | null,
                      )
                    )
                      setDragging(false);
                  }}
                  onDrop={handleDrop}
                >
                  <div className="import-field-bar">
                    <label
                      htmlFor="import-pgn-input"
                      className="import-field-label"
                    >
                      <Clipboard size={14} /> Paste PGN or FEN
                    </label>
                    <div className="import-tools">
                      <button
                        type="button"
                        className="import-tool"
                        onClick={() => fileInput.current?.click()}
                      >
                        <Upload size={13} /> Upload PGN
                      </button>
                      <button
                        type="button"
                        className="import-tool"
                        onClick={() => void handleClipboardPaste()}
                      >
                        <Clipboard size={13} /> Paste
                      </button>
                      <button
                        type="button"
                        className="import-tool"
                        onClick={handleClearInput}
                        disabled={!input && !fileName && !error}
                      >
                        <Trash2 size={13} /> Clear
                      </button>
                    </div>
                  </div>
                  <input
                    ref={fileInput}
                    type="file"
                    accept=".pgn,.txt,application/x-chess-pgn,text/plain"
                    className="import-file-input"
                    aria-label="Upload PGN file"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      void loadPgnFile(file);
                    }}
                  />
                  <textarea
                    id="import-pgn-input"
                    name="game-notation"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    ref={textareaRef}
                    value={input}
                    onChange={(event) => {
                      setInput(event.target.value);
                      if (fileName) setFileName('');
                    }}
                    required
                    maxLength={MAX_PGN_BYTES}
                    placeholder={
                      '[White "Player one"]\n[Black "Player two"]\n\n1. e4 e5 2. Nf3 Nc6'
                    }
                  />
                  <div className="import-field-meta">
                    <span className="import-file-badge">
                      {fileName ? fileName : 'Drop .pgn file or paste text'}
                    </span>
                    <span className="import-byte-count">
                      {inputBytes.toLocaleString()} /{' '}
                      {MAX_PGN_BYTES.toLocaleString()} B
                    </span>
                  </div>
                </div>
              ) : (
                <div className="import-field">
                  <label
                    htmlFor="import-player-search"
                    className="import-field-label"
                  >
                    <Globe size={14} />{' '}
                    {tab === 'lichess' ? 'Lichess' : 'Chess.com'} username
                  </label>
                  <div className="import-input-wrap">
                    <Search
                      size={15}
                      className="import-input-icon"
                      aria-hidden="true"
                    />
                    <input
                      id="import-player-search"
                      name="player-search"
                      value={username}
                      disabled={loading}
                      onChange={(event) => setUsername(event.target.value)}
                      type="search"
                      required
                      maxLength={50}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder={
                        tab === 'lichess'
                          ? 'e.g. DrNykterstein'
                          : 'e.g. MagnusCarlsen'
                      }
                    />
                    {username && (
                      <button
                        type="button"
                        className="import-input-clear"
                        aria-label="Clear username"
                        onClick={() => {
                          setUsername('');
                          setError('');
                        }}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <label className="remember-feed">
                    <input
                      type="checkbox"
                      checked={remember}
                      disabled={loading}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    Remember on this device and refresh my recent games
                  </label>
                  {tab === 'chess.com' && (
                    <small>
                      OpenChess is independent and unaffiliated with Chess.com.
                      Recent games may appear late.
                    </small>
                  )}
                </div>
              )}

              <button
                type="submit"
                className="import-primary"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2
                      size={16}
                      className="import-spin"
                      aria-hidden="true"
                    />
                    Loading games…
                  </>
                ) : (
                  <>
                    {tab === 'paste' ? 'Open game' : 'Find games'}
                    <ArrowRight size={16} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          )}

          {error && (
            <p role="alert" className="import-error">
              <AlertTriangle size={15} aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          {loading && entries.length === 0 && (
            <div className="import-loading" role="status" aria-live="polite">
              <div className="import-skeleton" />
              <div className="import-skeleton" />
              <div className="import-skeleton" />
            </div>
          )}

          {tab !== 'paste' && entries.length > 0 && (
            <div className="import-results-wrap">
              <div className="import-results-bar">
                <span>{tab === 'saved' ? 'Saved games' : 'Recent games'}</span>
                <span className="import-count">
                  {loading ? `${entries.length} loaded…` : `${entries.length}`}
                </span>
              </div>
              <ul className="import-games">
                {entries.map((entry, index) => {
                  const meta = parseGameMeta(entry.pgn);
                  const hasMeta = Boolean(meta.date || meta.timeControl);
                  return (
                    <li key={`${entry.id}-${index}`}>
                      <button
                        type="button"
                        onClick={() => setError(onOpen(entry.pgn, entry))}
                      >
                        <span className="import-game-main">
                          <span className="import-players">
                            <strong>{entry.white}</strong>
                            {meta.whiteElo && (
                              <span className="import-elo">
                                {meta.whiteElo}
                              </span>
                            )}{' '}
                            <small>vs</small> <strong>{entry.black}</strong>
                            {meta.blackElo && (
                              <span className="import-elo">
                                {meta.blackElo}
                              </span>
                            )}
                          </span>
                          {hasMeta && (
                            <span className="import-game-meta">
                              {[meta.timeControl, meta.date]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          )}
                        </span>
                        <span className="import-result">
                          <span
                            className="import-result-badge"
                            data-result={entry.result}
                          >
                            {entry.result === '*' ? '—' : entry.result}
                          </span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {tab === 'saved' && entries.length === 0 && (
            <p className="import-empty">
              Opened games appear here on this device.
            </p>
          )}

          {tab === 'saved' && (
            <div className="import-results-wrap">
              <div className="import-results-bar">
                <span>Sample games</span>
                <span className="import-count">{SAMPLE_GAMES.length + 1}</span>
              </div>
              <ul className="import-games">
                <li>
                  <button type="button" onClick={onDemo}>
                    <span className="import-game-main">
                      <span className="import-players">
                        <strong>Scholar’s Mate</strong>
                      </span>
                      <span className="import-game-meta">4 moves</span>
                    </span>
                    <span className="import-result">
                      <span className="import-result-badge" data-result="1-0">
                        1-0
                      </span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </button>
                </li>
                {SAMPLE_GAMES.map(({ title, game, count }) => (
                  <li key={game.id}>
                    <button
                      type="button"
                      onClick={() => setError(onOpen(game.pgn, game))}
                    >
                      <span className="import-game-main">
                        <span className="import-players">
                          <strong>{title}</strong>
                        </span>
                        <span className="import-game-meta">{count} moves</span>
                      </span>
                      <span className="import-result">
                        <span
                          className="import-result-badge"
                          data-result={game.result}
                        >
                          {game.result}
                        </span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <footer className="import-footer">
          <button type="button" className="import-demo" onClick={onDemo}>
            <BookOpen size={15} aria-hidden="true" /> Open demo game
          </button>
        </footer>
      </section>
    </dialog>
  );
}
