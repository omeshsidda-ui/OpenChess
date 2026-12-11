# Player-facing feature catalog

For the [free, MIT-licensed paid Game Review parity goal](../../../AGENTS.md#game-review-work), pair each acceptance scenario with its [screen and interaction checks](screens.md). Track paid-only capabilities even when access to reference evidence is pending. Verify every implemented feature without sign-in, payment or quotas.

Snapshot and evidence keys are in [sources.md](sources.md). This is a discovery inventory. Of 17 capability families, publisher text directly confirms three (F08, F14, F15). The other 14 are investigation and implementation targets. The denominator counts our families, not all capabilities in the competitor. No signed-in cross-product behavior has been verified. OpenChess status here refers to the inspected snapshot.

| ID / goal | Chess.com evidence | OpenChess baseline → acceptance scenario |
| --- | --- | --- |
| F01 Enter review | C4, unverified entry rules | Import or reopen game. Load a PGN with a custom starting position; preserve side to move, player names and selected ply. |
| F02 Generate or rerun | C4, limits/settings unknown | Progressive local sweep and refinement. Expose incomplete results, survive interruption, prevent late results from the previous game. |
| F03 Read accuracy | Help lead; formula and screen unverified | Per-side accuracy exists. Reconcile counts and show why accuracy is unavailable when no eligible moves exist. |
| F04 Learn opening | Unverified | Opening names and book labels exist. Preserve opening name when a known trap deserves a lesson. |
| F05 Understand move quality | C4, exact categories unverified | Best/excellent/good/inaccuracy/mistake/blunder/book/unscored in code. Record special-label candidates such as great, brilliant, forced and missed opportunity separately until confirmed. Verify thresholds at their boundaries. |
| F06 Jump to turning points | Unverified | Loss-ranked keys. Find decisive ply even when the opponent misses the punishment; avoid three lessons about one mistake. |
| F07 Inspect graph/line | Unverified current surfaces | Graph, move navigation and PV support exist. Test Black orientation of scores, terminal mate, missing evaluation and legal alternate line. |
| F08 Understand the coach | C1 + C2, publisher-described | Coach text exists; replay the evidence and test a natural defense. Every material or mate claim must survive verification. |
| F09 Explore variations | Unverified handoff to analysis | Move tree and legal alternatives exist. Play a branch and return to the original ply and its coach text. |
| F10 Retry a decision | Unverified competitor eligibility/standards | Single-best-move comparison. Accept either drawing move in T1 and reject all three losing ones. |
| F11 Ask for help or reveal | In-play coaching hints in C1/C2 cannot establish Game Review hint stages | Reveal exists on mobile; staged hints are proposed. Validate reveal, exit and no early answer leakage. |
| F12 Finish/save/reopen | Unverified competitor persistence | Browser-local save; immediate reopen exercised. Verify report version, restored position and whether recomputation is necessary. |
| F13 Share a position/review | Unverified payload/recipient scope | Share link encodes game/position. Open in clean profile under deployment subpath; verify recipient gets the intended board. |
| F14 See estimated performance rating | C2 Android release note; iOS/web unknown | Missing from inspected report. Calibrate on held-out games; explain uncertainty for short games. |
| F15 Compare phases | C2 Android release note; iOS/web unknown | Phase assessment missing from inspected report. Stage assignment must be reproducible, include eligible move counts and handle games ending in the opening. |
| F16 Understand eligibility, cost, settings | C4; quotas/depth/tier unverified | Free local baseline. Time and memory budget should be measurable. Record unavailable input, unsupported variant and offline behavior. |
| F17 Continue learning | Adjacent lessons, bots, live coach and puzzles are separate products until an in-review transition is observed | Proposed practice from a reviewed motif. Test transfer with unseen positions; keep game-specific review usable without an account. |

For screens, data owners and implementation dependencies follow [screens](screens.md), [implementation map](implementation-map.md), [scoring](scoring.md) and [coaching](coaching.md). Map newly observed capabilities to existing IDs or add a new one with evidence; avoid silently changing coverage denominators.
