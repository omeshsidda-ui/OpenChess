# Player-facing feature catalog

For the [free, MIT-licensed paid Game Review parity goal](../../../AGENTS.md#game-review-work), pair each acceptance scenario with its [screen and interaction checks](screens.md). Track paid-only capabilities even when access to reference evidence is pending. Verify every implemented feature without sign-in, payment or quotas.

The [expanded index](../reference/README.md) preserves these IDs. Its [comparison](../reference/comparison.md) is the current handoff. These 17 families organize discovery. They do not establish a coverage percentage. See the [ledger](sources.md) for original research, the 11 December help update, and the R1–R3 screenshot sets. See [O3](implementation-map.md) for current OpenChess code. No signed-in end-to-end comparison has been verified.

| ID / goal | Chess.com evidence | OpenChess baseline → acceptance scenario |
| --- | --- | --- |
| F01 Enter review | W and T in the [new ledger](../reference/evidence.md), entry and archive paths | Import or reopen game. Load a PGN with a custom starting position; preserve side to move, player names and selected ply. |
| F02 Generate or rerun | Published controls, exact defaults need a walkthrough | Progressive local sweep and refinement. Expose incomplete results, survive interruption, prevent late results from the previous game. |
| F03 Read accuracy | R2 shows accuracy, formula unknown | Per-side accuracy exists. Reconcile counts and show why accuracy is unavailable when no eligible moves exist. |
| F04 Learn opening | R3 shows a book move | Opening names and book labels exist. Preserve opening name when a known trap deserves a lesson. |
| F05 Understand move quality | R2 and R3 show grade symbols and labels | Book, Best, Excellent, Good, Inaccuracy, Mistake, Miss and Blunder are supported. Unscored moves have no grade. Brilliant and Great remain gaps. Verify thresholds at their boundaries. |
| F06 Jump to turning points | Published key moves, selection rules unknown | The chart and list open specific moves. Start review visits key moves in game order. Find decisive ply even when the opponent misses the punishment; avoid three lessons about one mistake. |
| F07 Inspect graph/line | R2 graph and R3 evaluation bar, gestures unknown | Graph, move navigation and PV support exist. Test Black orientation of scores, terminal mate, missing evaluation and legal alternate line. |
| F08 Understand the coach | C1, C2, R2, R3 and help | Show and Best replay available evidence. Skills displays move details. Skill recognition and coach audio remain gaps. Every material or mate claim must survive verification. |
| F09 Explore variations | Magnifier handoff published, return state unknown | Move tree and legal alternatives exist. Play a branch and return to the original ply and its coach text. |
| F10 Retry a decision | Published retry, alternate acceptance unknown | Three verified fixtures accept both draws and reject losses. Immediate mates are also accepted. Other alternatives remain ungraded. Test transfer to held-out positions. |
| F11 Ask for help or reveal | Mobile help mentions a retry hint, order unknown | Two optional hints and reveal are available. Validate reveal, exit and no early answer leakage. |
| F12 Finish/save/reopen | Archive reopening published, restored ply unknown | Browser-local save; immediate reopen exercised. Verify report version, restored position and whether recomputation is necessary. |
| F13 Share a position/review | Unverified payload/recipient scope | Share link encodes game/position. Open in clean profile under deployment subpath; verify recipient gets the intended board. |
| F14 See estimated performance rating | C2, R2 and Game Rating help | Missing from OpenChess. Calibrate on held-out games; explain uncertainty for short games. |
| F15 Compare phases | C2 and R2 advanced stats | Local phase accuracy and counts exist. Reference phase grading remains open. Stage assignment must be reproducible, include eligible move counts and handle games ending in the opening. |
| F16 Understand eligibility, cost, settings | Published controls, exact defaults need a walkthrough | Free local baseline. Time and memory budget should be measurable. Record unavailable input, unsupported variant and offline behavior. |
| F17 Continue learning | Skills, Takeaways and course handoffs are [documented](../reference/learning.md) | Proposed practice from a reviewed motif. Test transfer with unseen positions; keep game-specific review usable without an account. |

For screens, data owners and implementation dependencies follow [screens](screens.md), [implementation map](implementation-map.md), [scoring](scoring.md) and [coaching](coaching.md). Map newly observed capabilities to existing IDs or add a new one with evidence; avoid silently changing coverage denominators.
