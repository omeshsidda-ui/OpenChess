import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { ScheduleTvIcon } from '@/shared/icons';
import type { WatchScheduleBlock } from './watchTypes';
import styles from './WatchShared.module.css';

function startOfDayMs(date: Date): number {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return copy.getTime();
}

function formatClockTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function WatchScheduleCard({
  blocks,
  onSelectEvent,
  onOpenFullSchedule,
  compact = false,
}: {
  blocks: readonly WatchScheduleBlock[];
  onSelectEvent: (tourId: string, roundId: string) => void;
  onOpenFullSchedule?: () => void;
  compact?: boolean;
}) {
  const [selectedDayOffset, setSelectedDayOffset] = useState<0 | 1 | 2>(0);
  const [anchorTimeMs] = useState(() => Date.now());

  const days = useMemo(() => {
    const base = new Date(anchorTimeMs);
    return ([0, 1, 2] as const).map((offset) => {
      const d = new Date(
        base.getFullYear(),
        base.getMonth(),
        base.getDate() + offset,
      );
      return {
        offset,
        startMs: startOfDayMs(d),
        endMs: startOfDayMs(d) + 24 * 60 * 60 * 1000,
        dayNum: d.getDate(),
        weekday: d.toLocaleDateString([], { weekday: 'short' }).toUpperCase(),
        month: d.toLocaleDateString([], { month: 'short' }).toUpperCase(),
      };
    });
  }, [anchorTimeMs]);

  const activeDay = days[selectedDayOffset];

  const dayBlocks = useMemo(() => {
    const filtered = blocks.filter(
      (b) => b.startsAt >= activeDay.startMs && b.startsAt < activeDay.endMs,
    );
    return compact ? filtered.slice(0, 6) : filtered;
  }, [blocks, activeDay.startMs, activeDay.endMs, compact]);

  return (
    <section className={styles.card} aria-label="Broadcast Schedule">
      {onOpenFullSchedule ? (
        <button
          type="button"
          className={styles.cardHeaderBtn}
          onClick={onOpenFullSchedule}
        >
          <span className={styles.cardHeaderLeft}>
            <ScheduleTvIcon size={22} />
            <span>Broadcast Schedule</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      ) : (
        <div className={styles.cardHeaderStatic}>
          <span className={styles.cardHeaderLeft}>
            <ScheduleTvIcon size={22} />
            <span>Broadcast Schedule</span>
          </span>
        </div>
      )}

      <div
        className={styles.scheduleDays}
        role="tablist"
        aria-label="Schedule days"
      >
        <span className={styles.scheduleMonth}>{activeDay.month}</span>
        {days.map((day) => (
          <button
            key={day.offset}
            type="button"
            role="tab"
            aria-selected={selectedDayOffset === day.offset}
            className={`${styles.dayPill} ${selectedDayOffset === day.offset ? styles.dayPillActive : ''}`}
            onClick={() => setSelectedDayOffset(day.offset)}
          >
            <strong>{day.dayNum}</strong>
            <span>{day.weekday}</span>
          </button>
        ))}
      </div>

      {dayBlocks.length > 0 ? (
        <div className={styles.scheduleList}>
          {dayBlocks.map((block) => (
            <div key={block.id} className={styles.scheduleRow}>
              <div className={styles.scheduleTimeCol}>
                {formatClockTime(block.startsAt)}
              </div>
              <button
                type="button"
                className={`${styles.scheduleBlock} ${
                  block.tone === 'major'
                    ? styles.scheduleBlockMajor
                    : styles.scheduleBlockStandard
                }`}
                onClick={() => onSelectEvent(block.tourId, block.roundId)}
              >
                <strong>{block.title}</strong>
                <span>
                  {block.isLive ? 'LIVE · ' : ''}
                  {block.subtitle} · {formatClockTime(block.startsAt)} –{' '}
                  {formatClockTime(block.endsAt)}
                </span>
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.emptyBox}>
          No scheduled broadcasts on {activeDay.month} {activeDay.dayNum}.
        </div>
      )}
    </section>
  );
}
