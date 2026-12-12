# What a grade measures

[Research index](README.md) · [Evidence register](evidence.md) · [Position pack](trials.md) · [Current OpenChess formulas](../parity/scoring.md)

Keep separate records for the position evaluation, the quality of a decision, the quality of a game, and the estimated strength of its player. Changing one need not move the others in lockstep. This chapter describes published behavior and test designs. It contains no recovered proprietary formula.

## Ordinary classification · F05

G describes a rating-sensitive expected outcome on a 0–1 scale. For research, call the mover’s values before and after the decision E₀ and E₁. A drop of 0.10 is ten percentage points. Compare both values from the **same player’s** perspective. An engine score in centipawns is a different quantity. The following are the limits printed in G, converted to percentage points. W and M identify all ten labels. Each row is a separate observation target.

| ID | Grade | Published loss limits | Test that separates similar cases |
| --- | --- | --- | --- |
| F05.01 | Best | 0 to 0 | Compare engine first choice with another move that rounds to the same displayed score. Record ties and forced replies. |
| F05.02 | Excellent | 0 to 2 | Alternative preserving the advantage. Distinguish display rounding, zero loss and true near-equality. |
| F05.03 | Good | 2 to 5 | Similar modest losses by both colors. Compare the same material change in balanced and decisive positions. |
| F05.04 | Inaccuracy | 5 to 10 | Quiet concession without a hanging piece. Record whether it earns a key moment and retry. |
| F05.05 | Mistake | 10 to 20 | Compare an avoidable concession against failing to punish an opponent error. Test competition with Miss. |
| F05.06 | Blunder | 20 to 100 | Compare material loss, mating reply and a quiet losing pawn ending. Check the older consequence condition in H. |
| F05.07 | Book | Theory, no numeric interval | Same position via different move orders, a known trap, book exit and re-entry. Preserve the opening name separately. |
| F05.08 | Great | Critical decision | Compare the only adequate defense against two draws and against a single legal move. See below. |
| F05.09 | Brilliant | Sound exceptional sacrifice | Compare an offered piece, an exchange, an ordinary recapture and a sacrifice with ample safe wins. |
| F05.10 | Miss | Failed conversion after an opportunity | Keep the opponent’s preceding move and the strongest missed reply. Compare missing mate, missing material and retaining another clear win. |

The published intervals meet at 0, 2, 5, 10 and 20. G does not settle equality, clipping, rounding before classification, missing ratings or precedence. Include a negative raw difference from search noise and an overlap between numeric and special grades. Probe both sides of each boundary and exact equality in an independent model. A rounded bar value cannot identify an exact threshold. Example arithmetic only: 0.64 → 0.51 loses 13 points. That falls inside the ordinary Mistake band before any special rule. It says nothing about which engine scores map to those values.

### Brilliant · F05.09

**Published.** G describes a best or near-best piece sacrifice. The resulting position must remain viable and the player must lack an overwhelmingly winning fallback without the move. The sacrifice standard varies with player strength. B includes rook-for-minor exchanges, checking and quiet offers, promotion ideas and repeated declined rook offers for stalemate. Its older explanation calls for a uniquely good endgame move while allowing multiple good opening or middlegame moves. Treat that phase distinction as a dated claim awaiting fresh examples.

**Evidence needed for one candidate**

1. Save parent FEN, history, mover, rating source, phase source, legal moves and the actual move. Retain the strongest *other* move even if the played move ranked first. A winning evaluation before the move may depend entirely on this move.
2. Identify what is offered, where it can be taken and by whom. Include an exposed different piece, a deflection, a promotion and en passant. Check legality including king exposure. A geometric attack alone cannot show a valid capture.
3. Compare taking, declining and intermediate forcing replies. Record the shortest line for each, material before, trough and stabilized balance, eventual compensation and stronger defenses. If the opponent chose a losing line, replay that separately.
4. Compare the strongest non-sacrificing alternative and other plausible moves under like search conditions. Record rank, score difference and stability across deeper runs. Rank two may be losing. A third equally good move can be missed by a two-line search.
5. Record the actual publisher grade if observed. Otherwise leave it unknown. Pawn-only offers, temporary losses, required material value, forced exchanges, opening membership, trivial mate, multiple labels and exact rating tolerance remain open.

**Falsifiers.** A queen apparently en prise but protected by a pin, an equal trade mistaken for a gift, a throw in a lost position, several routine wins, and a forced recapture each challenge a different shortcut. The [Légal pair](trials.md#sacrifice-controls) holds the apparent queen offer constant while changing a defensive resource.

### Great · F05.08

G describes critical saves, breakthroughs and unique good choices with rating-sensitive generosity. B specifically describes an opponent’s error enabling the turnaround. Inspect **three positions**: before the opponent’s move, immediately after it and after the answer. In a perfect minimax search a side cannot improve its value by choosing better than its own optimum. A swing measured solely from before to after the hero’s move can therefore miss the event.

| Situation | Control | Record |
| --- | --- | --- |
| Losing → opponent errs → draw secured | Same advantage surrendered but player fails to save | Capture the best defensive resource and value of the runner-up. |
| Equal → opponent errs → win converted | Compare multiple straightforward winning replies | Separate conversion from uniqueness. |
| Only adequate move among many legal moves | One legal evasion, automatic recapture, or several equivalent moves | Count legal choices and sound choices separately. |
| Saving sacrifice | Saving quiet move | Observe collision with Brilliant, Best and Book. |

No universal second-line gap or definition of “only good” follows from the examples. One legal move is a useful control, not a confirmed exclusion.

### Miss, Blunder and Book · F05.10, F05.06, F05.07

G relates Miss to wasting an opponent’s mistake and describes rating-dependent outcome bands. H’s earlier description also covers neglected tactics and mates. Collect cases where the win disappears, a second win remains, the winning opportunity predated the last move, and the opponent fails to punish the miss. A played reply and the best available punishment answer different questions.

H describes a material-or-mate condition for Blunder and curation of opening lines. G provides numeric bands. Neither establishes an exhaustive precedence order. Pair quiet losing moves with material losses of comparable size. Compare a recognized opening ending in mate with a one-square escape. Record theory status, grade, accuracy inclusion and first key move independently. Do not treat an opening name as proof that every move deserves Book.

## Game-level measurements

| ID | Published behavior | Open experiment and output |
| --- | --- | --- |
| F03.3 Accuracy | A describes CAPS2 on a 0–100 scale with most scores around 50–95. W separates accuracy from playing strength. | Record each displayed value and precision. Compare forced lines, all-book games, a single catastrophe, repeated small losses and many moves after a decisive error. Report missingness, per-side absolute error, signed bias and tails. The distribution is neither a clamp nor a formula. |
| F14.1 Game Rating | R compares game quality to expectations at the player’s level. The example has Blitz ratings 2404 and 2391 with game estimates 2650 and 2200 respectively. Large rating gaps can distort bot comparisons. | Keep baseline, rating pool, opponent, time control, game length, rating difference and bot flag. Compare similar accuracy at different baselines and vice versa. Record display units, rounding, floors and availability. Do not regress to the player’s actual rating and call that a match. |
| F15.1 Phase assessment | H historically showed classification symbols for opening, middlegame and endgame with accuracy on hover. R2 establishes some lower-summary statistics. | Record icon, tooltip or tap, phase boundaries if visible, missing phases, both players and minimum move count. Include one-ply and custom-start games. Vary early queen trade, long theory and promotion separately. A phase’s absent value differs from zero. |
| F17.1 Takeaways | U describes web strengths and weaknesses across openings, tactics, strategy and endgames with the full set for Diamond. | Capture themes, examples, links and tier differences. Keep these distinct from three chronological phases and five Skills categories. |

## Numerical traps for the next session

- Warnings about search strength apply before comparing any grades. Save the same position at quick, completed and deeper settings. Record a changed recommendation separately from a changed grade given the same recommendation.
- Keep White-centric engine values and mover-centric loss in different fields. Preserve terminal mate zero, winning mate, losing mate, repetition history and unknown evaluations. A forced line ending in a faster mate need not change the game outcome.
- The [current local model](../parity/scoring.md) uses a fixed logistic transform and internal cutoffs of 1, 3, 7 and 15 points. It has no demonstrated correspondence to G’s rating-conditioned scale. Swapping cutoffs alone cannot validate the result.
- A missing second line, shallow search or unverified rating limits what can be concluded. Record an abstention separately from a negative label. Store the raw alternative, depth, node or time budget, search source and PV before fitting any parameters.
- Measure special-class precision and recall separately. An all-ordinary classifier can achieve high overall agreement on a corpus with few sacrifices. Include natural prevalence and an enriched challenge set, and report them separately.
