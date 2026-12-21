# OpenChess progress

See the [roadmap](docs/ROADMAP.md) and [v1 history](docs/archive/PROGRESS-v1.md). Check local work with `node scripts/agent/context.mjs`. A branch entry here does not establish production status.

## Done

- Developer Experience 2.1 adds Context7 lookup, private completion checks and bounded repairs in isolated workspaces.
- The mobile puzzle branch makes both Back buttons return players to the hub view where they started.
- Game Review restores the game and selected move on Back and Forward in production.
- Developer Experience v2 and the mobile puzzle exploration return fix merged.
- v1 launched with connected Home, online play, Profile & Stats, Pass & Play, bots, puzzles and local Game Review.

## v1.1 continuity

- Resume an unfinished Bot or Pass & Play game from Home with its position, move history, board orientation and remaining time. One match per mode is kept on this device.
- Finished local matches open directly in Review or Games. Back from either returns to the result.
- Opt-in multi-premove queue (Chess.com-style) in Play Online and Play vs. Bots, with promotion choice on queue, coral-red square highlights, and right-click/Esc/tap-empty cancellation.

## Next tasks

1. Check solver Back and Explore Position return on a physical iPhone.
2. Check Quick on fresh games and physical phones, especially exchange sacrifices and missed wins. Check Play and import sheets in both themes.
