# Review engine design

For appearance and navigation, use the [interface guide](../design/README.md) and [web design system](../../apps/web/DESIGN.md). This document describes how analysis becomes a review.

## Current path from game to lesson

1. The [core](../../packages/core/src/index.ts) parses PGN/FEN and preserves a move tree. Nodes carry positions and parent/child relationships. Use SAN for display and UCI coordinates for engine moves.
2. The [worker interface](../../packages/engine-uci/src/index.ts) accepts a position, budget and optional history. Results carry White-centric centipawns or mate, depth and a principal variation. Preserve cancellation when the active game changes. A bare FEN cannot reconstruct repetition history.
3. The [reviewer](../../packages/review-engine/src/index.ts) maps centipawns to a 0–100 score with `100 / (1 + exp(-0.00368208 * cp))`. Mate is handled separately. It uses the paired played branch when eligible and falls back to adjacent positions. It calculates loss from the mover’s perspective, clips improvements to zero loss, and assigns the first legal engine choice zero loss when scores exist. A played checkmate supplies exact outcome evidence for the previous decision, which is evaluated even inside a named opening. Other book moves and unscored moves are excluded from accuracy. The verified king-and-pawn lessons map a draw to 50 expected points and a loss to zero. Per-side accuracy averages `100 * exp(-loss / 20)` over eligible moves. Loss of at least seven percentage points qualifies a turning point.
4. The review report supplies up to two UCI continuations for a key decision. Each starts from the reviewed move’s parent and carries the source of its evidence. The played line uses the paired continuation when eligible, the legal prefix of the opponent’s PV, a played mate, or a verified tablebase example. The better line uses a legal alternative. A temporary move tree renders the line and is discarded when it closes.
5. The [app](../../apps/web/src/App.tsx) presents the report, replays lines, and stores reviews locally. Preserve saved games, share links, subpath hosting, and worker cancellation when introducing a new result format.

## Report and interface

The summary ranks moments by loss. Guided review visits key moves in mainline order. Use move IDs to connect both views. Board orientation affects coordinates, arrows and animation only. Keep White’s score, the mover’s loss in percentage points and each player’s accuracy distinct. An empty accuracy sample produces null. The Skills sheet displays existing report fields. New skill or phase judgments need evidence in the review layer.

## Proposed evolution

Match the paid Game Review input and board interactions under the [free, MIT-licensed OpenChess goal](../../AGENTS.md#game-review-work). Preserve legal moves and replay state as the flow changes. Compare candidate moves from the same position with comparable search budgets. Record engine identity, search effort and score perspective alongside candidate lines. Distinguish exact tablebase outcomes from approximate search. If deeper search reverses a judgment, surface the uncertainty and avoid a categorical lesson.

For each coaching claim, retain the played move, the alternative, the opponent’s reply and the shortest continuation that demonstrates the consequence. A fork detector can identify attacked targets. Claiming material gain also requires checking the defense and resulting balance. Replay from the correct starting position. Use a narrow factual explanation when the evidence supports only that.

Evaluate candidate retries before rewarding them. The first milestone uses exact endgame outcomes from three verified positions. For losing retries, both layouts step through a temporary line from the actual attempt to promotion. The suggested move is accepted in ordinary retry. Other legal attempts are left ungraded until a tolerance for approximate engine scores is validated. Keep analysis local by default and preserve compatibility when reading older persisted reports.

### Paired decisions, explanations and hints

During critical refinement the local search also scores the played root branch. For a matching move and depth of at least three, use the paired centipawn result and its continuation for loss and coaching. Retain adjacent scoring for old reports, mate scores and imported positions marked depth zero. The played branch may equal the best move. The optional [candidate set](../../packages/engine-uci/README.md#distinct-alternatives) stores local best, played and distinct second at a common completed depth. It travels with the saved evaluation. The scheduler can retain a provider line or deeper sweep independently of this set. Only compare scores inside the set. No grading or retry rule reads the runner-up. These estimates remain sensitive to shallow search. A different legal mate in one succeeds in retry. Two optional hints identify a tactical goal or piece and then the origin square, with Reveal available throughout. A material explanation describes a legal line and discounts immediate recaptures. It makes no guarantee of forced gain against other defenses.

### Accuracy by phase

Use the position before each move. Opening covers full moves through 10, followed by middlegame. Endgame takes precedence once total non-pawn, non-king material reaches 20 points or less (knight and bishop 3, rook 5, queen 9). Promotions never reverse the boundary. Apply the existing accuracy formula only to scored non-book decisions. Show counts and suppress percentages with fewer than three samples per side and phase. This is an OpenChess convention. Estimated playing strength and special classifications need separate calibration.

### Evidence for later classifications

[Refinement](../../packages/review-engine/src/decision.ts) retains both positions around each of the four highest-loss decisions. It also inspects up to two extra best moves with attacked material or check evasions. Geometric attacks only prioritize search. An attack alone cannot establish that a capture is legal or a sacrifice works.

When the app supplies PGN tags on completion, the reviewer can attach diagnostic evidence to each refined decision. Require a matching parent FEN, played move and resulting position, a complete search at depth two or more, distinct ranked moves where available and legal continuations. Retain rating tag provenance, game result, opening and phase context, the opponent's previous move and actual next move. Each line records legal capture replies, checks, lowest material change and final material change from the mover's perspective. The recapture estimate is a heuristic. Unsearched replies remain ungraded. Older records without a parent FEN retain their previous grading path.

### Phase 2 initial gates

At depth four, independently search every reply to a unique first choice offering a piece. Retain each piece capture and the strongest other check, tactical and quiet response. An incomplete audit cannot authorize Brilliant. Require a two-point sustained material deficit or mating compensation. The runner-up bounds all safer alternatives from above. Require two consecutive rankings with a viable best (at least −50 cp) and no alternative at +180 cp for Brilliant. Great targets non-capture saves with alternatives at or below −180 cp or unique conversions after a ten-point opponent loss. Conversion Miss needs the prior error and a drop from at least +180 to at most +50 cp in both searches. These are experimental OpenChess heuristics. Rating calibration, delayed compensation and deeper defensive stability remain open.
