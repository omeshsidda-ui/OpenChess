# Game Review parity research · 10 December 2026

**Current priority** — Our first priority is full parity with Chess.com’s paid Game Review, screen by screen and action by action, under the OpenChess name. Make the entire experience free to everyone, open source and MIT-licensed, with no subscription, account requirement or review quota. The dated findings below describe the original investigation.

**First engineering finding:** importing Fool’s Mate in OpenChess preserved the opening name but classified every move as book. The player reached Finish review without being shown why 2.g4 loses. The pilot records the original behavior. The [current handoff](../STATUS.md) tracks the shipped trap fix and five-move retry lesson. [Pilot and fixtures](pilot.md)

| Read this | Use it to |
| --- | --- |
| [Feature catalog](features.md) and [source ledger](sources.md) | Trace 17 candidate player outcomes to evidence, implementation status and acceptance checks. |
| [Screens](screens.md) | Build and verify entry, summary, guided review, retry, exploration and completion against the corresponding paid screens and transitions. |
| [Scoring](scoring.md) and [coaching](coaching.md) | Separate position strength, difficulty, correctness and explanation; handle equivalent alternatives and uncertainty. |
| [Implementation map](implementation-map.md) | Locate code and dependencies, reproduce the opening-trap failure, then extend retry. |
| [Evaluation](evaluation.md) | Compare same-game outcomes on correctness, lesson usefulness, device behavior and cost. |

**Coverage.** Six Luna research assignments covered product scope, screens, scoring, coaching, implementation and evaluation. The lead ran the browser, public-source checks and independent rules/tablebase probes. The follow-up UX audit removed unsupported platform-layout inferences. The chess audit corrected a false mate, confirmed root-move perspective and distinguished unavailable accuracy from a bad numeric score. The lead prioritized lesson selection over adding retry to the first move.

Three of 17 feature families have direct publisher descriptions in the retrieved material. Two of four comparator platform categories have publisher evidence (native iOS and Android); zero of four have a directly observed signed-in walkthrough. One clean OpenChess browser pilot exercised import, summary, guided review, exit and reopen. Quality relative to Chess.com has not been measured. The paid desktop/narrow-web and native walkthroughs remain the largest evidence gap. Use the [capture procedure](sources.md) to extend this snapshot. [Research plan](../PARITY-RESEARCH-PLAN.md) · [Next task](../STATUS.md)

The [December 11 coaching pilot](pilot.md#replayable-coaching-pilot) includes the public game fixture, the verified OpenChess replay, and links to Chess.com’s current official help. Use the [current handoff](../STATUS.md) for the remaining same-game and player comparison work.
