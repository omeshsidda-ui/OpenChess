import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';

export function TopHeader({
  title,
  onBack,
  backLabel = 'Go back',
  right,
}: {
  title: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  right?: ReactNode;
}) {
  return (
    <header className="library-header">
      {onBack ? (
        <button type="button" aria-label={backLabel} onClick={onBack}>
          <ChevronLeft size={26} strokeWidth={2.3} aria-hidden="true" />
        </button>
      ) : (
        <span />
      )}
      <h1>{title}</h1>
      {right ? <div className="library-header-tools">{right}</div> : <span />}
    </header>
  );
}

export function SectionHeading({
  id,
  title,
  count,
  actions,
}: {
  id?: string;
  title: ReactNode;
  count?: number;
  actions?: ReactNode;
}) {
  return (
    <div className="oc-section-head">
      <div className="oc-section-title">
        <h2 id={id}>{title}</h2>
        {typeof count === 'number' && count > 0 && <small>{count}</small>}
      </div>
      {actions && <div className="oc-section-actions">{actions}</div>}
    </div>
  );
}

export function GroupedCard({
  children,
  className = '',
  role,
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  role?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      className={className ? `oc-grouped-card ${className}` : 'oc-grouped-card'}
      role={role}
      aria-label={ariaLabel}
    >
      {children}
    </div>
  );
}
