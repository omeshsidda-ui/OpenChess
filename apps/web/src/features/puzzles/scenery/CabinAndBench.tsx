/**
 * Handcrafted 40.24° isometric vector props for the Wood-tier Puzzle Path scenery,
 * mathematically locked to the exact 52:44 (ISO_SLOPE = 0.84615) meadow grid:
 * - LogCabinProp: Timber-framed storybook cottage with warm clapboard walls,
 *   vertical dark-walnut corner posts & base plinths, 9 tightly-staggered rows
 *   of scalloped cocoa shingles, stout warm-stone chimney with curling smoke,
 *   tall arched cottage door with cream-trimmed green-pawn stained glass,
 *   sleepy sandy-ginger cat in the side window, plump white roof bird & bush.
 * - ParkBenchProp: Ornate scrolled walnut park bench with muted honey-oak slats,
 *   framed 40.24° mini chessboard, plump outline-free 3D white porcelain pawn
 *   with colorful propeller beanie, shady multi-tier oak tree & garden shrub.
 */

interface PropPos {
  x: number;
  y: number;
}

interface Pt {
  x: number;
  y: number;
}

const ISO_SLOPE = 44 / 52; // 0.8461538 (~40.24° matching meadow checkerboard & tiles)

function isoPt(u: number, v: number, z = 0, oy = 24): Pt {
  return {
    x: u + v,
    y: oy + (v - u) * ISO_SLOPE - z,
  };
}

function lerpPt(a: Pt, b: Pt, t: number): Pt {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

function fmtPt(p: Pt): string {
  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
}

function polyPts(pts: readonly Pt[]): string {
  return pts.map(fmtPt).join(' ');
}

// ============================================================================
// LogCabinProp — full-bodied, wide-shouldered handcrafted timber cottage
// measured 1:1 against Chess.com iOS proportions (58px left wall, 67px right
// wall, tall arched door rising into the gable, wide cozy cat window)
// ============================================================================

const CABIN_W = 42.5; // Wide front-left door wall (v in [-CABIN_W, 0])
const CABIN_L = 47.5; // Generous front-right cat-window wall (u in [0, CABIN_L])
const CABIN_H = 42; // Full sturdy wall height (9 fine clapboard courses)
const CABIN_GABLE_H = 32;
const CABIN_PLANK_COUNT = 9;
const CABIN_PLANKS = Array.from({ length: CABIN_PLANK_COUNT }, (_, i) => i);

// Full-bodied overhanging eaves & ridge beam matching Chess.com's roof volume
const ROOF_RIDGE_START = isoPt(-6.0, -CABIN_W / 2, CABIN_H + CABIN_GABLE_H);
const ROOF_RIDGE_END = isoPt(
  CABIN_L + 4.5,
  -CABIN_W / 2,
  CABIN_H + CABIN_GABLE_H,
);
const ROOF_EAVE_START = isoPt(-6.0, 5.8, CABIN_H - 4.2);
const ROOF_EAVE_END = isoPt(CABIN_L + 4.5, 5.8, CABIN_H - 4.2);
const ROOF_BACK_EAVE_START = isoPt(-6.0, -CABIN_W - 6.0, CABIN_H - 4.2);
const ROOF_BACK_EAVE_END = isoPt(CABIN_L + 4.5, -CABIN_W - 6.0, CABIN_H - 4.2);

interface ShingleRowSpec {
  rowIdx: number;
  sTop: number;
  sBot: number;
  count: number;
  stagger: number;
  fill: string;
  highlight: string;
}

// 10 cozy staggered courses of plump handcrafted cocoa-umber roof shingles
const SHINGLE_ROWS: ShingleRowSpec[] = [
  {
    rowIdx: 9,
    sTop: 0.88,
    sBot: 0.99,
    count: 11,
    stagger: 0.5,
    fill: '#664430',
    highlight: '#81583f',
  },
  {
    rowIdx: 8,
    sTop: 0.78,
    sBot: 0.9,
    count: 11,
    stagger: 0.0,
    fill: '#6d4a34',
    highlight: '#895f44',
  },
  {
    rowIdx: 7,
    sTop: 0.68,
    sBot: 0.8,
    count: 11,
    stagger: 0.5,
    fill: '#734f38',
    highlight: '#906549',
  },
  {
    rowIdx: 6,
    sTop: 0.58,
    sBot: 0.7,
    count: 11,
    stagger: 0.0,
    fill: '#79543c',
    highlight: '#976b4d',
  },
  {
    rowIdx: 5,
    sTop: 0.48,
    sBot: 0.6,
    count: 11,
    stagger: 0.5,
    fill: '#714d36',
    highlight: '#8e6347',
  },
  {
    rowIdx: 4,
    sTop: 0.38,
    sBot: 0.5,
    count: 11,
    stagger: 0.0,
    fill: '#7e583f',
    highlight: '#9e7052',
  },
  {
    rowIdx: 3,
    sTop: 0.28,
    sBot: 0.4,
    count: 11,
    stagger: 0.5,
    fill: '#76513a',
    highlight: '#94684b',
  },
  {
    rowIdx: 2,
    sTop: 0.18,
    sBot: 0.3,
    count: 11,
    stagger: 0.0,
    fill: '#835c42',
    highlight: '#a37455',
  },
  {
    rowIdx: 1,
    sTop: 0.09,
    sBot: 0.2,
    count: 11,
    stagger: 0.5,
    fill: '#8a6146',
    highlight: '#aa7b5b',
  },
  {
    rowIdx: 0,
    sTop: 0.01,
    sBot: 0.11,
    count: 11,
    stagger: 0.0,
    fill: '#90664a',
    highlight: '#b18160',
  },
];

function buildScallopRowPath(spec: ShingleRowSpec): {
  shadowD: string;
  bodyD: string;
  dividers: string[];
} {
  const topL = lerpPt(ROOF_RIDGE_START, ROOF_EAVE_START, spec.sTop);
  const topR = lerpPt(ROOF_RIDGE_END, ROOF_EAVE_END, spec.sTop);
  const botL = lerpPt(ROOF_RIDGE_START, ROOF_EAVE_START, spec.sBot);
  const botR = lerpPt(ROOF_RIDGE_END, ROOF_EAVE_END, spec.sBot);

  const step = 1 / spec.count;
  const offset = spec.stagger * step;
  const scallopDrop = { x: 1.3, y: 2.4 };

  const spans: Array<{ u0: number; u1: number }> = [];
  if (offset > 0.001) spans.push({ u0: 0, u1: Math.min(1, offset) });
  for (let i = 0; i < spec.count; i++) {
    const u0 = offset + i * step;
    if (u0 >= 1) break;
    spans.push({ u0, u1: Math.min(1, u0 + step) });
  }

  let bodyD = `M ${fmtPt(topL)} L ${fmtPt(topR)} L ${fmtPt(botR)}`;
  let shadowD = `M ${botR.x.toFixed(1)},${(botR.y + 1.2).toFixed(1)}`;
  const dividers: string[] = [];

  for (let i = spans.length - 1; i >= 0; i--) {
    const { u0, u1 } = spans[i];
    const pStart = lerpPt(botL, botR, u0);
    const pEnd = lerpPt(botL, botR, u1);
    const mid = lerpPt(pStart, pEnd, 0.5);
    const dropScale = Math.min(1, (u1 - u0) / step);
    const ctrlX = mid.x + scallopDrop.x * dropScale;
    const ctrlY = mid.y + scallopDrop.y * dropScale;

    bodyD += ` Q ${ctrlX.toFixed(1)},${ctrlY.toFixed(1)} ${fmtPt(pStart)}`;
    shadowD += ` Q ${ctrlX.toFixed(1)},${(ctrlY + 1.35).toFixed(1)} ${pStart.x.toFixed(1)},${(pStart.y + 1.2).toFixed(1)}`;

    if (i > 0) {
      const tDiv = lerpPt(topL, topR, u0);
      dividers.push(`M ${fmtPt(tDiv)} L ${fmtPt(pStart)}`);
    }
  }

  bodyD += ' Z';
  return { shadowD, bodyD, dividers };
}

const CABIN_SHINGLE_PATHS = SHINGLE_ROWS.map((row) => ({
  row,
  ...buildScallopRowPath(row),
}));

// Vertical dark-walnut corner beam with chunky two-tone wood plinth block
function CornerTimberPost({ u, v, h }: { u: number; v: number; h: number }) {
  const pw = 3.1;
  const plinthH = 13.0;
  const plinthBaseH = 5.4;
  const postL = polyPts([
    isoPt(u, v - pw, plinthH),
    isoPt(u, v, plinthH),
    isoPt(u, v, h),
    isoPt(u, v - pw, h),
  ]);
  const postR = polyPts([
    isoPt(u, v, plinthH),
    isoPt(u + pw, v, plinthH),
    isoPt(u + pw, v, h),
    isoPt(u, v, h),
  ]);
  const pl = pw + 1.0;
  const plinthL = polyPts([
    isoPt(u - 0.6, v - pl, plinthBaseH),
    isoPt(u - 0.6, v + 0.6, plinthBaseH),
    isoPt(u - 0.6, v + 0.6, plinthH),
    isoPt(u - 0.6, v - pl, plinthH),
  ]);
  const plinthR = polyPts([
    isoPt(u - 0.6, v + 0.6, plinthBaseH),
    isoPt(u + pl, v + 0.6, plinthBaseH),
    isoPt(u + pl, v + 0.6, plinthH),
    isoPt(u - 0.6, v + 0.6, plinthH),
  ]);
  const plinthTop = polyPts([
    isoPt(u - 0.6, v - pl, plinthH),
    isoPt(u + pl, v - pl, plinthH),
    isoPt(u + pl, v + 0.6, plinthH),
    isoPt(u - 0.6, v + 0.6, plinthH),
  ]);
  const footL = polyPts([
    isoPt(u - 0.7, v - pl, 0),
    isoPt(u - 0.7, v + 0.7, 0),
    isoPt(u - 0.7, v + 0.7, plinthBaseH),
    isoPt(u - 0.7, v - pl, plinthBaseH),
  ]);
  const footR = polyPts([
    isoPt(u - 0.7, v + 0.7, 0),
    isoPt(u + pl, v + 0.7, 0),
    isoPt(u + pl, v + 0.7, plinthBaseH),
    isoPt(u - 0.7, v + 0.7, plinthBaseH),
  ]);

  return (
    <g>
      <polygon points={postL} fill="#5c3b25" />
      <polygon points={postR} fill="#724c32" />
      <polygon points={footL} fill="#4d311f" />
      <polygon points={footR} fill="#603f29" />
      <polygon points={plinthL} fill="#be9662" />
      <polygon points={plinthR} fill="#d8b07b" />
      <polygon points={plinthTop} fill="#ead0a0" />
    </g>
  );
}

export function LogCabinProp({ x, y }: PropPos) {
  const wallLeftPts = polyPts([
    isoPt(0, -CABIN_W, 0),
    isoPt(0, 0, 0),
    isoPt(0, 0, CABIN_H),
    isoPt(0, -CABIN_W, CABIN_H),
  ]);
  const wallRightPts = polyPts([
    isoPt(0, 0, 0),
    isoPt(CABIN_L, 0, 0),
    isoPt(CABIN_L, 0, CABIN_H),
    isoPt(0, 0, CABIN_H),
  ]);
  const gablePts = polyPts([
    isoPt(0, -CABIN_W, CABIN_H),
    isoPt(0, 0, CABIN_H),
    isoPt(0, -CABIN_W / 2, CABIN_H + CABIN_GABLE_H),
  ]);

  const groundShadowPts = polyPts([
    isoPt(-8, -CABIN_W - 4, 0),
    isoPt(-8, 6, 0),
    isoPt(CABIN_L + 5, 6, 0),
    isoPt(CABIN_L + 5, -CABIN_W - 4, 0),
  ]);

  // Tall, proud arched cottage door rising gracefully UP into the gable triangle!
  const doorOuterPts = polyPts([
    isoPt(0, -33.2, 0),
    isoPt(0, -9.2, 0),
    isoPt(0, -9.2, 46.8),
    isoPt(0, -12.6, 51.0),
    isoPt(0, -29.8, 51.0),
    isoPt(0, -33.2, 46.8),
  ]);
  const doorLeafPts = polyPts([
    isoPt(0, -31.0, 0.6),
    isoPt(0, -11.4, 0.6),
    isoPt(0, -11.4, 45.2),
    isoPt(0, -14.2, 48.8),
    isoPt(0, -28.2, 48.8),
    isoPt(0, -31.0, 45.2),
  ]);
  // Big, bold ornate cream-framed stained glass panel with stepped inner dark border
  const doorGlassCream = polyPts([
    isoPt(0, -28.4, 18.8),
    isoPt(0, -14.0, 18.8),
    isoPt(0, -14.0, 43.2),
    isoPt(0, -28.4, 43.2),
  ]);
  const doorGlassRim = polyPts([
    isoPt(0, -26.8, 20.5),
    isoPt(0, -15.6, 20.5),
    isoPt(0, -15.6, 41.5),
    isoPt(0, -26.8, 41.5),
  ]);
  const doorGlassPane = polyPts([
    isoPt(0, -25.4, 22.0),
    isoPt(0, -17.0, 22.0),
    isoPt(0, -17.0, 40.0),
    isoPt(0, -25.4, 40.0),
  ]);
  const doorPawnCenter = isoPt(0, -21.2, 30.8);
  const doorKnob = isoPt(0, -13.6, 17.8);

  // Wide, substantial warm-oak front porch step slab under door
  const porchTop = polyPts([
    isoPt(-8.6, -36.5, 2.8),
    isoPt(-8.6, -6.2, 2.8),
    isoPt(0, -6.2, 2.8),
    isoPt(0, -36.5, 2.8),
  ]);
  const porchFront = polyPts([
    isoPt(-8.6, -36.5, 2.8),
    isoPt(-8.6, -6.2, 2.8),
    isoPt(-8.6, -6.2, 0),
    isoPt(-8.6, -36.5, 0),
  ]);
  const porchRight = polyPts([
    isoPt(-8.6, -6.2, 2.8),
    isoPt(0, -6.2, 2.8),
    isoPt(0, -6.2, 0),
    isoPt(-8.6, -6.2, 0),
  ]);

  // Wide, spacious recessed right-wall window so the ginger cat has room to shine!
  const winFrame = polyPts([
    isoPt(11.5, 0, 9.6),
    isoPt(36.2, 0, 9.6),
    isoPt(36.2, 0, 32.0),
    isoPt(11.5, 0, 32.0),
  ]);
  const winInterior = polyPts([
    isoPt(14.0, 0, 12.0),
    isoPt(33.8, 0, 12.0),
    isoPt(33.8, 0, 29.8),
    isoPt(14.0, 0, 29.8),
  ]);
  const winRecessTop = polyPts([
    isoPt(14.0, 0, 29.8),
    isoPt(33.8, 0, 29.8),
    isoPt(33.8, 0, 26.8),
    isoPt(14.0, 0, 26.8),
  ]);
  const winSillTop = polyPts([
    isoPt(10.6, 0, 10.2),
    isoPt(37.0, 0, 10.2),
    isoPt(37.0, 2.4, 10.2),
    isoPt(10.6, 2.4, 10.2),
  ]);
  const winSillFront = polyPts([
    isoPt(10.6, 2.4, 10.2),
    isoPt(37.0, 2.4, 10.2),
    isoPt(37.0, 2.4, 7.8),
    isoPt(10.6, 2.4, 7.8),
  ]);
  const catAnchor = isoPt(23.8, 0.2, 18.2);
  const catZAnchor = isoPt(36.8, 0, 27.6);

  // Stout warm-stone chimney nestled proportionally in the upper-right shingles
  const chimneyAnchor = isoPt(33.0, -7.8, 53.0);
  const birdAnchor = isoPt(-5.0, -CABIN_W / 2, CABIN_H + CABIN_GABLE_H + 3.2);
  const bushAnchor = isoPt(13.5, 13.5, 0);
  const leftPebble = isoPt(-16, -24, 0);

  const wildflowers = [
    { p: isoPt(-17, -34, 0), petal: '#ee9cb2', center: '#fae686', r: 1.25 },
    { p: isoPt(-10, -40, 0), petal: '#ffffff', center: '#f2c852', r: 1.2 },
  ];

  const plankH = CABIN_H / CABIN_PLANK_COUNT;

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <radialGradient id="oc-cabin-ground-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0a1c0b" stopOpacity="0.38" />
          <stop offset="70%" stopColor="#0e2610" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#123015" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="oc-cabin-wall-l"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#e2c38f" />
          <stop offset="56%" stopColor="#cfa972" />
          <stop offset="100%" stopColor="#b88f57" />
        </linearGradient>
        <linearGradient
          id="oc-cabin-wall-r"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#ecd19f" />
          <stop offset="55%" stopColor="#dab882" />
          <stop offset="100%" stopColor="#c29c65" />
        </linearGradient>
        <linearGradient id="oc-cabin-gable" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#e5c794" />
          <stop offset="100%" stopColor="#c69f6a" />
        </linearGradient>
        <linearGradient id="oc-cabin-door" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#724b31" />
          <stop offset="58%" stopColor="#5c3b25" />
          <stop offset="100%" stopColor="#482c1a" />
        </linearGradient>
        <linearGradient id="oc-cabin-glass" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#faf7e2" />
          <stop offset="60%" stopColor="#ede7c7" />
          <stop offset="100%" stopColor="#dad2ac" />
        </linearGradient>
        <linearGradient
          id="oc-cabin-win-in"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#653f25" />
          <stop offset="60%" stopColor="#4c2d18" />
          <stop offset="100%" stopColor="#371f0f" />
        </linearGradient>
        <linearGradient
          id="oc-cabin-roof-back"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#69462f" />
          <stop offset="100%" stopColor="#4d3220" />
        </linearGradient>
        <linearGradient
          id="oc-cabin-roof-front"
          x1="0%"
          y1="0%"
          x2="80%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#8d6245" />
          <stop offset="58%" stopColor="#755037" />
          <stop offset="100%" stopColor="#5d3d28" />
        </linearGradient>
        <radialGradient id="oc-cabin-smoke" cx="45%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.68" />
          <stop offset="60%" stopColor="#e8f0f2" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft grounded isometric shadow */}
      <ellipse
        cx="4"
        cy="8"
        rx="74"
        ry="42"
        fill="url(#oc-cabin-ground-shadow)"
      />
      <polygon points={groundShadowPts} fill="rgba(10, 24, 12, 0.22)" />

      {/* Warm sunlit horizontal clapboard walls */}
      <polygon points={wallLeftPts} fill="url(#oc-cabin-wall-l)" />
      <polygon points={wallRightPts} fill="url(#oc-cabin-wall-r)" />

      {/* Subtle warm horizontal clapboard siding bevels (9 refined courses) */}
      {CABIN_PLANKS.map((idx) => {
        const zBot = idx * plankH;
        const zTop = zBot + plankH;
        return (
          <g key={idx}>
            <polygon
              points={polyPts([
                isoPt(0, -CABIN_W, zTop - 0.5),
                isoPt(0, 0, zTop - 0.5),
                isoPt(0, 0, zTop - 1.9),
                isoPt(0, -CABIN_W, zTop - 1.9),
              ])}
              fill="#f3dcb0"
              opacity="0.35"
            />
            {idx > 0 && (
              <line
                x1={isoPt(0, -CABIN_W, zBot).x}
                y1={isoPt(0, -CABIN_W, zBot).y}
                x2={isoPt(0, 0, zBot).x}
                y2={isoPt(0, 0, zBot).y}
                stroke="#9c7444"
                strokeWidth="0.9"
                opacity="0.64"
              />
            )}
            <polygon
              points={polyPts([
                isoPt(0, 0, zTop - 0.5),
                isoPt(CABIN_L, 0, zTop - 0.5),
                isoPt(CABIN_L, 0, zTop - 1.9),
                isoPt(0, 0, zTop - 1.9),
              ])}
              fill="#fae6be"
              opacity="0.38"
            />
            {idx > 0 && (
              <line
                x1={isoPt(0, 0, zBot).x}
                y1={isoPt(0, 0, zBot).y}
                x2={isoPt(CABIN_L, 0, zBot).x}
                y2={isoPt(CABIN_L, 0, zBot).y}
                stroke="#a67e4c"
                strokeWidth="0.9"
                opacity="0.6"
              />
            )}
          </g>
        );
      })}

      {/* Warm clapboard front gable triangle */}
      <polygon points={gablePts} fill="url(#oc-cabin-gable)" />
      {[0.18, 0.36, 0.54, 0.72].map((t) => {
        const vL = -CABIN_W * (1 - t * 0.5);
        const vR = -CABIN_W * (t * 0.5);
        const z = CABIN_H + t * CABIN_GABLE_H;
        const pL = isoPt(0, vL, z);
        const pR = isoPt(0, vR, z);
        return (
          <line
            key={t}
            x1={pL.x}
            y1={pL.y}
            x2={pR.x}
            y2={pR.y}
            stroke="#a27a48"
            strokeWidth="0.85"
            opacity="0.6"
          />
        );
      })}

      {/* Wide warm-oak front porch step slab */}
      <polygon points={porchFront} fill="#9c7648" />
      <polygon points={porchRight} fill="#87633a" />
      <polygon points={porchTop} fill="#d8b37e" />

      {/* Structural vertical timber corner beams with stout two-tone plinth blocks */}
      <CornerTimberPost u={-0.6} v={-CABIN_W + 3.0} h={CABIN_H - 0.8} />
      <CornerTimberPost u={-0.6} v={0.3} h={CABIN_H - 0.8} />

      {/* Tall arched cottage door rising up into the gable with bold cream stained glass */}
      <g>
        <polygon points={doorOuterPts} fill="#533420" />
        <polygon points={doorLeafPts} fill="url(#oc-cabin-door)" />
        {/* Recessed vertical timber door planks below glass */}
        {[-25.8, -21.2, -16.6].map((v) => {
          const pTop = isoPt(0, v, 18.6);
          const pBot = isoPt(0, v, 0.8);
          return (
            <line
              key={v}
              x1={pTop.x}
              y1={pTop.y}
              x2={pBot.x}
              y2={pBot.y}
              stroke="#3b2212"
              strokeWidth="0.9"
              opacity="0.78"
            />
          );
        })}
        {/* Ornate cream stained-glass surround & dark inner stepped molding */}
        <polygon points={doorGlassCream} fill="#f1e5be" />
        <polygon points={doorGlassRim} fill="#5a3822" />
        <polygon points={doorGlassPane} fill="url(#oc-cabin-glass)" />
        {[
          isoPt(0, -27.2, 31.0),
          isoPt(0, -15.2, 31.0),
          isoPt(0, -21.2, 41.8),
          isoPt(0, -21.2, 20.2),
        ].map((pt, ci) => (
          <circle key={ci} cx={pt.x} cy={pt.y} r="1.25" fill="#f1e5be" />
        ))}
        {/* Crisp tall green chess pawn stained-glass emblem */}
        <g
          transform={`translate(${doorPawnCenter.x.toFixed(1)}, ${doorPawnCenter.y.toFixed(1)}) skewY(40.24) scale(1.24)`}
        >
          <ellipse cx="0" cy="4.8" rx="3.0" ry="1.05" fill="#448231" />
          <path d="M-2.5,4.4 L2.5,4.4 L1.2,-0.5 L-1.2,-0.5 Z" fill="#579c40" />
          <ellipse cx="0" cy="-0.8" rx="1.85" ry="0.72" fill="#6eb653" />
          <circle cx="0" cy="-2.8" r="2.0" fill="#5ba343" />
          <circle cx="-0.55" cy="-3.4" r="0.55" fill="#b8ee9a" opacity="0.82" />
        </g>
        {/* Warm golden-brass doorknob */}
        <circle cx={doorKnob.x} cy={doorKnob.y} r="1.95" fill="#d9b163" />
        <circle
          cx={doorKnob.x - 0.45}
          cy={doorKnob.y - 0.45}
          r="0.7"
          fill="#faebb4"
        />
      </g>

      {/* Spacious recessed right-wall window with adorable sandy-peach tabby cat */}
      <g>
        <polygon points={winFrame} fill="#5c3923" />
        <polygon points={winInterior} fill="url(#oc-cabin-win-in)" />
        <polygon points={winRecessTop} fill="#2c180b" opacity="0.45" />

        {/* Fluffy sandy-peach tabby kitten peeking happily out of the wide window */}
        <g
          transform={`translate(${catAnchor.x.toFixed(1)}, ${catAnchor.y.toFixed(1)}) skewY(-40.24) scale(1.28)`}
        >
          <path
            d="M-6.6,2.8 Q-8.4,5.4 -5.8,6.8"
            fill="none"
            stroke="#c89664"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <ellipse cx="-1.6" cy="3.8" rx="6.0" ry="4.6" fill="#e0b283" />
          <ellipse cx="-0.8" cy="4.6" rx="3.6" ry="3.2" fill="#f4d9b8" />
          <path
            d="M-4.2,1.2 Q-2.8,2.6 -3.2,4.2 M-2.0,0.4 Q-0.8,1.8 -1.2,3.4"
            fill="none"
            stroke="#be8956"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <ellipse cx="2.2" cy="-1.2" rx="4.4" ry="3.9" fill="#e8be91" />
          <polygon points="-0.8,-3.6 -0.2,-7.6 2.2,-4.6" fill="#e8be91" />
          <polygon points="-0.2,-4.2 0.1,-6.4 1.5,-4.6" fill="#f3c4ba" />
          <polygon points="5.2,-3.6 5.6,-7.6 3.0,-4.6" fill="#e8be91" />
          <polygon points="4.6,-4.2 4.9,-6.4 3.5,-4.6" fill="#f3c4ba" />
          <path
            d="M1.4,-4.6 L1.5,-3.4 M2.5,-4.7 L2.5,-3.4 M3.6,-4.6 L3.4,-3.4"
            stroke="#be8855"
            strokeWidth="0.65"
            strokeLinecap="round"
          />
          <ellipse cx="2.5" cy="0.2" rx="2.5" ry="1.65" fill="#f8e5cc" />
          <circle cx="0.8" cy="-1.4" r="0.68" fill="#3a2618" />
          <circle cx="4.0" cy="-1.4" r="0.68" fill="#3a2618" />
          <circle cx="0.6" cy="-1.65" r="0.22" fill="#ffffff" />
          <circle cx="3.8" cy="-1.65" r="0.22" fill="#ffffff" />
          <polygon points="2.1,-0.5 2.9,-0.5 2.5,0.05" fill="#e28c92" />
          <ellipse cx="-1.6" cy="5.8" rx="1.8" ry="1.2" fill="#f6e0c2" />
          <ellipse cx="3.6" cy="5.5" rx="1.8" ry="1.2" fill="#f6e0c2" />
        </g>

        <polygon points={winSillTop} fill="#cfb082" />
        <polygon points={winSillFront} fill="#8b623c" />

        {/* Tiny cozy white "z" sleep marks floating at upper-right window corner */}
        <g
          transform={`translate(${catZAnchor.x.toFixed(1)}, ${catZAnchor.y.toFixed(1)})`}
          fill="none"
          stroke="#ffffff"
          strokeWidth="0.85"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.8"
        >
          <path d="M-1.2,1.0 L0.6,1.0 L-1.2,2.8 L0.6,2.8" />
          <path d="M1.4,-2.0 L3.6,-2.0 L1.4,0.2 L3.6,0.2" />
        </g>
      </g>

      {/* Deep under-eave cast shadows */}
      <polygon
        points={polyPts([
          isoPt(0, -CABIN_W, CABIN_H),
          isoPt(0, 0, CABIN_H),
          isoPt(0, 0, CABIN_H - 4.6),
          isoPt(0, -CABIN_W, CABIN_H - 4.6),
        ])}
        fill="#2b1709"
        opacity="0.32"
      />
      <polygon
        points={polyPts([
          isoPt(0, 0, CABIN_H),
          isoPt(CABIN_L, 0, CABIN_H),
          isoPt(CABIN_L, 0, CABIN_H - 4.6),
          isoPt(0, 0, CABIN_H - 4.6),
        ])}
        fill="#2b1709"
        opacity="0.26"
      />

      {/* Overhanging back-left roof slope */}
      <polygon
        points={polyPts([
          ROOF_BACK_EAVE_START,
          ROOF_RIDGE_START,
          ROOF_RIDGE_END,
          ROOF_BACK_EAVE_END,
        ])}
        fill="url(#oc-cabin-roof-back)"
      />

      {/* Overhanging front-right roof slope */}
      <polygon
        points={polyPts([
          ROOF_RIDGE_START,
          ROOF_RIDGE_END,
          ROOF_EAVE_END,
          ROOF_EAVE_START,
        ])}
        fill="url(#oc-cabin-roof-front)"
      />

      {/* 10 dense handcrafted overlapping scalloped shingle courses */}
      <g>
        {CABIN_SHINGLE_PATHS.map(({ row, shadowD, bodyD, dividers }) => (
          <g key={row.rowIdx}>
            <path
              d={shadowD}
              fill="none"
              stroke="#3b2213"
              strokeWidth="1.9"
              strokeLinecap="round"
              opacity="0.6"
            />
            <path d={bodyD} fill={row.fill} />
            <path
              d={bodyD}
              fill="none"
              stroke={row.highlight}
              strokeWidth="0.55"
              opacity="0.45"
            />
            {dividers.map((d, di) => (
              <path
                key={di}
                d={d}
                stroke="#4a2e1c"
                strokeWidth="0.7"
                opacity="0.58"
              />
            ))}
          </g>
        ))}
      </g>

      {/* Chunky warm espresso-walnut roof fascia, eave trim & ridge beam */}
      <path
        d={`M ${fmtPt(ROOF_BACK_EAVE_START)} L ${fmtPt(ROOF_RIDGE_START)} L ${fmtPt(ROOF_EAVE_START)}`}
        fill="none"
        stroke="#4f311e"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M ${fmtPt(ROOF_BACK_EAVE_START)} L ${fmtPt(ROOF_RIDGE_START)} L ${fmtPt(ROOF_EAVE_START)}`}
        fill="none"
        stroke="#7e5539"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1={ROOF_EAVE_START.x}
        y1={ROOF_EAVE_START.y}
        x2={ROOF_EAVE_END.x}
        y2={ROOF_EAVE_END.y}
        stroke="#573723"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <line
        x1={ROOF_EAVE_START.x}
        y1={ROOF_EAVE_START.y - 0.6}
        x2={ROOF_EAVE_END.x}
        y2={ROOF_EAVE_END.y - 0.6}
        stroke="#865b3d"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <line
        x1={ROOF_RIDGE_START.x}
        y1={ROOF_RIDGE_START.y}
        x2={ROOF_RIDGE_END.x}
        y2={ROOF_RIDGE_END.y}
        stroke="#50321f"
        strokeWidth="5.8"
        strokeLinecap="round"
      />
      <line
        x1={ROOF_RIDGE_START.x}
        y1={ROOF_RIDGE_START.y - 0.5}
        x2={ROOF_RIDGE_END.x}
        y2={ROOF_RIDGE_END.y - 0.5}
        stroke="#8a5f40"
        strokeWidth="3.0"
        strokeLinecap="round"
      />

      {/* Stout matte warm-stone chimney with compact recessed flue & gentle smoke */}
      <g
        transform={`translate(${chimneyAnchor.x.toFixed(1)}, ${chimneyAnchor.y.toFixed(1)})`}
      >
        <polygon
          points={polyPts([
            isoPt(-1.5, -8.8, 0, 0),
            isoPt(9.0, -8.8, 0, 0),
            isoPt(9.0, 1.8, 0, 0),
            isoPt(-1.5, 1.8, 0, 0),
          ])}
          fill="rgba(34, 18, 8, 0.34)"
        />
        <polygon
          points={polyPts([
            isoPt(0, -8.0, 10.2, 0),
            isoPt(0, 0, 10.2, 0),
            isoPt(0, 0, -1.6, 0),
            isoPt(0, -8.0, -1.6, 0),
          ])}
          fill="#85898a"
        />
        <polygon
          points={polyPts([
            isoPt(0, 0, 10.2, 0),
            isoPt(8.0, 0, 10.2, 0),
            isoPt(8.0, 0, -1.6, 0),
            isoPt(0, 0, -1.6, 0),
          ])}
          fill="#989c9d"
        />
        <polygon
          points={polyPts([
            isoPt(0, -7.6, 8.8, 0),
            isoPt(0, -3.4, 8.8, 0),
            isoPt(0, -3.4, 4.8, 0),
            isoPt(0, -7.6, 4.8, 0),
          ])}
          fill="#949899"
        />
        <polygon
          points={polyPts([
            isoPt(0, -4.4, 4.2, 0),
            isoPt(0, -0.4, 4.2, 0),
            isoPt(0, -0.4, 0.4, 0),
            isoPt(0, -4.4, 0.4, 0),
          ])}
          fill="#797d7e"
        />
        <polygon
          points={polyPts([
            isoPt(0.5, 0, 8.8, 0),
            isoPt(4.6, 0, 8.8, 0),
            isoPt(4.6, 0, 4.8, 0),
            isoPt(0.5, 0, 4.8, 0),
          ])}
          fill="#a6aaa9"
        />
        <polygon
          points={polyPts([
            isoPt(3.4, 0, 4.2, 0),
            isoPt(7.6, 0, 4.2, 0),
            isoPt(7.6, 0, 0.4, 0),
            isoPt(3.4, 0, 0.4, 0),
          ])}
          fill="#8c9091"
        />
        <polygon
          points={polyPts([
            isoPt(-1.6, -9.6, 13.4, 0),
            isoPt(-1.6, 1.6, 13.4, 0),
            isoPt(-1.6, 1.6, 9.8, 0),
            isoPt(-1.6, -9.6, 9.8, 0),
          ])}
          fill="#a7abab"
        />
        <polygon
          points={polyPts([
            isoPt(-1.6, 1.6, 13.4, 0),
            isoPt(9.6, 1.6, 13.4, 0),
            isoPt(9.6, 1.6, 9.8, 0),
            isoPt(-1.6, 1.6, 9.8, 0),
          ])}
          fill="#bcbebf"
        />
        <polygon
          points={polyPts([
            isoPt(-1.6, -9.6, 13.4, 0),
            isoPt(9.6, -9.6, 13.4, 0),
            isoPt(9.6, 1.6, 13.4, 0),
            isoPt(-1.6, 1.6, 13.4, 0),
          ])}
          fill="#dbdedd"
        />
        <polygon
          points={polyPts([
            isoPt(1.8, -6.2, 13.4, 0),
            isoPt(6.2, -6.2, 13.4, 0),
            isoPt(6.2, -1.8, 13.4, 0),
            isoPt(1.8, -1.8, 13.4, 0),
          ])}
          fill="#414647"
        />
        <circle
          className="puzzle-smoke-puff puff-1"
          cx="4.2"
          cy="-18"
          r="3.8"
          fill="url(#oc-cabin-smoke)"
          opacity="0.62"
        />
        <circle
          className="puzzle-smoke-puff puff-2"
          cx="6.8"
          cy="-25"
          r="5.0"
          fill="url(#oc-cabin-smoke)"
          opacity="0.46"
        />
        <circle
          className="puzzle-smoke-puff puff-3"
          cx="4.8"
          cy="-33"
          r="5.8"
          fill="url(#oc-cabin-smoke)"
          opacity="0.3"
        />
        <circle
          className="puzzle-smoke-puff puff-4"
          cx="8.0"
          cy="-40"
          r="6.4"
          fill="url(#oc-cabin-smoke)"
          opacity="0.18"
        />
      </g>

      {/* Cute chubby LEFT-facing white bird nestled snugly on the front roof peak */}
      <g
        transform={`translate(${birdAnchor.x.toFixed(1)}, ${birdAnchor.y.toFixed(1)})`}
      >
        <path
          d="M2.2,-1.6 Q5.4,-5.0 4.8,-1.4 Q5.8,-2.4 4.2,-0.1 Z"
          fill="#e6eae8"
        />
        <ellipse cx="0.0" cy="-0.8" rx="4.0" ry="3.0" fill="#f8f9f7" />
        <path
          d="M-3.5,-0.1 C-2.0,1.9 2.2,1.9 3.6,-0.3 C2.2,2.5 -2.4,2.5 -3.5,-0.1 Z"
          fill="#d6dcda"
        />
        <circle cx="-2.2" cy="-2.8" r="2.2" fill="#ffffff" />
        <ellipse cx="0.5" cy="-0.8" rx="1.9" ry="1.05" fill="#e4e8e6" />
        <polygon points="-4.0,-2.9 -5.4,-2.4 -4.0,-1.9" fill="#e59d38" />
        <circle cx="-2.6" cy="-3.0" r="0.5" fill="#2c3032" />
      </g>

      {/* Lush scalloped multi-lobe olive-sage garden bush tucked at front-right corner */}
      <g
        transform={`translate(${bushAnchor.x.toFixed(1)}, ${bushAnchor.y.toFixed(1)})`}
      >
        <ellipse
          cx="1"
          cy="7.5"
          rx="20"
          ry="9.8"
          fill="rgba(10, 24, 10, 0.24)"
        />
        <path
          d="M-16,4 C-21,-2 -17,-12 -8,-13 C-6,-21 7,-22 12,-14 C20,-13 22,-3 16,4 C19,10 10,14 2,12 C-6,15 -18,11 -16,4 Z"
          fill="#5c8a3e"
        />
        <path
          d="M-14,1 C-18,-5 -14,-13 -6,-13 C-3,-20 8,-20 11,-12 C18,-11 19,-2 13,3 C14,8 7,11 0,9 C-7,11 -15,8 -14,1 Z"
          fill="#71a34e"
        />
        <path
          d="M-9,-6 C-11,-12 -4,-17 3,-15 C9,-16 14,-10 11,-4 C7,-1 -5,-1 -9,-6 Z"
          fill="#82b55b"
        />
        <path
          d="M-8,-6 Q-2,-11 5,-9 M-10,2 Q-3,-3 5,0"
          fill="none"
          stroke="#97c86d"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.52"
        />
      </g>

      {/* Small pale stepping stone & dainty wildflowers beside the cottage front */}
      <ellipse
        cx={leftPebble.x}
        cy={leftPebble.y + 0.8}
        rx="4.2"
        ry="2.6"
        fill="rgba(12, 28, 12, 0.24)"
      />
      <ellipse
        cx={leftPebble.x}
        cy={leftPebble.y}
        rx="3.8"
        ry="2.2"
        fill="#cfd6d4"
      />
      <ellipse
        cx={leftPebble.x - 0.5}
        cy={leftPebble.y - 0.6}
        rx="2.4"
        ry="1.2"
        fill="#e6ecea"
      />
      {wildflowers.map((fl, idx) => (
        <g
          key={idx}
          transform={`translate(${fl.p.x.toFixed(1)}, ${fl.p.y.toFixed(1)})`}
        >
          <circle cx="-1.3" cy="0" r={fl.r} fill={fl.petal} />
          <circle cx="1.3" cy="0" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="-1.2" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="1.2" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="0" r={fl.r * 0.65} fill={fl.center} />
        </g>
      ))}
    </g>
  );
}

// ============================================================================
// ParkBenchProp — scrolled carved walnut bench, framed 40.24° chessboard,
// plump outline-free matte-white propeller pawn & shady woodland oak tree
// ============================================================================

const BENCH_U0 = -26;
const BENCH_U1 = 26;
const BENCH_V0 = -8.5;
const BENCH_V1 = 9.5;
const BENCH_SEAT_Z = 14.5;
const BOARD_DIM = 8;

function benchBoardPt(bu: number, bv: number): Pt {
  const u = -19.5 + bu * 20.5;
  const v = -5.8 + bv * 14.2;
  return isoPt(u, v, BENCH_SEAT_Z + 0.7, 12);
}

function buildMiniBoardSquares(): Array<{
  key: string;
  points: string;
  isDark: boolean;
}> {
  const squares: Array<{ key: string; points: string; isDark: boolean }> = [];
  for (let r = 0; r < BOARD_DIM; r++) {
    for (let c = 0; c < BOARD_DIM; c++) {
      const p00 = benchBoardPt(c / BOARD_DIM, r / BOARD_DIM);
      const p10 = benchBoardPt((c + 1) / BOARD_DIM, r / BOARD_DIM);
      const p11 = benchBoardPt((c + 1) / BOARD_DIM, (r + 1) / BOARD_DIM);
      const p01 = benchBoardPt(c / BOARD_DIM, (r + 1) / BOARD_DIM);
      squares.push({
        key: `${r}-${c}`,
        points: polyPts([p00, p10, p11, p01]),
        isDark: (r + c) % 2 === 1,
      });
    }
  }
  return squares;
}

const MINI_BOARD_SQUARES = buildMiniBoardSquares();

export function ParkBenchProp({ x, y }: PropPos) {
  const oy = 12;
  const b00 = benchBoardPt(0, 0);
  const b10 = benchBoardPt(1, 0);
  const b11 = benchBoardPt(1, 1);
  const b01 = benchBoardPt(0, 1);

  const treeBase = isoPt(-5, -24, 0, oy);
  const bushBase = isoPt(27, -14, 0, oy);
  const pawnAnchor = isoPt(11.5, 1.0, BENCH_SEAT_Z + 0.8, oy);

  // Scrolled vintage carved walnut side frame matching Chess.com's graceful bench
  const renderWoodEndFrame = (u: number, isFar: boolean) => {
    const bodyCol = isFar ? '#5d3d28' : '#6f4a31';
    const hiCol = isFar ? '#8a6042' : '#be9263';
    const topBack = isoPt(u, BENCH_V0 - 2.6, 34.5, oy);
    const seatBack = isoPt(u, BENCH_V0, BENCH_SEAT_Z, oy);
    const footBack = isoPt(u, BENCH_V0 - 2.6, 0, oy);
    const seatFront = isoPt(u, BENCH_V1, BENCH_SEAT_Z, oy);
    const footFront = isoPt(u, BENCH_V1 + 3.2, 0, oy);
    const armBack = isoPt(u, BENCH_V0 - 0.5, BENCH_SEAT_Z + 8.6, oy);
    const armFront = isoPt(u, BENCH_V1 - 0.4, BENCH_SEAT_Z + 7.2, oy);

    return (
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Soft foot contact shadows */}
        <ellipse
          cx={footBack.x}
          cy={footBack.y + 1.2}
          rx="4.2"
          ry="2.2"
          fill="rgba(10, 24, 10, 0.3)"
        />
        <ellipse
          cx={footFront.x}
          cy={footFront.y + 1.2}
          rx="4.6"
          ry="2.4"
          fill="rgba(10, 24, 10, 0.34)"
        />
        {/* Graceful sweeping rear backrest post & flared S-curve back leg */}
        <path
          d={`M ${(topBack.x - 1.2).toFixed(1)},${(topBack.y - 0.8).toFixed(1)} C ${(topBack.x + 1.2).toFixed(1)},${(topBack.y + 3.2).toFixed(1)} ${fmtPt(seatBack)} ${seatBack.x.toFixed(1)},${(seatBack.y + 4.5).toFixed(1)} Q ${(seatBack.x - 2.4).toFixed(1)},${((seatBack.y + footBack.y) / 2 + 2).toFixed(1)} ${fmtPt(footBack)}`}
          fill="none"
          stroke={bodyCol}
          strokeWidth="3.8"
        />
        {/* Under-seat curved brace */}
        <path
          d={`M ${seatBack.x.toFixed(1)},${(seatBack.y + 2.6).toFixed(1)} Q ${((seatBack.x + seatFront.x) / 2).toFixed(1)},${((seatBack.y + seatFront.y) / 2 + 5.2).toFixed(1)} ${seatFront.x.toFixed(1)},${(seatFront.y + 2.6).toFixed(1)}`}
          fill="none"
          stroke="#533522"
          strokeWidth="2.8"
        />
        {/* Flared vintage S-curve front leg */}
        <path
          d={`M ${armFront.x.toFixed(1)},${(armFront.y + 2.0).toFixed(1)} Q ${(seatFront.x + 1.0).toFixed(1)},${(seatFront.y + 3.2).toFixed(1)} ${fmtPt(footFront)}`}
          fill="none"
          stroke={bodyCol}
          strokeWidth="3.8"
        />
        {/* Scrolled decorative volute spiral under front armrest */}
        <circle
          cx={armFront.x - 1.2}
          cy={armFront.y + 3.4}
          r="2.4"
          fill="none"
          stroke={bodyCol}
          strokeWidth="1.9"
        />
        {/* Sculpted arched wooden armrest with warm sunlit top edge */}
        <path
          d={`M ${fmtPt(armBack)} Q ${((armBack.x + armFront.x) / 2).toFixed(1)},${((armBack.y + armFront.y) / 2 - 2.2).toFixed(1)} ${fmtPt(armFront)}`}
          fill="none"
          stroke={bodyCol}
          strokeWidth="4.4"
        />
        <path
          d={`M ${armBack.x.toFixed(1)},${(armBack.y - 0.8).toFixed(1)} Q ${((armBack.x + armFront.x) / 2).toFixed(1)},${((armBack.y + armFront.y) / 2 - 3.0).toFixed(1)} ${armFront.x.toFixed(1)},${(armFront.y - 0.8).toFixed(1)}`}
          fill="none"
          stroke={hiCol}
          strokeWidth="1.8"
          opacity="0.88"
        />
        {/* Scrolled backrest finial curl */}
        <circle
          cx={topBack.x - 1.6}
          cy={topBack.y - 0.6}
          r="2.2"
          fill={bodyCol}
        />
        <circle
          cx={topBack.x - 1.9}
          cy={topBack.y - 1.0}
          r="0.9"
          fill={hiCol}
          opacity="0.7"
        />
      </g>
    );
  };

  const wildflowers = [
    { p: isoPt(36, 10, 0, oy), petal: '#f6d85a', center: '#d6881c', r: 1.4 },
    { p: isoPt(42, 16, 0, oy), petal: '#f8f9f5', center: '#eab838', r: 1.3 },
    { p: isoPt(20, -32, 0, oy), petal: '#f8f9f5', center: '#eab838', r: 1.35 },
    { p: isoPt(26, -28, 0, oy), petal: '#f8f9f5', center: '#eab838', r: 1.25 },
  ];

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <radialGradient id="oc-bench-tree-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0a1c0b" stopOpacity="0.34" />
          <stop offset="70%" stopColor="#0e2410" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#123015" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oc-bench-bark" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#c99c68" />
          <stop offset="56%" stopColor="#ad7e4c" />
          <stop offset="100%" stopColor="#895e33" />
        </linearGradient>
        <linearGradient
          id="oc-bench-wood-back"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#c4986a" />
          <stop offset="58%" stopColor="#ac8054" />
          <stop offset="100%" stopColor="#916840" />
        </linearGradient>
        <linearGradient
          id="oc-bench-wood-seat"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#d1a676" />
          <stop offset="58%" stopColor="#ba8e5f" />
          <stop offset="100%" stopColor="#9f7448" />
        </linearGradient>
        <radialGradient id="oc-bench-pawn" cx="30%" cy="24%" r="74%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="54%" stopColor="#eef0f2" />
          <stop offset="86%" stopColor="#cfd4d9" />
          <stop offset="100%" stopColor="#bcc2c8" />
        </radialGradient>
      </defs>

      {/* Stately woodland oak tree rising behind the bench with root grass tufts */}
      <g
        transform={`translate(${treeBase.x.toFixed(1)}, ${(treeBase.y - 46).toFixed(1)})`}
      >
        <ellipse
          cx="2"
          cy="50"
          rx="31"
          ry="15"
          fill="url(#oc-bench-tree-shadow)"
        />
        <path
          d="M-10,48 Q-7,33 -6.5,2 L6.5,2 Q7,33 11,48 Q1,51.5 -10,48 Z"
          fill="url(#oc-bench-bark)"
        />
        <path
          d="M-3,12 L-16,-4 M3,10 L15,-5"
          stroke="#966a3d"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M-2.8,43 Q-3.0,28 -2.2,14 M2.6,44 Q2.2,30 2.8,17"
          stroke="#7c532b"
          strokeWidth="1.0"
          opacity="0.45"
          fill="none"
        />
        {/* Grass tufts hugging the tree base */}
        <path
          d="M-14,48 Q-15,40 -10,44 Q-9,37 -6,46 Q-3,40 0,48 Z"
          fill="#5f8f43"
        />
        <path d="M4,48 Q7,40 10,45 Q13,38 15,47 Z" fill="#6e9e4e" />
        {/* Multi-tier billowing olive-sage scalloped canopy */}
        <path
          d="M-24,4 C-37,2 -43,-9 -36,-19 C-41,-29 -32,-40 -20,-40 C-18,-51 -5,-58 6,-54 C18,-56 29,-47 28,-36 C38,-33 43,-20 36,-11 C40,-1 30,9 19,8 C12,14 3,14 -3,11 C-11,14 -19,12 -24,4 Z"
          fill="#5b873c"
        />
        <path
          d="M-26,-5 C-36,-10 -38,-22 -29,-29 C-33,-38 -23,-48 -12,-46 C-9,-56 7,-59 16,-50 C26,-50 33,-40 29,-30 C36,-24 35,-11 26,-7 C19,1 7,2 -1,-2 C-11,3 -22,1 -26,-5 Z"
          fill="#719f4e"
        />
        <path
          d="M-19,-24 C-25,-31 -22,-42 -12,-46 C-8,-56 8,-58 16,-49 C24,-48 28,-38 23,-29 C26,-21 18,-13 9,-15 C3,-10 -8,-11 -13,-16 C-18,-16 -21,-20 -19,-24 Z"
          fill="#82b15a"
        />
        <path
          d="M-26,-19 Q-18,-27 -8,-24 M-12,-44 Q-1,-52 11,-46 M10,-37 Q20,-39 24,-29"
          fill="none"
          stroke="#98c76c"
          strokeWidth="2.0"
          strokeLinecap="round"
          opacity="0.44"
        />
      </g>

      {/* Lush scalloped garden shrub behind-right of bench (with tiny pink berry blossom) */}
      <g
        transform={`translate(${bushBase.x.toFixed(1)}, ${bushBase.y.toFixed(1)})`}
      >
        <ellipse
          cx="0"
          cy="7.5"
          rx="18"
          ry="8.5"
          fill="rgba(10, 24, 10, 0.24)"
        />
        <path
          d="M-15,4 C-20,-2 -16,-12 -7,-13 C-4,-20 9,-20 13,-12 C20,-10 21,0 15,5 C10,10 -9,11 -15,4 Z"
          fill="#5c8a3e"
        />
        <path
          d="M-13,1 C-16,-4 -13,-12 -5,-12 C-2,-18 8,-18 11,-11 C17,-9 18,-1 12,4 C7,8 -8,8 -13,1 Z"
          fill="#73a450"
        />
        <path
          d="M-8,-6 C-10,-11 -3,-16 4,-14 C10,-14 13,-9 10,-4 C6,-1 -4,-1 -8,-6 Z"
          fill="#84b65c"
        />
        <circle cx="8" cy="3" r="1.4" fill="#e6788e" />
      </g>

      {/* Bench soft ambient shadow on meadow */}
      <polygon
        points={polyPts([
          isoPt(BENCH_U0 - 2, BENCH_V0 - 2, 0, oy),
          isoPt(BENCH_U1 + 2, BENCH_V0 - 2, 0, oy),
          isoPt(BENCH_U1 + 3, BENCH_V1 + 3, 0, oy),
          isoPt(BENCH_U0 - 2, BENCH_V1 + 3, 0, oy),
        ])}
        fill="rgba(10, 24, 10, 0.25)"
      />

      {/* Far carved walnut side frame */}
      {renderWoodEndFrame(BENCH_U1, true)}

      {/* 4 refined honey-oak backrest slats */}
      {[
        { z0: 29.4, z1: 33.4, v: BENCH_V0 - 2.3 },
        { z0: 24.4, z1: 28.2, v: BENCH_V0 - 1.8 },
        { z0: 19.4, z1: 23.2, v: BENCH_V0 - 1.3 },
      ].map((slat, idx) => (
        <g key={idx}>
          <polygon
            points={polyPts([
              isoPt(BENCH_U0 - 0.6, slat.v, slat.z1, oy),
              isoPt(BENCH_U1 + 0.6, slat.v, slat.z1, oy),
              isoPt(BENCH_U1 + 0.6, slat.v + 1.2, slat.z1, oy),
              isoPt(BENCH_U0 - 0.6, slat.v + 1.2, slat.z1, oy),
            ])}
            fill="#d9b485"
          />
          <polygon
            points={polyPts([
              isoPt(BENCH_U0 - 0.6, slat.v + 1.2, slat.z1, oy),
              isoPt(BENCH_U1 + 0.6, slat.v + 1.2, slat.z1, oy),
              isoPt(BENCH_U1 + 0.6, slat.v + 1.2, slat.z0, oy),
              isoPt(BENCH_U0 - 0.6, slat.v + 1.2, slat.z0, oy),
            ])}
            fill="url(#oc-bench-wood-back)"
          />
          <line
            x1={isoPt(BENCH_U0 - 0.5, slat.v + 1.2, slat.z0, oy).x}
            y1={isoPt(BENCH_U0 - 0.5, slat.v + 1.2, slat.z0, oy).y}
            x2={isoPt(BENCH_U1 + 0.5, slat.v + 1.2, slat.z0, oy).x}
            y2={isoPt(BENCH_U1 + 0.5, slat.v + 1.2, slat.z0, oy).y}
            stroke="#5a3a23"
            strokeWidth="0.9"
            opacity="0.7"
          />
        </g>
      ))}

      {/* 3 warm muted-oak seat slats */}
      {[
        { v0: BENCH_V0 + 0.5, v1: BENCH_V0 + 5.6 },
        { v0: BENCH_V0 + 6.3, v1: BENCH_V0 + 11.6 },
        { v0: BENCH_V0 + 12.3, v1: BENCH_V1 },
      ].map((band, idx) => (
        <g key={idx}>
          <polygon
            points={polyPts([
              isoPt(BENCH_U0 - 0.6, band.v0, BENCH_SEAT_Z, oy),
              isoPt(BENCH_U1 + 0.6, band.v0, BENCH_SEAT_Z, oy),
              isoPt(BENCH_U1 + 0.6, band.v1, BENCH_SEAT_Z, oy),
              isoPt(BENCH_U0 - 0.6, band.v1, BENCH_SEAT_Z, oy),
            ])}
            fill="url(#oc-bench-wood-seat)"
          />
          <polygon
            points={polyPts([
              isoPt(BENCH_U0 - 0.6, band.v1, BENCH_SEAT_Z, oy),
              isoPt(BENCH_U1 + 0.6, band.v1, BENCH_SEAT_Z, oy),
              isoPt(BENCH_U1 + 0.6, band.v1, BENCH_SEAT_Z - 2.1, oy),
              isoPt(BENCH_U0 - 0.6, band.v1, BENCH_SEAT_Z - 2.1, oy),
            ])}
            fill="#89603c"
          />
        </g>
      ))}

      {/* Near carved walnut side frame */}
      {renderWoodEndFrame(BENCH_U0, false)}

      {/* Crisp 8x8 40.24° mini chessboard resting flat on the left half of the bench */}
      <g>
        <polygon
          points={polyPts([
            { x: b00.x - 0.6, y: b00.y + 2.0 },
            { x: b10.x + 1.2, y: b10.y + 2.0 },
            { x: b11.x + 1.4, y: b11.y + 2.4 },
            { x: b01.x - 0.4, y: b01.y + 2.4 },
          ])}
          fill="rgba(26, 14, 5, 0.34)"
        />
        <polygon
          points={`${fmtPt(b01)} ${fmtPt(b11)} ${b11.x.toFixed(1)},${(b11.y + 2.0).toFixed(1)} ${b01.x.toFixed(1)},${(b01.y + 2.0).toFixed(1)}`}
          fill="#555248"
        />
        <polygon
          points={`${fmtPt(b10)} ${fmtPt(b11)} ${b11.x.toFixed(1)},${(b11.y + 2.0).toFixed(1)} ${b10.x.toFixed(1)},${(b10.y + 2.0).toFixed(1)}`}
          fill="#3f3d35"
        />
        {MINI_BOARD_SQUARES.map((sq) => (
          <polygon
            key={sq.key}
            points={sq.points}
            fill={sq.isDark ? '#76955a' : '#e9e8d3'}
          />
        ))}
        <polygon
          points={polyPts([b00, b10, b11, b01])}
          fill="none"
          stroke="#4b4a40"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
      </g>

      {/* Plump outline-free 3D porcelain white chess pawn with colorful propeller beanie */}
      <g
        transform={`translate(${pawnAnchor.x.toFixed(1)}, ${pawnAnchor.y.toFixed(1)}) scale(1.16)`}
      >
        <ellipse
          cx="0.6"
          cy="2.8"
          rx="9.4"
          ry="4.6"
          fill="rgba(34, 18, 6, 0.3)"
        />
        {/* Plump circular Staunton base */}
        <path
          d="M-8.4,0.8 C-8.4,-1.8 -4.6,-3.6 0,-3.6 C4.6,-3.6 8.4,-1.8 8.4,0.8 L8.4,2.4 C8.4,5.0 4.6,6.8 0,6.8 C-4.6,6.8 -8.4,5.0 -8.4,2.4 Z"
          fill="url(#oc-bench-pawn)"
        />
        <path
          d="M-7.2,3.4 C-4.0,6.2 4.0,6.2 7.2,3.4"
          fill="none"
          stroke="#adb5be"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Smooth sculpted torso */}
        <path
          d="M-6.4,0.6 Q-5.2,-6.4 -3.8,-11.2 L3.8,-11.2 Q5.2,-6.4 6.4,0.6 Q0,3.2 -6.4,0.6 Z"
          fill="url(#oc-bench-pawn)"
        />
        {/* Soft collar ring */}
        <ellipse cx="0" cy="-11.4" rx="5.4" ry="2.2" fill="#dfe3e7" />
        <ellipse cx="0" cy="-12.0" rx="5.0" ry="1.9" fill="#f5f7f8" />
        {/* Plump spherical head */}
        <circle cx="0" cy="-18.0" r="6.4" fill="url(#oc-bench-pawn)" />
        <path
          d="M3.2,-23.0 C6.2,-21.0 7.0,-16.8 4.8,-13.4 C3.2,-11.6 0.6,-11.2 -1.4,-11.8 C2.4,-13.2 4.6,-17.8 3.2,-23.0 Z"
          fill="#c4cad0"
          opacity="0.52"
        />
        <ellipse
          cx="-2.4"
          cy="-19.8"
          rx="2.0"
          ry="1.2"
          transform="rotate(-24 -2.4 -19.8)"
          fill="#ffffff"
          opacity="0.92"
        />

        {/* Cheerful sky-blue / coral-red / butter-yellow propeller beanie with white spinning blades */}
        <g transform="translate(0.2, -22.2) rotate(-8)">
          <path
            d="M-6.4,1.2 C-6.4,-4.6 -3.4,-6.8 0,-6.8 C3.4,-6.8 6.4,-4.6 6.4,1.2 C2.8,2.8 -2.8,2.8 -6.4,1.2 Z"
            fill="#e35b49"
          />
          <path
            d="M-6.4,1.2 C-6.4,-4.4 -3.6,-6.6 -0.2,-6.8 C-1.8,-3.2 -2.0,-0.4 -2.0,2.0 C-4.0,1.9 -5.4,1.6 -6.4,1.2 Z"
            fill="#4d9ee2"
          />
          <path
            d="M6.4,1.2 C6.4,-4.4 3.6,-6.6 0.2,-6.8 C1.8,-3.2 2.0,-0.4 2.0,2.0 C4.0,1.9 5.4,1.6 6.4,1.2 Z"
            fill="#f2c94c"
          />
          {/* Beanie brim rim */}
          <path
            d="M-6.5,1.1 C-2.8,2.8 2.8,2.8 6.5,1.1"
            fill="none"
            stroke="#5a6570"
            strokeWidth="0.9"
            opacity="0.35"
          />
          {/* White spinning propeller & knob matching Chess.com */}
          <circle cx="0" cy="-7.2" r="1.25" fill="#d9dfe6" />
          <ellipse
            cx="-3.6"
            cy="-8.4"
            rx="3.8"
            ry="1.25"
            transform="rotate(-8 -3.6 -8.4)"
            fill="#ffffff"
            opacity="0.92"
          />
          <ellipse
            cx="3.6"
            cy="-8.4"
            rx="3.8"
            ry="1.25"
            transform="rotate(8 3.6 -8.4)"
            fill="#eef2f6"
            opacity="0.9"
          />
          <circle cx="0" cy="-8.4" r="1.0" fill="#ffffff" />
        </g>
      </g>

      {/* Delicate meadow wildflowers */}
      {wildflowers.map((fl, idx) => (
        <g
          key={idx}
          transform={`translate(${fl.p.x.toFixed(1)}, ${fl.p.y.toFixed(1)})`}
        >
          <circle cx="-1.3" cy="0" r={fl.r} fill={fl.petal} />
          <circle cx="1.3" cy="0" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="-1.2" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="1.2" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="0" r={fl.r * 0.65} fill={fl.center} />
        </g>
      ))}
    </g>
  );
}
