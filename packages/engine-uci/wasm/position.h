#pragma once
// Internal search positions. chess.js owns game history and the legal root set.
// 0x88 coordinates start at a1. White pieces are positive, Black negative.
typedef unsigned long long Key;
typedef unsigned int Move;
typedef struct {
  signed char board[128];
  int king[2], side, rights, ep, clock;
  Key pieces;
} Position;
enum { PAWN = 1, KNIGHT, BISHOP, ROOK, QUEEN, KING };
static const int rays[] = {1, -1, 16, -16, 15, -15, 17, -17};
static const int jumps[] = {14, -14, 18, -18, 31, -31, 33, -33};
static int magnitude(int x) { return x < 0 ? -x : x; }
static int valid(int sq) { return !(sq & 0x88); }
static int from(Move m) { return m & 127; }
static int to(Move m) { return (m >> 7) & 127; }
static int promotion(Move m) { return m >> 14; }
static Move encode(int a, int b, int promo) {
  return a | (b << 7) | (promo << 14);
}
static int epCapture(const Position *p, Move m) {
  return to(m) == p->ep && magnitude(p->board[from(m)]) == PAWN;
}

// SplitMix64 finalizer. The key orders moves and tracks position occurrences.
// Cached moves must still pass generation and legality checks.
static Key mix(Key x) {
  x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
  x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
  return x ^ (x >> 31);
}
static Key key(const Position *p) {
  return p->pieces ^
         mix(2048 + (p->ep + 1) * 32 + p->rights * 2 + (p->side < 0));
}
static void put(Position *p, int square, int piece) {
  int old = p->board[square];
  if (old)
    p->pieces ^= mix((old + 7) * 128 + square);
  if (piece)
    p->pieces ^= mix((piece + 7) * 128 + square);
  p->board[square] = piece;
  if (magnitude(piece) == KING)
    p->king[piece < 0] = square;
}
static int attacked(const Position *p, int square, int by) {
  for (int i = 0; i < 8; i++) {
    int n = square + jumps[i];
    if (valid(n) && p->board[n] == by * KNIGHT)
      return 1;
    int d = rays[i];
    for (int t = square + d; valid(t); t += d) {
      int piece = p->board[t] * by;
      if (!piece)
        continue;
      if (piece == QUEEN || piece == (i < 4 ? ROOK : BISHOP))
        return 1;
      if (t == square + d &&
          (piece == KING || (piece == PAWN && magnitude(d + 16 * by) == 1)))
        return 1;
      break;
    }
  }
  return 0;
}
static int check(const Position *p, int side) {
  return attacked(p, p->king[side < 0], -side);
}
static int castleMask(int sq) {
  switch (sq) {
  case 0:
    return 2;
  case 7:
    return 1;
  case 112:
    return 8;
  case 119:
    return 4;
  default:
    return 0;
  }
}
// An en passant right changes repetition only when a legal capture exists.
static int capturable(const Position *p, int ep) {
  int side = p->side, victim = ep - 16 * side;
  for (int dx = -1; dx <= 1; dx += 2) {
    int a = victim + dx;
    if (valid(a) && p->board[a] == side * PAWN) {
      Position q = *p;
      put(&q, a, 0);
      put(&q, victim, 0);
      put(&q, ep, side * PAWN);
      if (!check(&q, side))
        return 1;
    }
  }
  return 0;
}
static void play(Position *p, Move m) {
  int a = from(m), b = to(m), piece = p->board[a], side = p->side;
  int pawn = magnitude(piece) == PAWN;
  p->clock = pawn || p->board[b] ? 0 : p->clock + 1;
  if (epCapture(p, m))
    put(p, b - side * 16, 0);
  p->rights &= ~(castleMask(a) | castleMask(b));
  if (magnitude(piece) == KING) {
    p->rights &= ~(side == 1 ? 3 : 12);
    if (magnitude(a - b) == 2) {
      int rook = b > a ? a + 3 : a - 4;
      put(p, rook, 0);
      put(p, (a + b) / 2, side * ROOK);
    }
  }
  put(p, a, 0);
  put(p, b, promotion(m) ? promotion(m) * side : piece);
  p->side = -side;
  p->ep = -1;
  if (pawn && magnitude(a - b) == 32 && capturable(p, (a + b) / 2))
    p->ep = (a + b) / 2;
}

typedef struct {
  Move moves[256];
  int count;
} List;
static void add(List *list, Move m) {
  if (list->count >= 256)
    __builtin_trap();
  list->moves[list->count++] = m;
}
static void pawnMove(List *list, int a, int b) {
  if ((b >> 4) == 0 || (b >> 4) == 7) {
    for (int piece = QUEEN; piece >= KNIGHT; piece--)
      add(list, encode(a, b, piece));
  } else
    add(list, encode(a, b, 0));
}
// Generate pseudo-legal moves. play() followed by check() filters pins and
// evasions.
static void generate(const Position *p, List *list) {
  list->count = 0;
  int side = p->side;
  for (int a = 0; a < 120; a++) {
    if (!valid(a))
      continue;
    int piece = p->board[a] * side;
    if (piece <= 0)
      continue;
    if (piece == PAWN) {
      int b = a + side * 16;
      if (!valid(b))
        continue;
      if (!p->board[b]) {
        pawnMove(list, a, b);
        if ((a >> 4) == (side > 0 ? 1 : 6) && !p->board[b + side * 16])
          add(list, encode(a, b + side * 16, 0));
      }
      for (int dx = -1; dx <= 1; dx += 2) {
        int t = b + dx;
        if (valid(t) && (p->board[t] * side < 0 || t == p->ep))
          pawnMove(list, a, t);
      }
      continue;
    }
    if (piece == KING && p->rights && a == (side > 0 ? 4 : 116) &&
        !check(p, side)) {
      for (int d = -1; d <= 1; d += 2) {
        int rook = d > 0 ? a + 3 : a - 4;
        if ((p->rights & castleMask(rook)) && p->board[rook] == side * ROOK &&
            !p->board[a + d] && !p->board[a + 2 * d] &&
            (d > 0 || !p->board[a - 3]) && !attacked(p, a + d, -side))
          add(list, encode(a, a + 2 * d, 0));
      }
    }
    for (int i = piece == BISHOP ? 4 : 0; i < (piece == ROOK ? 4 : 8); i++) {
      int d = piece == KNIGHT ? jumps[i] : rays[i];
      for (int t = a + d; valid(t); t += d) {
        if (p->board[t] * side > 0)
          break;
        add(list, encode(a, t, 0));
        if (p->board[t] || piece == KNIGHT || piece == KING)
          break;
      }
    }
  }
}
