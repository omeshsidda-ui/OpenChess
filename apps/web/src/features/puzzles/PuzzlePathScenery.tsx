import { memo } from 'react';
import { LogCabinProp, ParkBenchProp } from './scenery/CabinAndBench';
import {
  AppleTreeProp,
  CANVAS_HEIGHT,
  IsometricGroundSvg as BaseIsometricGroundSvg,
  LilyPondProp,
  PuzzlePathCloudsSvg as BasePuzzlePathCloudsSvg,
  SVG_WIDTH,
} from './scenery/PondTreeAndClouds';
import {
  IsometricTileSvg as BaseIsometricTileSvg,
  TierBadge as BaseTierBadge,
} from './scenery/TilesAndBadges';

export {
  CANVAS_HEIGHT,
  ISO_STEP_X,
  ISO_STEP_Y,
  ISO_TILE_H,
  ISO_TILE_W,
  PATH_ORIGIN_Y,
  SVG_WIDTH,
  buildNextTierNodes,
  buildPathNodes,
  getGroundPalette,
  type GroundPalette,
  type PathCoord,
} from './scenery/PondTreeAndClouds';
export {
  TILE_ACCENTS,
  type TileAccentPalette,
} from './scenery/TilesAndBadges';

export const IsometricGroundSvg = memo(BaseIsometricGroundSvg);
export const PuzzlePathCloudsSvg = memo(BasePuzzlePathCloudsSvg);
export const IsometricTileSvg = memo(BaseIsometricTileSvg);
export const TierBadge = memo(BaseTierBadge);

export const PuzzlePathScenerySvg = memo(function PuzzlePathScenerySvg() {
  const halfW = SVG_WIDTH / 2;

  return (
    <svg
      className="puzzle-path-scenery-svg"
      viewBox={`${-halfW} 0 ${SVG_WIDTH} ${CANVAS_HEIGHT}`}
      width={SVG_WIDTH}
      height={CANVAS_HEIGHT}
      style={{ width: SVG_WIDTH, height: CANVAS_HEIGHT }}
      aria-hidden="true"
    >
      {/* 1. Cozy log cabin near tiles 1-4 */}
      <g transform="translate(114, 1552) scale(1.34)">
        <LogCabinProp x={0} y={0} />
      </g>

      {/* 2. Wooden park bench with mini chessboard & propeller-cap pawn near tiles 5-7 */}
      <g transform="translate(-116, 1408) scale(1.34)">
        <ParkBenchProp x={0} y={0} />
      </g>

      {/* 3. Blue lily-pad pond with flowers & little green frog near tiles 9-12 */}
      <g transform="translate(124, 1205) scale(1.24)">
        <LilyPondProp x={0} y={0} />
      </g>

      {/* 4. Apple tree & sculpted bushes near tiles 13-17 */}
      <g transform="translate(-126, 1015) scale(1.3)">
        <AppleTreeProp x={0} y={0} />
      </g>
    </svg>
  );
});
