import type { ReviewReport } from '@openchess/review-engine';
import { getMoveLabelMeta, renderMoveLabelIcon } from './moveLabels';
import './phase-accuracy.css';

export function PhaseAccuracy({
  phases,
  rating,
}: Pick<ReviewReport, 'phases' | 'rating'>) {
  const showPhases = phases.some(
    (row) => row.white.count >= 3 || row.black.count >= 3,
  );
  return (
    <>
      {rating && (
        <details className="phase-accuracy game-rating">
          <summary>Game rating · Experimental</summary>
          <table>
            <thead>
              <tr>
                <th>Rating</th>
                <th>White</th>
                <th>Black</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>In PGN</th>
                <td>{rating.baseline.white}</td>
                <td>{rating.baseline.black}</td>
              </tr>
              <tr>
                <th>This game</th>
                <td>{rating.white}</td>
                <td>{rating.black}</td>
              </tr>
            </tbody>
          </table>
          <p>
            OpenChess estimates relative performance from the chances each
            player gave up. It starts with both PGN ratings and compares{' '}
            {rating.count} decisions per side after adjusting for move counts.
            One game and a shallow search can give misleading results. Your
            actual rating stays unchanged.
          </p>
        </details>
      )}
      {showPhases && (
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
                  {[white, black].map(({ count, accuracy, assessment }, i) => {
                    const meta = getMoveLabelMeta(assessment);
                    return (
                      <td key={i}>
                        {count >= 3 && accuracy != null
                          ? accuracy.toFixed(1) + '%'
                          : '—'}{' '}
                        ({count})
                        {meta && (
                          <span
                            className="phase-verdict"
                            data-verdict={meta.key}
                          >
                            {renderMoveLabelIcon(meta.key, 12)} {meta.label}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Each side needs three scored decisions. Book moves and forced
            replies are excluded. The grade reflects the average drop in
            expected score. Accuracy averages individual move scores. The
            opening runs through move 10. The endgame starts when both sides
            together have at most 20 points of pieces excluding pawns and kings.
          </p>
        </details>
      )}
    </>
  );
}
