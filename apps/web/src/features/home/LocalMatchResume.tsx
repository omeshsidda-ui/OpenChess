import { ChevronRight, Play } from 'lucide-react';

export type LocalResumeAction = {
  label: string;
  detail: string;
  onResume: () => void;
};

export function LocalMatchResume({
  actions,
}: {
  actions: readonly LocalResumeAction[];
}) {
  if (!actions.length) return null;
  return (
    <section className="oc-game-group" aria-label="Unfinished games">
      {actions.map(({ label, detail, onResume }) => (
        <div className="game-line" key={label}>
          <button type="button" aria-label={label} onClick={onResume}>
            <Play size={18} aria-hidden="true" />
            <span className="players">
              <strong>{label}</strong>
              <small>{detail}</small>
            </span>
            <span className="game-chevron" aria-hidden="true">
              <ChevronRight size={18} />
            </span>
          </button>
        </div>
      ))}
    </section>
  );
}
