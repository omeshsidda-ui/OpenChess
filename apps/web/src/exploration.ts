import { Chess } from 'chess.js';
import { useEffect, useState } from 'react';
import { playMove, type MoveTree } from '@openchess/core';
import { createEngine, type PositionEval } from '@openchess/engine-uci';
import { readReviewStrength, reviewBudgets } from './reviewStrength';
import type { LinePlayback } from './linePlayback';

export function startExploration(tree: MoveTree, id: string): LinePlayback {
  return {
    tree,
    ids: [id],
    cursor: 0,
    playing: false,
    source: 'engine',
    title: 'Explore position',
    exploring: true,
  };
}

export function exploreMove(line: LinePlayback, uci: string): LinePlayback {
  const { tree, nodeId } = playMove(line.tree, line.ids[line.cursor], uci);
  if (tree.nodes[nodeId].uci !== uci)
    throw new Error('Invalid variation move.');
  return {
    ...line,
    tree,
    ids: [...line.ids.slice(0, line.cursor + 1), nodeId],
    cursor: line.cursor + 1,
    practice:
      line.practice === 'player'
        ? 'engine'
        : line.practice === 'engine'
          ? 'player'
          : undefined,
  };
}

export function historyTo(tree: MoveTree, id: string) {
  const moves: string[] = [];
  for (
    let node = tree.nodes[id];
    node.parentId;
    node = tree.nodes[node.parentId]
  ) {
    if (node.uci) moves.push(node.uci);
  }
  return moves.reverse();
}

function describe(line: LinePlayback, score: PositionEval) {
  if (!score.pv.length) {
    if (score.mate === 0) return { message: 'Checkmate.', terminal: true };
    if (score.depth === 0 && score.cp === 0) {
      const board = new Chess(line.tree.nodes[line.tree.rootId].fen);
      for (const uci of historyTo(line.tree, line.ids[line.cursor]))
        board.move(uci);
      if (board.isDraw()) return { message: 'Draw.', terminal: true };
    }
    return { message: 'No line available.' };
  }
  const notation: string[] = [];
  let tree = line.tree;
  let nodeId = line.ids[line.cursor];
  for (const move of score.pv.slice(0, 5)) {
    ({ tree, nodeId } = playMove(tree, nodeId, move));
    notation.push(tree.nodes[nodeId].san!);
  }
  return { message: 'Engine line · ' + notation.join(' ') };
}

export function useExploration(active?: LinePlayback) {
  const [result, setResult] = useState<{
    line: LinePlayback;
    score?: PositionEval;
    message: string;
    terminal?: boolean;
  }>();
  useEffect(() => {
    if (!active) {
      setResult(undefined);
      return;
    }
    const { tree, ids, cursor } = active;
    const id = ids[cursor];
    const moves = historyTo(tree, id);
    if (active.practice === 'player') {
      const board = new Chess(tree.nodes[tree.rootId].fen);
      for (const uci of moves) board.move(uci);
      const terminal = board.isGameOver();
      setResult({
        line: active,
        terminal,
        message: terminal
          ? board.isCheckmate()
            ? 'Checkmate.'
            : 'Draw.'
          : 'Your move.',
      });
      return;
    }
    const engine = createEngine();
    const controller = new AbortController();
    const { signal } = controller;
    void engine
      .evaluate(tree.nodes[id].fen, {
        startFen: tree.nodes[tree.rootId].fen,
        moves,
        budgetMs: reviewBudgets[readReviewStrength()].refine,
        depth: 18,
        signal,
      })
      .then((score) => {
        if (!signal.aborted)
          setResult({ line: active, score, ...describe(active, score) });
      })
      .catch(() => {
        if (!signal.aborted)
          setResult({
            line: active,
            message: 'Local analysis unavailable. You can still try moves.',
          });
      })
      .finally(() => engine.dispose());
    return () => {
      controller.abort();
      engine.dispose();
    };
  }, [active]);
  return active && result?.line === active ? result : undefined;
}
