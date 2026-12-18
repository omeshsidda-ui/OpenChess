import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPassAndPlayController } from '@/features/pass-and-play/usePassAndPlay';
import { createMatchRecovery } from './localMatchRecovery';

describe('local match recovery', () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rebuilds a custom position with its move history and clears the match after completion', async () => {
    const saveGame = vi.fn().mockResolvedValue(undefined);
    const options = { recoverMatches: true, saveGame };
    const game = createPassAndPlayController(options);
    const fen = '7k/8/8/8/8/8/p7/7K b - - 0 9';
    game.startGame({ ...game.getState().settings, fen, flipMode: 'none' });
    expect(game.playMove('a2a1q')).toBe(true);
    game.pausePlay();

    const restored = createPassAndPlayController(options);
    expect(restored.getState()).toMatchObject({
      canContinue: true,
      turn: 'w',
      moves: [{ uci: 'a2a1q', san: 'a1=Q+' }],
    });
    expect(restored.resumePlay()).toBe(true);
    restored.takeback();
    expect(restored.getState()).toMatchObject({ fen, turn: 'b', moves: [] });

    expect(restored.playMove('a2a1q')).toBe(true);
    restored.resign('w');
    expect(createPassAndPlayController(options).getState().canContinue).toBe(
      false,
    );
    expect(saveGame).toHaveBeenCalledOnce();
    expect(saveGame.mock.calls[0][0].pgn).toContain('9. ... a1=Q+');
    await Promise.resolve();
  });

  it('protects the newer match from a previous tab saving or clearing it', () => {
    const first = createMatchRecovery<{ ply: number }>('bot', true);
    first.save({ ply: 1 }, true);
    const second = createMatchRecovery<{ ply: number }>('bot', true);
    expect(second.read()).toEqual({ ply: 1 });

    second.save({ ply: 2 });
    first.save({ ply: 3 });
    first.clear();
    expect(second.read()).toEqual({ ply: 2 });
  });
});
