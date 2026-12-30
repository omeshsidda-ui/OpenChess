import { CoachAvatar, useLesson } from '@/shared/coach/Coach';
import { triggerHaptic } from '@/shared/lib/nativeMotion';
import { prefetchMobileScreen } from '@/shared/lib/screenPrefetch';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Settings,
  Star,
} from 'lucide-react';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';
import { useResolvedReviewWorkspace } from './ReviewWorkspaceContext';
import { EvalChart } from './EvalChart';
import { PhaseAccuracy } from './PhaseAccuracy';
import { SummaryComparison } from './SummaryComparison';
import { getMoveLabelMeta, renderMoveLabelIcon } from './moveLabels';
import { Takeaways } from './Skills';
import './mobile-summary.css';

export type MobileSummaryProps = Partial<ReviewWorkspaceProps> & {
  onBack: () => void;
  onStart: () => void;
  onMore: () => void;
  onSkills?: () => void;
  showTakeaways?: boolean;
};

export function MobileSummary(props: MobileSummaryProps) {
  const ws = useResolvedReviewWorkspace(props);
  const p = { ...props, ...ws };
  const moves = p.mainline
    .slice(1)
    .map((id) => p.nodes[id])
    .filter(Boolean);

  const moments = p.review.turningPoints
    .filter((id) => p.mainline.includes(id))
    .slice(0, 3);

  const notation = (id: string) => {
    const node = p.nodes[id];
    const parent = node.parentId ? p.nodes[node.parentId] : undefined;
    const fen = parent?.fen.split(' ');
    return `${fen?.[5] ?? ''}${fen?.[1] === 'b' ? '...' : '.'} ${node.san ?? ''}`;
  };
  const analyzing =
    p.analysisStatus === 'refining' || p.analysisStatus === 'sweeping';
  const key = moments[0];
  const message = useLesson(
    p.recap ??
      (key
        ? `Let’s look at ${notation(key)}. ${p.review.moves[key].coach}`
        : analyzing
          ? 'I’m checking each move for turning points.'
          : moves.length
            ? 'Step through the game and compare your moves with the engine’s choices.'
            : 'This position has no moves to review.'),
    'summary',
  );
  const players = (['w', 'b'] as const).map((side) => ({
    side,
    played: moves.filter(
      (node) =>
        node.parentId && p.nodes[node.parentId]?.fen.split(' ')[1] === side,
    ),
  }));
  const stats = [
    { label: 'Moves', matches: () => true },
    { label: 'Captures', matches: (san: string) => san.includes('x') },
    { label: 'Checks', matches: (san: string) => /[+#]$/.test(san) },
  ];

  const whiteSkillCount = p.skills.ready
    ? new Set(
        p.skills.moments
          .filter((moment) => moment.side === 'w')
          .map((moment) => moment.skill),
      ).size
    : null;
  const blackSkillCount = p.skills.ready
    ? new Set(
        p.skills.moments
          .filter((moment) => moment.side === 'b')
          .map((moment) => moment.skill),
      ).size
    : null;

  return (
    <div className={`mobile-summary ${p.theme}`}>
      <header className="ms-header">
        <div className="ms-header-start">
          <button type="button" onClick={p.onBack} aria-label="Go back">
            <ChevronLeft size={26} strokeWidth={2.3} aria-hidden="true" />
          </button>
        </div>
        <h1>Game Review</h1>
        <div className="ms-header-end">
          <button
            type="button"
            onClick={() => p.onNavigate(p.mainline[0])}
            aria-label="Explore from starting position"
          >
            <Search size={22} strokeWidth={2.3} aria-hidden="true" />
          </button>
          <button type="button" onClick={p.onMore} aria-label="More options">
            <Settings size={22} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </header>
      <main className="ms-content">
        <div className="ms-coach">
          <CoachAvatar />
          <p>{message}</p>
        </div>
        {p.showTakeaways && <Takeaways {...p} />}
        {analyzing && (
          <div className="ms-progress" role="status">
            <span>
              Analyzing game · {Math.round((p.analysisProgress ?? 0) * 100)}%
            </span>
            <progress max={1} value={p.analysisProgress ?? 0} />
            {p.onCancel && (
              <button
                type="button"
                className="ms-progress-action"
                onClick={p.onCancel}
              >
                Cancel
              </button>
            )}
          </div>
        )}
        {!analyzing &&
          p.analysisStatus !== 'done' &&
          p.review.accuracy.white == null &&
          p.review.accuracy.black == null &&
          moves.length > 0 &&
          p.onAnalyze && (
            <div className="ms-progress" role="status">
              <span>Game not fully analyzed yet.</span>
              <button
                type="button"
                className="ms-progress-action"
                onClick={p.onAnalyze}
              >
                Analyze game
              </button>
            </div>
          )}
        {p.analysisError && <p role="status">{p.analysisError}</p>}
        <EvalChart
          mainline={p.mainline}
          nodes={p.nodes}
          evaluations={p.evaluations}
          review={p.review}
          moments={moments}
          onSelect={p.onNavigate}
          variant="mobile"
        />
        <SummaryComparison
          nodes={p.nodes}
          mainline={p.mainline}
          review={p.review}
          white={p.white}
          black={p.black}
          variant="mobile"
          skillsSlot={
            p.onSkills && p.skills.enabled ? (
              <button
                type="button"
                className="ms-row ms-skills-row"
                onClick={p.onSkills}
                aria-label="Skills"
              >
                <span>Skills</span>
                <b>{whiteSkillCount ? whiteSkillCount : '–'}</b>
                <i aria-hidden="true">
                  <Star size={14} fill="currentColor" />
                </i>
                <b>{blackSkillCount ? blackSkillCount : '–'}</b>
              </button>
            ) : undefined
          }
        />
        {moments.length > 0 && (
          <section className="ms-moments">
            <h2>Key moments</h2>
            {moments.map((id) => {
              const meta = getMoveLabelMeta(p.review.moves[id].label);
              const label = meta?.key ?? p.review.moves[id].label.toLowerCase();
              return (
                <button
                  key={id}
                  type="button"
                  className={label}
                  onClick={() => p.onNavigate(id)}
                >
                  <i aria-hidden="true">
                    {meta ? renderMoveLabelIcon(meta.key, 14) : null}
                  </i>
                  <strong>{notation(id)}</strong>
                  <span>{meta?.label ?? label}</span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              );
            })}
          </section>
        )}
        {!p.showTakeaways && <Takeaways {...p} />}
        <section className="ms-stats">
          <h2>Game stats</h2>
          {p.opening && <p>{p.opening}</p>}
          {stats.map((stat) => (
            <div key={stat.label} className="ms-row">
              <span>{stat.label}</span>
              {players.map(({ played, side }) => (
                <b key={side}>
                  {played.filter((node) => stat.matches(node.san ?? '')).length}
                </b>
              ))}
            </div>
          ))}
          <PhaseAccuracy phases={p.review.phases} rating={p.review.rating} />
        </section>
      </main>
      <div className="ms-sticky">
        <button
          type="button"
          aria-label="Start review"
          onPointerDown={() => void prefetchMobileScreen('guided')}
          onFocus={() => void prefetchMobileScreen('guided')}
          onClick={() => {
            triggerHaptic('light');
            p.onStart();
          }}
        >
          Start Review
        </button>
      </div>
    </div>
  );
}
