# From game over to the next lesson

[Research index](README.md) · [Source IDs](evidence.md) · [Grading](judgments.md) · [Coach and learning](learning.md)

Read each row as a test. The middle column records publisher descriptions unless marked historical or unknown. The last column describes evidence still needed. A tap, a swipe and a keyboard action can reach the same position while changing different UI state. Record them separately.

## Entry and access

| ID | Starting point and described action | Record or challenge |
| --- | --- | --- |
| F01.1 | Web game over → launch from result dialog or the game’s right side. After dismissing the dialog look below the moves. W, T | Test mate, resignation, flag, stalemate, repetition and fifty-move draws separately. Record whether a short or aborted game qualifies. |
| F01.2 | App game over → review alongside rematch and new game. M | Test both OS builds, back from loading, orientation and whether alternative actions discard context. |
| F01.3 | Web archive → Review link or open the game first. Another player’s game can be reviewed. T | Compare owner, opponent and spectator. Determine what “my moves” means when neither player is the viewer. |
| F01.4 | Prior review → reopen from archive without spending another daily free review. W | Reopen before and after allowance exhaustion. Compare selected move, settings, labels, report revision and remaining points. |
| F01.5 | External PGN, FEN-only, setup position, unfinished score, variant and annotated branch → eligibility unknown | Use separate inputs. Record validation messages, whether a report exists, whether tags survive and which line is scored. No assumption that an Analysis import is reviewable. |
| F16.1 | Basic includes one full review per day. Gold inherits Basic and the tier description does not list unlimited review. Platinum adds unlimited review. Diamond adds unlimited move explanations and higher strength choices. P, W, E | Record actual account, plan vintage, device, locale, reset wording, and the gate for a second new game. Do not assume an exact Gold cap, renewal timezone or universal paywall. |
| F16.2 | Basic can still see insights such as accuracy and labels and use Self Analysis. W | Exhaustion path, scope of partial report, interruptions and billing of reruns remain unknown. Check coach text, Show, Best and Retry independently at each tier, including after exhaustion. Reopen and then change strength to separate a cached view from a new analysis. OpenChess stays free. |

## Generating the report

| ID | Published behavior | Discriminating check |
| --- | --- | --- |
| F02.1 | Quick post-game estimates run on the device and can change during full server review. W, E | Save two distinct records of the same ply. A disappearing Brilliant in the quick summary is not evidence of a full-review regression. |
| F02.2 | Server review uses selectable strength. Deeper work can take longer. Engine and strength settings may differ by device. W, M, D, E | Capture engine menu, strength, time to first useful feedback and time to stable labels. Repeat at matching settings before comparing platforms. |
| F02.3 | Loading failure advice includes checking account, refreshing, reopening or updating. W | Observe actual loading skeleton, progress, retry, cancel, offline and interrupted states. Test switching games before completion. Recovery copy and caching policy are unknown. |
| F02.4 | Diamond offers Deep and Maximum. Cloud Analysis is a separate option in Self Analysis. E, W, Z | Compare changing a setting before first review, after completion and on reopen. Record whether rerun is offered and what is retained. No verified depth or latency guarantee. |

## Highlights and guided review

| ID | Player-visible behavior | What distinguishes a match |
| --- | --- | --- |
| F03.1 | Web Highlights and app summary show the advantage trace and a short coach recap. W, M | Compare a quiet draw, one reversal and several lead changes. Record which story is told and whether selection changes it. |
| F03.2 | Compare player accuracy and counts by move class. W, M, T, R2 | Capture each side separately, expanded rows, zero versus unavailable, score rounding, order and taps on counts. Record hidden categories. Try zero or one ply and nonstandard initial FENs. |
| F07.1 | Graph traces changing advantage. Guided review can show an evaluation bar. W, M, R3 | Probe first and final ply, graph scrubbing, click, mate labels, clipping, time versus ply spacing and missing samples. Check signs after flip. Exact mapping is open. |
| F06.1 | Web navigation uses arrow controls or keyboard. Feedback changes on each step. Next selects key moves. W | Compare a single step with Next from the same decision. Log every visited ply in order for both, self and opponent filters. Include praise and quiet critical defenses. |
| F06.2 | App arrows flank notation. Swipe the move list for faster travel. Next advances by importance. M | Record swipe direction, distance, snapping, first/last limits, active notation, scroll centering and when feedback changes. No assumption of board swiping. |
| F04.1 | Last book move usually opens the web key sequence. Scroll the coach area for opening name, personal frequency/results and a course suggestion. Name links to Openings. W | Test no book, all book, transposition, opening trap and first encounter. Capture whether statistics are filtered by side or speed and whether navigation returns to that move. |
| F08.1 | Coach feedback follows the selected move. On mobile pull the bubble down to uncover controls. M | Capture gesture start and end, long text, ability to reach settings and the analysis button. Check animation, release and return behavior. Keep OpenChess board geometry fixed. |
| F08.2 | Web offers context-sensitive demonstrations of tactics, losses, mating lines and ideas, plus a strongest alternative where available. W | Record the exact set per position, line source, notation, length, autoplay and termination. Compare a tactical mistake to a quiet improvement. |
| F08.3 | Mobile Show plays the predicted continuation automatically with moves in coach text. Adjacent arrows and inline moves navigate it. Hide replaces Show and returns to review. M | Interrupt at ply two, select the first inline move, step back and Hide. Record board, active move, timer, overlays and mainline restoration. |
| F08.4 | Mobile Best explains a suggested move and shows the hypothetical position score. Subsequent Show follows that alternative. M | Compare the sequences below. Distinguish the hypothetical score from game accuracy, loss and current evaluation. |
| F10.1 | Retry lets the player replay a decision. Web success displays the resulting score. Incorrect moves get specific feedback. App documentation explicitly covers retry blunders. W, M | Compare recommended, equal, inferior and illegal attempts. Record what happens to the attempted position and next actions. See [retry trials](learning.md#retry-trials). |
| F11.1 | A hint is available after Retry on mobile. M | Determine whether it marks a piece, goal, square or line, number of hints, reveal behavior, exit and answer visibility. No published two-hint rule established. |
| F12.1 | Historical report at completion, later summary at entry, newer web Takeaways. H, J, U | From the final key move and final ply separately, capture Finish, dismissal, return, recommendations, sharing and any new-game action. No verified universal ending. |
| F12.2 | L historically described recalculated accuracy after improving moves in Retry. | Check whether a separate adjusted game score still exists, how repeated attempts affect it and which score survives reopening. |

### The branch test

This test targets the app, where M distinguishes line contexts. Count mainline plies from the game’s start at zero and branch steps separately from the parent at zero. Use one move with a clear engine alternative. Name the position before the decision P, the actual move A and the recommended move B. Record the displayed FEN at every stop, including whether the demonstration starts before or after the first move.

| Trial | Inputs starting from the same reviewed move | Evidence required |
| --- | --- | --- |
| Played | Show → wait one step → inline selection → back arrow → Hide | Check whether the demonstration starts with A, a reply to A, or a different illustrative idea. Record where the first tap lands and which state returns. |
| Better | Best → read explanation and score → Show → step → Hide | Trace associated with P+B. Determine whether Hide returns to Best or the original assessment. |
| Interruption | Repeat each path, changing ply or leaving during playback | Record timer cancellation, transient arrows and where navigation resumes. Test reduced motion separately. |
| Practice | Retry → legal alternative C → feedback → exit | Distinguish a reply to P+C from a replay of P+A. Inspect whether the saved game or selected decision changes. |

The two line contexts follow M. The interruption and return steps are probes. Exact frame order, automatic reset, response to interruption and attempt persistence need a recording. A standalone button that directly animates B cannot establish Best → Show equivalence.

## Handoffs and return

| ID | Surface and described capability | Open question |
| --- | --- | --- |
| F09.1 | Web magnifier → Analysis, Review, Explore. Inspect lines, add annotations, return via Review. T, Y | Does the handoff retain ply, orientation, clock, variation and filter? Does returning recompute? |
| F09.2 | Explore shows master continuations, results and related games for the position. T | Test transposition, rare move, opening exit, unavailable database and navigation back. |
| F09.3 | After running review, Analysis can color all moves or only key moves. Y | Compare fresh Analysis without review. J describes historical on-the-fly feedback, a separate interaction. |
| F09.4 | iOS and Android magnifier → game analysis. Step moves, adjust evaluation, lines, arrows and feedback, return to review or Explorer. M, X | Track default settings per OS and whether review preferences affect Analysis. |
| F09.5 | App Analysis Options includes reset, flip, sharing and continuing versus a bot. M, X | Record FEN passed to practice, side, availability, preservation of analysis and exit route. |
| F13.1 | Web review places Share near Skills. App documents sharing within Analysis. S, M | Inspect payload separately for report, game and analysis. Test recipient in a clean profile. PGN, image, link, selected ply, private notes and recipient access are unconfirmed for the review button. |

## Preferences to capture

W places web review preferences under gear → Interface → Review. M describes the top-right gear. Record each value before change, immediately afterward, after reopening and on a second platform. No default is assumed except Skills.

| ID | Control | Web | App | Test |
| --- | --- | --- | --- | --- |
| F16.3 | Coach marks and best arrow | Four combinations | Four combinations | Isolate two green arrows, then turn both layers off. V |
| F16.4 | Whose key moves | Self, opponent or both | One side or both, including self | Record Next sequence without flipping the board. |
| F16.5 | On-board class icon | Toggle | Check | Compare board badge to notation and totals. |
| F16.6 | Demonstration playback | Automatic or manual plus delay | Automatic Show described, controls unknown | Measure step intervals and interruption. |
| F16.7 | Avatar and voice | Avatar toggle, speaker and coach picker | Avatar and voice toggles | Mute with text retained, then hide avatar. C |
| F16.8 | Course recommendations | Toggle | Check | Distinguish recommendation from deviation alert. |
| F16.9 | Skills | Toggle | Toggle | Progress survives opt-out, accumulation stops. S |
| F16.10 | Time per move | Timed games toggle | Check | Test increment, missing clocks, untimed import and final move. |
| F16.11 | Evaluation bar placement | Check | Location selector | Enumerate positions and rotate device. |
| F16.12 | Engine and strength | Engine selector | Engine and strength | Capture available choices and actual gates by plan. E |

“Check” means the reviewed guide did not establish that control on this surface. It does not establish absence.
