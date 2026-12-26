import { describe, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import {
  BOT_DELAY_MAX_MS,
  BOT_DELAY_MIN_MS,
  BOT_PRESETS,
  BOT_TIERS,
  TIME_CONTROLS,
  getBotPreset,
  pickBotBookMove,
  randomBotDelayMs,
  selectBotMove,
  type BotEngine,
} from './bots';
import {
  lookupOpeningPosition,
  openingBookMoves,
} from '@/features/openings/openings';

describe('bots config & selection', () => {
  it('defines 10 bot presets spanning 600 to 2200 Elo across 4 tiers and expected time controls', () => {
    expect(BOT_PRESETS).toHaveLength(10);
    expect(BOT_PRESETS[0].elo).toBe(600);
    expect(BOT_PRESETS.at(-1)?.elo).toBe(2200);
    for (const tier of BOT_TIERS) {
      expect(BOT_PRESETS.some((bot) => bot.tier === tier)).toBe(true);
    }
    for (let i = 1; i < BOT_PRESETS.length; i++) {
      expect(BOT_PRESETS[i].elo).toBeGreaterThan(BOT_PRESETS[i - 1].elo);
    }
    expect(TIME_CONTROLS.map((tc) => tc.id)).toEqual([
      '10+0',
      '5+0',
      '3+2',
      'untimed',
    ]);
  });

  it('bounds natural bot delay to 400-700ms', () => {
    expect(randomBotDelayMs(() => 0)).toBe(BOT_DELAY_MIN_MS);
    expect(randomBotDelayMs(() => 0.999999)).toBe(BOT_DELAY_MAX_MS);
    for (let step = 0; step <= 10; step++) {
      const delay = randomBotDelayMs(() => step / 10);
      expect(delay).toBeGreaterThanOrEqual(BOT_DELAY_MIN_MS);
      expect(delay).toBeLessThanOrEqual(BOT_DELAY_MAX_MS);
    }
  });

  it('uses the CC0 opening index to vary opening moves without risking Fool’s Mate', () => {
    const startFen = new Chess().fen();
    const bot = getBotPreset('clara');
    const book = { openingBookMoves, lookupOpeningPosition };
    const picked = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const move = pickBotBookMove(startFen, 0, bot, book, () => i / 6);
      expect(move).toBeDefined();
      expect(bot.whiteOpenings).toContain(move);
      picked.add(move!);
    }
    expect(picked.size).toBeGreaterThan(1);

    // After 1. e4, Clara (classical C/D repertoire) avoids dubious 1...g5 or 1...f6
    const afterE4 = new Chess();
    afterE4.move('e4');
    const reply = pickBotBookMove(afterE4.fen(), 1, bot, book, () => 0.25);
    expect(reply).toBeDefined();
    expect(['f7f6', 'g7g5']).not.toContain(reply);
  });

  it('passes UCI skill/elo settings to engine and falls back cleanly on engine error', async () => {
    const chess = new Chess();
    chess.loadPgn(
      '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O',
    );
    const fen = chess.fen();

    const evaluate = vi.fn().mockResolvedValue({
      cp: 25,
      mate: null,
      pv: ['h2h3'],
      depth: 8,
    });
    const engine: BotEngine = { evaluate, dispose: vi.fn() };

    const clara = getBotPreset('clara');
    const chosen = await selectBotMove({
      fen,
      startFen: new Chess().fen(),
      moves: [],
      ply: 16,
      bot: clara,
      engine,
      book: null,
    });
    expect(chosen).toEqual({ uci: 'h2h3', source: 'engine' });
    expect(evaluate).toHaveBeenCalledWith(
      fen,
      expect.objectContaining({
        elo: clara.uciElo,
        depth: clara.depth,
        budgetMs: clara.budgetMs,
      }),
    );

    const pip = getBotPreset('pip');
    await selectBotMove({
      fen,
      startFen: new Chess().fen(),
      moves: [],
      ply: 16,
      bot: pip,
      engine,
      book: null,
    });
    expect(evaluate).toHaveBeenLastCalledWith(
      fen,
      expect.objectContaining({
        skillLevel: pip.skillLevel,
        elo: undefined,
      }),
    );

    const failingEngine: BotEngine = {
      evaluate: vi.fn().mockRejectedValue(new Error('WASM unavailable')),
      dispose: vi.fn(),
    };
    const fallback = await selectBotMove({
      fen,
      startFen: new Chess().fen(),
      moves: [],
      ply: 16,
      bot: clara,
      engine: failingEngine,
      book: null,
      rng: () => 0,
    });
    expect(fallback.source).toBe('fallback');
    expect(() =>
      new Chess(fen).move({
        from: fallback.uci.slice(0, 2),
        to: fallback.uci.slice(2, 4),
      }),
    ).not.toThrow();
  });

  it('rejects immediately when aborted before or during search', async () => {
    const controller = new AbortController();
    controller.abort();
    const engine: BotEngine = { evaluate: vi.fn(), dispose: vi.fn() };
    await expect(
      selectBotMove({
        fen: new Chess().fen(),
        startFen: new Chess().fen(),
        moves: [],
        ply: 0,
        bot: getBotPreset('clara'),
        engine,
        signal: controller.signal,
        book: null,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(engine.evaluate).not.toHaveBeenCalled();

    // Mid-search abort rejects rather than falling back to a random move
    const midController = new AbortController();
    const slowEngine: BotEngine = {
      evaluate: vi.fn(async (_fen, opts) => {
        midController.abort();
        if (opts?.signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        return { cp: 0, mate: null, pv: ['e2e4'], depth: 1 };
      }),
      dispose: vi.fn(),
    };
    await expect(
      selectBotMove({
        fen: new Chess().fen(),
        startFen: new Chess().fen(),
        moves: [],
        ply: 10,
        bot: getBotPreset('clara'),
        engine: slowEngine,
        signal: midController.signal,
        book: null,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('uses opening book hits before invoking engine and falls back on illegal or empty PV', async () => {
    const clara = getBotPreset('clara');
    const engine: BotEngine = {
      evaluate: vi
        .fn()
        .mockResolvedValue({ cp: 0, mate: null, pv: [], depth: 2 }),
      dispose: vi.fn(),
    };
    const fakeBook = {
      openingBookMoves: () => ['e2e4', 'd2d4'],
      lookupOpeningPosition: () => null,
    };

    const bookResult = await selectBotMove({
      fen: new Chess().fen(),
      startFen: new Chess().fen(),
      moves: [],
      ply: 0,
      bot: clara,
      engine,
      book: fakeBook,
      rng: () => 0.1,
    });
    expect(bookResult).toEqual({ uci: 'e2e4', source: 'book' });
    expect(engine.evaluate).not.toHaveBeenCalled();

    // Empty PV -> legal fallback without crashing
    const emptyPvFallback = await selectBotMove({
      fen: new Chess().fen(),
      startFen: new Chess().fen(),
      moves: [],
      ply: 16,
      bot: clara,
      engine,
      book: null,
      rng: () => 0,
    });
    expect(emptyPvFallback.source).toBe('fallback');
    expect(() =>
      new Chess().move({
        from: emptyPvFallback.uci.slice(0, 2),
        to: emptyPvFallback.uci.slice(2, 4),
      }),
    ).not.toThrow();

    // Illegal PV -> legal fallback
    const illegalEngine: BotEngine = {
      evaluate: vi
        .fn()
        .mockResolvedValue({ cp: 0, mate: null, pv: ['e1e8'], depth: 2 }),
      dispose: vi.fn(),
    };
    const illegalPvFallback = await selectBotMove({
      fen: new Chess().fen(),
      startFen: new Chess().fen(),
      moves: [],
      ply: 16,
      bot: clara,
      engine: illegalEngine,
      book: null,
      rng: () => 0,
    });
    expect(illegalPvFallback.source).toBe('fallback');
  });
});
