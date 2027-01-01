import { useId, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Settings,
  Share2,
  UserPlus,
  X,
} from 'lucide-react';
import type { LichessAccountControl } from '@/features/play-online/LichessAccountUI';
import type { StatsPerf } from '@/features/play-online/lichessStats';
import type { ImportedGame } from '@/shared/data';
import {
  GameHistoryArchiveIcon,
  GameReviewMagnifierIcon,
  PlayerAvatar,
  PuzzleRatedTargetIcon,
  Puzzles3DIcon,
  PuzzleTierBadge,
  StreakFlameIcon,
} from '@/shared/icons';
import { MobileHomeFriends } from './MobileHomeFriends';
import homeHistoryStyles from './MobileHomeHistory.module.css';
import { MobileHomeRatings } from './MobileHomeRatings';
import {
  buildProfileMilestones,
  countryCodeToFlag,
  formatJoinedMonth,
  type ProfileMilestoneIconKind,
} from './profileMilestones';
import type { TrainingProgress } from './TrainingProgress';
import { mergeUnifiedGames } from './unifiedGames';
import { UnifiedGameList } from './UnifiedGameList';
import { useLocalFriends } from './useLocalFriends';
import type { RecentGames } from './useRecentGames';
import styles from './MobileProfile.module.css';

export interface MobileProfileProps {
  account: LichessAccountControl;
  progress: TrainingProgress;
  recent: RecentGames;
  saved: ImportedGame[];
  onClose: () => void;
  onSettings: () => void;
  onConnect: () => void;
  onStats: (perf?: StatsPerf) => void;
  onPuzzles: () => void;
  onSkills: () => void;
  onHistory: () => void;
  onReview: () => void;
  onChallengeFriend: (username?: string) => void;
  onOpenGame: (game: ImportedGame) => void;
}

function MilestoneIcon({
  kind,
  progress,
}: {
  kind: ProfileMilestoneIconKind;
  progress: TrainingProgress;
}) {
  if (kind === 'tier') {
    return (
      <PuzzleTierBadge
        tierId={progress.tierId}
        level={progress.level}
        size={32}
      />
    );
  }
  if (kind === 'streak') {
    return (
      <StreakFlameIcon
        active={progress.streak > 0}
        streak={progress.streak}
        size={28}
      />
    );
  }
  if (kind === 'review') return <GameReviewMagnifierIcon size={28} />;
  if (kind === 'skills') return <PuzzleRatedTargetIcon size={28} />;
  if (kind === 'credits') return <Puzzles3DIcon size={28} />;
  return <GameHistoryArchiveIcon size={28} />;
}

/** Original subtle geometric chess-silhouette tile pattern (zero external assets). */
function BannerPattern({ patternId }: { patternId: string }) {
  return (
    <svg
      className={styles.bannerPattern}
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern
          id={patternId}
          width="96"
          height="96"
          patternUnits="userSpaceOnUse"
        >
          {/* Pawn silhouette */}
          <g transform="translate(8 10) scale(0.85)" fill="currentColor">
            <circle cx="14" cy="9" r="5" />
            <path d="M 9 15 H 19 L 21 24 H 7 Z" />
            <rect x="5" y="25" width="18" height="3.5" rx="1.5" />
          </g>
          {/* Rook silhouette */}
          <g transform="translate(56 8) scale(0.8)" fill="currentColor">
            <path d="M 6 6 H 10 V 10 H 13 V 6 H 17 V 10 H 20 V 6 H 24 V 14 L 21 17 V 25 H 9 V 17 L 6 14 Z" />
            <rect x="6" y="26" width="18" height="3.5" rx="1.5" />
          </g>
          {/* Subtle square accents */}
          <rect
            x="40"
            y="44"
            width="10"
            height="10"
            rx="1.5"
            fill="currentColor"
            opacity="0.35"
          />
          {/* Minimal crown / king silhouette */}
          <g transform="translate(10 56) scale(0.8)" fill="currentColor">
            <path
              d="M 15 3 V 9 M 12 6 H 18"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path d="M 6 22 L 8 12 L 15 16 L 22 12 L 24 22 Z" />
            <rect x="6" y="23.5" width="18" height="3.5" rx="1.5" />
          </g>
          {/* Bishop-inspired diamond */}
          <g transform="translate(58 56) scale(0.85)" fill="currentColor">
            <circle cx="14" cy="6" r="2.2" />
            <path d="M 14 9 C 19 14 20 19 18 24 H 10 C 8 19 9 14 14 9 Z" />
            <rect x="7" y="25.5" width="14" height="3" rx="1.5" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}

export function MobileProfile({
  account,
  progress,
  recent,
  saved,
  onClose,
  onSettings,
  onConnect,
  onStats,
  onPuzzles,
  onSkills,
  onHistory,
  onReview,
  onChallengeFriend,
  onOpenGame,
}: MobileProfileProps) {
  const uid = useId().replace(/:/g, '');
  const patternId = `${uid}-banner-pattern`;
  const milestonesHeadingId = `${uid}-milestones-heading`;
  const historyHeadingId = `${uid}-history-heading`;

  const [friendsSheetOpen, setFriendsSheetOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'error'>(
    'idle',
  );

  const signedIn = account.status === 'signed_in' && account.profile !== null;
  const profile = signedIn ? account.profile : null;
  const username = profile?.username;

  // Keeps the meta count live and in sync with the Friends sheet via shared store listener.
  const { friends } = useLocalFriends(account.following, signedIn, username);

  const unifiedGames = useMemo(
    () =>
      mergeUnifiedGames({
        saved,
        recent,
        lichessUsername: username,
      }),
    [saved, recent, username],
  );
  const recentPreview = useMemo(() => unifiedGames.slice(0, 4), [unifiedGames]);

  const milestones = useMemo(
    () => buildProfileMilestones(progress),
    [progress],
  );
  const unlockedCount = milestones.filter((m) => m.unlocked).length;

  const joinedLabel = formatJoinedMonth(profile?.createdAt);
  const flagEmoji = countryCodeToFlag(profile?.country);
  const displayName = [profile?.firstName, profile?.lastName]
    .filter(Boolean)
    .join(' ');

  async function handleShareProfile() {
    if (!username) return;
    const url = `https://lichess.org/@/${encodeURIComponent(username)}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareStatus('copied');
      window.setTimeout(() => setShareStatus('idle'), 2400);
    } catch {
      setShareStatus('error');
      window.setTimeout(() => setShareStatus('idle'), 2400);
    }
  }

  return (
    <div className={styles.screen} data-mobile-profile="true">
      <div className={styles.banner}>
        <BannerPattern patternId={patternId} />
        <div className={styles.bannerFade} aria-hidden="true" />
        <div className={styles.bannerActions}>
          <button
            type="button"
            className={styles.bannerBtn}
            aria-label="Close profile"
            onClick={onClose}
          >
            <X size={22} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.bannerBtn}
            aria-label="Accounts & Settings"
            onClick={onSettings}
          >
            <Settings size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={styles.body}>
        <section className={styles.identity} aria-label="Player identity">
          <div className={styles.avatarRow}>
            <div className={styles.avatarFrame}>
              <PlayerAvatar size={76} radius={12} />
              {signedIn && (
                <span className={styles.onlineDot} aria-label="Online" />
              )}
            </div>
          </div>

          <div className={styles.identityText}>
            <div className={styles.nameLine}>
              <h1 className={styles.username}>
                {username ? `@${username}` : 'Your profile'}
              </h1>
              {profile?.title && (
                <span className={styles.titleBadge}>{profile.title}</span>
              )}
              {flagEmoji && (
                <span
                  className={styles.flagEmoji}
                  role="img"
                  aria-label={`Country: ${profile?.country}`}
                >
                  {flagEmoji}
                </span>
              )}
            </div>
            {signedIn ? (
              displayName ? (
                <p className={styles.realName}>{displayName}</p>
              ) : null
            ) : (
              <p className={styles.realName}>Local profile on this device</p>
            )}
          </div>
        </section>

        {signedIn ? (
          <div className={styles.metaRow} aria-label="Profile summary">
            <div className={styles.metaItem}>
              <strong>{joinedLabel ?? '—'}</strong>
              <small>Joined</small>
            </div>
            <button
              type="button"
              className={styles.metaBtn}
              onClick={() => setFriendsSheetOpen(true)}
            >
              <strong>{friends.length}</strong>
              <small>{friends.length === 1 ? 'Friend' : 'Friends'}</small>
            </button>
            <button
              type="button"
              className={styles.metaBtn}
              onClick={onHistory}
            >
              <strong>{progress.reviewed}</strong>
              <small>Reviewed</small>
            </button>
          </div>
        ) : (
          <div
            className={`${styles.metaRow} ${styles.metaRowSignedOut}`}
            aria-label="Local profile summary"
          >
            <button
              type="button"
              className={styles.metaBtn}
              onClick={onHistory}
            >
              <strong>{progress.reviewed}</strong>
              <small>Reviewed</small>
            </button>
            <button
              type="button"
              className={styles.metaBtn}
              onClick={onHistory}
            >
              <strong>{progress.saved}</strong>
              <small>Saved</small>
            </button>
          </div>
        )}

        {signedIn ? (
          <>
            <div className={styles.actionRow}>
              <button
                type="button"
                className={styles.addFriendsBtn}
                onClick={() => setFriendsSheetOpen(true)}
              >
                <UserPlus size={18} aria-hidden="true" />
                Add Friends
              </button>
              <button
                type="button"
                className={styles.shareBtn}
                aria-label={
                  shareStatus === 'copied'
                    ? 'Profile link copied'
                    : 'Share Lichess profile'
                }
                onClick={() => void handleShareProfile()}
              >
                {shareStatus === 'copied' ? (
                  <Check size={19} aria-hidden="true" />
                ) : (
                  <Share2 size={19} aria-hidden="true" />
                )}
              </button>
            </div>
            {shareStatus !== 'idle' && (
              <p className={styles.shareNote} role="status">
                {shareStatus === 'copied'
                  ? 'Lichess profile link copied'
                  : 'Could not copy link right now'}
              </p>
            )}
          </>
        ) : (
          <button
            type="button"
            className={styles.connectBtn}
            onClick={onConnect}
          >
            Connect Lichess
          </button>
        )}

        <section className={styles.highlights} aria-label="Progress highlights">
          <button
            type="button"
            className={`${styles.highlightTile} ${styles.toneStreak}`}
            onClick={onPuzzles}
          >
            <span className={styles.highlightIcon} aria-hidden="true">
              <StreakFlameIcon
                active={progress.streak > 0}
                streak={progress.streak}
                size={26}
              />
            </span>
            <strong>{progress.streak}d</strong>
            <small>Streak</small>
          </button>

          <button
            type="button"
            className={`${styles.highlightTile} ${styles.tonePuzzles}`}
            onClick={onPuzzles}
          >
            <span className={styles.highlightIcon} aria-hidden="true">
              <PuzzleTierBadge
                tierId={progress.tierId}
                level={progress.level}
                size={28}
              />
            </span>
            <strong>{progress.tier}</strong>
            <small>Lv {progress.level}</small>
          </button>

          <button
            type="button"
            className={`${styles.highlightTile} ${styles.toneSkills}`}
            onClick={onSkills}
          >
            <span className={styles.highlightIcon} aria-hidden="true">
              <PuzzleRatedTargetIcon size={26} />
            </span>
            <strong>{progress.skills}</strong>
            <small>Skills</small>
          </button>
        </section>

        {signedIn && <MobileHomeRatings account={account} onStats={onStats} />}

        <section
          className={styles.section}
          aria-labelledby={milestonesHeadingId}
        >
          <div className={styles.sectionHead}>
            <div className={styles.sectionTitle}>
              <h2 id={milestonesHeadingId}>Milestones</h2>
              <small className={styles.count}>
                {unlockedCount}/{milestones.length}
              </small>
            </div>
          </div>
          {unlockedCount === 0 && (
            <p className={styles.milestoneEmptyNote}>
              Play games, solve puzzles, and review moves to unlock milestones.
            </p>
          )}
          <div
            className={styles.milestoneRail}
            aria-label="Milestones"
            data-home-carousel="true"
          >
            {milestones.map((m) => (
              <div
                key={m.id}
                className={`${styles.milestoneCard} ${m.unlocked ? '' : styles.milestoneLocked}`}
                data-unlocked={m.unlocked ? 'true' : 'false'}
              >
                <span className={styles.milestoneIcon} aria-hidden="true">
                  <MilestoneIcon kind={m.iconKind} progress={progress} />
                </span>
                <strong>{m.label}</strong>
                <small>{m.detail}</small>
                {!m.unlocked && (
                  <span className={styles.progressTrack} aria-hidden="true">
                    <span
                      className={styles.progressFill}
                      style={{
                        width: `${Math.round(m.progressRatio * 100)}%`,
                      }}
                    />
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {signedIn && (
          <MobileHomeFriends
            account={account}
            recentGames={unifiedGames}
            onChallengeFriend={onChallengeFriend}
            showActionCards={false}
            sheetOpen={friendsSheetOpen}
            onSheetOpenChange={setFriendsSheetOpen}
          />
        )}

        <section aria-labelledby={historyHeadingId}>
          <div className={homeHistoryStyles.sectionHead}>
            <div className={homeHistoryStyles.sectionTitle}>
              <h2 id={historyHeadingId}>Game History</h2>
              {unifiedGames.length > 0 && <small>{unifiedGames.length}</small>}
            </div>
            <div className={homeHistoryStyles.sectionRight}>
              {recentPreview.length > 0 && (
                <span className={homeHistoryStyles.accuracyLabel}>
                  Accuracy
                </span>
              )}
            </div>
          </div>
          {recentPreview.length > 0 ? (
            <>
              <UnifiedGameList
                items={recentPreview}
                variant="mobile"
                compactHome
                onOpen={onOpenGame}
              />
              <button
                type="button"
                className={homeHistoryStyles.viewAllBtn}
                onClick={onHistory}
              >
                View All Games
              </button>
            </>
          ) : (
            <div className={styles.emptyHistoryCard}>
              <p>Your played and reviewed games appear here on this device.</p>
              <button
                type="button"
                className={styles.emptyHistoryLink}
                onClick={onReview}
              >
                Import or try a sample in Review
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
