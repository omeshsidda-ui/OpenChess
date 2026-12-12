import type { ReviewReport } from '@openchess/review-engine';
import './phase-accuracy.css';

export function PhaseAccuracy({ phases }: { phases: ReviewReport['phases'] }) {
  if (!phases.some((row) => row.white.count >= 3 || row.black.count >= 3))
    return null;
  return (
    <details className="phase-accuracy">
      <summary>Accuracy by phase</summary>
      <table>
        <thead>
          <tr>
            <th>Phase</th>
            <th>White</th>
            <th>Black</th>
          </tr>
        </thead>
        <tbody>
          {phases.map(({ phase, white, black }) => (
            <tr key={phase}>
              <th>{phase}</th>
              {[white, black].map(({ count, accuracy }, i) => (
                <td key={i}>
                  {count >= 3 && accuracy != null
                    ? accuracy.toFixed(1) + '%'
                    : '—'}{' '}
                  ({count})
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Counts include scored moves outside the opening book. Each side needs
        three for a percentage. The opening runs through move 10. The endgame
        starts when both sides together have at most 20 points of pieces
        excluding pawns and kings.
      </p>
    </details>
  );
}
