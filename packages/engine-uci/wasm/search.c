#include "evaluate.h"
#include "position.h"

#define API(name) __attribute__((export_name(#name)))
__attribute__((import_module("env"), import_name("poll"))) extern int
poll(void);

enum { MATE = 100000, MAX_PLY = 96, HISTORY = 100, SLOTS = 65536 };
static Position root;
static Key positions[HISTORY + MAX_PLY];
static int prior, nodes, stopped;
static Move killers[MAX_PLY], pv[MAX_PLY][MAX_PLY];
static int length[MAX_PLY];
// Cache ordering only. Repetition counts, clocks and search windows can differ
// between paths reaching the same board, so never reuse scores or PVs here.
static Move ordering[SLOTS];

API(reset) void reset(void) {
  prior = 0;
  nodes = stopped = 0;
  __builtin_memset(killers, 0, sizeof killers);
  __builtin_memset(ordering, 0, sizeof ordering);
}
API(clear) void clear(int side, int rights, int ep, int clock) {
  root = (Position){.side = side, .rights = rights, .ep = ep, .clock = clock};
}
API(place) void place(int sq, int piece) { put(&root, sq, piece); }
API(remember) void remember(void) {
  if (prior >= HISTORY)
    __builtin_trap();
  positions[prior++] = key(&root);
}
API(line) Move line(int index) { return index < length[1] ? pv[1][index] : 0; }

static int drawn(const Position *p, int ply, Key hash) {
  if (p->clock >= 100 || insufficient(p))
    return 1;
  int count = 1, end = prior + ply;
  for (int i = end - 2; i >= 0 && end - i <= p->clock; i -= 2)
    if (positions[i] == hash && ++count >= 3)
      return 1;
  return 0;
}
static int priority(const Position *p, Move m, int ply, Move preferred) {
  if (m == preferred)
    return 50000;
  int victim = epCapture(p, m) ? PAWN : magnitude(p->board[to(m)]);
  if (victim || promotion(m))
    return 2000 + value[victim] * 10 + value[promotion(m)] -
           value[magnitude(p->board[from(m)])];
  return m == killers[ply] ? 1000 : 0;
}

static int search(const Position *p, int depth, int alpha, int beta, int ply,
                  int evasion) {
  // The ply guard also discards an incomplete iteration, never a static score
  // in check. Unwind normally on timeout so a reused instance restores its
  // stack.
  if (ply >= MAX_PLY || ((++nodes & 127) == 0 && poll())) {
    stopped = 1;
    return 0;
  }
  length[ply] = 0;
  int checked = check(p, p->side), quiet = depth <= 0 && !checked;
  Key hash = key(p);
  positions[prior + ply] = hash;
  int draw = drawn(p, ply, hash);
  if (draw && !checked)
    return 0;
  int best = quiet ? evaluate(p) : -MATE;
  List list;
  generate(p, &list);
  int rank[256], legal = 0;
  Move preferred = ordering[hash % SLOTS], winner = 0;
  for (int i = 0; i < list.count; i++)
    rank[i] = priority(p, list.moves[i], ply, preferred);
  for (int i = 0; i < list.count; i++) {
    int j = i;
    for (int k = i + 1; k < list.count; k++)
      if (rank[k] > rank[j])
        j = k;
    Move m = list.moves[j];
    list.moves[j] = list.moves[i];
    rank[j] = rank[i];
    int tactical = p->board[to(m)] || epCapture(p, m) || promotion(m);
    if (quiet && legal && !tactical && !evasion)
      break;
    Position child = *p;
    play(&child, m);
    if (check(&child, p->side))
      continue;
    legal = 1;
    if (draw)
      return 0;
    // Check at least one legal move before a stand-pat cutoff (stalemate).
    if (quiet) {
      if (best >= beta || depth <= -8)
        return best;
      if (best > alpha)
        alpha = best;
      if (!tactical && (!evasion || !check(&child, child.side)))
        continue;
    }
    int score = -search(&child, depth - 1, -beta, -alpha, ply + 1, checked);
    if (stopped)
      return 0;
    if (score > best) {
      best = score;
      winner = m;
      length[ply] = 1 + length[ply + 1];
      pv[ply][0] = m;
      __builtin_memcpy(&pv[ply][1], pv[ply + 1],
                       length[ply + 1] * sizeof(Move));
    }
    if (score > alpha)
      alpha = score;
    if (alpha >= beta) {
      if (!tactical)
        killers[ply] = m;
      break;
    }
  }
  if (!legal)
    return checked ? -MATE + ply : 0;
  if (winner)
    ordering[hash % SLOTS] = winner;
  return best;
}

// chess.js supplies a legal root move. Child scores use the same mate origin
// as the TypeScript fallback. Root ordering and completed iterations are
// shared.
API(branch) int branch(Move m, int depth, int beta) {
  stopped = 0;
  positions[prior] = key(&root);
  Position child = root;
  play(&child, m);
  int score = search(&child, depth, -MATE, beta, 1, check(&root, root.side));
  return stopped ? MATE + 1 : score;
}

static int countLeaves(const Position *p, int depth) {
  if (!depth)
    return 1;
  List list;
  generate(p, &list);
  int n = 0;
  for (int i = 0; i < list.count; i++) {
    Position child = *p;
    play(&child, list.moves[i]);
    if (!check(&child, p->side))
      n += countLeaves(&child, depth - 1);
  }
  return n;
}
API(perft) int perft(int depth) { return countLeaves(&root, depth); }

// Conservative veto for special grades. Try any other root move, including a
// quiet threat. Thereafter attackers search checks and check evasions only.
// Defenders always search ALL legal replies. A positive result proves mate,
// a negative result says nothing about longer or quieter wins.
static int forcingMate(const Position *p, int ply) {
  if (((++nodes & 127) == 0 && poll())) {
    stopped = 1;
    return 0;
  }
  const int attack = p->side == root.side;
  const int checked = check(p, p->side);
  Key hash = key(p);
  positions[prior + ply] = hash;
  const int draw = drawn(p, ply, hash);
  if ((draw || ply == 7) && (attack || !checked))
    return 0;
  int legal = 0;
  List moves;
  generate(p, &moves);
  for (int i = 0; i < moves.count; i++) {
    Position child = *p;
    play(&child, moves.moves[i]);
    if (check(&child, p->side))
      continue;
    legal = 1;
    // A legal defense rules out checkmate at this node.
    if (draw || ply == 7)
      return 0;
    if (attack && !checked && !check(&child, child.side))
      continue;
    int wins = forcingMate(&child, ply + 1);
    if (stopped || wins == attack)
      return wins;
  }
  return !attack && (legal || checked);
}

API(otherMate) int otherMate(Move excluded) {
  stopped = 0;
  positions[prior] = key(&root);
  List moves;
  generate(&root, &moves);
  for (int i = 0; i < moves.count; i++) {
    Move m = moves.moves[i];
    if (m == excluded)
      continue;
    Position child = root;
    play(&child, m);
    if (check(&child, root.side))
      continue;
    int wins = forcingMate(&child, 1);
    if (stopped)
      return -1;
    if (wins)
      return m;
  }
  return 0;
}
