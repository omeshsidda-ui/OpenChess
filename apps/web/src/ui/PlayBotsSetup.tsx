import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Clock, Handshake, Shield, X } from 'lucide-react';
import { BOT_PRESETS, BOT_TIERS, TIME_CONTROLS } from '../bots';
import { formatClockMs, type BotMoveEntry, type useBotGame } from '../useBotGame';
import { BotAvatar } from './bots/BotAvatar';
import { Piece } from './Piece';
import './play-bots.css';

export type BotGameControl = ReturnType<typeof useBotGame>;
export type PlayBotsStep = 'pick' | 'options';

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
  options?: { autoPromoteQueen?: boolean },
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
      if (options?.autoPromoteQueen) {
        return onMove(from + to + 'q');
      }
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

function QuickMatchOptions({
  botGame,
  variant,
  onStart,
  onChangeBot,
}: {
  botGame: BotGameControl;
  variant: 'desktop' | 'mobile';
  onStart: () => void;
  onChangeBot?: () => void;
}) {
  const bot = botGame.selectedBot;

  return (
    <div className={`play-setup play-setup-${variant}`}>
      {variant === 'desktop' && (
        <div className="play-options-bot-summary">
          <span className="play-options-bot-avatar" aria-hidden="true">
            <BotAvatar botId={bot.id} />
          </span>
          <span className="play-options-bot-copy">
            <span className="play-options-bot-row">
              <strong>{bot.name}</strong>
              <span className="play-hero-elo">{bot.elo}</span>
              <span className="play-hero-badge">{bot.title}</span>
            </span>
            <small>{bot.tagline}</small>
          </span>
          {onChangeBot && (
            <button
              type="button"
              className="play-options-change"
              onClick={onChangeBot}
            >
              Change
            </button>
          )}
        </div>
      )}

      <div className="play-setup-group">
        <div className="play-setup-label">
          <Clock size={15} aria-hidden="true" />
          <span>Time control</span>
        </div>
        <div
          className="play-pill-grid play-tc-grid"
          role="group"
          aria-label="Time control"
        >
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

      <div className="play-setup-group">
        <div className="play-setup-label">
          <span>Play as</span>
        </div>
        <div
          className="play-pill-grid play-side-grid"
          role="group"
          aria-label="Play as"
        >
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
        <div
          className="play-pill-grid play-mode-grid"
          role="group"
          aria-label="Play mode"
        >
          <button
            type="button"
            className={`play-pill${botGame.mode === 'friendly' ? ' selected' : ''}`}
            aria-pressed={botGame.mode === 'friendly'}
            onClick={() => botGame.setMode('friendly')}
          >
            <Handshake size={15} aria-hidden="true" />
            <span>Friendly</span>
          </button>
          <button
            type="button"
            className={`play-pill${botGame.mode === 'challenge' ? ' selected' : ''}`}
            aria-pressed={botGame.mode === 'challenge'}
            onClick={() => botGame.setMode('challenge')}
          >
            <Shield size={15} aria-hidden="true" />
            <span>Challenge</span>
          </button>
        </div>
        <p className="play-mode-note">
          {botGame.mode === 'friendly'
            ? 'Hints and takebacks allowed.'
            : 'No hints or takebacks.'}
        </p>
      </div>

      {variant === 'mobile' && (
        <button
          type="button"
          className="review-game play-start-btn"
          onClick={onStart}
        >
          Start Game
        </button>
      )}
    </div>
  );
}

export function PlayBotsOptionsSheet({
  botGame,
  open,
  theme = 'dark',
  onClose,
  onStart,
}: {
  botGame: BotGameControl;
  open: boolean;
  theme?: 'dark' | 'light';
  onClose: () => void;
  onStart?: () => void;
}) {
  const sheetRef = useRef<HTMLDialogElement>(null);
  const selectedBot = botGame.selectedBot;

  useEffect(() => {
    const dialog = sheetRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleStart = () => {
    botGame.startGame();
    onClose();
    onStart?.();
  };

  return (
    <dialog
      ref={sheetRef}
      className={`mobile-sheet play-options-sheet ${theme}`}
      aria-labelledby="play-options-sheet-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="mobile-sheet-handle" aria-hidden="true" />
      <div className="play-options-sheet-header">
        <span className="play-options-bot-avatar" aria-hidden="true">
          <BotAvatar botId={selectedBot.id} />
        </span>
        <div className="play-options-bot-copy">
          <h2 id="play-options-sheet-title">{selectedBot.name}</h2>
          <div className="play-options-bot-row">
            <span className="play-hero-elo">{selectedBot.elo}</span>
            <span className="play-hero-badge">{selectedBot.title}</span>
          </div>
        </div>
        <button
          type="button"
          className="mobile-sheet-close"
          aria-label="Close match options"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      <QuickMatchOptions
        botGame={botGame}
        variant="mobile"
        onStart={handleStart}
      />
    </dialog>
  );
}

export function PlayBotsSetup({
  botGame,
  step,
  onStepChange,
  onStart,
  onContinue,
  variant = 'desktop',
}: {
  botGame: BotGameControl;
  step: PlayBotsStep;
  onStepChange: (step: PlayBotsStep) => void;
  onStart?: () => void;
  onContinue?: () => void;
  variant?: 'desktop' | 'mobile';
}) {
  const selectedBot = botGame.selectedBot;

  const handleStart = () => {
    botGame.startGame();
    onStepChange('pick');
    onStart?.();
  };

  const handleContinue = () => {
    if (botGame.resumePlay()) {
      onStepChange('pick');
      onContinue?.();
    }
  };

  const pickerView = (
    <div className={`play-picker play-picker-${variant}`}>
      <section className="play-hero" aria-label="Selected opponent">
        <div className="play-hero-stage">
          <div className="play-hero-avatar" aria-hidden="true">
            <BotAvatar botId={selectedBot.id} />
          </div>
          <div className="play-hero-bubble" role="status">
            <p>{selectedBot.greeting}</p>
          </div>
        </div>
        <div className="play-hero-meta">
          <div className="play-hero-identity">
            <strong>{selectedBot.name}</strong>
            <span className="play-hero-elo">{selectedBot.elo}</span>
            <span className="play-hero-badge">{selectedBot.title}</span>
          </div>
          <p className="play-hero-tagline">{selectedBot.tagline}</p>
        </div>
      </section>

      <div
        className="play-bot-tiers"
        role="radiogroup"
        aria-label="Choose opponent"
      >
        {BOT_TIERS.map((tier) => {
          const bots = BOT_PRESETS.filter((bot) => bot.tier === tier);
          return (
            <section
              key={tier}
              className="play-tier-section"
              aria-labelledby={`play-tier-${tier}`}
            >
              <div className="play-tier-header">
                <h2 id={`play-tier-${tier}`} className="play-tier-heading">
                  {tier}
                </h2>
                <span className="play-tier-count">
                  {bots.length} {bots.length === 1 ? 'bot' : 'bots'}
                </span>
              </div>
              <div className="play-bot-grid">
                {bots.map((bot) => {
                  const active = botGame.botId === bot.id;
                  return (
                    <button
                      key={bot.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={`${bot.name} ${bot.elo}, ${bot.title}`}
                      className={`play-bot-tile${active ? ' selected' : ''}`}
                      onClick={() => botGame.setBotId(bot.id)}
                    >
                      <span className="play-bot-tile-frame" aria-hidden="true">
                        <BotAvatar
                          botId={bot.id}
                          className="play-bot-tile-img"
                        />
                      </span>
                      <span className="play-bot-tile-meta">
                        <strong>{bot.name}</strong>
                        <small>{bot.elo}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {variant === 'desktop' && (
        <div
          className={`play-picker-footer${botGame.canContinue ? ' has-continue' : ''}`}
        >
          <button
            type="button"
            className="desktop-primary play-choose-btn"
            onClick={() => onStepChange('options')}
          >
            Choose
          </button>
          {botGame.canContinue && (
            <button
              type="button"
              className="desktop-secondary play-continue-btn"
              onClick={handleContinue}
            >
              Continue Game
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (variant === 'desktop') {
    if (step === 'options') {
      return (
        <div className="play-options-desktop">
          <div className="play-options-scroll">
            <QuickMatchOptions
              botGame={botGame}
              variant="desktop"
              onStart={handleStart}
              onChangeBot={() => onStepChange('pick')}
            />
          </div>
          <div className="play-picker-footer">
            <button
              type="button"
              className="desktop-primary play-start-btn"
              onClick={handleStart}
            >
              Start Game
            </button>
          </div>
        </div>
      );
    }
    return pickerView;
  }

  return pickerView;
}
