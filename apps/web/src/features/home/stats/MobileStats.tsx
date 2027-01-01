import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  Upload,
} from 'lucide-react';
import type { LichessAccountControl } from '@/features/play-online/LichessAccountUI';
import {
  fetchPerfStats,
  fetchRatingHistory,
  STATS_PERFS,
  type PerfStats,
  type RatingHistory,
  type StatsPerf,
} from '@/features/play-online/lichessStats';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import type { ImportedGame } from '@/shared/data';
import {
  PlayerAvatar,
  RatingCategoryIcon,
  StatsBarsIcon,
} from '@/shared/icons';
import { countryCodeToFlag, formatJoinedMonth } from '../profileMilestones';
import { TrainingSummary, type TrainingProgress } from '../TrainingProgress';
import { mergeUnifiedGames } from '../unifiedGames';
import type { RecentGames } from '../useRecentGames';
import { ColorSplitFilter } from './ColorSplitFilter';
import { OutcomeBreakdownGrid } from './OutcomeBreakdownGrid';
import { RatingAreaChart } from './RatingAreaChart';
import { StatsHighlightsList } from './StatsHighlightsList';
import { StatsKpiStrip, type StatsKpiItem } from './StatsKpiStrip';
import {
  buildOutcomeStats,
  computeLocalColorSplits,
  computeRatingDelta,
  DEFAULT_STATS_DAYS,
  filterPointsByDays,
  pickInitialTimeframe,
  STATS_TIMEFRAMES,
  type StatsColorFilter,
} from './statsModel';
import styles from './MobileStats.module.css';

const PERF_KEYS = Object.keys(STATS_PERFS) as StatsPerf[];

export interface MobileStatsProps {
  account: LichessAccountControl;
  progress: TrainingProgress;
  recent: RecentGames;
  saved: ImportedGame[];
  initialPerf?: StatsPerf;
  onBack: () => void;
  onConnect: () => void;
  onPlayBots?: () => void;
  onImport?: () => void;
}

type StatsLoadResult = {
  history: { data: RatingHistory | null; unavailable: boolean };
  performances: Array<{ data: PerfStats | null; unavailable: boolean }>;
};

async function loadAllStats(
  username: string,
  revision: string,
): Promise<StatsLoadResult> {
  const [history, ...performances] = await Promise.all([
    fetchRatingHistory(username, revision),
    ...PERF_KEYS.map((key) => fetchPerfStats(username, key, revision)),
  ]);
  return { history, performances };
}

export function MobileStats({
  account,
  progress,
  recent,
  saved,
  initialPerf,
  onBack,
  onConnect,
  onPlayBots,
  onImport,
}: MobileStatsProps) {
  const profile = account.status === 'signed_in' ? account.profile : null;
  const username = profile?.username;
  const revision = PERF_KEYS.map((key) => {
    const r = account.ratings?.[key];
    return r ? `${r.rating}/${r.games}` : '';
  }).join(',');

  const [perf, setPerf] = useState<StatsPerf>(initialPerf ?? 'rapid');
  const [daysOverride, setDaysOverride] = useState<number | null>(null);
  const [color, setColor] = useState<StatsColorFilter>('all');
  const [expanded, setExpanded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [retry, setRetry] = useState(0);
  const [today] = useState(Date.now);
  const [compactHeader, setCompactHeader] = useState(false);
  const [result, setResult] = useState<{
    username: string;
    revision: string;
    stats: StatsLoadResult;
  }>();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { requestClose } = useDialogMotion(dialogRef, pickerOpen, () =>
    setPickerOpen(false),
  );

  useEffect(() => {
    if (!username) return;
    let current = true;
    void loadAllStats(username, revision).then((data) => {
      if (current) setResult({ username, revision, stats: data });
    });
    return () => {
      current = false;
    };
  }, [username, revision, retry]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setCompactHeader(!entries[0]?.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [username]);

  const stats =
    result?.username === username && result?.revision === revision
      ? result?.stats
      : undefined;
  const failed =
    stats?.history.unavailable ||
    stats?.performances.some((entry) => entry.unavailable);

  const history = stats?.history.data;
  const allPerfPoints = useMemo(() => history?.[perf] ?? [], [history, perf]);
  const activeDays =
    daysOverride ??
    (allPerfPoints.length
      ? pickInitialTimeframe(allPerfPoints, today, DEFAULT_STATS_DAYS)
      : DEFAULT_STATS_DAYS);
  const visiblePoints = useMemo(
    () => filterPointsByDays(allPerfPoints, activeDays, today),
    [allPerfPoints, activeDays, today],
  );

  const perfIndex = PERF_KEYS.indexOf(perf);
  const perfStats =
    perfIndex >= 0 ? stats?.performances[perfIndex]?.data : null;
  const accountRating = account.ratings?.[perf];

  const derivedHistoryPeak = allPerfPoints.reduce(
    (max, pt) => Math.max(max, pt.rating),
    0,
  );
  const peakRating =
    perfStats?.peak ??
    (derivedHistoryPeak > 0 ? derivedHistoryPeak : undefined);
  const currentRating =
    (accountRating?.games ?? perfStats?.games ?? 0) > 0
      ? (accountRating?.rating ?? perfStats?.rating)
      : visiblePoints[visiblePoints.length - 1]?.rating;
  const isProvisional = Boolean(accountRating?.prov);
  const delta = computeRatingDelta(visiblePoints);

  const unifiedGames = useMemo(
    () =>
      mergeUnifiedGames({
        saved,
        recent,
        lichessUsername: username,
      }),
    [saved, recent, username],
  );

  const localAllSplit = useMemo(
    () => computeLocalColorSplits(unifiedGames, perf, 'all', 0, today),
    [unifiedGames, perf, today],
  );
  const localActiveSplit = useMemo(
    () => computeLocalColorSplits(unifiedGames, perf, color, 0, today),
    [unifiedGames, perf, color, today],
  );

  const hasCareerBreakdown =
    perfStats?.win !== undefined &&
    perfStats?.draw !== undefined &&
    perfStats?.loss !== undefined;

  const activeOutcomes =
    color === 'all' && hasCareerBreakdown
      ? buildOutcomeStats(
          perfStats!.win!,
          perfStats!.draw!,
          perfStats!.loss!,
          perfStats?.games ?? accountRating?.games,
        )
      : localActiveSplit.outcomes;

  const usingLocalSplitNote =
    perf !== 'puzzle' && (color !== 'all' || !hasCareerBreakdown)
      ? localActiveSplit.sampleCount > 0
        ? `Based on ${localActiveSplit.sampleCount} synced ${STATS_PERFS[perf].toLowerCase()} ${localActiveSplit.sampleCount === 1 ? 'game' : 'games'}`
        : `No synced ${STATS_PERFS[perf].toLowerCase()} games as ${color} yet`
      : undefined;

  const avgOppNote =
    localAllSplit.avgOpponent.sampleCount > 0
      ? `Win/draw/loss splits from ${localAllSplit.avgOpponent.sampleCount} synced ${localAllSplit.avgOpponent.sampleCount === 1 ? 'game' : 'games'}`
      : undefined;

  const kpiItems: StatsKpiItem[] = [
    {
      label: 'Highest Rating',
      value: peakRating !== undefined ? peakRating.toLocaleString() : '—',
    },
    {
      label: 'Best Streak',
      value:
        perfStats?.bestWinStreak !== undefined
          ? String(perfStats.bestWinStreak)
          : '—',
    },
    {
      label: 'Percentile',
      value:
        perfStats?.percentile !== undefined ? `${perfStats.percentile}%` : '—',
    },
  ];

  const joinedLabel = formatJoinedMonth(profile?.createdAt);
  const flagEmoji = countryCodeToFlag(profile?.country);
  const displayName = [profile?.firstName, profile?.lastName]
    .filter(Boolean)
    .join(' ');

  function selectPerf(next: StatsPerf) {
    setPerf(next);
    setDaysOverride(null);
    setColor('all');
    requestClose();
  }

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.backBtn}
          aria-label="Back"
          onClick={onBack}
        >
          <ArrowLeft size={22} strokeWidth={2.4} aria-hidden="true" />
        </button>

        <h1 className={styles.headerTitle}>
          {username && compactHeader ? (
            <>
              <RatingCategoryIcon kind={perf} size={22} />
              <span>{STATS_PERFS[perf]}</span>
            </>
          ) : (
            <>
              <StatsBarsIcon size={22} />
              <span>Stats</span>
            </>
          )}
        </h1>

        <span className={styles.headerSpacer} aria-hidden="true" />
      </header>

      <div className={styles.body}>
        {!username ? (
          <>
            <section className={styles.signedOutCard} aria-label="Player stats">
              <div className={styles.signedOutIdentity}>
                <PlayerAvatar size={56} radius={10} />
                <div>
                  <h2>Your stats</h2>
                  <p>
                    Connect Lichess to track live ratings, rating history, and
                    career highlights.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className={styles.connectBtn}
                onClick={onConnect}
              >
                Connect Lichess
              </button>
              {(onPlayBots || onImport) && (
                <div className={styles.signedOutActions}>
                  {onPlayBots && (
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={onPlayBots}
                    >
                      Play Bots
                    </button>
                  )}
                  {onImport && (
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={onImport}
                    >
                      <Upload size={15} aria-hidden="true" />
                      Import Game
                    </button>
                  )}
                </div>
              )}
            </section>

            <section
              className={styles.previewGrid}
              aria-label="Ratings preview"
            >
              {PERF_KEYS.map((key) => (
                <div className={styles.previewCard} key={key}>
                  <div className={styles.previewLabel}>
                    <RatingCategoryIcon kind={key} size={20} />
                    <span>{STATS_PERFS[key]}</span>
                  </div>
                  <strong>—</strong>
                </div>
              ))}
            </section>

            <div className={styles.trainingWrap}>
              <TrainingSummary progress={progress} />
            </div>
          </>
        ) : (
          <>
            <div ref={sentinelRef} className={styles.identity}>
              <PlayerAvatar size={78} radius={8} />
              <div className={styles.identityText}>
                <div className={styles.handleRow}>
                  <h2>@{username}</h2>
                  {flagEmoji && (
                    <span className={styles.flag} aria-hidden="true">
                      {flagEmoji}
                    </span>
                  )}
                </div>
                {displayName && (
                  <p className={styles.realName}>{displayName}</p>
                )}
                {joinedLabel && (
                  <p className={styles.joined}>Joined {joinedLabel}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              className={styles.poolSelector}
              aria-haspopup="dialog"
              aria-expanded={pickerOpen}
              aria-label={`Select rating category: ${STATS_PERFS[perf]}`}
              onClick={() => setPickerOpen(true)}
            >
              <span className={styles.poolSelectorLead}>
                <RatingCategoryIcon kind={perf} size={24} />
                <strong>{STATS_PERFS[perf]}</strong>
              </span>
              <ChevronDown
                size={20}
                className={styles.poolChevron}
                aria-hidden="true"
              />
            </button>

            <div className={styles.tabsRow}>
              <h2 className={styles.tab}>Overview</h2>
            </div>

            <section
              className={styles.hero}
              aria-label={`${STATS_PERFS[perf]} overview`}
            >
              <div className={styles.ratingRow}>
                <strong className={styles.bigRating}>
                  {currentRating !== undefined
                    ? currentRating.toLocaleString()
                    : '—'}
                  {currentRating !== undefined && isProvisional ? '?' : ''}
                </strong>
                {delta !== null && delta !== 0 && (
                  <span
                    className={delta > 0 ? styles.deltaPos : styles.deltaNeg}
                    aria-label={`Change: ${delta > 0 ? '+' : ''}${delta}`}
                  >
                    {delta > 0 ? (
                      <ArrowUp size={14} strokeWidth={3} aria-hidden="true" />
                    ) : (
                      <ArrowDown size={14} strokeWidth={3} aria-hidden="true" />
                    )}
                    {Math.abs(delta)}
                  </span>
                )}
              </div>

              <div
                className={styles.timeframes}
                role="group"
                aria-label="Rating history timeframe"
              >
                {STATS_TIMEFRAMES.map((tf) => {
                  const active = activeDays === tf.days;
                  return (
                    <button
                      key={tf.id}
                      type="button"
                      className={`${styles.tfBtn} ${active ? styles.tfActive : ''}`}
                      aria-pressed={active}
                      onClick={() => setDaysOverride(tf.days)}
                    >
                      {tf.label}
                    </button>
                  );
                })}
              </div>

              {!stats ? (
                <div className={styles.loadingChart} role="status">
                  Loading Lichess stats…
                </div>
              ) : history ? (
                <RatingAreaChart
                  key={`${perf}-${activeDays}`}
                  points={visiblePoints}
                  perfLabel={STATS_PERFS[perf]}
                  bleed
                />
              ) : (
                <div className={styles.loadingChart}>
                  Rating history is unavailable right now.
                </div>
              )}

              {failed && (
                <div className={styles.retryBar} role="status">
                  <p>Some Lichess stats could not refresh.</p>
                  <button type="button" onClick={() => setRetry((r) => r + 1)}>
                    Retry
                  </button>
                </div>
              )}
            </section>

            <StatsKpiStrip items={kpiItems} />

            {perf !== 'puzzle' && (
              <div className={styles.breakdownBlock}>
                <ColorSplitFilter value={color} onChange={setColor} />
                {usingLocalSplitNote && (
                  <p className={styles.splitNote}>{usingLocalSplitNote}</p>
                )}
              </div>
            )}

            {perf === 'puzzle' ? (
              <section
                className={styles.puzzleActivity}
                aria-label="Puzzle activity"
              >
                <RatingCategoryIcon kind="puzzle" size={24} />
                <span>Puzzles played</span>
                <strong>
                  {(
                    perfStats?.games ?? accountRating?.games
                  )?.toLocaleString() ?? '—'}
                </strong>
              </section>
            ) : (
              <OutcomeBreakdownGrid outcomes={activeOutcomes} layout="grid" />
            )}

            {perf !== 'puzzle' && (
              <>
                <button
                  type="button"
                  className={styles.expandToggle}
                  aria-expanded={expanded}
                  onClick={() => setExpanded((prev) => !prev)}
                >
                  <span>
                    {expanded ? 'Show Less Stats' : 'Show More Stats'}
                  </span>
                  {expanded ? (
                    <ChevronUp size={18} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={18} aria-hidden="true" />
                  )}
                </button>

                {expanded && (
                  <StatsHighlightsList
                    perfStats={perfStats}
                    fallbackPeak={peakRating}
                    localAvgOpponent={localAllSplit.avgOpponent}
                    localSampleNote={avgOppNote}
                  />
                )}
              </>
            )}

            <div className={styles.trainingWrap}>
              <TrainingSummary progress={progress} />
            </div>
          </>
        )}
      </div>

      {pickerOpen && (
        <dialog
          ref={dialogRef}
          className="mobile-sheet"
          aria-label="Choose rating category"
          onCancel={(event) => {
            event.preventDefault();
            requestClose();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) requestClose();
          }}
        >
          <div className="mobile-sheet-handle" aria-hidden="true" />
          <section className={`mobile-sheet-actions ${styles.sheetBody}`}>
            <div className={styles.sheetList}>
              {PERF_KEYS.map((key) => {
                const idx = PERF_KEYS.indexOf(key);
                const summary = stats?.performances[idx]?.data;
                const r = account.ratings?.[key];
                const hasPlayed = (summary?.games ?? r?.games ?? 0) > 0;
                const val = hasPlayed
                  ? (r?.rating ?? summary?.rating)
                  : undefined;
                const selected = key === perf;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`${styles.sheetOption} ${selected ? styles.sheetOptionSelected : ''}`}
                    data-perf={key}
                    aria-pressed={selected}
                    onClick={() => selectPerf(key)}
                  >
                    <span className={styles.sheetOptionLead}>
                      <RatingCategoryIcon kind={key} size={24} />
                      <strong>{STATS_PERFS[key]}</strong>
                    </span>
                    <span className={styles.sheetOptionVal}>
                      {val !== undefined ? val.toLocaleString() : '—'}
                      {hasPlayed && r?.prov ? '?' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </dialog>
      )}
    </div>
  );
}
