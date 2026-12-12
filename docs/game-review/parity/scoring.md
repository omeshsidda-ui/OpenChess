# Scoring, labels and accuracy

**F03–F07, F14–F15.** A review answers three distinct questions: how the position changed, how difficult the move was for a human, and how well one player performed over the game. Keep their data separately. Chess.com advertises an estimated game rating and stage assessments on Android. The [published loss bands](../reference/judgments.md) are known. Production search, endpoint ties, special thresholds, rating calibration and aggregation remain unknown. [Source ledger](sources.md)

## Reproduce the OpenChess baseline

The score is White-centric. Ordinary centipawns map to `s(cp) = 100 / (1 + exp(-0.00368208 × cp))`. Mate uses a separate representation. Use a matching played centipawn branch at the same completed depth of at least three when available, otherwise compare adjacent positions from the mover’s perspective, clamp loss below at zero, round to two decimals, and give the first legal PV choice zero loss when both scores exist. Book membership overrides the label except on the decision immediately before a played checkmate. The three exact drawing fixtures use zero loss for a draw and 50 points for a loss. The Miss check handles a verified missed mate in one with at least seven points of loss and additional reply checks. The [special checks](../DESIGN.md#phase-2-scoring-and-reporting) cover Brilliant, Great, stable equal choices and Miss after a lost chance to win or hold. Otherwise cut at 2, 5, 10 and 20 percentage points for excellent/good/inaccuracy/mistake/blunder. Best and unscored are handled separately. A non-book loss ≥7 enters the turning-point list. Positive highlights follow these losses. Exclude sole legal replies from accuracy and phase samples. Eligible per-move accuracy is `100 exp(-loss/20)`; take the arithmetic mean per player. With zero eligible moves return null. These are OpenChess conventions. [Implementation](../../../packages/review-engine/src/index.ts)

## Independent comparison

Lichess’s public model uses a bounded centipawn-to-win-percentage curve. In its pinned implementation, a nonpositive percentage-point loss gives 100; a positive loss d gives approximately `clamp(103.1668101 exp(-0.04354415 d) - 3.1669247 + 1, 0, 100)`. The +1 is its uncertainty allowance. It combines a volatility-weighted mean with a harmonic mean for game accuracy. Thus rounding, clamping and aggregation matter even when two systems use a similar underlying curve. Treat it as a baseline to benchmark. [Lichess implementation](https://github.com/lichess-org/lila/blob/444375493f955e8863cc39b6780a456183a8d3a0/modules/analyse/src/main/AccuracyPercent.scala) · [Score mapping](https://github.com/lichess-org/scalachess/blob/19e9ef9fb99d2bb4dff8968d733335850f4a99d1/core/src/main/scala/eval.scala)

## Proposed analysis contract

Store position/history, mover, engine build/network, budget, score type and perspective, candidate UCI move, legal continuation, search effort and provenance. Evaluate the played move and multiple candidate alternatives from the same root at comparable budgets. Keep exact result, search mate, numeric estimate and missing data distinguishable. For W/D/L probabilities, expected points are P(win) + ½P(draw). A numerical centipawn mapping fitted to one population needs empirical calibration before it can predict human outcomes in another population.

For ordinary labels fit loss thresholds on a training split stratified by rating and time control. Keep entire games together. For great moves or sacrifices test additional properties such as acceptable alternatives, material temporarily offered, compensation and plausibility. A temporary material deficit alone is insufficient. For phase results publish the phase boundary and move counts. For a performance estimate disclose input population, uncertainty and sample size; suppress the estimate when evidence is thin. No verified Chess.com formula is available here.

## Regression cases

- Mirrored mover perspectives produce the same loss and retry verdict. Forced recaptures and equally drawing alternatives receive suitable credit.
- For check versus mate, independently replay both fixtures in [pilot.md](pilot.md). A board in check with one legal defense can never be displayed as terminal mate.
- Exercise exactly 1, 3, 7 and 15 points of loss, undefined scores, all-book games, provider/local score disagreement, mate zero, and labels that reverse after deeper search.
- Preserve the opening name on the corrected pilot while exposing the decisive tactical loss. Opening provenance and move merit must be able to coexist.
- Compare frozen versions with class confusion matrices, ordinal agreement and calibration curves. Inspect false severe labels by rating and time control. Agreement with a competitor is a compatibility metric; use legal outcomes and independent judgments to score correctness.
