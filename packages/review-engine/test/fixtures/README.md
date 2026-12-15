# Game Review Calibration & Held-Out Fixtures

Dev/test-only reference fixtures for calibrating `@openchess/review-engine` and `@openchess/engine-uci`.

- **`calibration-games.json`** (8 games): Use freely while diagnosing and tuning `decision.ts`, `grading.ts`, `phases.ts`, `skills.ts`, `coaching.ts`, `worker.ts`, and `useAnalysis.ts`. Includes:
  - 3 public-domain/historical sacrifice classics (`levitsky-marshall-1912` `23...Qg3`, `lasker-thomas-1912` `11.Qxh7+`, `topalov-shirov-1998` `47...Bh3`)
  - 5 CC0 Lichess Rapid games (`1093–1986` Elo) with Stockfish server evals (`evals=true`), Lichess White/Black accuracy & phase summaries (`accuracy=true`), and verified **Miss vs. Blunder** + clean-game checkpoints.
- **`heldout-games.json`** (4 games): **Do not inspect or tune thresholds against these until calibration is complete.** Run once at the end as a blind generalization check (`morphy-duke-1858`, `lichess-69ILQzjl`, `lichess-GSVXwHyN`, `lichess-g6hD8zLl`).

> **Note on Lichess `lichessJudgment`:** Lichess classifies moves into three negative buckets (`Inaccuracy`, `Mistake`, `Blunder`) and does not emit a separate `Miss` label. Checkpoints here tag verified `Miss` decisions where the opponent erred immediately prior and the player missed the punishment without collapsing into a losing position.
