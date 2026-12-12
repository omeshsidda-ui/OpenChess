# Review screens, transitions and layouts

Match the paid Chess.com Game Review experience in free, MIT-licensed OpenChess. Use the [design guide](../../design/README.md) for visual decisions. The evidence table and wireframes below document the initial investigation.

## Comparison protocol

For each screen ID, link the feature IDs and [source evidence](sources.md). Record platform, version, paid tier, date, viewport, orientation, theme, game, ply and board orientation. Add IDs for newly observed screens. Keep platform variants separate.

- Compare paired views for entry, loading, partial results, summary, ordinary moves, mistakes, hints, replay, retry success and failure, completion, reopening and errors.
- Compare content order, board bounds, controls, labels, typography, color, spacing and overlays. Record each difference and the expected result.
- Exercise taps, drag, scrolling, stepping, transitions, cancellation and Back. Verify timing from recordings or live interaction. A still image cannot establish motion.
- Mark each comparison matched, different or unverified. Record free access and OpenChess branding as intentional differences. Verify keyboard and reduced-motion behavior separately.

## Mobile comparison · 11 December 2026

The eight supplied 588 × 1280 captures show the iOS interface. App version, tier and effective viewport are unconfirmed. Do not publish personal details from the originals. At 390px width their proportions suggest 12px gutters, approximately 63px history rows and a 54px primary action including its lower edge.

| State | Evidence and implementation | Outstanding difference |
| --- | --- | --- |
| S1 Home | Photo 7. [OpenChess Home](../../design/screens/home.png) uses a centered wordmark, illustrated review action, import shortcuts and a fixed lower action. | Three tabs, original art and review-only content. |
| S1 History | Photo 1. Search, compact saved rows and a review star. | OpenChess stores both players and their scores. Imports do not always identify which side the user played. |
| S1 Settings and import | Photos 2–3 inform list navigation. Photo 4 shows profile grouping. | Account, premium and social sections omitted. Provider and PGN forms need direct comparison. |
| S2–S6 Review | Photos 5, 6 and 8 show computer play, live play and matchmaking. They inform board, player and coach presentation. | Paid review layout, timing, gestures, completion and retry remain unverified. |

## S2 summary comparison · 11 December 2026

A second set of portrait screenshots shows OpenChess before the update (1–2) and the upper and lower Game Review summary (4 and 3, 625 × 1280 dark mobile captures). Platform, build, subscription tier and effective viewport are unconfirmed. The games differ, so these images establish layout only.

The [updated summary](../../design/screens/summary.png) and [expanded breakdown](../../design/screens/summary-expanded.png) show the Scholar’s Mate sample in Chromium at 390 × 844. The coach, graph, player columns, centered move badges and fixed action follow the reference. OpenChess uses local pawn artwork, outlines the higher accuracy and shows a turning point explanation. The chart shortcut opens the starting position and the gear opens review options. Skills, Brilliant, Great, game rating and phase grades remain gaps. The lower section shows key moves and observed game counts. No locked stats or new game action.

## S3 guided review comparison · 12 December 2026

The supplied reference shows 1.e4 from Black’s perspective in dark portrait mode. The 625 × 1280 image places the board at y=367, equivalent to 229px at 390px wide. The [Chromium capture](../../design/screens/guided-book.png) at 390 × 799 places the 390px square at y=229. The reference platform, tier, build and full game are unknown. The sample shares the position and orientation. Its score is +0.09 versus +0.38 in the reference. The coach, piece artwork, wording and move list shortcut differ. Skills shows available move details only. Timing and gestures remain unverified against the reference.

The paired OpenChess screenshot shows 5.Bd2 from White’s perspective. Reconstructed 1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 c5 5.Bd2 cxd4 6.Nb5 for layout testing. At 375 × 667 the board remained at x=0, y=166.6875 with side 375 through the first nine plies, the move list, Back and injected long feedback. The suggested reply varied from the old screenshot. This comparison does not establish scoring parity.

## Initial evidence

| Surface | Chess.com evidence | OpenChess evidence |
| --- | --- | --- |
| Desktop web | Entry and help retrieval blocked (C4); no completed session | Existing desktop workspace and browser smoke suite, O1 |
| Narrow web | No signed-in phone browser walkthrough | 390 × 844 pilot O2; prior Chromium suite also checks 375 × 667 |
| Native iOS | C1 describes coaching; no observed native controls, gestures, tier or screen order | Web product; real Safari verification outstanding |
| Native Android | C2 describes coaching, game rating and stage review; layout unobserved | Web product; physical Android behavior unverified |

## Baseline screen graph

Games/import (S1) → loading/summary (S2) → guided decision (S3) → retry (S4) or move list/variation (S5). Back from S4/S5 restores S3 at the originating ply. Finish → summary → games → reopen (S6). Desktop can show summary, selected position and line together. A change in pane need not be a new route.

| State / features | Content and primary action | Alternate, failure and recovery |
| --- | --- | --- |
| S1 Entry · F01, F16 | Game list, import dialog, provider or PGN/FEN. Open selected game. | Reject malformed input with a reason; keep input editable. Cancel restores focus to opener. |
| S2 Summary · F02–F07, F14–F15 | Players, opening, progress, accuracy, graph, move breakdown and key moments. Start review. Mark phase/rating extensions as proposed. | Display missing values distinctly. Cancellation or superseding game cannot inherit stale results. Key selection opens the exact ply. |
| S3 Guided · F04–F11 | Move and verdict, one-line consequence, board with orientation, player details in Skills, move strip, primary action. Retry on a teachable mistake. | No key moments: still step manually. Terminal position: stop forward movement. Legal lines must start from the displayed FEN. |
| S4 Retry · F10–F11 | Position immediately before mistake, instruction, move input, optional reveal. Preserve reviewed ply. | Invalid move, losing alternative, successful equivalent, promotion, reveal and exit have distinct feedback. Browser Back restores S3. |
| S5 Explore · F07, F09, F13 | Move list or side line; select or play legal move. Support keyboard stepping and touch targets. | Close overlay without losing context; expose a clear route back to mainline. Verify aria names and focus restoration. |
| S6 Finish/reopen · F12, F17 | Summary, saved game; proposed practice continuation. | Reopen with old saved format or no cached evaluations. Clarify which information travels in a share link. |

## Historical OpenChess wireframes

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

Check desktop, 390 × 844 and 375 × 667. Keep navigation reachable and the board square. Test portrait and landscape, both themes, long names, promotion, keyboard navigation and Back.
