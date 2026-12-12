#include "position.h"
// Independent centipawn heuristics. Blend king safety into king activity as
// non-pawn material disappears. Keep tactical and positional scores below mate.
static const int value[] = {0, 100, 320, 335, 505, 950, 0};
static int insufficient(const Position *p) {
  int minors = 0, knights = 0, colors = 0;
  for (int a = 0; a < 120; a++) {
    if (!valid(a))
      continue;
    int piece = magnitude(p->board[a]);
    if (!piece || piece == KING)
      continue;
    if (piece == KNIGHT)
      knights++;
    else if (piece == BISHOP)
      colors |= 1 << ((a + (a >> 4)) & 1);
    else
      return 0;
    minors++;
  }
  return minors <= 1 || (!knights && colors != 3);
}
static int evaluate(const Position *p) {
  int score = 0, phase = 0, opening = 0, ending = 0;
  int pawns[2][10] = {0}, bishops[2] = {0};
  for (int a = 0; a < 120; a++) {
    int raw = p->board[a];
    if (!raw)
      continue;
    int side = raw > 0 ? 1 : -1, black = raw < 0;
    int file = a & 7, rank = black ? 7 - (a >> 4) : a >> 4;
    int central = 14 - magnitude(file * 2 - 7) - magnitude(rank * 2 - 7);
    int piece = magnitude(raw), bonus = 0;
    if (piece == PAWN) {
      pawns[black][file + 1] |= 1 << rank;
      bonus = rank * 3 + central;
      if ((file == 3 || file == 4) && rank >= 3 && rank <= 4)
        bonus += 14;
    } else if (piece == KING) {
      int shelter = 0;
      for (int dx = -1; dx <= 1; dx++) {
        int t = a + side * 16 + dx;
        if (valid(t) && p->board[t] == side * PAWN)
          shelter++;
      }
      opening += side * (shelter * 10 - central * 4 +
                         ((file <= 2 || file >= 6) && rank == 0 ? 24 : 0));
      ending += side * central * 5;
    } else {
      phase += piece == QUEEN ? 4 : piece == ROOK ? 2 : 1;
      if (piece == KNIGHT)
        bonus = central * 5 - 30;
      if (piece == BISHOP) {
        bonus = central * 2 - 12;
        bishops[black]++;
      }
      if (piece == ROOK && rank == 6)
        bonus += 20;
      if (piece == QUEEN)
        opening -= side * rank * 3;
      if (piece == BISHOP || piece == ROOK) {
        int mobility = 0;
        for (int i = piece == ROOK ? 0 : 4; i < (piece == ROOK ? 4 : 8); i++)
          for (int t = a + rays[i]; valid(t) && !p->board[t]; t += rays[i])
            mobility++;
        bonus += mobility * (piece == BISHOP ? 3 : 2);
      }
    }
    score += side * (value[piece] + bonus);
  }
  for (int c = 0; c < 2; c++) {
    int side = c ? -1 : 1;
    if (bishops[c] >= 2)
      score += side * 28;
    for (int f = 1; f <= 8; f++) {
      int mask = pawns[c][f];
      if (!mask)
        continue;
      if (mask & (mask - 1))
        score -= side * 14;
      if (!(pawns[c][f - 1] | pawns[c][f + 1]))
        score -= side * 12;
      int enemies = pawns[1 - c][f - 1] | pawns[1 - c][f] | pawns[1 - c][f + 1];
      for (int r = 6; r >= 1; r--)
        if (mask & (1 << r)) {
          if (!(enemies & ((1 << (7 - r)) - 1))) {
            score += side * r * r;
            ending += side * r * r * 3;
          }
          break;
        }
    }
  }
  if (phase > 24)
    phase = 24;
  score += (opening * phase + ending * (24 - phase)) / 24;
  return score * p->side + 8;
}
