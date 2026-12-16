import type { Chess, Color } from 'chess.js';

type TimePreset = {
  id: string;
  label: string;
  initialMs: number | null;
  incrementMs: number;
  pgn: string;
};

export const timeGroups: { name: string; presets: TimePreset[] }[] = [
  {
    name: 'No Timer',
    presets: [
      {
        id: 'untimed',
        label: 'No Timer',
        initialMs: null,
        incrementMs: 0,
        pgn: '-',
      },
    ],
  },
  ...[
    {
      name: 'Bullet',
      times: [
        [1, 0],
        [1, 1],
        [2, 1],
      ],
    },
    {
      name: 'Blitz',
      times: [
        [3, 2],
        [5, 0],
        [5, 5],
      ],
    },
    {
      name: 'Rapid',
      times: [
        [10, 0],
        [10, 5],
        [15, 10],
        [20, 0],
        [30, 0],
      ],
    },
  ].map(({ name, times }) => ({
    name,
    presets: times.map(([minutes, increment]) => ({
      id: `${minutes}+${increment}`,
      label: increment ? `${minutes}+${increment}` : `${minutes} min`,
      initialMs: minutes * 60_000,
      incrementMs: increment * 1000,
      pgn: `${minutes * 60}+${increment}`,
    })),
  })),
];

export const timePresets = timeGroups.flatMap(({ presets }) => presets);

export const flipModes = {
  'auto-animated': 'Animated board flip',
  'auto-instant': 'Non-animated board flip',
  'rotate-top': 'Rotate top pieces',
  none: 'No Flip',
} as const;
export type FlipMode = keyof typeof flipModes;

type EndReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient'
  | 'threefold'
  | 'fifty-move'
  | 'resign'
  | 'timeout'
  | 'agreement';
export type Outcome = {
  result: '1-0' | '0-1' | '1/2-1/2';
  winner: Color | null;
  reason: EndReason;
  termination: string;
  message: string;
};

export function otherSide(side: Color): Color {
  return side === 'w' ? 'b' : 'w';
}

export function gameOutcome(
  winner: Color | null,
  reason: EndReason,
  termination: string,
  white: string,
  black: string,
): Outcome {
  return {
    winner,
    reason,
    termination,
    result: winner === 'w' ? '1-0' : winner === 'b' ? '0-1' : '1/2-1/2',
    message: winner ? `${winner === 'w' ? white : black} wins!` : 'Draw',
  };
}

export function detectPassAndPlayOutcome(
  chess: Chess,
  white = 'White',
  black = 'Black',
) {
  if (chess.isCheckmate())
    return gameOutcome(
      otherSide(chess.turn()),
      'checkmate',
      'Checkmate',
      white,
      black,
    );
  if (chess.isStalemate())
    return gameOutcome(null, 'stalemate', 'Stalemate', white, black);
  if (chess.isInsufficientMaterial())
    return gameOutcome(
      null,
      'insufficient',
      'Insufficient material',
      white,
      black,
    );
  if (chess.isThreefoldRepetition())
    return gameOutcome(null, 'threefold', 'Threefold repetition', white, black);
  if (chess.isDrawByFiftyMoves())
    return gameOutcome(null, 'fifty-move', 'Fifty-move rule', white, black);
  return null;
}
