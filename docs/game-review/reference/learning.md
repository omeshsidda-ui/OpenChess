# Coaching, retry and learning

[Research index](README.md) · [Evidence register](evidence.md) · [Review journey](journey.md) · [Matched trials](trials.md)

## What the player learns

| ID | Evidence-backed requirement | Record to evaluate quality |
| --- | --- | --- |
| F08.5 | W and M distinguish the game recap from per-move feedback. H describes naming pieces and explaining created, permitted or prevented threats. | Record addressed player, move, target square, idea, opponent reply, recommendation and evidence line. Separate a description of what occurred from a claim that something was forced. |
| F08.6 | W offers demonstrations tied to an idea such as a fork or loss. H describes interacting with highlighted text. V describes automatic marks. | On the same move capture initial marks, hover, click, tap, Show, Best and return. Check each mark still refers to a piece or square on the displayed board. |
| F08.7 | W and C describe selecting a coach by avatar and changing voice settings. M says muting retains text. Hiding the avatar preserves analysis. | Record available choices per device, mute and avatar as separate preferences, narration on manual steps, interruption during Next, replay, reopening, language and fallback. No evidence that changing voice changes grading. |
| F08.8 | V distinguishes visual coaching from the engine’s suggested move. Multiple arrows and squares can coexist. | Compare a non-best move and a best move under all four options below. Identify the source of each annotation even if colors coincide. |
| F08.9 | M describes the hypothetical evaluation and explanation after Best. W describes the score after a successful retry. | Record the position, side, unit, sign and displayed precision. Check a Black move and a mating line. Do not assume both widgets use the same convention. |

**Published visual meanings, V.** Green may illustrate a better idea, red a danger, orange the core concept or theory, and blue the opponent’s plan. Squares share those meanings. A second green channel indicates the engine recommendation when the move was inferior. These are generally described roles. Use independent accessible shapes, text and artwork.

| Coach layer | Best layer | Check |
| --- | --- | --- |
| Off | Off | Neither teaching marks nor recommended arrow. Record treatment of ordinary move highlights separately. |
| On | Off | Coach concepts can still include green. |
| Off | On | Look for a recommendation independent of concept marks. |
| On | On | Record overlap, sequencing, orientation and whether the same arrow is duplicated. |

### Evaluating explanations

Use the same position and hide product identity from reviewers. Mark each claim correct, incorrect or unverifiable. Require a legal line or a board fact for each tactical claim. For a fork, verify both targets, then check whether a defense saves both. For a material loss, include the recapture and any intermediate check. For prevention, show the threat in a concrete alternative and explain why it fails after the recommendation. For a quiet move, identify the improvement without inventing a forced tactic. Keep a blunder the opponent overlooked distinct from material actually lost.

Score factual correctness, relevance to the decision, clarity at the player’s level and usefulness separately. Ask the player to predict the opponent’s best response and solve a related unseen position. A pleasant voice or agreement with the recommended move alone cannot establish teaching quality. Personalization by rating, language, prior mistakes or coach identity needs paired evidence.

## Retry trials

Start each trial at the identical mainline decision. Capture parent FEN, player color, attempt in SAN and UCI, displayed verdict, score, marks, coach response, next enabled actions, and the move restored on exit. W and M establish the broad interaction. Where the publication gives no result, **observe** instead of filling an expected answer.

| ID | Action | Published anchor and evidence still needed |
| --- | --- | --- |
| F10.2 | Enter Retry without viewing Best | Replay the decision. Inspect answer leakage from arrows, voice, notation, selected piece, evaluation and prior hints. |
| F10.3 | Find the recommendation | W describes a would-be score. Record animation, continuation and advance behavior. If deeper search disagrees, test the cached and newly preferred moves separately. |
| F10.4 | Play an equally good alternative | Test both drawing defenses and two legal immediate mates. Exact acceptance, praise and displayed score unknown. |
| F10.5 | Play a defensible but slightly weaker move | Determine whether retry is binary, graded, or accepts a range. Repeat nearer to and farther from the preferred evaluation. |
| F10.6 | Repeat the original mistake, then a different blunder | W and M describe feedback. Look for a reply legal specifically after each attempt. Compare try-again, consequence replay and escape paths. |
| F10.7 | Illegal drag, pinned move, wrong color, promotion and underpromotion | Observe input rejection, pending chooser, dismissal and whether an invalid input consumes an attempt. |
| F11.2 | Request help before and after an error | M confirms a hint. Record first and repeated hints, origin and destination markers, whether the hint changes with prior attempts and audio behavior. |
| F11.3 | Reveal, cancel, leave via Back, return, repeat | Verify availability, label, line, saved move, key index and whether a revealed answer counts as solved. Exact paid behavior remains open. |
| F11.4 | Leave while a line is playing or hint is visible | Observe interruption, lingering overlays, restored perspective, whether the original coach text returns and any saved progress. |

**Historical score check.** L described adjusted game accuracy after improvements. W explicitly describes a positional score. Record both separately after one success, two successes, a reveal and a reopen. Whether adjusted accuracy still appears is unknown.

## Skills · F17

S and U describe progression across reviews. Treat the following as observable states. Storage keys, sync policy and detector thresholds remain unknown.

| ID | Before and action | Published result | Negative or open trial |
| --- | --- | --- | --- |
| F17.2 | Skills on, finished game with eligible moves | Move list marks qualifying moments. Highlights previews unclaimed points. Examples include development, castling and spotting a fork. | Check good technique without a grade upgrade and a fork with no gain. No proof every such move earns credit. |
| F17.3 | Reach one marked move with two points available | Animation and a point. Reopen after claiming one and the example drops from +2 to +1. | Repeat the same move, jump via graph, revisit via Retry, reverse direction, reload mid-animation and compare devices. Determine duplicate behavior. |
| F17.4 | Open Skills from web or app | Web places it near Share. App uses the lower action row and a bottom sheet. M and S associate display with eligibility and preferences. | S describes Retry, Show and Best in its place when disabled or ineligible. Check how the row handles a move eligible for both a point and retry. |
| F17.5 | Browse the catalog | Fundamentals, Openings, Tactics, Strategy and Endgame. Within a group, active skills precede mastered then locked skills. | Display order differs from progression. Record actual titles, icons, counts and thresholds. |
| F17.6 | Open an item including a locked one | An information card has the name, board example and educational text. Dismiss to return. | Check whether examples move, how prerequisites display, whether scroll position survives and whether opening a card changes credit. |
| F17.7 | Reach a mastery threshold | Celebration and coach recognition, then any new unlocks. Mastered entries remain identifiable. | Test multiple unlocks, final skill, repeated awards after mastery, and simultaneous categories. |
| F17.8 | Disable and re-enable | Default on. Off hides Skills and stops earning while preserving progress. S also gives global Coach settings paths. | Compare review settings with global settings, replay missed opportunities, mute voice and hide avatar independently. |

### Report and repertoire

Historical launch coverage (L) describes move-by-move opening explanations. Capture the reason for a book move separately from the end-of-book report and the course recommendation.

| ID | Published capability | Cases to distinguish |
| --- | --- | --- |
| F17.9 | AS describes a Diamond collection of rated Brilliant moves in Advanced Stats with game links and filtering. | Compare access to the source game and its reviewed decision, time control and filters. This cross-game history is adjacent. No verified link from the report itself. |
| F04.2 | W describes suggested study from opening context with course recommendations configurable. | Compare a recommendation against an actionable deviation from an owned line. Can each be hidden independently? |
| F04.3 | O describes detecting a departure from an owned opening course even if unfinished. For overlapping courses it points to the most recently studied one. | Compare no course, incomplete course, two overlapping courses, same position via transposition and opponent deviation first. No tie rule published for never-studied courses. |
| F04.4 | O distinguishes showing the course line on the board and jumping to study that line. Chessable-only ownership needs import first. | Compare the course recommendation with engine Best when they disagree. Record source attribution, exact destination and return. Treat third-party course content as external. |

**Boundary.** The review-facing link or explanation belongs in the inventory. Building a course marketplace, online play, a bot service or a replacement account system is outside this research. Study equivalent behavior with original diagrams, independent explanations and authorized material.
