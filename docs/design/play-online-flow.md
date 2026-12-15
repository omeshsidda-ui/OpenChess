# Play Online, Account Stats & Settings — Desktop Flow (`1280×720`)

Reference captures (`previews/chesscom-ref/`, untracked): `desktop-home-stats.png`, `desktop-home-recent.png`, `desktop-profile-stats.png`, `desktop-settings.png`, `desktop-settings-account.png`, `desktop-play.png`, `desktop-play-online-setup.png`, `desktop-play-online-time.png`, `desktop-play-online-friend.png`, `desktop-play-friend-link.png`, and `desktop-live-game-over.png`.

## 1. Chess.com Desktop (`1280×720`) Reference Summary

1. **Shell & Navigation:**
   - Persistent left sidebar (`Play`, `Puzzles`, `Learn`, bottom `Settings`) with brand logo returning Home.
   - Right-column commercial/ad rail on Chess.com is omitted in OpenChess; OpenChess uses a clean 3-column stage (Sidebar + Board Column + Right Panel) fitting cleanly within `1280×720` (`scrollHeight === innerHeight`).
2. **Home Stats Header & Recent Games (`desktop-home-stats.png`, `desktop-home-recent.png`, `desktop-profile-stats.png`):**
   - Signed-in player identity banner at top with rating summary (`Rapid` rating + `prog` delta) and W/D/L context.
   - Compact Game History / Recent Games rows showing time control icon, White & Black players, result (`1-0`, `0-1`, `1/2-1/2` with win/loss/draw indicator), accuracy when analyzed, and a 1-tap `Review` CTA.
3. **Settings (`desktop-settings.png`, `desktop-settings-account.png`):**
   - Clean grouped modal/panel separating Board & Gameplay preferences (Flip board, Board sounds, Review strength, Coach, Visual layers) from Account connection (`Connect Lichess`, `@username`, rating badges, auto-sync toggle, `Disconnect`).
4. **Play Online Flow (`desktop-play.png` → `desktop-play-online-setup.png` → `desktop-play-online-time.png` → `desktop-play-online-friend.png` → `desktop-live-game-over.png`):**
   - **Hub:** `Play Chess` lists live `Play Bots` and `Play Online` modes beside a locked starting board.
   - **Signed-Out Gate:** Selecting `Play Online` shows an inline `Connect Lichess` PKCE sign-in card inside the right panel while keeping Home, Game Review, Bots, and Puzzles completely account-free.
   - **Setup:** Left/center board shows `Opponent` / `@username` player rows with preview clocks (`10:00`, `15:00`, `30:00`). Right panel shows a collapsible Time Control selector (`10+0`, `10+5`, `15+10` Rapid; `30+0`, `30+20` Classical for public seeks), Rated/Casual + Color (`Random` / `White` / `Black`), primary `Start Game` CTA, and `Play a Friend`.
   - **Play a Friend:** Dedicated subview supporting **Blitz & Rapid** (`3+0`, `3+2`, `5+0`, `5+3`, `10+0`, `15+10`), shareable `Create Challenge Link` with copy confirmation, and direct username challenge.
   - **Searching / Challenging:** Right panel displays live seek/challenge status with `Cancel Search` / `Cancel Challenge` and copyable friend URL.
   - **Live Game:** 3-column stage reuses `ReviewBoard`, `usePlayBoardInteraction`, shared `BotClock`s above/below the board, scrolling move list, and 4 action buttons (`Flip`, `Draw`, `Abort`, `Resign`) plus incoming Draw offer (`Accept` / `Decline`) and `Claim Victory` when opponent disconnects.
   - **Anti-Cheat Lock:** All Stockfish analysis, `.eval-rail`, hints, and best-move arrows are completely hidden and locked out (`onlineGameActive`) during live play.
   - **Game Over Modal:** Dismissible Chess.com-style overlay modal centered over the board showing result/termination, primary 1-tap `Review Game`, and `New Game` (with `×` to inspect the final board and fallback outcome card in the right panel).
