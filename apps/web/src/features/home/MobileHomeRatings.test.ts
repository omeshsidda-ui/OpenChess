import { describe, expect, it } from 'vitest';
import { formatRatingTileDisplay } from './MobileHomeRatings';

describe('formatRatingTileDisplay', () => {
  it('shows pool name and dash for unplayed Lichess default 1500? pools', () => {
    expect(
      formatRatingTileDisplay(
        { rating: 1500, games: 0, prog: 0, prov: true },
        'Bullet',
      ),
    ).toEqual({ primary: 'Bullet', secondary: '–', played: false });

    expect(formatRatingTileDisplay(undefined, 'Daily')).toEqual({
      primary: 'Daily',
      secondary: '–',
      played: false,
    });
  });

  it('shows numeric rating and pool label when games have been played', () => {
    expect(
      formatRatingTileDisplay({ rating: 1282, games: 14, prog: 54 }, 'Rapid'),
    ).toEqual({ primary: '1282', secondary: 'Rapid', played: true });

    expect(
      formatRatingTileDisplay(
        { rating: 1410, games: 3, prog: 0, prov: true },
        'Blitz',
      ),
    ).toEqual({ primary: '1410?', secondary: 'Blitz', played: true });
  });
});
