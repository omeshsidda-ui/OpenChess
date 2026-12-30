import { useEffect, useState } from 'react';
import { KnightIcon } from '@/shared/components/BrandIcons';
import { RatingCategoryIcon } from '@/shared/icons';
import { ArrowLeft, Upload } from 'lucide-react';
import {
  LichessWdlRecord,
  type LichessAccountControl,
} from '@/features/play-online/LichessAccountUI';
import {
  fetchPerfStats,
  fetchRatingHistory,
  STATS_PERFS,
  type RatingPoint,
  type StatsPerf,
} from '@/features/play-online/lichessStats';
import { TrainingSummary, type TrainingProgress } from './TrainingProgress';

const perfs = Object.keys(STATS_PERFS) as StatsPerf[];
const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
const periods = [
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
  { label: '1 year', days: 365 },
  { label: 'All time', days: 0 },
];

async function loadStats(username: string, revision: string) {
  const [history, ...performances] = await Promise.all([
    fetchRatingHistory(username, revision),
    ...perfs.map((perf) => fetchPerfStats(username, perf, revision)),
  ]);
  return { history, performances };
}

function RatingChart({
  points,
  perf,
}: {
  points: RatingPoint[];
  perf: StatsPerf;
}) {
  const [index, setIndex] = useState<number | null>(null);
  if (!points.length)
    return (
      <p className="profile-empty">
        No {STATS_PERFS[perf].toLowerCase()} ratings in this period.
      </p>
    );

  const active = Math.min(index ?? points.length - 1, points.length - 1);
  const first = points[0];
  const last = points[points.length - 1];
  const min =
    Math.floor(
      points.reduce(
        (value, point) => Math.min(value, point.rating),
        first.rating,
      ) / 25,
    ) *
      25 -
    25;
  const max =
    Math.ceil(
      points.reduce(
        (value, point) => Math.max(value, point.rating),
        first.rating,
      ) / 25,
    ) *
      25 +
    25;
  const width = 600;
  const x = (point: RatingPoint) =>
    first.date === last.date
      ? width / 2
      : 48 + (536 * (point.date - first.date)) / (last.date - first.date);
  const y = (rating: number) => 112 - (96 * (rating - min)) / (max - min);
  const selected = points[active];

  return (
    <div className="rating-chart">
      <p className="rating-chart-current">
        <strong>{selected.rating}</strong>
        <span>{dateFormat.format(selected.date)}</span>
      </p>
      <svg
        viewBox="0 0 600 128"
        role="img"
        aria-label={STATS_PERFS[perf] + ' rating history'}
        onPointerMove={(event) => {
          const matrix = event.currentTarget.getScreenCTM();
          if (!matrix) return;
          const pos = new DOMPoint(
            event.clientX,
            event.clientY,
          ).matrixTransform(matrix.inverse());
          const closest = points.reduce(
            (best, point, i) =>
              Math.abs(x(point) - pos.x) < Math.abs(x(points[best]) - pos.x)
                ? i
                : best,
            0,
          );
          setIndex(closest);
        }}
      >
        {[max, Math.round((max + min) / 2), min].map((tick) => (
          <g key={tick}>
            <text x="0" y={y(tick)} dominantBaseline="middle">
              {tick}
            </text>
            <line x1="48" x2="584" y1={y(tick)} y2={y(tick)} />
          </g>
        ))}
        <polyline
          points={points
            .map((point) => `${x(point)},${y(point.rating)}`)
            .join(' ')}
        />
        <circle cx={x(selected)} cy={y(selected.rating)} r="5" />
      </svg>
      {points.length > 1 && (
        <input
          type="range"
          aria-label="Inspect rating by date"
          aria-valuetext={`${selected.rating} on ${dateFormat.format(selected.date)}`}
          min={0}
          max={points.length - 1}
          value={active}
          onChange={(event) => setIndex(event.currentTarget.valueAsNumber)}
        />
      )}
    </div>
  );
}

export function ProfileStats({
  account,
  progress,
  initialPerf,
  onConnect,
  onBack,
  onPlayBots,
  onImport,
}: {
  account: LichessAccountControl;
  progress: TrainingProgress;
  initialPerf?: StatsPerf;
  onConnect: () => void;
  onBack?: () => void;
  onPlayBots?: () => void;
  onImport?: () => void;
}) {
  const username =
    account.status === 'signed_in' ? account.profile?.username : undefined;
  const revision = perfs
    .map((perf) => {
      const rating = account.ratings?.[perf];
      return rating ? `${rating.rating}/${rating.games}` : '';
    })
    .join(',');
  const [perf, setPerf] = useState<StatsPerf>(initialPerf ?? 'rapid');
  const [days, setDays] = useState(0);
  const [today] = useState(Date.now);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{
    username: string;
    revision: string;
    stats: Awaited<ReturnType<typeof loadStats>>;
  }>();
  const stats =
    result?.username === username && result?.revision === revision
      ? result?.stats
      : undefined;
  const failed =
    stats?.history.unavailable ||
    stats?.performances.some((data) => data.unavailable);

  useEffect(() => {
    if (!username) return;
    let current = true;
    void loadStats(username, revision).then((data) => {
      if (current) setResult({ username, revision, stats: data });
    });
    return () => {
      current = false;
    };
  }, [username, revision, retry]);

  const history = stats?.history.data;
  const cutoff = today - days * 24 * 60 * 60_000;
  const points =
    history?.[perf]?.filter((point) => !days || point.date >= cutoff) ?? [];

  return (
    <div className="profile-stats">
      {onBack && (
        <div className="profile-heading">
          <button type="button" className="desktop-secondary" onClick={onBack}>
            <ArrowLeft size={16} aria-hidden="true" /> Back
          </button>
          <h1>Profile &amp; Stats</h1>
        </div>
      )}
      <section className="profile-identity" aria-label="Player profile">
        <KnightIcon size={48} />
        <div>
          <h2>{username ? '@' + username : 'Your profile'}</h2>
          {username && account.stats && (
            <LichessWdlRecord stats={account.stats} showTotal />
          )}
          {!username && (
            <p>Connect Lichess to sync live ratings and game history.</p>
          )}
        </div>
        {!username && (
          <div className="profile-identity-actions">
            <button
              type="button"
              className="desktop-primary"
              onClick={onConnect}
            >
              Connect Lichess
            </button>
            {onPlayBots && (
              <button
                type="button"
                className="desktop-secondary"
                onClick={onPlayBots}
              >
                Play Bots
              </button>
            )}
            {onImport && (
              <button
                type="button"
                className="desktop-secondary"
                onClick={onImport}
              >
                <Upload size={15} aria-hidden="true" />
                Import Game
              </button>
            )}
          </div>
        )}
      </section>
      {!username && (
        <section
          className="profile-breakdown profile-breakdown-preview"
          aria-label="Ratings preview"
        >
          {perfs.map((key) => (
            <div
              className="profile-perf-card profile-perf-card-preview"
              key={key}
            >
              <h3>
                <span className="profile-perf-label">
                  <span className="profile-perf-icon" aria-hidden="true">
                    <RatingCategoryIcon kind={key} size={20} />
                  </span>
                  {STATS_PERFS[key]}
                </span>
                <strong>—</strong>
              </h3>
              <p>Connect to track</p>
            </div>
          ))}
        </section>
      )}
      {username && (
        <div className="profile-stats-grid">
          <section className="profile-history">
            <div className="profile-chart-heading">
              <h2>Rating history</h2>
              <label>
                <select
                  aria-label="Rating history timeframe"
                  value={days}
                  onChange={(event) =>
                    setDays(Number(event.currentTarget.value))
                  }
                >
                  {periods.map((period) => (
                    <option key={period.days} value={period.days}>
                      {period.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="profile-perf-switcher" aria-label="Rating category">
              {perfs.map((key) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={perf === key}
                  onClick={() => setPerf(key)}
                >
                  {STATS_PERFS[key]}
                </button>
              ))}
            </div>
            {!stats ? (
              <p className="profile-empty" role="status">
                Loading Lichess stats…
              </p>
            ) : history ? (
              <RatingChart key={perf + days} points={points} perf={perf} />
            ) : (
              <p className="profile-empty">
                Rating history is unavailable right now.
              </p>
            )}
            {failed && (
              <div className="profile-retry" role="status">
                <p>Some Lichess stats could not refresh.</p>
                <button type="button" onClick={() => setRetry(retry + 1)}>
                  Retry
                </button>
              </div>
            )}
          </section>
          <section
            className="profile-breakdown"
            aria-label="Ratings by category"
          >
            {perfs.map((key, index) => {
              const summary = stats?.performances[index]?.data;
              const current = account.ratings?.[key];
              const peak =
                summary?.peak ??
                history?.[key]?.reduce(
                  (max, point) => Math.max(max, point.rating),
                  0,
                );
              const games = summary?.games ?? current?.games;
              const hasPlayed = (games ?? 0) > 0;
              const displayRating = hasPlayed
                ? (current?.rating ?? summary?.rating)
                : undefined;
              return (
                <div className="profile-perf-card" key={key}>
                  <h3>
                    <span className="profile-perf-label">
                      <span className="profile-perf-icon" aria-hidden="true">
                        <RatingCategoryIcon kind={key} size={18} />
                      </span>
                      {STATS_PERFS[key]}
                    </span>
                    <strong>
                      {displayRating ?? '—'}
                      {hasPlayed && current?.prov ? '?' : ''}
                    </strong>
                  </h3>
                  <p>
                    {[
                      peak ? 'Best ' + peak : '',
                      games == null
                        ? ''
                        : games + (key === 'puzzle' ? ' puzzles' : ' games'),
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'No stats available'}
                  </p>
                  {summary?.win != null &&
                    summary.draw != null &&
                    summary.loss != null && (
                      <p aria-label="Wins, draws and losses">
                        {summary.win}W · {summary.draw}D · {summary.loss}L
                      </p>
                    )}
                </div>
              );
            })}
          </section>
        </div>
      )}
      <TrainingSummary progress={progress} />
    </div>
  );
}
