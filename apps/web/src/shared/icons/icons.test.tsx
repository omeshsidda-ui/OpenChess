import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BotAvatar } from './bots/BotAvatar';
import {
  BlitzBoltIcon,
  BotMonitorIcon,
  BulletIcon,
  ChallengeHandPawnIcon,
  ChessComPawnIcon,
  ClassicalCrownIcon,
  DailyPuzzleCalendarIcon,
  DailySunIcon,
  EndgamesKingCrownIcon,
  EventsTrophyIcon,
  ExploreBoardCompassIcon,
  FindFriendsIcon,
  FriendsDuoIcon,
  GameHistoryArchiveIcon,
  GameReviewMagnifierIcon,
  getStreakFlameTier,
  HandshakeFriendIcon,
  ImportPgnTrayIcon,
  KnightIcon,
  LearnGradCapIcon,
  LiveSignalIcon,
  NeutralPawnAvatar,
  OpeningsBoardIcon,
  OpeningsBookIcon,
  PassAndPlayPhoneIcon,
  PlayBotsCharacterIcon,
  PlayerAvatar,
  PlayingNowIcon,
  PUZZLE_TIER_BADGE_PALETTES,
  PuzzleRatedTargetIcon,
  PuzzleStormIcon,
  PuzzleThemesGridIcon,
  PuzzleTierBadge,
  Puzzles3DIcon,
  RapidStopwatchIcon,
  RatingCategoryIcon,
  ScheduleTvIcon,
  ShareQrIcon,
  StatsBarsIcon,
  StreamersBroadcastIcon,
  StreakFlameIcon,
  TrainDumbbellIcon,
  TrainWhistleCoachIcon,
  WatchBinocularsGlyph,
  WatchBinocularsIcon,
  WoodTierPuzzleBadge,
} from './index';

describe('OpenChess shared 3D SVG icon pack', () => {
  const icons = [
    ['RapidStopwatchIcon', () => <RapidStopwatchIcon size={28} />],
    ['BulletIcon', () => <BulletIcon size={28} />],
    ['BlitzBoltIcon', () => <BlitzBoltIcon size={28} />],
    ['DailySunIcon', () => <DailySunIcon size={28} />],
    ['ClassicalCrownIcon', () => <ClassicalCrownIcon size={28} />],
    ['BotMonitorIcon', () => <BotMonitorIcon size={28} />],
    ['StatsBarsIcon', () => <StatsBarsIcon size={28} />],
    ['Puzzles3DIcon', () => <Puzzles3DIcon size={68} />],
    ['DailyPuzzleCalendarIcon', () => <DailyPuzzleCalendarIcon size={60} />],
    ['PlayBotsCharacterIcon', () => <PlayBotsCharacterIcon size={68} />],
    ['OpeningsBoardIcon', () => <OpeningsBoardIcon size={60} />],
    ['PassAndPlayPhoneIcon', () => <PassAndPlayPhoneIcon size={28} />],
    ['FriendsDuoIcon', () => <FriendsDuoIcon size={28} />],
    ['PlayerAvatar', () => <PlayerAvatar size={64} />],
    [
      'PlayerAvatar (fluid, unframed)',
      () => <PlayerAvatar size="100%" radius={0} framed={false} />,
    ],
    ['NeutralPawnAvatar', () => <NeutralPawnAvatar size={64} />],
    ['ChessComPawnIcon', () => <ChessComPawnIcon size={26} />],
    ['StreakFlameIcon (active)', () => <StreakFlameIcon active size={20} />],
    [
      'StreakFlameIcon (inactive)',
      () => <StreakFlameIcon active={false} size={20} />,
    ],
    ['FindFriendsIcon', () => <FindFriendsIcon size={72} />],
    ['ChallengeHandPawnIcon', () => <ChallengeHandPawnIcon size={72} />],
    ['ShareQrIcon', () => <ShareQrIcon size={72} />],
    ['WoodTierPuzzleBadge', () => <WoodTierPuzzleBadge level={1} size={32} />],
    [
      'RatingCategoryIcon (puzzle)',
      () => <RatingCategoryIcon kind="puzzle" size={28} />,
    ],
    ['WatchBinocularsGlyph', () => <WatchBinocularsGlyph size={22} />],
    ['WatchBinocularsIcon', () => <WatchBinocularsIcon size={28} />],
    ['EventsTrophyIcon', () => <EventsTrophyIcon size={24} />],
    ['StreamersBroadcastIcon', () => <StreamersBroadcastIcon size={24} />],
    ['ScheduleTvIcon', () => <ScheduleTvIcon size={24} />],
    ['LiveSignalIcon', () => <LiveSignalIcon size={24} />],
    ['LearnGradCapIcon', () => <LearnGradCapIcon size={24} />],
    ['GameReviewMagnifierIcon', () => <GameReviewMagnifierIcon size={24} />],
    ['ExploreBoardCompassIcon', () => <ExploreBoardCompassIcon size={24} />],
    ['ImportPgnTrayIcon', () => <ImportPgnTrayIcon size={24} />],
    ['GameHistoryArchiveIcon', () => <GameHistoryArchiveIcon size={24} />],
    ['PuzzleThemesGridIcon', () => <PuzzleThemesGridIcon size={24} />],
    ['TrainDumbbellIcon', () => <TrainDumbbellIcon size={24} />],
    ['TrainWhistleCoachIcon', () => <TrainWhistleCoachIcon size={24} />],
    ['OpeningsBookIcon', () => <OpeningsBookIcon size={24} />],
    ['EndgamesKingCrownIcon', () => <EndgamesKingCrownIcon size={24} />],
    ['PuzzleStormIcon', () => <PuzzleStormIcon size={28} />],
    ['PuzzleRatedTargetIcon', () => <PuzzleRatedTargetIcon size={28} />],
    ['HandshakeFriendIcon', () => <HandshakeFriendIcon size={24} />],
    ['PlayingNowIcon', () => <PlayingNowIcon size={24} />],
  ] as const;

  for (const [name, renderIcon] of icons) {
    it(`renders ${name} as an accessible decorative SVG`, () => {
      const html = renderToStaticMarkup(renderIcon());
      expect(html).toContain('<svg');
      expect(html).toContain('aria-hidden="true"');
      expect(html).not.toContain('NaN');
    });
  }

  it('produces non-colliding SVG <defs> IDs when rendered multiple times in the same tree', () => {
    const html = renderToStaticMarkup(
      <div>
        <RapidStopwatchIcon size={28} />
        <RapidStopwatchIcon size={28} />
        <ChallengeHandPawnIcon size={72} />
        <ChallengeHandPawnIcon size={72} />
        <LearnGradCapIcon size={24} />
        <LearnGradCapIcon size={24} />
        <GameReviewMagnifierIcon size={24} />
        <GameReviewMagnifierIcon size={24} />
        <ExploreBoardCompassIcon size={24} />
        <ExploreBoardCompassIcon size={24} />
        <ImportPgnTrayIcon size={24} />
        <ImportPgnTrayIcon size={24} />
        <GameHistoryArchiveIcon size={24} />
        <GameHistoryArchiveIcon size={24} />
        <PuzzleThemesGridIcon size={24} />
        <PuzzleThemesGridIcon size={24} />
        <TrainWhistleCoachIcon size={24} />
        <TrainWhistleCoachIcon size={24} />
        <PlayerAvatar size={48} radius={5} />
        <PlayerAvatar size={48} radius={5} />
        <EndgamesKingCrownIcon size={24} />
        <EndgamesKingCrownIcon size={24} />
        <OpeningsBookIcon size={24} />
        <OpeningsBookIcon size={24} />
        <PuzzleStormIcon size={28} />
        <PuzzleStormIcon size={28} />
        <PuzzleRatedTargetIcon size={28} />
        <PuzzleRatedTargetIcon size={28} />
        <HandshakeFriendIcon size={24} />
        <HandshakeFriendIcon size={24} />
        <PlayingNowIcon size={24} />
        <PlayingNowIcon size={24} />
      </div>,
    );
    const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThanOrEqual(72);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('aliases NeutralPawnAvatar to PlayerAvatar and renders centralized brand and bot avatars', () => {
    expect(NeutralPawnAvatar).toBe(PlayerAvatar);

    const knightHtml = renderToStaticMarkup(<KnightIcon size={32} />);
    expect(knightHtml).toContain('<img');
    expect(knightHtml).toContain('width="32"');

    const botHtml = renderToStaticMarkup(
      <BotAvatar botId="sunny" name="Sunny" />,
    );
    expect(botHtml).toContain('<img');
    expect(botHtml).toContain('alt="Sunny"');

    const fallbackBotHtml = renderToStaticMarkup(
      <BotAvatar botId="unknown-bot" />,
    );
    expect(fallbackBotHtml).toContain('<img');
    expect(fallbackBotHtml).toContain('aria-hidden="true"');
  });

  it('keeps PlayerAvatar unframed without an outer tile stroke when framed={false}', () => {
    const framedHtml = renderToStaticMarkup(<PlayerAvatar size={48} framed />);
    const unframedHtml = renderToStaticMarkup(
      <PlayerAvatar size="100%" radius={0} framed={false} />,
    );
    expect(framedHtml).toContain('stroke-width="1.5"');
    expect(unframedHtml).not.toContain('stroke-width="1.5"');
    expect(unframedHtml).toContain('width="100%"');
    expect(unframedHtml).toContain('height="100%"');
  });

  it('resolves all 5 StreakFlameIcon milestone tiers and renders distinct tier metadata', () => {
    expect(getStreakFlameTier(0)).toBe('dormant');
    expect(getStreakFlameTier(1)).toBe('ember');
    expect(getStreakFlameTier(2)).toBe('ember');
    expect(getStreakFlameTier(3)).toBe('blaze');
    expect(getStreakFlameTier(6)).toBe('blaze');
    expect(getStreakFlameTier(7)).toBe('radiant');
    expect(getStreakFlameTier(13)).toBe('radiant');
    expect(getStreakFlameTier(14)).toBe('master');
    expect(getStreakFlameTier(30)).toBe('master');
    expect(getStreakFlameTier(undefined, true)).toBe('blaze');
    expect(getStreakFlameTier(undefined, false)).toBe('dormant');

    const dormantHtml = renderToStaticMarkup(<StreakFlameIcon streak={0} />);
    expect(dormantHtml).toContain('data-streak-tier="dormant"');
    expect(dormantHtml).not.toContain('oc-streak-flame-inner');

    const emberHtml = renderToStaticMarkup(<StreakFlameIcon streak={2} />);
    expect(emberHtml).toContain('data-streak-tier="ember"');
    expect(emberHtml).toContain('oc-streak-flame-inner');

    const radiantHtml = renderToStaticMarkup(<StreakFlameIcon streak={9} />);
    expect(radiantHtml).toContain('data-streak-tier="radiant"');
    expect(radiantHtml).toContain('oc-streak-flame-spark');

    const masterHtml = renderToStaticMarkup(<StreakFlameIcon streak={21} />);
    expect(masterHtml).toContain('data-streak-tier="master"');
    expect(masterHtml).toContain('#52c8ff');
  });

  it('renders live PuzzleTierBadge across all 8 puzzle tiers', () => {
    const tierIds = Object.keys(PUZZLE_TIER_BADGE_PALETTES) as Array<
      keyof typeof PUZZLE_TIER_BADGE_PALETTES
    >;
    expect(tierIds).toHaveLength(8);
    for (const tierId of tierIds) {
      const html = renderToStaticMarkup(
        <PuzzleTierBadge tierId={tierId} level={7} size={32} />,
      );
      expect(html).toContain(`data-tier-badge="${tierId}"`);
      expect(html).toContain(PUZZLE_TIER_BADGE_PALETTES[tierId].topLight);
      expect(html).toContain('>7</text>');
    }
  });

  it('prevents flat <Piece type="p" /> player avatars from creeping back into features/', () => {
    const featuresDir = path.resolve(__dirname, '../../features');
    const offenders: string[] = [];

    function walk(dir: string) {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.name.endsWith('.tsx')) {
          const src = readFileSync(full, 'utf8');
          if (/<Piece\b[^>]*\btype=["']p["']/.test(src)) {
            offenders.push(path.relative(featuresDir, full));
          }
        }
      }
    }

    walk(featuresDir);
    expect(offenders).toEqual([]);
  });
});
