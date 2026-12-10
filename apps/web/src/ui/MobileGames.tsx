import {
  ArrowRight,
  ChevronRight,
  Clock3,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';
import { Chess } from 'chess.js';
import { mainline } from '@openchess/core';
import type { ImportedGame } from '../data';
import { demoTree } from '../demo';
import { Piece } from './Piece';
import './mobile-games.css';

type Props = {
  saved: ImportedGame[];
  onOpen(game: ImportedGame): void;
  onDemo(): void;
  onImport(): void;
  onThemeChange(): void;
  theme: 'light' | 'dark';
};

const demoBoard = new Chess(mainline(demoTree)[6].fen).board();

function MiniBoard() {
  return (
    <div className="games-mini-board" aria-hidden="true">
      {demoBoard.flat().map((piece, index) => (
        <span
          key={index}
          className={
            (Math.floor(index / 8) + (index % 8)) % 2 ? 'dark-square' : ''
          }
        >
          {piece && <Piece type={piece.type} color={piece.color} />}
        </span>
      ))}
    </div>
  );
}

function dateLabel(value?: string | number) {
  if (!value) return 'Saved game';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Saved game'
    : date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
}

export function MobileGames({
  saved,
  onOpen,
  onDemo,
  onImport,
  onThemeChange,
  theme,
}: Props) {
  return (
    <main className={`mobile-games ${theme}`}>
      <header className="games-header">
        <div className="games-brand">
          <span aria-hidden="true">♞</span> OpenChess
        </div>
        <button
          className="games-theme"
          onClick={onThemeChange}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </header>
      <div className="games-content">
        <h1>Games</h1>
        <button className="games-import" onClick={onImport}>
          <Plus size={20} />
          <span>Import game</span>
          <ArrowRight size={19} />
        </button>
        <button className="games-demo" onClick={onDemo}>
          <div className="games-demo-copy">
            <h2>Scholar’s Mate</h2>
            <span className="games-demo-link">
              Open game <ArrowRight size={16} />
            </span>
          </div>
          <MiniBoard />
        </button>
        <div className="games-section-heading recent-heading">
          <h2>Recent games</h2>
          {saved.length > 0 && <span>{saved.length} saved</span>}
        </div>
        {saved.length ? (
          <div className="games-list">
            {saved.map((game) => (
              <button
                key={game.id}
                className="games-row"
                onClick={() => onOpen(game)}
              >
                <span className="games-row-icon" aria-hidden="true">
                  ♟
                </span>
                <span className="games-row-main">
                  <strong>
                    {game.white} <span>vs</span> {game.black}
                  </strong>
                  <small>
                    {dateLabel(game.savedAt || game.playedAt)} ·{' '}
                    {game.source === 'paste'
                      ? 'Imported'
                      : game.source === 'lichess'
                        ? 'Lichess'
                        : 'Chess.com'}
                  </small>
                </span>
                <span className="games-row-result">{game.result}</span>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        ) : (
          <div className="games-empty">
            <span>
              <Clock3 size={19} />
            </span>
            <div>
              <strong>No saved games</strong>
              <p>Imported games appear here.</p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
