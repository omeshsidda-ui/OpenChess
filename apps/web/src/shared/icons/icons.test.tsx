import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  BlitzBoltIcon,
  BotMonitorIcon,
  BulletIcon,
  ChallengeHandPawnIcon,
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
  ImportPgnTrayIcon,
  LearnGradCapIcon,
  LiveSignalIcon,
  NeutralPawnAvatar,
  OpeningsBoardIcon,
  PassAndPlayPhoneIcon,
  PlayBotsCharacterIcon,
  PuzzleThemesGridIcon,
  Puzzles3DIcon,
  RapidStopwatchIcon,
  RatingCategoryIcon,
  ScheduleTvIcon,
  ShareQrIcon,
  StatsBarsIcon,
  StreamersBroadcastIcon,
  StreakFlameIcon,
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
    ['NeutralPawnAvatar', () => <NeutralPawnAvatar size={64} />],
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
    ['TrainWhistleCoachIcon', () => <TrainWhistleCoachIcon size={24} />],
    ['EndgamesKingCrownIcon', () => <EndgamesKingCrownIcon size={24} />],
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
        <EndgamesKingCrownIcon size={24} />
        <EndgamesKingCrownIcon size={24} />
      </div>,
    );
    const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThanOrEqual(50);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
