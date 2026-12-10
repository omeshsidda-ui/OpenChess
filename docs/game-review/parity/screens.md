# Review screens, transitions and layouts

IDs below specify the OpenChess experience and the observation script for Chess.com. Publisher descriptions confirm functions, not pixel placement. These original wireframes follow [Match Report](../../design/README.md).

| Surface | Chess.com evidence | OpenChess evidence |
| --- | --- | --- |
| Desktop web | Entry and help retrieval blocked (C4); no completed session | Existing desktop workspace and browser smoke suite, O1 |
| Narrow web | No signed-in phone browser walkthrough | 390 × 844 pilot O2; prior Chromium suite also checks 375 × 667 |
| Native iOS | C1 describes coaching; no observed native controls, gestures, tier or screen order | Web product; real Safari verification outstanding |
| Native Android | C2 describes coaching, game rating and stage review; layout unobserved | Web product; physical Android behavior unverified |

## Screen graph

Games/import (S1) → loading/summary (S2) → guided decision (S3) → retry (S4) or move list/variation (S5). Back from S4/S5 restores S3 at the originating ply. Finish → summary → games → reopen (S6). Desktop can show summary, selected position and line together. A change in pane need not be a new route.

| State / features | Content and primary action | Alternate, failure and recovery |
| --- | --- | --- |
| S1 Entry · F01, F16 | Game list, import dialog, provider or PGN/FEN. Open selected game. | Reject malformed input with a reason; keep input editable. Cancel restores focus to opener. |
| S2 Summary · F02–F07, F14–F15 | Players, opening, progress, accuracy, graph, move breakdown and key moments. Start review. Mark phase/rating extensions as proposed. | Display missing values distinctly. Cancellation or superseding game cannot inherit stale results. Key selection opens the exact ply. |
| S3 Guided · F04–F11 | Move and verdict, one-line consequence, board with orientation and player labels, move strip, primary action. Retry on a teachable mistake. | No key moments: still step manually. Terminal position: stop forward movement. Legal lines must start from the displayed FEN. |
| S4 Retry · F10–F11 | Position immediately before mistake, instruction, move input, optional reveal. Preserve reviewed ply. | Invalid move, losing alternative, successful equivalent, promotion, reveal and exit have distinct feedback. Browser Back restores S3. |
| S5 Explore · F07, F09, F13 | Move list or side line; select or play legal move. Support keyboard stepping and touch targets. | Close overlay without losing context; expose a clear route back to mainline. Verify aria names and focus restoration. |
| S6 Finish/reopen · F12, F17 | Summary, saved game; proposed practice continuation. | Reopen with old saved format or no cached evaluations. Clarify which information travels in a share link. |

## Layout specifications

```text
Desktop — simultaneous context
[Game / opening]                          [Import] [Share] [Theme]
[Black player]                            [Summary · graph · accuracy]
[Eval rail | board + highlights]          [Selected move · verdict]
[White player]                            [Consequence and playable reply]
[Previous | current SAN | next]           [Retry] [Move list / variation]
```

```text
390 × 844 — guided decision                 Retry
[Back | Game Review | More]                [Back | Find a better move]
[Verdict · SAN]                            [Prompt / optional hint]
[One concrete consequence]                 [Parent position · no answer arrow]
[Eval / player / board / player]           [Select piece → destination]
[Move strip]                               [Feedback / alternate line]
[Retry mistake | Next | Moves]             [Exit retry | Reveal move]
```

At 375 × 667 keep navigation reachable, let long text scroll, and preserve a square board. Test portrait and landscape, both themes, long names, promotion overlay, keyboard-only navigation and Back. Avoid adding a second dominant action on a mistake. Use the actual [selected visual study](../../design/iphone-studies/match-report.png) as the color/type reference. Verify each Chess.com platform with the same screen IDs while allowing different structures. [Evidence ledger](sources.md)
