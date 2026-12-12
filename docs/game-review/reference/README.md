# Paid Game Review research and engineering handoff

**12 December 2026 · 17 feature families · 80 indexed checks · 10 move labels**

For implementation, use the [engineering handoff](../NEXT-SESSION.md) and check [current status](../STATUS.md) for changes since this snapshot.

This is a public-evidence specification for an independent, free chess reviewer. It combines publisher material, earlier screenshot observations, a source inspection of OpenChess at [d40487a](https://github.com/omeshsidda-ui/OpenChess/tree/d40487ae05fb8345c30dc3640818d8bacb6716fb) and reproducible chess controls. The count includes unanswered tests and adjacent handoffs. It is not a percentage complete. **No signed-in paid end-to-end walkthrough or proprietary calibration was obtained.**

## Start here next session

1. Follow the [live handoff](../NEXT-SESSION.md#next-engineering-task) for current priorities. The [original comparison and order of work](comparison.md) began with distinct candidate moves and responses, now [implemented](../STATUS.md#distinct-candidates--12-december-2026). A comparison of the played move with the best move gives no runner-up when the player already found the best move.
2. For Brilliant or Great, read [judgments](judgments.md), then try the [sacrifice controls](trials.md#sacrifice-controls). Record a declined offer, a stronger defense and a non-sacrificing fallback. A legal tactic establishes what the pieces can do. Only a matched reference result establishes what the service called it.
3. For product behavior, walk through the [same game](trials.md#first-full-game-capture) with the [capture sheet](trials.md#capture-sheet), [branch test](journey.md#the-branch-test) and [retry trials](learning.md#retry-trials). Separate an owner’s paid review from a spectator reopening someone else’s game.
4. Check the [evidence register](evidence.md) before making a behavior claim. W and M mean the web and mobile help pages respectively. Other letter codes resolve there. Preserve dated disagreements and existing [research history](../parity/README.md).

## Find a feature

| IDs | What to look up | Reference |
| --- | --- | --- |
| F01–F02 | Game over, archives, external inputs, review generation, strength and reruns | [Entry](journey.md#entry-and-access) |
| F03, F06, F07 | Summary, game graph, turning points, move list, swipe, bubble and evaluation | [Highlights](journey.md#highlights-and-guided-review) |
| F04 | Opening history, course suggestions, repertoire deviations and study | [Opening stop](journey.md#highlights-and-guided-review) · [repertoire](learning.md#report-and-repertoire) |
| F05 | Best, Excellent, Good, Inaccuracy, Mistake, Blunder, Book, Great, Brilliant and Miss | [All labels](judgments.md) |
| F08 | Coaching, speech, visual marks, played and alternative continuations | [Explanations](learning.md) · [branch context](journey.md#the-branch-test) |
| F09, F13 | Self Analysis, variations, Explore, practice and sharing | [Handoffs](journey.md#handoffs-and-return) |
| F10–F12 | Retry, correct alternatives, help, exit, completion and reopening | [Attempt matrix](learning.md#retry-trials) · [finish](journey.md#highlights-and-guided-review) |
| F03, F14–F15 | CAPS2, Game Rating, phases and report interpretation | [Measurements](judgments.md#game-level-measurements) |
| F16 | Membership and per-surface configuration | [Access](journey.md#entry-and-access) · [settings](journey.md#preferences-to-capture) |
| F17 | Skills, points, mastery, Takeaways and adjacent history | [Progression](learning.md#skills--f17) · [report](judgments.md#game-level-measurements) |

## Reading the evidence

- **Published** means a linked publisher guide describes the behavior. A dated release is a historical claim unless independently confirmed in a current guide.
- **Observed** means a specific asset or run establishes the stated detail. R2 and R3 are stills. A button in a still cannot establish its response. OpenChess screenshots only document OpenChess.
- **Inferred** means a proposed explanation or engineering hypothesis. A numerical example, suggested search method or candidate test is not a recovered algorithm.
- **Unknown** means evidence is missing, conflicting, version-sensitive or gated. Never convert unknown to absent or matched. Preserve unavailable features and failed trials in the denominator.

### Coverage by surface

| Surface | Best evidence this pass | Next evidence |
| --- | --- | --- |
| Desktop web | W, T, S, V, U and historical releases | Authorized Diamond walkthrough including settings, takeover by Analysis, skill claim, report and completion |
| Narrow web | No matched paid mobile-browser run | Compare the same account and PGN under Safari and Chromium. Do not assume the app gesture model. |
| Native iOS | M, X, U, public store listing | Record app version, device, trial actions and actual controls separately. |
| Native Android | M, X, U, public store listing | Repeat at matching strength and note rollout differences. |
| OpenChess | [Prior release checks](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48924258769), [gallery](../../design/README.md) and desk review | Repeat with matched inputs. Physical device performance and learning outcomes remain open. |

## Updating this library with Antigravity

Run a small pilot first. Check available memory, CPU load and AGY allowance before assigning work. On the two-CPU VPS this pass used at most two low-priority, text-only AGY jobs at once. Use one if memory pressure grows. Save completed outputs outside the tree until reviewed. Keep app builds and browser automation out of documentation-only assignments.

Use the following reusable brief for one family at a time.

> Research only the assigned IDs and surface. Start from the linked evidence and report changes since its date. For each action give starting state, trigger, player-visible result, failure path, eligibility, source title, direct URL, section or verified timestamp, access date and open question. Separate current publication, historical evidence, direct observation and inference. Supply a counterexample and one paired trial. Flag inaccessible material. Return Markdown only. Do not edit files or infer a formula from screenshots.

Keep comparator discovery independent from code inspection. Have another pass challenge unsupported conclusions and suggest falsifiers. Reopen primary sources, replay chess examples, reject invented links and reconcile conflicts before merging. Preserve stable IDs, update the matrix and counts, then note remaining evidence in [STATUS](../STATUS.md). Use original descriptions and respect [provider conditions](evidence.md#releases-and-supplementary-evidence).
