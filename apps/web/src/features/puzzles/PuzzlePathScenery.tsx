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
  ActivePathKnightSvg as BaseActivePathKnightSvg,
  IsometricTileSvg as BaseIsometricTileSvg,
  TierBadge as BaseTierBadge,
} from './scenery/TilesAndBadges';

export {
  CANVAS_HEIGHT,
  ISO_SLOPE,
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
export { TILE_ACCENTS, type TileAccentPalette } from './scenery/TilesAndBadges';

export const IsometricGroundSvg = memo(BaseIsometricGroundSvg);
export const PuzzlePathCloudsSvg = memo(BasePuzzlePathCloudsSvg);
export const IsometricTileSvg = memo(BaseIsometricTileSvg);
export const ActivePathKnightSvg = memo(BaseActivePathKnightSvg);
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
      {/* 1. Cozy handcrafted timber cottage measured 1:1 to Chess.com's high-angle gable near tiles 1-4 */}
      <g transform="translate(89, 1544)">
        <LogCabinProp x={0} y={0} />
      </g>

      {/* 2. Carved wood park bench with 40.24° chessboard, propeller-cap pawn & shady tree near tiles 5-7 */}
      <g transform="translate(-106, 1372) scale(1.32)">
        <ParkBenchProp x={0} y={0} />
      </g>

      {/* 3. Cerulean lily-pad pond with grass-blade bank, lotus flowers & frog near tiles 11-16 */}
      <g transform="translate(115, 1146) scale(1.26, 1.32)">
        <LilyPondProp x={0} y={0} />
      </g>

      {/* 4. Apple tree & sculpted chess-piece topiary bushes near tiles 13-20 */}
      <g transform="translate(-120, 976) scale(1.36)">
        <AppleTreeProp x={0} y={0} />
      </g>
    </svg>
  );
});
