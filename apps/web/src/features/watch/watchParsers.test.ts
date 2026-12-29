import { describe, expect, it } from 'vitest';
import {
  buildBroadcastSchedule,
  mergeAndDedupeStreamers,
  parseBroadcastTop,
  parseClkToMs,
  parseTvChannels,
  sanitizeExternalStreamUrl,
  splitStreamedPgns,
} from './watchParsers';
import {
  applyStreamFenUpdate,
  applyTvFeaturedEvent,
  parseBroadcastPgnGame,
} from './watchGameModel';

describe('watchParsers & watchGameModel', () => {
  it('sanitizes Twitch and YouTube URLs and rejects unsafe schemes or unknown hosts', () => {
    expect(sanitizeExternalStreamUrl('https://twitch.tv/IMRosen')).toEqual({
      url: 'https://www.twitch.tv/imrosen',
      platform: 'twitch',
      handle: 'imrosen',
    });
    expect(
      sanitizeExternalStreamUrl('https://www.youtube.com/@GothamChess'),
    ).toEqual({
      url: 'https://www.youtube.com/@GothamChess',
      platform: 'youtube',
      handle: '@gothamchess',
    });
    expect(sanitizeExternalStreamUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalStreamUrl('http://twitch.tv/imrosen')).toBeNull();
    expect(
      sanitizeExternalStreamUrl('https://evil.example/imrosen'),
    ).toBeNull();
  });

  it('merges and deduplicates live Lichess + Chess.com streamers by canonical handle', () => {
    const lichessRaw = [
      {
        name: 'EricRosen',
        title: 'IM',
        stream: { service: 'twitch', status: 'Winter Marathon', lang: 'en' },
        streamer: {
          name: 'Eric Rosen',
          twitch: 'https://www.twitch.tv/imrosen',
          image: 'https://image.lichess.org/rosen.webp',
        },
      },
    ];
    const chessComRaw = {
      streamers: [
        {
          username: 'IMRosen',
          avatar: 'https://images.chesscomfiles.com/rosen.jpg',
          twitch_url: 'https://twitch.tv/IMRosen',
          is_live: true,
          platforms: [
            {
              type: 'twitch',
              stream_url: 'https://twitch.tv/imrosen',
              is_live: true,
              is_main_live_platform: true,
            },
          ],
        },
        {
          username: 'OfflineCreator',
          twitch_url: 'https://twitch.tv/offlinecreator',
          is_live: false,
        },
        {
          username: 'Bikfoot',
          avatar: 'https://images.chesscomfiles.com/bikfoot.jpg',
          twitch_url: 'https://twitch.tv/bikfoot',
          is_live: true,
          platforms: [
            {
              type: 'twitch',
              stream_url: 'https://twitch.tv/bikfoot',
              is_live: true,
              is_main_live_platform: true,
            },
          ],
        },
      ],
    };

    const merged = mergeAndDedupeStreamers(lichessRaw, chessComRaw);
    expect(merged).toHaveLength(2);
    const rosen = merged.find((s) => s.handle === 'imrosen');
    expect(rosen).toBeDefined();
    expect(rosen?.title).toBe('IM');
    expect(rosen?.statusText).toBe('Winter Marathon');
    expect(rosen?.sources).toEqual(['lichess', 'chess.com']);
    expect(merged.some((s) => s.handle === 'offlinecreator')).toBe(false);
  });

  it('parses broadcast/top and builds a 3-day local schedule sorted by time and tier', () => {
    const baseNow = new Date(2026, 11, 29, 10, 0, 0).getTime();
    const raw = {
      active: [
        {
          tour: {
            id: 'fide-blitz',
            name: 'FIDE World Blitz 2026',
            tier: 5,
            info: { fideTC: 'blitz', location: 'Istanbul' },
          },
          round: {
            id: 'r1',
            name: 'Round 1',
            ongoing: true,
            startsAt: baseNow + 60 * 60 * 1000,
          },
        },
        {
          tour: {
            id: 'local-open',
            name: 'City Open',
            tier: 2,
            info: { fideTC: 'classical' },
          },
          round: {
            id: 'r2',
            name: 'Round 2',
            ongoing: false,
            startsAt: baseNow + 24 * 60 * 60 * 1000,
          },
        },
      ],
      upcoming: [],
      past: { currentPageResults: [] },
    };

    const top = parseBroadcastTop(raw, baseNow);
    expect(top.live).toHaveLength(1);
    expect(top.upcoming).toHaveLength(1);
    expect(top.schedule).toHaveLength(2);
    expect(top.schedule[0].tone).toBe('major');
    expect(top.schedule[1].tone).toBe('standard');

    // Out-of-window events (5 days ahead) are excluded from the 3-day schedule
    const filtered = buildBroadcastSchedule(
      [
        {
          ...top.live[0],
          round: {
            ...top.live[0].round,
            startsAt: baseNow + 5 * 24 * 60 * 60 * 1000,
          },
        },
      ],
      baseNow,
    );
    expect(filtered).toHaveLength(0);
  });

  it('parses Lichess TV channels sorted by rating and deduplicated by gameId', () => {
    const items = parseTvChannels({
      best: {
        user: { name: 'GM_Alpha', title: 'GM' },
        rating: 2900,
        gameId: 'g1',
        color: 'white',
      },
      blitz: {
        user: { name: 'GM_Alpha', title: 'GM' },
        rating: 2900,
        gameId: 'g1',
        color: 'white',
      },
      bullet: {
        user: { name: 'IM_Fast', title: 'IM' },
        rating: 2810,
        gameId: 'g2',
        color: 'black',
      },
    });
    expect(items).toHaveLength(2);
    expect(items[0].gameId).toBe('g1');
    expect(items[1].gameId).toBe('g2');
  });

  it('parses [%clk] annotations and splits streamed multi-game broadcast PGNs', () => {
    expect(parseClkToMs('{ [%clk 0:03:02] }')).toBe(182_000);
    expect(parseClkToMs('{ [%clk 1:30:00.5] }')).toBe(5_400_500);

    const pgn1 =
      '[Event "Test Open"]\n[White "Carlsen, Magnus"]\n[Black "Nakamura, Hikaru"]\n[WhiteElo "2830"]\n[BlackElo "2802"]\n[WhiteTitle "GM"]\n[BlackTitle "GM"]\n[Result "*"]\n\n1. e4 { [%clk 0:03:00] } 1... e5 { [%clk 0:02:58] } *';
    const pgn2 =
      '[Event "Test Open"]\n[White "Gukesh D"]\n[Black "Praggnanandhaa R"]\n[Result "*"]\n\n1. d4';

    const { complete, remainder } = splitStreamedPgns(`${pgn1}\n\n${pgn2}`);
    expect(complete).toHaveLength(1);
    expect(complete[0]).toContain('Carlsen, Magnus');
    expect(remainder).toContain('Gukesh D');

    const parsed = parseBroadcastPgnGame(complete[0]);
    expect(parsed).not.toBeNull();
    expect(parsed?.moves).toHaveLength(2);
    expect(parsed?.moves[0].san).toBe('e4');
    expect(parsed?.clocksMs).toEqual({ w: 180_000, b: 178_000 });
  });

  it('applies TV featured rollover and incremental FEN + UCI moves cleanly', () => {
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const afterE4 =
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

    const featured = applyTvFeaturedEvent('blitz', {
      id: 'tv1',
      players: [
        {
          color: 'white',
          user: { name: 'WhiteGM', title: 'GM' },
          rating: 2800,
          seconds: 180,
        },
        {
          color: 'black',
          user: { name: 'BlackIM', title: 'IM' },
          rating: 2700,
          seconds: 180,
        },
      ],
      fen: startFen,
    });

    const updated = applyStreamFenUpdate(featured, {
      fen: afterE4,
      lm: 'e2e4',
      wc: 178,
      bc: 180,
    });
    expect(updated.moves).toHaveLength(1);
    expect(updated.moves[0].san).toBe('e4');
    expect(updated.clocksMs).toEqual({ w: 178_000, b: 180_000 });
  });
});
