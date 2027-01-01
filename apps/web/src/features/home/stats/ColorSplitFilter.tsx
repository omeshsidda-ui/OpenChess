import type { StatsColorFilter } from './statsModel';
import styles from './ColorSplitFilter.module.css';

const OPTIONS: readonly { value: StatsColorFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'white', label: 'White' },
  { value: 'black', label: 'Black' },
];

export function ColorSplitFilter({
  value,
  onChange,
  labels,
}: {
  value: StatsColorFilter;
  onChange: (next: StatsColorFilter) => void;
  labels?: Partial<Record<StatsColorFilter, string>>;
}) {
  return (
    <div
      className={styles.group}
      role="group"
      aria-label="Filter results by piece color"
    >
      {OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            className={`${styles.btn} ${active ? styles.active : ''}`}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
          >
            {labels?.[option.value] ?? option.label}
          </button>
        );
      })}
    </div>
  );
}
