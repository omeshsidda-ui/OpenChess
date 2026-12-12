# Review engine design

For appearance and navigation, use the [interface guide](../design/README.md) and [web design system](../../apps/web/DESIGN.md). This document describes how analysis becomes a review.

Distinguish [post-grading text](#coaching-depth-opening-context-and-recap), [temporary branch state](#branch-playback) and [visual hints](#visual-coaching). [Coach preferences and local speech](../../apps/web/src/ui/Coach.tsx) apply after grading. Speech defaults off and requires a browser-reported local English voice. Keep them in presentation so changing the coach cannot change analysis, grade, evidence or retry verdict. Read only the visible lesson and cancel pending speech before changing contexts.

## Current path from game to lesson

1. The [core](../../packages/core/src/index.ts) parses PGN/FEN and preserves a move tree. Nodes carry positions and parent/child relationships. Use SAN for display and UCI coordinates for engine moves.
2. The [worker interface](../../packages/engine-uci/src/index.ts) accepts a position, budget and optional history. Results carry White-centric centipawns or mate, depth and a principal variation. Preserve cancellation when the active game changes. A bare FEN cannot reconstruct repetition history.
3. The [reviewer](../../packages/review-engine/src/index.ts) maps centipawns to a 0–100 score with `100 / (1 + exp(-0.00368208 * cp))`. Mate is handled separately. It uses the paired played branch when eligible and falls back to adjacent positions. It calculates loss from the mover’s perspective, clips improvements to zero loss, and assigns the first legal engine choice zero loss when scores exist. A played checkmate supplies exact outcome evidence for the previous decision, which is evaluated even inside a named opening. Other book moves, unscored moves and sole legal replies are excluded from accuracy. The verified king-and-pawn lessons map a draw to 50 expected points and a loss to zero. Per-side accuracy averages `100 * exp(-loss / 20)` over eligible moves. Loss of at least seven percentage points qualifies a turning point.
4. The review report supplies up to two UCI continuations for a key decision. Each starts from the reviewed move’s parent and carries the source of its evidence. The played line uses the paired continuation when eligible, the legal prefix of the opponent’s PV, a played mate, or a verified tablebase example. The better line uses a legal alternative. A temporary move tree renders the line and is discarded when it closes.
5. The [app](../../apps/web/src/App.tsx) presents the report, replays lines, and stores reviews locally. Preserve saved games, share links, subpath hosting, and worker cancellation when introducing a new result format.

## Report and interface

The summary ranks moments by loss. Guided review visits key moves in mainline order. Use move IDs to connect both views. Board orientation affects coordinates, arrows and animation only. Keep White’s score, the mover’s loss in percentage points and each player’s accuracy distinct. An empty accuracy sample produces null. The Skills sheet displays existing report fields. New skill or phase judgments need evidence in the review layer.

## Proposed evolution

Match the paid Game Review input and board interactions under the [free, MIT-licensed OpenChess goal](../../AGENTS.md#game-review-work). Preserve legal moves and replay state as the flow changes. Compare candidate moves from the same position with comparable search budgets. Record engine identity, search effort and score perspective alongside candidate lines. Distinguish exact tablebase outcomes from approximate search. If deeper search reverses a judgment, surface the uncertainty and avoid a categorical lesson.

For each coaching claim, retain the played move, the alternative, the opponent’s reply and the shortest continuation that demonstrates the consequence. A fork detector can identify attacked targets. Claiming material gain also requires checking the defense and resulting balance. Replay from the correct starting position. Use a narrow factual explanation when the evidence supports only that.

Evaluate candidate retries before rewarding them. The first milestone uses exact endgame outcomes from three verified positions. For losing retries, both layouts step through a temporary line from the actual attempt to promotion. The suggested move is accepted in ordinary retry. Other legal attempts are left ungraded until a tolerance for approximate engine scores is validated. Keep analysis local by default and preserve compatibility when reading older persisted reports.

### Paired decisions, explanations and hints

During critical refinement the local search also scores the played root branch. For a matching move and depth of at least three, use the paired centipawn result and its continuation for loss and coaching. Retain adjacent scoring for old reports, mate scores and imported positions marked depth zero. The played branch may equal the best move. The optional [candidate set](../../packages/engine-uci/README.md#distinct-alternatives) stores local best, played and distinct second at a common completed depth. It travels with the saved evaluation. The scheduler can retain a provider line or deeper sweep independently of this set. Only compare scores inside the set. Special grades compare the previous and current rankings only when the result being graded agrees with the local best move, depth and score. Retry stays independent. These estimates remain sensitive to shallow search. A different legal mate in one succeeds in retry. Two optional hints identify a tactical goal or piece and then the origin square, with Reveal available throughout. A material explanation describes a legal line and discounts immediate recaptures. It makes no guarantee of forced gain against other defenses.

### Accuracy by phase

Use the position before each move. Opening covers full moves through 10, followed by middlegame. Endgame takes precedence once total non-pawn, non-king material reaches 20 points or less (knight and bishop 3, rook 5, queen 9). Promotions never reverse the boundary. Apply the existing accuracy formula only to scored non-book decisions with a choice. Show counts and suppress percentages with fewer than three samples per side and phase. This is an OpenChess convention. Estimated playing strength and special classifications need separate calibration.

### Evidence for later classifications

[Refinement](../../packages/review-engine/src/decision.ts) retains both positions around each of the four highest-loss decisions. It also inspects up to two extra best moves with attacked material or check evasions. Geometric attacks only prioritize search. An attack alone cannot establish that a capture is legal or a sacrifice works.

When the app supplies PGN tags on completion, the reviewer can attach diagnostic evidence to each refined decision. Require a matching parent FEN, played move and resulting position, a complete search at depth two or more, distinct ranked moves where available and legal continuations. Retain rating tag provenance, game result, opening and phase context, the opponent's previous move and actual next move. Each line records legal capture replies, checks, lowest material change and final material change from the mover's perspective. The recapture estimate is a heuristic. Unsearched replies remain ungraded. Older records without a parent FEN retain their previous grading path.

### Phase 2 initial gates

At depth four, independently search every reply to a unique first choice offering a piece. Retain each piece capture and the strongest other check, tactical and quiet response. An incomplete audit cannot authorize Brilliant. Require a two-point sustained material deficit or mating compensation. The runner-up bounds all safer alternatives from above. Require two consecutive rankings with a viable best (at least −50 cp) and no alternative at +180 cp for Brilliant. Great targets non-capture saves with alternatives at or below −180 cp or unique conversions after a ten-point opponent loss. Conversion Miss needs the prior error and a drop from at least +180 to at most +50 cp in both searches. These are experimental OpenChess heuristics. Rating calibration, delayed compensation and deeper defensive stability remain open.


### Phase 2 scoring and reporting

Use the documented 2, 5, 10 and 20 percentage-point boundaries on our existing logistic scale. Classify rounded loss with equality entering the higher band. Best requires the recommended move, a verified draw, a forced reply or an exact tied alternative across both rankings. A clipped zero alone remains Excellent. Keep the seven-point key and retry threshold independent of these bands. Append Great and Brilliant to ranked losses. Guided navigation uses chronological order.

Both rankings must be legal and the played move must match the recorded position. A previous error of at least ten percentage points can also enable Miss for dropping a roughly equal position (within 50 cp) to −180 cp or worse. The depth-four minimum for positive labels has one exception. Two completed passes must show the played move forcing mate while the next best move loses by mate. Mating highlights require the [second mate check](../../packages/engine-uci/README.md#special-judgment-evidence). A piece offer must be new or involve the moved piece. Reject early material recovery except for winning mate. Four plies can still miss a delayed recapture. Check-giving offers receive scheduling priority.

Phase grades use mean loss on the ordinary bands after three scored decisions. Phase accuracy averages move accuracy separately. [Experimental game rating](../../packages/review-engine/src/performance.ts) compares both sides in one game. Let n be the smaller eligible count. Let W and B be n times each side’s mean loss divided by 100 and E the White Elo expectation from both PGN ratings. Use (E + B) / (1 − E + W) as regularized performance odds. The prior has the weight of one expected point. Convert to a gap with 400 log10(odds) and split the gap around the PGN midpoint. Round each estimate to tens. The midpoint assumption prevents inferring absolute playing strength from a single game.

Require a finished result, a complete report, eight eligible decisions per side, two positive PGN ratings within 400 points, no BOT title and some measurable loss. No population was fitted. Pool, time control, opponent quality and search depth can bias this relative estimate. Missing estimates stay hidden. No estimate affects grades or user ratings.

### Phase 3 coaching evidence

[Critical lessons](../../packages/review-engine/src/critical.ts) consume the qualifying capture with the lowest mover score in the completed offer audit. Compare the principal reply if different, otherwise use the strongest stored non-capture when available. Keep their search depths separate. Show replays the acceptance, using the principal line for a matching mating continuation. Great compares the distinct runner-up and replays the first choice. Only a single legal reply warrants “forced”. Confirm game replies against the next FEN and regenerate SAN. Never turn a single engine line into a guarantee.

[Tactical ideas](../../packages/review-engine/src/tactics.ts) also apply to completed Best lines matching the actual child position and to missed recommendations. Check for absolute pins along a single unobstructed ray. Filter geometric fork targets through hypothetical legal captures with the attacking side to move and en passant cleared. Skewers require the king to move and the checking slider to take the screened piece in the replay. Discovered attacks require a new attack by a stationary slider and a demonstrated capture. These observations describe the supplied variation. They do not establish forced material gain or determine the grade.

[Defender lessons](../../packages/review-engine/src/defenders.ts) require a legal capture of the same target by the same attacker in the original position. For overload the sole recapturing piece must also be the only recapturer on the first square. Interference must block the defensive ray when compared with removing the intervening piece. Trapped-piece wording covers only moves by that piece. An intermediate check requires the verified preceding capture and a legal immediate recapture. Do not infer that the opponent had to enter the line.

### Quiet move explanations

[Positional ideas](../../packages/review-engine/src/position.ts) follow immediate tactics on a completed, matching Best line. They can also replace the generic recommendation on a loss. Describe the castled pawn shield, minor-piece development, open or half-open files, adjacent pawns, passers, king support and direct opposition. Compare king distances in king moves on an empty board using the larger coordinate difference. A passed pawn has no enemy pawn ahead on its own or either adjacent file. Suppress the claim when a friendly pawn is ahead on the file or en passant is available. Distance to promotion describes squares only.

[Prevention](../../packages/review-engine/src/defenders.ts) compares the same opponent capture after the played move and recommendation. Check for an unattacked retreat, capture of the attacker, loss of legality or a newly legal recapture. Do not claim this resolves unrelated threats. The coach consumes completed searches without changing scores or scheduling new searches.

### Coaching depth, opening context and recap

[Presentation](../../packages/review-engine/src/narration.ts) runs after grading. A matching remembered provider username selects the audience for both colors. Otherwise each move uses its mover’s PGN Elo. Valid numeric ratings below 1200 get a piece or check cue, 1200–1799 a reply question and 1800 or higher up to four plies in SAN. These are provisional OpenChess writing choices. Missing, malformed and BOT ratings retain neutral text. Prompts require an existing replay, prefer the recommendation, and skip forced moves and exact drawing exercises. No new searches.

[Opening tracing](../../apps/web/src/data/openings.ts) stops at the first edge missing from the pinned dataset. Track the last book move separately from the played-mate grading exception. The first departure is descriptive. [Local history](../../apps/web/src/data/openingHistory.ts) counts other finished saved games reaching the last named position, across move orders, both colors and all speeds. Match the same remembered user and provider, exclude the active ID, deduplicate identical trimmed PGNs and skip broken saves. Cancel the local worker on a context change. No history is sent to a server.

The summary uses the largest non-forced, non-book drop of at least seven expected-score percentage points and the first Great or Brilliant decision in chronological order. Count a reversal when White-centric displayed evaluations move between at least +100 and at most −100 centipawns. Neutral scores preserve the previous leader and missing scores reset it. These descriptive cutoffs are independent of grades. Checkmate is confirmed on the final board. Other outcomes use the PGN result when available. Incomplete reviews omit the recap.

### Branch playback

[Prepare a replay](../../apps/web/src/linePlayback.ts) by applying the whole legal sequence to a temporary immutable tree rooted one ply before the decision. Index zero is that parent. Show starts on the actual move and advances every 1.2 seconds unless reduced motion or the local motion setting disables autoplay. Best starts paused on the recommendation. Explicit Show plays from there. Select notation, arrow keys or step controls to pause and seek. At the final position Replay restarts from step one. Hide, Escape and mobile browser Back return to the original decision. A stale timer cannot advance a replacement branch.

[Best preview](../../packages/review-engine/src/preview.ts) derives a board fact or a concrete reply from the recommendation. Label a matching positive-depth parent PV score as a White-centric line estimate. Only show a mate distance when the replay, sign and distance agree. Count remaining mating moves from the preview. An exact drawing lesson supplies its own verdict. Do not transfer the played child's score or substitute a guess for missing data.

### Visual coaching

[Teaching marks](../../packages/review-engine/src/marks.ts) use legal moves from the displayed FEN. Orange outlines identify book moves and attack targets, red rings mark threatened captures and checked kings, dashed blue marks trace an opponent reply and green marks identify the alternative or continuation. Use the actual captured square for en passant. Interactive square names locate a coordinate without asserting that the displayed piece will still be there in a future position. Navigation clears the selection.

The separate engine layer shows the existing recommendation for the side to move on the displayed board. Collapse identical arrows to one while keeping coach squares independent. Hide both layers during retry and selection. Persist the two switches locally. Keep overlays noninteractive on the board and provide text descriptions.
