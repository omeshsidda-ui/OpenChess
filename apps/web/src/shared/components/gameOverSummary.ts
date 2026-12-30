import { useCallback, useEffect, useState } from 'react';
import { computeCapturedPieces } from '@/shared/board/capturedPieces';
import { loadOpeningIndex } from '@/shared/openings/openings';

const MAX_DISMISSED_KEYS = 64;
const dismissedGameOverKeys = new Set<string>();

export function isGameOverKeyDismissed(key: string | null): boolean {
  return key !== null && dismissedGameOverKeys.has(key);
}

export function markGameOverKeyDismissed(key: string | null): void {
  if (!key) return;
  dismissedGameOverKeys.add(key);
  if (dismissedGameOverKeys.size > MAX_DISMISSED_KEYS) {
    const oldest = dismissedGameOverKeys.values().next().value;
    if (oldest !== undefined) dismissedGameOverKeys.delete(oldest);
  }
}

export function clearGameOverKeyDismissed(key: string | null): void {
  if (!key) return;
  dismissedGameOverKeys.delete(key);
}

export function resetDismissedGameOverKeysForTests(): void {
  dismissedGameOverKeys.clear();
}

/**
 * Tracks open/dismissed state for a finished match's Game Over modal across
 * route push/pop remounts (e.g. launching Game Review and returning via Back).
 */
export function useGameOverModalState(outcomeKey: string | null) {
  const [, setRevision] = useState(0);

  const dismiss = useCallback(() => {
    if (!outcomeKey) return;
    markGameOverKeyDismissed(outcomeKey);
    setRevision((v) => v + 1);
  }, [outcomeKey]);

  const reopen = useCallback(() => {
    if (!outcomeKey) return;
    clearGameOverKeyDismissed(outcomeKey);
    setRevision((v) => v + 1);
  }, [outcomeKey]);

  const open = outcomeKey !== null && !isGameOverKeyDismissed(outcomeKey);
  return { open, dismiss, reopen };
}

export const STANDARD_START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export type GameOverTone = 'win' | 'loss' | 'draw';
export type GameOverPerspective = 'player' | 'pass-and-play';

export interface GameOverStatTile {
  id: 'moves' | 'context' | 'material';
  label: string;
  value: string;
}

function normalizeFenStart(fen: string | undefined): string {
  return (fen ?? STANDARD_START_FEN).split(/\s+/).slice(0, 4).join(' ');
}

const STANDARD_START_KEY = normalizeFenStart(STANDARD_START_FEN);

export function formatMovesCount(plies: number): string {
  const fullMoves = Math.ceil(Math.max(0, plies) / 2);
  return fullMoves === 1 ? '1 move' : `${fullMoves} moves`;
}

export function formatMaterialBalance(
  initialFen: string | undefined,
  currentFen: string,
): string {
  try {
    const summary = computeCapturedPieces(
      initialFen ?? STANDARD_START_FEN,
      currentFen,
    );
    if (summary.whiteAdvantage > 0) return `White +${summary.whiteAdvantage}`;
    if (summary.blackAdvantage > 0) return `Black +${summary.blackAdvantage}`;
    return 'Even';
  } catch {
    return 'Even';
  }
}

export function computeGameOverStats({
  initialFen,
  currentFen,
  movesCount,
  timeControlLabel,
  openingName,
}: {
  initialFen?: string;
  currentFen: string;
  movesCount: number;
  timeControlLabel?: string;
  openingName?: string | null;
}): readonly GameOverStatTile[] {
  const trimmedOpening = openingName?.trim();
  const contextTile: GameOverStatTile = trimmedOpening
    ? { id: 'context', label: 'Opening', value: trimmedOpening }
    : {
        id: 'context',
        label: 'Time',
        value: timeControlLabel?.trim() || 'Untimed',
      };

  return [
    {
      id: 'moves',
      label: 'Moves',
      value: formatMovesCount(movesCount),
    },
    contextTile,
    {
      id: 'material',
      label: 'Material',
      value: formatMaterialBalance(initialFen, currentFen),
    },
  ];
}

export function buildCoachGameOverTeaser({
  tone,
  reason,
  movesCount,
  perspective = 'player',
  hasReview = true,
}: {
  tone: GameOverTone;
  reason?: string;
  movesCount: number;
  perspective?: GameOverPerspective;
  hasReview?: boolean;
}): string {
  if (
    !hasReview ||
    movesCount === 0 ||
    reason === 'aborted' ||
    reason === 'noStart'
  ) {
    return 'Ready for another round whenever you are — start a rematch or pick a new setup.';
  }
  if (perspective === 'pass-and-play') {
    if (tone === 'draw') {
      return 'A close over-the-board draw! Open Game Review to see where either side had a hidden edge.';
    }
    return 'Great over-the-board battle! Open Game Review to walk through the turning points together.';
  }
  if (tone === 'win') {
    if (reason === 'checkmate' || reason === 'mate') {
      return 'Clean checkmate finish! Run Game Review to spot your sharpest tactics and key turning points.';
    }
    return 'Well played! Open Game Review to see your best moves and where you took control.';
  }
  if (tone === 'draw') {
    return 'A hard-fought draw! Open Game Review to see where either side had a hidden edge.';
  }
  return 'Even in a tough game, there’s real value in review. This is a good chance to see what stood out.';
}

/**
 * Lazily resolves the deepest recognized CC0 opening name from a finished game's
 * FEN list without pulling `positions.json` into the initial Home bundle.
 */
export function useGameOverOpening(
  open: boolean,
  initialFen: string | undefined,
  moveFens: readonly string[] | undefined,
): string | null {
  const [resolved, setResolved] = useState<{
    key: string;
    name: string | null;
  }>({ key: '', name: null });

  const isStandard = normalizeFenStart(initialFen) === STANDARD_START_KEY;
  const fensCount = moveFens?.length ?? 0;
  const lastFen = fensCount > 0 ? (moveFens?.[fensCount - 1] ?? '') : '';
  const lookupKey =
    open && isStandard && fensCount > 0 ? `${fensCount}:${lastFen}` : '';

  useEffect(() => {
    if (!lookupKey || !moveFens?.length) return;
    let cancelled = false;
    void loadOpeningIndex().then((index) => {
      if (cancelled || !index) return;
      let deepest: string | null = null;
      const limit = Math.min(moveFens.length, 32);
      for (let i = 0; i < limit; i++) {
        const hit = index.lookupOpeningPosition(moveFens[i]);
        if (hit?.name) deepest = hit.name;
      }
      setResolved({ key: lookupKey, name: deepest });
    });
    return () => {
      cancelled = true;
    };
  }, [lookupKey, moveFens]);

  return lookupKey && resolved.key === lookupKey ? resolved.name : null;
}
