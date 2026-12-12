import { Chess, type Square } from 'chess.js';
import { parseGame as parsePgn, type ParseTree } from '@mliebelt/pgn-parser';

export interface MoveNode {
  id: string;
  parentId: string | null;
  children: readonly string[];
  fen: string;
  san: string | null;
  uci: string | null;
  comment?: string;
  nags?: readonly string[];
}

export interface MoveTree {
  rootId: string;
  nodes: Readonly<Record<string, MoveNode>>;
  tags: Readonly<Record<string, string>>;
}

type ParsedMove = ParseTree['moves'][number];

/** Parse a FEN position or a PGN game, retaining recursive annotation variations. */
export function parseGame(text: string): MoveTree {
  const input = text.trim();
  if (!input) throw new Error('Paste a PGN game or FEN position.');
  if (/^(?:[prnbqk1-8]+\/){7}[prnbqk1-8]+(?:\s|$)/i.test(input)) {
    const fen = new Chess(input).fen();
    return {
      rootId: 'root',
      nodes: {
        root: {
          id: 'root',
          parentId: null,
          children: [],
          fen,
          san: null,
          uci: null,
        },
      },
      tags: { SetUp: '1', FEN: fen },
    };
  }
  const game = parsePgn(input);
  const tags: Record<string, string> = {};
  for (const [key, value] of Object.entries(game.tags ?? {})) {
    if (typeof value === 'string') tags[key] = value;
    else if (
      (key === 'WhiteElo' || key === 'BlackElo') &&
      typeof value === 'number' &&
      Number.isSafeInteger(value) &&
      value > 0
    )
      tags[key] = String(value);
    else if (
      value &&
      typeof value === 'object' &&
      'value' in value &&
      typeof value.value === 'string'
    )
      tags[key] = value.value;
  }
  if (
    tags.Variant &&
    !/^(standard|chess|from position|fromposition)$/i.test(tags.Variant)
  ) {
    throw new Error('OpenChess currently supports standard chess games.');
  }
  const board = new Chess(tags.FEN || undefined);
  const rootId = 'root';
  const nodes: Record<string, MoveNode> = {
    [rootId]: {
      id: rootId,
      parentId: null,
      children: [],
      fen: board.fen(),
      san: null,
      uci: null,
      ...(game.gameComment?.comment
        ? { comment: game.gameComment.comment }
        : {}),
    },
  };
  let counter = 0;

  function addLine(moves: ParsedMove[], startId: string): void {
    let parentId = startId;
    for (const parsed of moves) {
      const parent = nodes[parentId];
      const position = new Chess(parent.fen);
      const move = position.move(parsed.notation.notation);
      if (!move) throw new Error(`Invalid move: ${parsed.notation.notation}`);
      const id = `n${++counter}`;
      nodes[id] = {
        id,
        parentId,
        children: [],
        fen: position.fen(),
        san: move.san,
        uci: `${move.from}${move.to}${move.promotion ?? ''}`,
        ...(parsed.commentAfter ? { comment: parsed.commentAfter } : {}),
        ...(parsed.nag?.length ? { nags: parsed.nag } : {}),
      };
      nodes[parentId] = { ...parent, children: [...parent.children, id] };
      for (const variation of parsed.variations ?? [])
        addLine(variation, parentId);
      parentId = id;
    }
  }
  addLine(game.moves, rootId);
  return { rootId, nodes, tags };
}

/** Return the first-child line, including the starting position. */
export function mainline(tree: MoveTree): MoveNode[] {
  const result: MoveNode[] = [];
  let id: string | undefined = tree.rootId;
  while (id) {
    const node: MoveNode | undefined = tree.nodes[id];
    if (!node) throw new Error(`Unknown node: ${id}`);
    result.push(node);
    id = node.children[0];
  }
  return result;
}

/** Add a legal UCI move as a variation, or follow an existing matching child. */
export function playMove(
  tree: MoveTree,
  nodeId: string,
  uci: string,
): { tree: MoveTree; nodeId: string } {
  const parent = tree.nodes[nodeId];
  if (!parent) throw new Error(`Unknown node: ${nodeId}`);
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci))
    throw new Error(`Invalid UCI move: ${uci}`);
  const board = new Chess(parent.fen);
  const move = board.move({
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: uci[4],
  });
  if (!move) throw new Error(`Illegal move: ${uci}`);
  const existing = parent.children.find((id) => tree.nodes[id]?.uci === uci);
  if (existing) return { tree, nodeId: existing };
  let counter = 1;
  while (tree.nodes[`n${counter}`]) counter++;
  const id = `n${counter}`;
  const node: MoveNode = {
    id,
    parentId: nodeId,
    children: [],
    fen: board.fen(),
    san: move.san,
    uci,
  };
  return {
    tree: {
      ...tree,
      nodes: {
        ...tree.nodes,
        [nodeId]: { ...parent, children: [...parent.children, id] },
        [id]: node,
      },
    },
    nodeId: id,
  };
}
