import styles from './StatsKpiStrip.module.css';

export interface StatsKpiItem {
  label: string;
  value: string;
}

export function StatsKpiStrip({ items }: { items: readonly StatsKpiItem[] }) {
  return (
    <dl className={styles.strip}>
      {items.map((item) => (
        <div key={item.label} className={styles.cell}>
          <dd className={styles.value}>{item.value}</dd>
          <dt className={styles.label}>{item.label}</dt>
        </div>
      ))}
    </dl>
  );
}
