# Game Review Calibration & Held-Out Fixtures

Dev/test-only reference fixtures for calibrating `@openchess/review-engine` and `@openchess/engine-uci`.

- **`calibration-games.json`** (16 games): Use freely while diagnosing and tuning `decision.ts`, `grading.ts`, `phases.ts`, `skills.ts`, `coaching.ts`, `worker.ts`, and `useAnalysis.ts`. Includes:
  - 11 historical/public-domain Brilliant sacrifice games across all sacrifice motifs:
    - Queen sacrifices (`levitsky-marshall-1912` `23...Qg3`, `lasker-thomas-1912` `11.Qxh7+`, `byrne-fischer-1956` `17...Be6`)
    - Rook / exchange / clearance sacrifices (`kasparov-topalov-1999` `24.Rxd4` & `25.Re7+`, `reshevsky-petrosian-1953` `25...Re6`, `reti-alekhine-1925` `26...Re3`)
    - Minor-piece sacrifices (`topalov-shirov-1998` `47...Bh3`, `lasker-bauer-1889` `15.Bxh7+` & `17.Bxg7`, `botvinnik-tal-1960` `21...Nf4`)
    - Multi-piece / cascading sacrifices (`anderssen-kieseritzky-1851` `18.Bd6` & `22.Qf6+`, `aronian-anand-2013` `16...Nde5` & `23...Be3`)
  - 5 CC0 Lichess Rapid games (`1093–1986` Elo) with Stockfish server evals (`evals=true`), Lichess White/Black accuracy & phase summaries (`accuracy=true`), and verified **Miss vs. Blunder** + clean-game checkpoints.
  - Honest Quick baseline on `feat/game-review-calibration`: `20/32` checkpoints (`20/20` on the original 8 games; `0/12` on the 8 added sacrifice games).
- **`heldout-games.json`** (8 games): **Do not inspect or tune thresholds against these until calibration is complete.** Run once at the end as a blind generalization check:
  - 5 historical/public-domain Brilliant sacrifice games (`morphy-duke-1858` `16.Qb8+`, `wei-yi-bruzon-2015` `22.Rxf7`, `colle-ohanlon-1930` `12.Bxh7+`, `nezhmetdinov-chernikov-1962` `12.Qxf6`, `rotlewi-rubinstein-1907` `22...Rxc3` & `23...Rd2`)
  - 3 CC0 Lichess Rapid games (`lichess-69ILQzjl`, `lichess-GSVXwHyN`, `lichess-g6hD8zLl`)
  - Honest Quick baseline on `feat/game-review-calibration`: `7/14` checkpoints (`7/9` on the original 4 games; `0/5` on the 4 added sacrifice games).

> **Note on Lichess `lichessJudgment`:** Lichess classifies moves into three negative buckets (`Inaccuracy`, `Mistake`, `Blunder`) and does not emit a separate `Miss` label. Checkpoints here tag verified `Miss` decisions where the opponent erred immediately prior and the player missed the punishment without collapsing into a losing position.
