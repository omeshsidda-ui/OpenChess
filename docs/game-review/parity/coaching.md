# Coaching, hints and retries

**F08–F11.** The iOS and Android publisher descriptions explicitly advertise reviewing games with a coach move by move. Their nearby description of receiving hints while playing the coach concerns a different activity. Chess.com’s mobile guide now confirms a hint in Game Review retry. Hint ordering, alternate-move acceptance and personalized wording still require observation. [Source ledger](sources.md)

## Current mobile controls

In [guided review](../../design/README.md#current-mobile-interface), Show maps to the played line and Best to the alternative. Disable each when its evidence is absent. Skills surfaces current move details. Retry starts from the parent position. Preserve the board rectangle and restore the original move on exit. Two optional hints and reveal are available. Skill recognition and the [reference Best → Show sequence](../reference/journey.md#the-branch-test) remain gaps.

## Evidence for a lesson

Store the reviewed parent position, played move, proposed improvement, strongest tested reply, line, consequence, confidence and source. Generate sentences only from claims the evidence supports. Replay every cited move. Check the natural defense before claiming that material is won. A fork can attack two targets yet fail to win either. A capture can be a sound sacrifice. A single legal line ending in mate supports “this line ends in mate”; a forced-mate claim needs stronger evidence about defenses.

| Position or event | Explanation the app can support | How to challenge it |
| --- | --- | --- |
| Fool’s Mate after 2.g4 | Black can play Qh4 mate. The f-pawn left f2 and g3 is empty, opening the diagonal to e1. | Replay every legal evasion in the resulting position. Compare the e4 control where Ke2 escapes. |
| Drawing-defense fixture | Black can preserve the draw with Kh6 or Kxg6. Capturing the pawn leaves bare kings. | Check the other king moves against the same tablebase, retaining mover perspective. |
| Quiet engine preference | Offer a legal comparison and indicate uncertainty when the advantage changes with search. | Challenge the suggestion with the most plausible defense; omit causal prose if the claim fails. |

## Retry interaction and decision rule

1. Save reviewed ply and selection. Reset to its parent; hide answer arrows and revealed variations. The first prompt identifies the player and concrete task, such as “Find a move that holds the draw.”
2. Validate legality first. Illegal input preserves state. For an exact position compare the candidate’s outcome with the best attainable outcome, including fifty-move semantics. A legal equivalent solution succeeds.
3. Outside exact coverage, compare the candidate and the best move under matching budgets. Re-search close calls; if inconclusive acknowledge the alternative and permit exploration. Do not grade a shallow disagreement as a definitive failure.
4. For a mistake, show the opponent’s concrete reply and allow another attempt. A staged hint can expose the threat, then the idea, then the move. Preserve an explicit reveal action and distinguish solved, revealed and skipped for learning metrics.
5. On exit or browser Back restore the original reviewed ply. After success let the player explore either verified continuation. Opening a move list, changing orientation or reopening a review should preserve the documented navigation behavior.

OpenChess credits the exact outcomes of the three verified drawing lessons. Elsewhere the suggested move and immediate mates succeed. Other legal moves stay ungraded. The browser suite covers replay, reveal, successful retry and Back. Test selected ply, board FEN and return location at every transition. [App implementation](../../../apps/web/src/App.tsx) · [Mobile browser suite](../../../tests/browser/mobile.cjs) · [Evidence and tests](pilot.md)

## Beyond parity

Track patterns across games only after individual claims are reliable. Use a similar unseen position to test whether a player learned the idea. A human-move model can propose realistic alternatives; verify those moves separately. A free local review should work with deterministic explanations; any optional model-generated prose must preserve the evidence-backed claim. [Existing research](../RESEARCH.md)
