import { START_FEN } from './playGameShared';

export type OddsPresetId =
  'standard' | 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen';

/** Color that starts down material (gives the handicap). */
export type OddsGiverColor = 'w' | 'b';

export interface OddsPreset {
  id: OddsPresetId;
  label: string;
  shortLabel: string;
  pieceName: string | null;
  materialDelta: number;
}

export const ODDS_PRESETS: readonly OddsPreset[] = [
  {
    id: 'standard',
    label: 'Standard',
    shortLabel: 'Standard',
    pieceName: null,
    materialDelta: 0,
  },
  {
    id: 'pawn',
    label: 'Pawn Odds',
    shortLabel: 'Pawn',
    pieceName: 'f-pawn',
    materialDelta: 1,
  },
  {
    id: 'knight',
    label: 'Knight Odds',
    shortLabel: 'Knight',
    pieceName: 'Knight',
    materialDelta: 3,
  },
  {
    id: 'bishop',
    label: 'Bishop Odds',
    shortLabel: 'Bishop',
    pieceName: 'Bishop',
    materialDelta: 3,
  },
  {
    id: 'rook',
    label: 'Rook Odds',
    shortLabel: 'Rook',
    pieceName: 'Rook',
    materialDelta: 5,
  },
  {
    id: 'queen',
    label: 'Queen Odds',
    shortLabel: 'Queen',
    pieceName: 'Queen',
    materialDelta: 9,
  },
];

export const NON_STANDARD_ODDS_PRESETS: readonly OddsPreset[] =
  ODDS_PRESETS.filter((preset) => preset.id !== 'standard');

const ODDS_FENS: Record<
  Exclude<OddsPresetId, 'standard'>,
  Record<OddsGiverColor, string>
> = {
  pawn: {
    w: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPP1PP/RNBQKBNR w KQkq - 0 1',
    b: 'rnbqkbnr/ppppp1pp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  },
  knight: {
    w: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQKBNR w KQkq - 0 1',
    b: 'r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  },
  bishop: {
    w: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RN1QKBNR w KQkq - 0 1',
    b: 'rn1qkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  },
  rook: {
    w: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBNR w Kkq - 0 1',
    b: '1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQk - 0 1',
  },
  queen: {
    w: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1',
    b: 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  },
};

export function isOddsPresetId(value: unknown): value is OddsPresetId {
  return (
    typeof value === 'string' &&
    ODDS_PRESETS.some((preset) => preset.id === value)
  );
}

export function getOddsPreset(id: OddsPresetId): OddsPreset {
  return ODDS_PRESETS.find((preset) => preset.id === id) ?? ODDS_PRESETS[0];
}

export function buildOddsFen(
  presetId: OddsPresetId,
  giverColor: OddsGiverColor,
): string {
  if (presetId === 'standard') return START_FEN;
  return ODDS_FENS[presetId][giverColor];
}

export function identifyOddsPreset(
  fen: string,
): { presetId: OddsPresetId; giverColor: OddsGiverColor } | null {
  const normalized = fen.trim();
  if (normalized === START_FEN) {
    return { presetId: 'standard', giverColor: 'w' };
  }
  for (const preset of NON_STANDARD_ODDS_PRESETS) {
    const id = preset.id as Exclude<OddsPresetId, 'standard'>;
    if (ODDS_FENS[id].w === normalized) {
      return { presetId: id, giverColor: 'w' };
    }
    if (ODDS_FENS[id].b === normalized) {
      return { presetId: id, giverColor: 'b' };
    }
  }
  return null;
}
