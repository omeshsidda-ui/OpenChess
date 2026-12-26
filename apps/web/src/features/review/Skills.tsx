import { ChevronRight, Star } from 'lucide-react';
import type { Skill, SkillMoment } from '@openchess/review-engine';
import { skillDecisionKey } from '@/shared/data/skillProgress';
import type { SkillsProgress } from './useSkills';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';
import './skills.css';

const catalog: Record<
  Skill,
  { title: string; description: string; group: string }
> = {
  development: {
    title: 'Development',
    description:
      'Bring a knight or bishop off its original square early so it can join the game.',
    group: 'Fundamentals',
  },
  castling: {
    title: 'Castling',
    description:
      'Castle to move your king away from the center and bring a rook into play.',
    group: 'Fundamentals',
  },
  opening: {
    title: 'Opening accuracy',
    description:
      'Play a move from the opening book for the position on the board.',
    group: 'Openings',
  },
  fork: {
    title: 'Winning fork',
    description:
      'Attack two pieces at once and leave a material gain available after every legal reply.',
    group: 'Tactics',
  },
  pin: {
    title: 'Pin to the king',
    description:
      'Line up a bishop, rook or queen so an opposing piece cannot move freely without exposing its king.',
    group: 'Tactics',
  },
  hanging: {
    title: 'Hanging-piece capture',
    description:
      'Take an exposed piece without an immediate recapture or equal material loss.',
    group: 'Tactics',
  },
};

function unclaimed(moments: readonly SkillMoment[], progress: SkillsProgress) {
  return moments.filter(
    (moment) => !progress.claimed?.has(skillDecisionKey(moment)),
  );
}

export function SkillMarker({
  progress,
  id,
}: {
  progress: SkillsProgress;
  id: string;
}) {
  const moments = progress.byMove.get(id);
  if (!progress.enabled || !moments) return null;
  const pending = progress.claimed ? unclaimed(moments, progress).length : 0;
  const label = pending
    ? `${pending} skill ${pending === 1 ? 'point' : 'points'} available`
    : 'Verified skill move';
  return (
    <span className="skill-marker" title={label} aria-label={label} role="img">
      <Star
        size={12}
        fill={progress.claimed && !pending ? 'currentColor' : 'none'}
      />
    </span>
  );
}

export function SkillsPanel({ progress }: { progress: SkillsProgress }) {
  const available = progress.claimed
    ? new Set(unclaimed(progress.moments, progress).map(skillDecisionKey)).size
    : undefined;

  return (
    <div className="skills-panel">
      <label className="skills-preference">
        <span>Earn skill points</span>
        <input
          type="checkbox"
          role="switch"
          className="oc-switch"
          checked={progress.enabled}
          onChange={progress.toggle}
        />
      </label>
      {progress.storageError ? (
        <p role="status">Skill progress is unavailable on this device.</p>
      ) : progress.enabled && progress.ready && available !== undefined ? (
        <p>
          {available
            ? `${available} ${available === 1 ? 'point' : 'points'} available in this review. Visit marked moves to earn them.`
            : 'No unclaimed points in this review.'}
        </p>
      ) : !progress.enabled ? (
        <p>Earning is paused. Your points are saved on this device.</p>
      ) : (
        <p>Finish analyzing a game to find skill moves.</p>
      )}
      {progress.enabled && progress.current?.length ? (
        <div className="skills-current">
          <h3>{progress.current[0].notation}</h3>
          <ul>
            {progress.current.map((item) => (
              <li key={item.skill}>{item.detail}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {['Fundamentals', 'Openings', 'Tactics'].map((group) => (
        <section key={group} className="skills-group">
          <h3>{group}</h3>
          {Object.entries(catalog).map(([key, skill]) => {
            if (skill.group !== group) return null;
            const count = progress.counts?.[key as Skill];
            return (
              <details key={key}>
                <summary>
                  <span>{skill.title}</span>
                  <span className="skills-count">
                    {count === undefined
                      ? '—'
                      : `${count} ${count === 1 ? 'point' : 'points'}`}
                  </span>
                  <ChevronRight size={14} aria-hidden="true" />
                </summary>
                <p>{skill.description}</p>
              </details>
            );
          })}
        </section>
      ))}
    </div>
  );
}

export function Takeaways({
  skills,
  nodes,
  review,
  onNavigate,
}: ReviewWorkspaceProps) {
  if (!skills.ready) return null;
  const highlight =
    skills.moments.find(
      ({ skill }) => skill === 'fork' || skill === 'pin' || skill === 'hanging',
    ) ??
    skills.moments.find(
      ({ skill }) => skill === 'development' || skill === 'castling',
    ) ??
    skills.moments[0];
  const turningPoint = review.turningPoints.find(
    (id) => (review.moves[id]?.loss ?? 0) >= 7,
  );
  const turningNode = turningPoint ? nodes[turningPoint] : undefined;
  const parent = turningNode?.parentId
    ? nodes[turningNode.parentId]
    : undefined;
  const fen = parent?.fen.split(' ');
  return (
    <section className="review-takeaways" aria-label="Takeaways">
      <h2>Takeaways</h2>
      {highlight && (
        <div>
          <button type="button" onClick={() => onNavigate(highlight.nodeId)}>
            <strong>{catalog[highlight.skill].title}</strong>
            <span>{highlight.notation}</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
          <p>{highlight.detail}</p>
        </div>
      )}
      {turningPoint && turningNode && fen && (
        <div>
          <button type="button" onClick={() => onNavigate(turningPoint)}>
            <strong>Move to revisit</strong>
            <span>
              {fen[5]}
              {fen[1] === 'w' ? '.' : '…'} {turningNode.san}
            </span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
          <p>{review.moves[turningPoint].coach}</p>
        </div>
      )}
      {!highlight && !turningNode && (
        <p>No verified skill moves or major evaluation drops in this review.</p>
      )}
    </section>
  );
}
