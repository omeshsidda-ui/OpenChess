import { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Bot, Clock, Shield, Sparkles } from 'lucide-react';
import { BOT_PRESETS, TIME_CONTROLS } from '../bots';
import { formatClockMs, type BotMoveEntry, type useBotGame } from '../useBotGame';
import { Piece } from './Piece';
import './play-bots.css';

export type BotGameControl = ReturnType<typeof useBotGame>;

export function pairBotMoves(moves: readonly BotMoveEntry[]) {
  const pairs: { number: number; white?: BotMoveEntry; black?: BotMoveEntry }[] =
    [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      number: i / 2 + 1,
      white: moves[i],
      black: moves[i + 1],
    });
  }
  return pairs;
}

export function usePlayBoardInteraction(
  fen: string,
  locked: boolean,
  onMove: (uci: string) => boolean,
) {
  const [selected, setSelected] = useState<string | null>(null);
  const [promotion, setPromotion] = useState<{
    from: string;
    to: string;
  } | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  useEffect(() => {
    setSelected(null);
    setPromotion(null);
  }, [fen]);

  const destinations = useMemo(
    () =>
      selected
        ? chess
            .moves({ square: selected as Square, verbose: true })
            .map((m) => m.to)
        : [],
    [chess, selected],
  );

  const attemptMove = (from: string, to: string) => {
    if (locked || promotion) return false;
    const legal = chess.moves({ square: from as Square, verbose: true });
    const match = legal.find((candidate) => candidate.to === to);
    if (!match) return false;
    setSelected(null);
    if (match.promotion) {
      setPromotion({ from, to });
      return false;
    }
    return onMove(from + to);
  };

  const clickSquare = (square: string) => {
    if (locked || promotion) return;
    if (selected && destinations.includes(square as Square)) {
      attemptMove(selected, square);
      return;
    }
    const piece = chess.get(square as Square);
    setSelected(piece?.color === chess.turn() ? square : null);
  };

  const choosePromotion = (piece: string) => {
    if (!promotion) return;
    onMove(promotion.from + promotion.to + piece);
    setPromotion(null);
  };

  const cancelPromotion = () => setPromotion(null);

  return {
    chess,
    selected,
    destinations,
    promotion,
    attemptMove,
    clickSquare,
    choosePromotion,
    cancelPromotion,
  };
}

export function BotClock({
  ms,
  active,
}: {
  ms: number;
  active: boolean;
}) {
  const low = ms <= 20_000;
  return (
    <span
      className={`bot-clock${active ? ' active' : ''}${low ? ' low' : ''}`}
      aria-label={`Clock ${formatClockMs(ms)}`}
    >
      <Clock size={14} aria-hidden="true" />
      <span>{formatClockMs(ms)}</span>
    </span>
  );
}

export function PlayBotsSetup({
  botGame,
  onStart,
  variant = 'desktop',
}: {
  botGame: BotGameControl;
  onStart?: () => void;
  variant?: 'desktop' | 'mobile';
}) {
  const handleStart = () => {
    botGame.startGame();
    onStart?.();
  };

  return (
    <div className={`play-setup play-setup-${variant}`}>
      <div className="play-setup-group">
        <div className="play-setup-label">
          <Clock size={15} aria-hidden="true" />
          <span>Time control</span>
        </div>
        <div className="play-pill-grid play-tc-grid" role="group" aria-label="Time control">
          {TIME_CONTROLS.map((tc) => (
            <button
              key={tc.id}
              type="button"
              className={`play-pill${botGame.timeControlId === tc.id ? ' selected' : ''}`}
              aria-pressed={botGame.timeControlId === tc.id}
              onClick={() => botGame.setTimeControlId(tc.id)}
            >
              {tc.label}
            </button>
          ))}
        </div>
      </div>

      <div className="play-setup-row-2">
        <div className="play-setup-group">
          <div className="play-setup-label">
            <span>Play as</span>
          </div>
          <div className="play-pill-grid play-side-grid" role="group" aria-label="Play as">
            {(
              [
                ['white', 'White'],
                ['random', 'Random'],
                ['black', 'Black'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`play-pill play-side-pill${botGame.sideChoice === value ? ' selected' : ''}`}
                aria-pressed={botGame.sideChoice === value}
                onClick={() => botGame.setSideChoice(value)}
              >
                {value === 'random' ? (
                  <span className="play-random-swatch" aria-hidden="true" />
                ) : (
                  <span className="play-side-piece" aria-hidden="true">
                    <Piece color={value === 'white' ? 'w' : 'b'} type="k" />
                  </span>
                )}
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="play-setup-group">
          <div className="play-setup-label">
            <span>Mode</span>
          </div>
          <div className="play-pill-grid play-mode-grid" role="group" aria-label="Play mode">
            <button
              type="button"
              className={`play-pill${botGame.mode === 'friendly' ? ' selected' : ''}`}
              aria-pressed={botGame.mode === 'friendly'}
              onClick={() => botGame.setMode('friendly')}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Friendly</span>
            </button>
            <button
              type="button"
              className={`play-pill${botGame.mode === 'challenge' ? ' selected' : ''}`}
              aria-pressed={botGame.mode === 'challenge'}
              onClick={() => botGame.setMode('challenge')}
            >
              <Shield size={14} aria-hidden="true" />
              <span>Challenge</span>
            </button>
          </div>
          <p className="play-mode-note">
            {botGame.mode === 'friendly'
              ? 'Hints and takebacks allowed.'
              : 'No hints or takebacks.'}
          </p>
        </div>
      </div>

      <div className="play-setup-group">
        <div className="play-setup-label">
          <Bot size={15} aria-hidden="true" />
          <span>Choose opponent</span>
        </div>
        <div className="play-bot-list" role="radiogroup" aria-label="Choose opponent">
          {BOT_PRESETS.map((bot) => {
            const active = botGame.botId === bot.id;
            return (
              <button
                key={bot.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`play-bot-card${active ? ' selected' : ''}`}
                onClick={() => botGame.setBotId(bot.id)}
              >
                <span className="play-bot-avatar" aria-hidden="true">
                  <Piece color="w" type={bot.piece} />
                </span>
                <span className="play-bot-info">
                  <span className="play-bot-title-row">
                    <strong>{bot.name}</strong>
                    <span className="play-bot-elo">{bot.elo}</span>
                    <small>{bot.title}</small>
                  </span>
                  <span className="play-bot-tagline">{bot.tagline}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        className={variant === 'desktop' ? 'desktop-primary play-start-btn' : 'review-game play-start-btn'}
        onClick={handleStart}
      >
        Start Game
      </button>
    </div>
  );
}
