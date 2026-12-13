# Game Review

**Phase 5 is next.** Retry now compares attempts locally. Explore supports private variations, practice against the local engine and position links. Coaching includes personalized text, replay, teaching marks, coach preferences, optional local speech and mobile bubble controls. See the [current checkpoint](STATUS.md#current-checkpoint) and [five-phase plan](ROADMAP.md#five-implementation-phases).

Use the [open resource guide](RESEARCH.md) before implementing a feature. It identifies the shipped resources, compact datasets, comparison tools and licensing boundaries for each area.

See [current progress](../../PROGRESS.md) for priorities and the [Skills brief](NEXT-SESSION.md) for implementation details. For feature details use the [paid review reference](reference/README.md), [feature comparison](reference/comparison.md) and [matched review workbook](reference/trials.md).

Our first priority is full parity with Chess.com’s paid Game Review, screen by screen and action by action, under the OpenChess name. Make the entire experience free to everyone, open source and MIT-licensed, with no subscription, account requirement or review quota. Follow the [design guide](../design/README.md) and track [screen fidelity](parity/screens.md) alongside feature coverage, chess correctness and teaching quality.

For interface work, start with the [current screen gallery](../design/README.md#current-mobile-interface), [visual system](../../apps/web/DESIGN.md) and [web guide](../../apps/web/AGENTS.md). The summary and guided reviewer share a title but have different layouts. Preserve the [fixed board](../design/README.md#fixed-board-contract) through every guided transition.

Reviews run locally. A useful lesson identifies a decision, shows what the opponent can do, lets the player try a defense, and credits other sound moves.

Read the [parity research findings](parity/README.md) for the source ledger, feature catalog, screen designs, scoring model, observed failures and verified fixtures. Use the [parity research plan](PARITY-RESEARCH-PLAN.md) to coordinate feature discovery, screen specifications, and comparative quality tests.

The first verified lessons cover a named opening ending in mate and three endgames with two drawing defenses apiece. Start with [current status](STATUS.md) for the handoff and next task. Read [review engine design](DESIGN.md) before changing the analysis contract, [research](RESEARCH.md) when selecting data or dependencies, and [the roadmap](ROADMAP.md) for milestone acceptance criteria. The [session log](../../SESSION_LOG.md) records completed work and decisions across sessions.

Keep the handoff short enough to read before opening the code. For a completed change, name the player-visible outcome, link the implementation or fixture, record the checks actually run and their limits, and replace the next task. Keep proposed capabilities on the roadmap until evidence supports marking them shipped.
