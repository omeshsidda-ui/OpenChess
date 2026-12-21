import { afterEach, describe, expect, it } from 'vitest';
import {
  getBoardPreferences,
  resetBoardPreferencesCache,
  setBoardColor,
  setBoardFlag,
} from './boardPreferences';

describe('boardPreferences store', () => {
  afterEach(() => {
    setBoardColor('green');
    setBoardFlag('coordinates', true);
    setBoardFlag('motion', true);
    setBoardFlag('highlight', true);
    setBoardFlag('hints', true);
    resetBoardPreferencesCache();
  });

  it('defaults to green board with all visual flags enabled', () => {
    expect(getBoardPreferences()).toEqual({
      board: 'green',
      coordinates: true,
      motion: true,
      highlight: true,
      hints: true,
    });
  });

  it('updates board color and boolean flags in memory even without localStorage', () => {
    setBoardColor('blue');
    setBoardFlag('coordinates', false);
    setBoardFlag('motion', false);
    setBoardFlag('highlight', false);
    setBoardFlag('hints', false);

    expect(getBoardPreferences()).toEqual({
      board: 'blue',
      coordinates: false,
      motion: false,
      highlight: false,
      hints: false,
    });

    setBoardColor('wood');
    expect(getBoardPreferences().board).toBe('wood');
  });
});
