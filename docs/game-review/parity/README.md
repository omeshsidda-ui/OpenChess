# Game Review parity research

For the next implementation session, start with the [current handoff](../NEXT-SESSION.md). Keep historical observations tied to their original builds.

The [December 12 reference](../reference/README.md) expands this catalog with 80 individual checks, source conflicts, matched trials and a refreshed [implementation comparison](../reference/comparison.md).

Start with the [shipped behavior](../STATUS.md), [screen comparisons](screens.md) and [current implementation map](implementation-map.md). The 10 December investigation below predates the mobile redesign, coaching replay and expanded drawing fixtures.

**Current priority** — Our first priority is full parity with Chess.com’s paid Game Review, screen by screen and action by action, under the OpenChess name. Make the entire experience free to everyone, open source and MIT-licensed, with no subscription, account requirement or review quota. The dated findings below describe the original investigation.

In the initial pilot, importing Fool’s Mate in OpenChess preserved the opening name but classified every move as book. The player reached Finish review without being shown why 2.g4 loses. The pilot records the original behavior. The [current handoff](../STATUS.md) tracks the shipped trap fix and three verified drawing lessons. [Pilot and fixtures](pilot.md)

| Read this | Use it to |
| --- | --- |
| [Feature catalog](features.md) and [source ledger](sources.md) | Trace 17 candidate player outcomes to evidence, implementation status and acceptance checks. |
| [Screens](screens.md) | Build and verify entry, summary, guided review, retry, exploration and completion against the corresponding paid screens and transitions. |
| [Scoring](scoring.md) and [coaching](coaching.md) | Separate position strength, difficulty, correctness and explanation; handle equivalent alternatives and uncertainty. |
| [Implementation map](implementation-map.md) | Locate current code and identify the remaining checks for each feature. |
| [Evaluation](evaluation.md) | Compare same-game outcomes on correctness, lesson usefulness, device behavior and cost. |

**Coverage.** Six Luna research assignments covered product scope, screens, scoring, coaching, implementation and evaluation. The lead ran the browser, public-source checks and independent rules/tablebase probes. The follow-up UX audit removed unsupported platform-layout inferences. The chess audit corrected a false mate, confirmed root-move perspective and distinguished unavailable accuracy from a bad numeric score. The lead prioritized lesson selection over adding retry to the first move.

On 10 December, publisher listings covered three of the 17 families across iOS and Android. The initial OpenChess browser pilot exercised import, summary, guided review, exit and reopen. The [ledger](sources.md) adds later help articles and supplied mobile screenshots. Quality relative to Chess.com and signed-in end-to-end behavior on all four comparator platforms remain unverified. Use the [capture procedure](sources.md#capture-needed-for-the-next-evidence-update) to extend the evidence. [Research plan](../PARITY-RESEARCH-PLAN.md) · [Next task](../STATUS.md)

The [December 11 coaching pilot](pilot.md#replayable-coaching-pilot) includes the public game fixture, the verified OpenChess replay, and links to Chess.com’s current official help. Use the [current handoff](../STATUS.md) for the remaining same-game and player comparison work.
