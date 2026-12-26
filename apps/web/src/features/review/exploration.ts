import { Chess } from 'chess.js';
import { useEffect, useRef, useState } from 'react';
import { playMove, type MoveTree } from '@openchess/core';
import { createEngine, type PositionEval } from '@openchess/engine-uci';
import { readReviewStrength, reviewBudgets } from '@/shared/lib/reviewStrength';
import type { LinePlayback } from './linePlayback';
import {
  isOnlineGameActive,
  useOnlineGameActive,
} from '@/features/play-online/lichess/onlineGameLock';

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
  // Keep the compiled worker warm across a variation, including practice.
  const session = useRef<ReturnType<typeof createEngine> | null>(null);
  const onlineLocked = useOnlineGameActive();
  const exploring = !!active && !onlineLocked;
  useEffect(() => {
    if (!exploring) return;
    session.current = createEngine();
    return () => {
      session.current?.dispose();
      session.current = null;
    };
  }, [exploring]);
  const [result, setResult] = useState<{
    line: LinePlayback;
    score?: PositionEval;
    message: string;
    terminal?: boolean;
  }>();
  useEffect(() => {
    if (!active || onlineLocked || isOnlineGameActive()) {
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
    const engine = session.current;
    if (!engine) {
      setResult(undefined);
      return;
    }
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
        if (!signal.aborted && !isOnlineGameActive())
          setResult({ line: active, score, ...describe(active, score) });
      })
      .catch(() => {
        if (!signal.aborted && !isOnlineGameActive())
          setResult({
            line: active,
            message: 'Local analysis unavailable. You can still try moves.',
          });
      });
    return () => controller.abort();
  }, [active, onlineLocked]);
  return active && !onlineLocked && result?.line === active
    ? result
    : undefined;
}
