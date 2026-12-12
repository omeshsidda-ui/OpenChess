# Evidence ledger

[December 12 primary-source register](../reference/evidence.md) · Web and app guides, release history, assessment rules, Skills and course deviations. The dated entries below retain earlier access failures.

## Original investigation · 2026-12-10

The ledger separates published product descriptions, hands-on observations, historical leads and proposed OpenChess behavior. English-language evidence unless specified. No reviewer account, subscription or native-device session was used.

| ID | Evidence and provenance | What it establishes or leaves open |
| --- | --- | --- |
| C1 | Chess.com publisher listing, US iOS, [App Store](https://apps.apple.com/us/app/chess-com-play-and-learn/id329218549) and [Apple lookup](https://itunes.apple.com/lookup?id=329218549&country=us), lookup version 4.10.41 | Publisher advertises reviewing games with a coach and understanding strategy move by move. In-play hints are described under playing with a coach. Listing text does not prove retry hints. |
| C2 | Chess.com publisher listing, US English [Google Play](https://play.google.com/store/apps/details?id=com.chess&hl=en&gl=US), retrieved HTTP 200 | Move-by-move coaching. Release notes describe estimating a rating for that game and showing performance by game stage. No formula, exact phase boundaries or current tier specified. |
| C3 | Official Chess.com video [Play Smarter Chess With Our NEW Game Review](https://www.youtube.com/watch?v=cWfYWRwr6wg), indexed with duration 3:32 | Title and publisher verified. Three public thumbnail frames showed a presenter, including a coach illustration; no screen sequence could be established. Full video walkthrough/transcript not verified. |
| C4 | [Analysis entry](https://www.chess.com/analysis), [membership](https://www.chess.com/membership), [classification help](https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc), help search and feature-page lead | Requests from the research runner returned HTTP 403. Treat labels, retry acceptance, access limits, paywalls, native/web equivalence and current settings as verification questions. |
| O1 | OpenChess [code snapshot](https://github.com/omeshsidda-ui/OpenChess/tree/1b84e05a4e9b3f50a7d0def11b78f86c4185562c), [existing desktop/mobile CI](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48564742300) | Code and regression coverage for OpenChess only. |
| O2 | OpenChess [corrected pilot](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48591659376), clean browser, mobile viewport, no account | Actual screen and status text from import through summary, guided review, Back and immediate reopen. |
| T1 | Same run, independent python-chess rules and [pinned Syzygy file](https://github.com/niklasf/python-chess/blob/0ae24c0791c05276a67fa1f54b8170f051168ce3/data/syzygy/regular/KPvK.rtbw) | FENs, terminal status, legal evasion and Black-to-move WDL outcomes. No proprietary evaluator involved. |
| L1 | Pinned Lichess/scalachess implementations linked in [scoring](scoring.md) | Reproducible open model suitable as a comparison baseline. |

[Public listing retrieval and video discovery](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48591850101) · [Direct help/entry checks](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48591454767) · [Public thumbnail inspection](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48592553608)

## Capture needed for the next evidence update

Use a user-authorized desktop or native session, original PGN, and one longer game with a missed punishment. Log product build, locale, actual account tier, date, device and entry path. Record the review start, settings, summary, one praised and one critical move, retry attempts, reveal, exit, reopen and all visible limits. Timestamp any permitted recording. Collect web and each native platform independently. When access is gated, record the gate and tier that encountered it. Cover free and paid separately; unknown means unobserved. Link source material and use original diagrams for OpenChess.

## 2026-12-11 update

| Evidence | What it establishes |
| --- | --- |
| [Chess.com web Game Review help](https://support.chess.com/en/articles/8584089-how-does-game-review-work) and [mobile Game Review help](https://support.chess.com/en/articles/10328363-how-do-i-use-game-review-on-the-app) | Published Highlights, key moves, played and best lines, retry feedback, mobile hints, settings, and optional coach audio. |
| [Move classifications](https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc), [Game Rating](https://support.chess.com/en/articles/10773754-how-is-game-rating-calculated-in-game-review) and [Skills](https://support.chess.com/en/articles/16243840-what-are-skills-on-chess-com) | Published classification behavior, per-game estimated performance, and in-review recognition of good habits. |
| [Membership tiers](https://support.chess.com/en/articles/8562418-what-does-each-level-of-premium-membership-get-me) | Basic publishes one full review per day, Platinum unlimited review and Diamond unlimited coach explanations and additional analysis settings. |
| [Public game PGN](fixtures/hikaru-jacky72.pgn) and [coaching pilot](pilot.md#replayable-coaching-pilot) | Exact game for an OpenChess walkthrough and a future same-game comparison. No signed-in Chess.com output was captured. |

## 2026-12-12 mobile evidence

| ID | Evidence | Limits |
| --- | --- | --- |
| R1 | Eight supplied mobile screenshots informed [library comparisons](screens.md#mobile-comparison--11-december-2026). | Play and matchmaking images inform presentation only. |
| R2 | Separate supplied captures show the upper and lower [summary](screens.md#s2-summary-comparison--11-december-2026), accuracy, grades, Game Rating and advanced stats. | Games differ. Tier, algorithms and interactions are unknown. |
| R3 | The [guided reference](screens.md#s3-guided-review-comparison--12-december-2026) shows 1.e4 from Black’s side. The paired OpenChess image shows 5.Bd2 from White’s side. | The stills cannot establish transitions, retry or hint behavior. No original player screenshots are redistributed. |
| O3 | [OpenChess captures](../../design/README.md) and [release CI](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48918913937) establish the web implementation and its regression coverage. | Chromium emulation. No physical Safari or signed-in comparator walkthrough. |
