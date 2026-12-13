import type { BoardSoundsControl } from './BoardSoundsButton';
import { CoachSettings } from './Coach';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Search,
  Settings,
  History,
  Info,
  Grid2X2,
  Moon,
  FileText,
  Star,
  Ellipsis,
  Copy,
  Share2,
  Trash2,
  X,
  Timer,
  Play,
  BookOpen,
  ExternalLink,
  Sun,
  Gauge,
} from 'lucide-react';
import { encodeShare, type ImportedGame } from '../data';
import type { LibraryPage } from '../useMobileFlow';
import { Piece } from './Piece';
import { RecentList } from './RecentGames';
import { ReviewStrengthSelect } from './ReviewStrengthSelect';
import type { RecentGames } from '../useRecentGames';
import knight from './openchess-knight.webp';
import wordmark from './openchess-wordmark.webp';
import './mobile-games.css';

type Props = {
  boardSounds: BoardSoundsControl;
  recent: RecentGames;
  page: LibraryPage;
  options?: ImportedGame;
  onOptions(gameId: string): void;
  onDelete(gameId: string): Promise<void>;
  saved: ImportedGame[];
  onPage(page: LibraryPage): void;
  onBack(): void;
  onOpen(game: ImportedGame): void;
  onDemo(): void;
  onImport(source?: 'chess.com' | 'lichess' | 'paste'): void;
  onThemeChange(): void;
  theme: 'light' | 'dark';
  resume: { id: string; ply: number } | null;
  onResume(entry: ImportedGame | undefined, ply: number): void;
};

const tabs = [
  ['games', 'Home', Knight],
  ['history', 'My Games', History],
  ['settings', 'Settings', Settings],
] as const;
const project = 'https://github.com/omeshsidda-ui/OpenChess';
const source = import.meta.env.DEV
  ? project
  : import.meta.env.BASE_URL + 'source.html';
const licenses = import.meta.env.DEV
  ? project + '/blob/main/THIRD_PARTY_NOTICES.md'
  : import.meta.env.BASE_URL + 'THIRD_PARTY_LICENSES.txt';
const titles = {
  history: 'Game History',
  settings: 'Settings',
  board: 'Board',
  about: 'About OpenChess',
};

function Knight() {
  return <img className="library-knight" src={knight} width={26} height={30} alt="" />;
}

function Pawn() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 38"
      width="26"
      height="30"
      fill="currentColor"
    >
      <circle cx="16" cy="8" r="7" />
      <path d="M9 14h14q4 2 0 5H9q-4-3 0-5m3 5h8q0 7 7 11H5q7-4 7-11M5 31h22q3 0 3 5H2q0-5 3-5" />
    </svg>
  );
}

const examples = [
  ['Fool’s Mate', '1. f3 e5 2. g4 Qh4# 0-1'],
  [
    'Légal’s Mate',
    '1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5# 1-0',
  ],
  [
    'Opera Game',
    '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0',
  ],
].map(([title, moves], index) => {
  const white = index === 2 ? 'Morphy' : 'White';
  const black = index === 2 ? 'Duke & Count' : 'Black';
  const result = moves.split(' ').at(-1)!;
  const game: ImportedGame = {
    id: 'example-' + index,
    source: 'paste',
    white,
    black,
    result,
    pgn: `[Event "${title}"]\n[White "${white}"]\n[Black "${black}"]\n[Result "${result}"]\n\n${moves}`,
  };
  return { title, game, count: moves.split('.').length - 1 };
});

function BoardPreferences({ boardSounds }: Pick<Props, 'boardSounds'>) {
  const [prefs, setPrefs] = useState(() => ({
    ...document.documentElement.dataset,
  }));
  function set(key: string, value: string) {
    document.documentElement.dataset[key] = value;
    localStorage.setItem('openchess-' + key, value);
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
  const options = p.options;
  const connected = p.recent.feeds.length > 0;
  const home = page === 'games';
  const history = page === 'history';
  const resumeGame = saved.find((g) => g.id === p.resume?.id);
  const resume =
    p.resume && (resumeGame || p.resume.id === 'openchess-demo')
      ? p.resume
      : null;
  const games = home
    ? saved.slice(0, 4)
    : saved.filter(
        (g) =>
          !search ||
          ((filter === 'all' || g.source === filter) &&
            [g.white, g.black]
              .join(' ')
              .toLowerCase()
              .includes(query.trim().toLowerCase())),
      );
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  return (
    <main className="library">
      <header className="library-header">
        {home ? (
          <span />
        ) : (
          <button aria-label="Go back" onClick={p.onBack}>
            <ArrowLeft />
          </button>
        )}
        <h1>
          {page === 'games' ? (
            <img src={wordmark} width={134} height={40} alt="OpenChess" />
          ) : titles[page]}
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
        ) : null}
      </header>
      {home && (
        <>
          {(!connected || resume) && (
            <button
              className="spotlight"
              onClick={() =>
                resume ? p.onResume(resumeGame, resume.ply) : p.onDemo()
              }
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
          )}
          <RecentList {...p} />
          <h2>Import Game</h2>
          <div className="sources">
            <button onClick={() => onImport('chess.com')}>
              <Pawn />
              Chess.com
            </button>
            <button onClick={() => onImport('lichess')}>
              <Piece color="w" type="n" />
              Lichess
            </button>
            <button onClick={() => onImport('paste')}>
              <FileText />
              PGN / FEN
            </button>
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
              {g.accuracy &&
                (g.accuracy.white != null || g.accuracy.black != null) && (
                  <span
                    className="game-accuracy"
                    aria-label="White and Black accuracy"
                  >
                    {[g.accuracy.white, g.accuracy.black].map((score, i) => (
                      <span key={i}>
                        {score == null ? '—' : score.toFixed(1) + '%'}
                      </span>
                    ))}
                  </span>
                )}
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
      {home &&
        !connected &&
        !saved.length &&
        examples.map(({ title, game, count }, i) => (
          <div className="game-line" key={title}>
            <button onClick={() => p.onOpen(game)}>
              <span className="sample-piece">
                <Piece type={['q', 'n', 'r'][i]} color="w" />
              </span>
              <span className="players">
                <strong>{title}</strong>
                <small>{count} moves</small>
              </span>
              <span className="review-star">
                <Star size={20} fill="currentColor" />
              </span>
            </button>
          </div>
        ))}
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
      {page === 'settings' && (
        <>
          <RecentList {...p} manageOnly />
          <h2>Appearance</h2>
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
          <h2>Analysis</h2>
          <ReviewStrengthSelect
            className="pref"
            icon={<Gauge aria-hidden="true" />}
          />
          <CoachSettings />
          <h2>OpenChess</h2>
          <button className="pref" onClick={() => onPage('about')}>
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
        </>
      )}
      {page === 'board' && <BoardPreferences boardSounds={boardSounds} />}
      {page === 'about' && (
        <>
          <div className="about">
            <Knight />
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
        {(home || history) && (
          <button className="review-game" onClick={() => onImport()}>
            Review a Game
          </button>
        )}
        <nav aria-label="Main">
          {tabs.map(([target, label, Icon]) => (
            <button
              key={target}
              aria-current={
                target === page ||
                (target === 'settings' &&
                  (page === 'board' || page === 'about'))
                  ? 'page'
                  : undefined
              }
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
