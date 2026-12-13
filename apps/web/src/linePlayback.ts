import { playMove, type MoveTree } from '@openchess/core';
import {
  bestPreview,
  type CoachingLine,
  type Evaluation,
  type ReviewNode,
} from '@openchess/review-engine';

export type LinePlayback = {
  tree: MoveTree;
  ids: readonly string[];
  cursor: number;
  playing: boolean;
  source: CoachingLine['source'];
  title: string;
  exploring?: boolean;
  practice?: 'player' | 'engine';
  best?: { idea: string; score?: string };
};

// Build one private immutable branch. Selecting a step never follows a
// mainline sibling, even when a variation already exists in the PGN.
export function prepareLine(
  tree: MoveTree,
  nodes: readonly ReviewNode[],
  currentId: string,
  kind: 'played' | 'alternative',
  line: CoachingLine,
  autoplay: boolean,
  evaluation?: Evaluation,
): LinePlayback | undefined {
  const index = nodes.findIndex((n) => n.id === currentId);
  const parent = nodes[index - 1];
  if (!parent || !line.moves.length) return;
  const best =
    kind === 'alternative'
      ? bestPreview(nodes, index, line, evaluation)
      : undefined;
  if (kind === 'alternative' ? !best : line.moves[0] !== nodes[index].uci)
    return;
  const ids = [parent.id];
  let position = { tree, nodeId: parent.id };
  try {
    for (const move of line.moves) {
      position = playMove(position.tree, position.nodeId, move);
      if (position.tree.nodes[position.nodeId].uci !== move) return;
      ids.push(position.nodeId);
    }
  } catch {
    return;
  }
  return {
    tree: position.tree,
    ids,
    source: line.source,
    title: best ? 'Better line' : 'Played move',
    best,
    cursor: 1,
    playing: !best && autoplay && ids.length > 2,
  };
}

export function seekLine(
  line: LinePlayback,
  cursor: number,
  playing = false,
): LinePlayback {
  const next = Math.min(line.ids.length - 1, Math.max(0, cursor));
  return {
    ...line,
    cursor: next,
    practice: undefined,
    playing: playing && next < line.ids.length - 1,
  };
}
