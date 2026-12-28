/**
 * 40.24° isometric vector props for the Wood-tier Puzzle Path scenery,
 * mathematically locked to the exact 52:44 (ISO_SLOPE = 0.84615) meadow grid:
 * - LogCabinProp: Cozy golden-cedar log cabin with scalloped cedar shingles,
 *   chimney smoke, stained-glass green-pawn door, peeking orange tabby cat
 *   at the sunlit side window, roof-peak white bird, corner bush & wildflowers.
 * - ParkBenchProp: Shady woodland tree, carved warm-wood park bench (aligned
 *   parallel to Tiles 5..8), 40.24° green-and-cream mini chessboard, and a
 *   plump propeller-beanie white chess pawn spectator.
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

// Project (u = up-right diamond axis, v = down-right diamond axis, z = vertical up)
// into 2D SVG coordinates.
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
// LogCabinProp — aligned strictly to the 40.24° meadow diamond axes
// ============================================================================

const CABIN_W = 36; // Front-left door wall width (v in [-CABIN_W, 0])
const CABIN_L = 40; // Front-right cat-window wall length (u in [0, CABIN_L])
const CABIN_H = 36; // 5 cedar log courses x 7.2
const CABIN_GABLE_H = 30;
const CABIN_LOG_LEVELS = [0, 1, 2, 3, 4] as const;

// Roof slope corners (overhanging both eaves & gable)
const ROOF_RIDGE_START = isoPt(-5, -CABIN_W / 2, CABIN_H + CABIN_GABLE_H + 1);
const ROOF_RIDGE_END = isoPt(
  CABIN_L + 5,
  -CABIN_W / 2,
  CABIN_H + CABIN_GABLE_H + 1,
);
const ROOF_EAVE_START = isoPt(-5, 4.5, CABIN_H - 3.5);
const ROOF_EAVE_END = isoPt(CABIN_L + 5, 4.5, CABIN_H - 3.5);
const ROOF_BACK_EAVE_START = isoPt(-5, -CABIN_W - 4.5, CABIN_H - 3.5);
const ROOF_BACK_EAVE_END = isoPt(CABIN_L + 5, -CABIN_W - 4.5, CABIN_H - 3.5);

interface ShingleRowSpec {
  rowIdx: number;
  sTop: number;
  sBot: number;
  count: number;
  stagger: number;
  fill: string;
  highlight: string;
}

const SHINGLE_ROWS: ShingleRowSpec[] = [
  {
    rowIdx: 5,
    sTop: 0.8,
    sBot: 0.99,
    count: 7,
    stagger: 0.5,
    fill: '#6d4a30',
    highlight: '#8d6242',
  },
  {
    rowIdx: 4,
    sTop: 0.64,
    sBot: 0.83,
    count: 7,
    stagger: 0.0,
    fill: '#755034',
    highlight: '#966948',
  },
  {
    rowIdx: 3,
    sTop: 0.48,
    sBot: 0.67,
    count: 7,
    stagger: 0.5,
    fill: '#7d5639',
    highlight: '#a0714d',
  },
  {
    rowIdx: 2,
    sTop: 0.32,
    sBot: 0.51,
    count: 7,
    stagger: 0.0,
    fill: '#865c3e',
    highlight: '#a97954',
  },
  {
    rowIdx: 1,
    sTop: 0.16,
    sBot: 0.35,
    count: 7,
    stagger: 0.5,
    fill: '#8e6243',
    highlight: '#b3825b',
  },
  {
    rowIdx: 0,
    sTop: 0.01,
    sBot: 0.19,
    count: 7,
    stagger: 0.0,
    fill: '#976948',
    highlight: '#bd8b63',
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
  const scallopDrop = { x: 1.5, y: 2.7 };

  const spans: Array<{ u0: number; u1: number }> = [];
  if (offset > 0.001) spans.push({ u0: 0, u1: Math.min(1, offset) });
  for (let i = 0; i < spec.count; i++) {
    const u0 = offset + i * step;
    if (u0 >= 1) break;
    spans.push({ u0, u1: Math.min(1, u0 + step) });
  }

  let bodyD = `M ${fmtPt(topL)} L ${fmtPt(topR)} L ${fmtPt(botR)}`;
  let shadowD = `M ${botR.x.toFixed(1)},${(botR.y + 1.4).toFixed(1)}`;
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
    shadowD += ` Q ${ctrlX.toFixed(1)},${(ctrlY + 1.5).toFixed(1)} ${pStart.x.toFixed(1)},${(pStart.y + 1.4).toFixed(1)}`;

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

// Stone chimney helper aligned to 40.24° isometric axes
interface ChimneyBlock {
  face: 'left' | 'right';
  row: number;
  t0: number;
  t1: number;
  fill: string;
}

const CHIMNEY_BLOCKS: ChimneyBlock[] = [
  { face: 'left', row: 0, t0: 0.04, t1: 0.54, fill: '#88929b' },
  { face: 'left', row: 0, t0: 0.58, t1: 0.96, fill: '#9aa4ad' },
  { face: 'left', row: 1, t0: 0.04, t1: 0.38, fill: '#949ea7' },
  { face: 'left', row: 1, t0: 0.42, t1: 0.96, fill: '#7f8992' },
  { face: 'left', row: 2, t0: 0.04, t1: 0.62, fill: '#8d97a0' },
  { face: 'left', row: 2, t0: 0.66, t1: 0.96, fill: '#9ea8b1' },
  { face: 'left', row: 3, t0: 0.04, t1: 0.45, fill: '#828c95' },
  { face: 'left', row: 3, t0: 0.49, t1: 0.96, fill: '#959fa8' },
  { face: 'right', row: 0, t0: 0.04, t1: 0.46, fill: '#adb7bf' },
  { face: 'right', row: 0, t0: 0.5, t1: 0.96, fill: '#bec7cf' },
  { face: 'right', row: 1, t0: 0.04, t1: 0.62, fill: '#b8c1c9' },
  { face: 'right', row: 1, t0: 0.66, t1: 0.96, fill: '#a4aeb7' },
  { face: 'right', row: 2, t0: 0.04, t1: 0.4, fill: '#aab4bc' },
  { face: 'right', row: 2, t0: 0.44, t1: 0.96, fill: '#c1cad2' },
  { face: 'right', row: 3, t0: 0.04, t1: 0.56, fill: '#b2bcc4' },
  { face: 'right', row: 3, t0: 0.6, t1: 0.96, fill: '#a2acb5' },
];

function chimneyBlockPts(b: ChimneyBlock): string {
  const half = 8.4;
  const rowH = 3.9;
  const zTop = 15.2 - b.row * rowH;
  const zBot = zTop - rowH + 0.6;
  if (b.face === 'left') {
    const v0 = -half + b.t0 * half;
    const v1 = -half + b.t1 * half;
    return polyPts([
      isoPt(0, v0, zTop, 0),
      isoPt(0, v1, zTop, 0),
      isoPt(0, v1, zBot, 0),
      isoPt(0, v0, zBot, 0),
    ]);
  }
  const u0 = b.t0 * half;
  const u1 = b.t1 * half;
  return polyPts([
    isoPt(u0, 0, zTop, 0),
    isoPt(u1, 0, zTop, 0),
    isoPt(u1, 0, zBot, 0),
    isoPt(u0, 0, zBot, 0),
  ]);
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
    isoPt(-4, -CABIN_W - 4, 0),
    isoPt(-4, 5, 0),
    isoPt(CABIN_L + 5, 5, 0),
    isoPt(CABIN_L + 5, -CABIN_W - 4, 0),
  ]);

  // Front-left door geometry (v in [-26.5, -9.5], z in [0, 27.5])
  const doorFrame = polyPts([
    isoPt(0, -27.5, 0),
    isoPt(0, -8.5, 0),
    isoPt(0, -8.5, 28.8),
    isoPt(0, -27.5, 28.8),
  ]);
  const doorLeaf = polyPts([
    isoPt(0, -26, 0.5),
    isoPt(0, -10, 0.5),
    isoPt(0, -10, 27.2),
    isoPt(0, -26, 27.2),
  ]);
  const doorGlassOuter = polyPts([
    isoPt(0, -23.6, 12.6),
    isoPt(0, -12.4, 12.6),
    isoPt(0, -12.4, 24.4),
    isoPt(0, -23.6, 24.4),
  ]);
  const doorGlassInner = polyPts([
    isoPt(0, -22.5, 13.7),
    isoPt(0, -13.5, 13.7),
    isoPt(0, -13.5, 23.3),
    isoPt(0, -22.5, 23.3),
  ]);
  const doorPawnCenter = isoPt(0, -18, 18.5);
  const doorKnob = isoPt(0, -12.2, 10.2);

  // Subtle low timber doorstep (clean, matches Chess.com threshold)
  const stepTop = polyPts([
    isoPt(-4.2, -26.8, 1.8),
    isoPt(-4.2, -9.2, 1.8),
    isoPt(0, -9.2, 1.8),
    isoPt(0, -26.8, 1.8),
  ]);
  const stepFront = polyPts([
    isoPt(-4.2, -26.8, 1.8),
    isoPt(-4.2, -9.2, 1.8),
    isoPt(-4.2, -9.2, 0),
    isoPt(-4.2, -26.8, 0),
  ]);

  // Front-right sunlit window + peeking orange tabby cat (u in [11, 30], z in [9, 25])
  const winFrame = polyPts([
    isoPt(10, 0, 8.2),
    isoPt(31, 0, 8.2),
    isoPt(31, 0, 26),
    isoPt(10, 0, 26),
  ]);
  const winInterior = polyPts([
    isoPt(11.6, 0, 9.6),
    isoPt(29.4, 0, 9.6),
    isoPt(29.4, 0, 24.4),
    isoPt(11.6, 0, 24.4),
  ]);
  const winSillTop = polyPts([
    isoPt(9.2, 0, 8.6),
    isoPt(31.8, 0, 8.6),
    isoPt(31.8, 2.6, 8.6),
    isoPt(9.2, 2.6, 8.6),
  ]);
  const winSillFront = polyPts([
    isoPt(9.2, 2.6, 8.6),
    isoPt(31.8, 2.6, 8.6),
    isoPt(31.8, 2.6, 6.4),
    isoPt(9.2, 2.6, 6.4),
  ]);
  const catAnchor = isoPt(20.5, 0.5, 13.8);

  const chimneyAnchor = isoPt(31, -8, 52);
  const birdAnchor = isoPt(-1.5, -CABIN_W / 2, CABIN_H + CABIN_GABLE_H + 2.5);
  const bushAnchor = isoPt(10, 9.5, 0);

  const wildflowers = [
    { p: isoPt(-7, -30, 0), petal: '#ff96b0', center: '#fff08a', r: 1.3 },
    { p: isoPt(-9, -20, 0), petal: '#ffffff', center: '#f5c038', r: 1.4 },
    { p: isoPt(-6, -7, 0), petal: '#fff2a6', center: '#e5921e', r: 1.2 },
    { p: isoPt(36, 9, 0), petal: '#ffffff', center: '#f5c038', r: 1.25 },
  ];

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <radialGradient id="oc-cabin-ground-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0a1c0b" stopOpacity="0.4" />
          <stop offset="68%" stopColor="#0e2610" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#123015" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="oc-cabin-wall-l"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#c48f57" />
          <stop offset="55%" stopColor="#ab7641" />
          <stop offset="100%" stopColor="#8d5d30" />
        </linearGradient>
        <linearGradient
          id="oc-cabin-wall-r"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#e2b479" />
          <stop offset="55%" stopColor="#cb995f" />
          <stop offset="100%" stopColor="#ae7d47" />
        </linearGradient>
        <linearGradient id="oc-cabin-gable" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#d29d63" />
          <stop offset="100%" stopColor="#9e6b3a" />
        </linearGradient>
        <radialGradient id="oc-cabin-log-end" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#f5d5a3" />
          <stop offset="65%" stopColor="#ddb178" />
          <stop offset="100%" stopColor="#af7e49" />
        </radialGradient>
        <linearGradient id="oc-cabin-door" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#724829" />
          <stop offset="58%" stopColor="#5c381e" />
          <stop offset="100%" stopColor="#462814" />
        </linearGradient>
        <linearGradient id="oc-cabin-glass" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f7fded" />
          <stop offset="60%" stopColor="#e3f3d2" />
          <stop offset="100%" stopColor="#cbe2b3" />
        </linearGradient>
        <linearGradient
          id="oc-cabin-win-in"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#6b3e1f" />
          <stop offset="60%" stopColor="#4f2b14" />
          <stop offset="100%" stopColor="#381d0c" />
        </linearGradient>
        <linearGradient
          id="oc-cabin-roof-back"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#704a2e" />
          <stop offset="100%" stopColor="#4c301b" />
        </linearGradient>
        <linearGradient
          id="oc-cabin-roof-front"
          x1="0%"
          y1="0%"
          x2="80%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#9a6b48" />
          <stop offset="60%" stopColor="#7d5436" />
          <stop offset="100%" stopColor="#613e25" />
        </linearGradient>
        <radialGradient id="oc-cabin-smoke" cx="45%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="65%" stopColor="#eef4f7" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="oc-cabin-bush" cx="34%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#7ec459" />
          <stop offset="58%" stopColor="#589b3c" />
          <stop offset="100%" stopColor="#3c7327" />
        </radialGradient>
      </defs>

      {/* Soft grounded isometric shadow */}
      <ellipse
        cx="3"
        cy="6"
        rx="64"
        ry="38"
        fill="url(#oc-cabin-ground-shadow)"
      />
      <polygon points={groundShadowPts} fill="rgba(10, 24, 12, 0.22)" />

      {/* Front-left & front-right golden cedar timber walls */}
      <polygon points={wallLeftPts} fill="url(#oc-cabin-wall-l)" />
      <polygon points={wallRightPts} fill="url(#oc-cabin-wall-r)" />

      {/* Horizontal rounded cedar log courses (5 chunky courses) */}
      {CABIN_LOG_LEVELS.map((idx) => {
        const zBot = idx * 7.2;
        const zTop = zBot + 7.2;
        return (
          <g key={idx}>
            {/* Left wall log highlight & seam */}
            <polygon
              points={polyPts([
                isoPt(0, -CABIN_W, zTop - 1.2),
                isoPt(0, 0, zTop - 1.2),
                isoPt(0, 0, zTop - 3.3),
                isoPt(0, -CABIN_W, zTop - 3.3),
              ])}
              fill="#e2b47c"
              opacity="0.34"
            />
            <polygon
              points={polyPts([
                isoPt(0, -CABIN_W, zBot + 2.0),
                isoPt(0, 0, zBot + 2.0),
                isoPt(0, 0, zBot),
                isoPt(0, -CABIN_W, zBot),
              ])}
              fill="#5a3418"
              opacity="0.24"
            />
            {idx > 0 && (
              <line
                x1={isoPt(0, -CABIN_W, zBot).x}
                y1={isoPt(0, -CABIN_W, zBot).y}
                x2={isoPt(0, 0, zBot).x}
                y2={isoPt(0, 0, zBot).y}
                stroke="#6b3f1e"
                strokeWidth="1.1"
                opacity="0.78"
              />
            )}

            {/* Right wall log highlight & seam */}
            <polygon
              points={polyPts([
                isoPt(0, 0, zTop - 1.2),
                isoPt(CABIN_L, 0, zTop - 1.2),
                isoPt(CABIN_L, 0, zTop - 3.3),
                isoPt(0, 0, zTop - 3.3),
              ])}
              fill="#f4d2a2"
              opacity="0.38"
            />
            <polygon
              points={polyPts([
                isoPt(0, 0, zBot + 2.0),
                isoPt(CABIN_L, 0, zBot + 2.0),
                isoPt(CABIN_L, 0, zBot),
                isoPt(0, 0, zBot),
              ])}
              fill="#6e4321"
              opacity="0.22"
            />
            {idx > 0 && (
              <line
                x1={isoPt(0, 0, zBot).x}
                y1={isoPt(0, 0, zBot).y}
                x2={isoPt(CABIN_L, 0, zBot).x}
                y2={isoPt(CABIN_L, 0, zBot).y}
                stroke="#7d4d27"
                strokeWidth="1.1"
                opacity="0.75"
              />
            )}
          </g>
        );
      })}

      {/* Front gable triangle with horizontal cedar log lines */}
      <polygon points={gablePts} fill="url(#oc-cabin-gable)" />
      {[0.25, 0.5, 0.75].map((t) => {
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
            stroke="#734522"
            strokeWidth="1.05"
            opacity="0.72"
          />
        );
      })}

      {/* Chunky corner log-end notches */}
      {CABIN_LOG_LEVELS.map((idx) => {
        const z = idx * 7.2 + 3.6;
        const leftEnd = isoPt(0, -CABIN_W - 1.5, z);
        const frontEnd = isoPt(-1.2, 1.2, z);
        const rightEnd = isoPt(CABIN_L + 1.5, 0, z);
        return (
          <g key={idx}>
            {[leftEnd, frontEnd, rightEnd].map((pt, ci) => (
              <g
                key={ci}
                transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`}
              >
                <ellipse cx="0" cy="0" rx="2.9" ry="3.3" fill="#6b4222" />
                <ellipse
                  cx="0"
                  cy="0"
                  rx="2.35"
                  ry="2.7"
                  fill="url(#oc-cabin-log-end)"
                  stroke="#5d371a"
                  strokeWidth="0.65"
                />
                <circle cx="0" cy="0" r="0.65" fill="#8b5a30" opacity="0.7" />
              </g>
            ))}
          </g>
        );
      })}

      {/* Clean low wooden threshold step */}
      <polygon
        points={stepTop}
        fill="#b98652"
        stroke="#694121"
        strokeWidth="0.7"
      />
      <polygon
        points={stepFront}
        fill="#7e502a"
        stroke="#533116"
        strokeWidth="0.7"
      />

      {/* Front-left wooden door with brass knob & green-pawn stained glass */}
      <g>
        <polygon points={doorFrame} fill="#4d2c15" />
        <polygon
          points={doorLeaf}
          fill="url(#oc-cabin-door)"
          stroke="#3a200d"
          strokeWidth="0.8"
        />
        {/* Vertical plank lines */}
        {[-20.6, -15.4].map((v) => {
          const pTop = isoPt(0, v, 27);
          const pBot = isoPt(0, v, 0.8);
          return (
            <line
              key={v}
              x1={pTop.x}
              y1={pTop.y}
              x2={pBot.x}
              y2={pBot.y}
              stroke="#3c210e"
              strokeWidth="0.75"
              opacity="0.8"
            />
          );
        })}
        {/* Cream-trimmed stained-glass plaque with green chess pawn */}
        <polygon
          points={doorGlassOuter}
          fill="#f2e6c8"
          stroke="#4c2c14"
          strokeWidth="0.85"
        />
        <polygon points={doorGlassInner} fill="url(#oc-cabin-glass)" />
        <g
          transform={`translate(${doorPawnCenter.x.toFixed(1)}, ${doorPawnCenter.y.toFixed(1)}) skewY(40.24)`}
        >
          <ellipse cx="0" cy="4.0" rx="2.6" ry="0.9" fill="#3a7428" />
          <path d="M-2.2,3.7 L2.2,3.7 L1.1,-0.3 L-1.1,-0.3 Z" fill="#4f9438" />
          <ellipse cx="0" cy="-0.5" rx="1.6" ry="0.65" fill="#63ad49" />
          <circle cx="0" cy="-2.2" r="1.75" fill="#539a3b" />
          <circle cx="-0.5" cy="-2.7" r="0.5" fill="#a8ea85" opacity="0.82" />
        </g>
        {/* Warm brass doorknob */}
        <circle
          cx={doorKnob.x}
          cy={doorKnob.y}
          r="1.45"
          fill="#f0c85a"
          stroke="#6b4a10"
          strokeWidth="0.45"
        />
        <circle
          cx={doorKnob.x - 0.35}
          cy={doorKnob.y - 0.35}
          r="0.45"
          fill="#fff8cc"
        />
      </g>

      {/* Cozy right-wall open window with adorable orange tabby cat peeking out */}
      <g>
        <polygon
          points={winFrame}
          fill="#6b4020"
          stroke="#472811"
          strokeWidth="0.75"
        />
        <polygon points={winInterior} fill="url(#oc-cabin-win-in)" />
        {/* Warm interior window-corner highlight */}
        <polygon
          points={polyPts([
            isoPt(11.6, 0, 24.4),
            isoPt(29.4, 0, 24.4),
            isoPt(29.4, 0, 19.2),
            isoPt(11.6, 0, 19.2),
          ])}
          fill="#9e622f"
          opacity="0.28"
        />

        {/* Peeking orange tabby cat (leaning out over sill, matching Chess.com!) */}
        <g
          transform={`translate(${catAnchor.x.toFixed(1)}, ${catAnchor.y.toFixed(1)}) skewY(-40.24) scale(1.18)`}
        >
          {/* Cat torso & warm cream chest */}
          <ellipse cx="-0.4" cy="3.4" rx="5.2" ry="4.4" fill="#e8a15c" />
          <ellipse cx="-0.6" cy="4.2" rx="3.1" ry="3.2" fill="#fbe0b5" />
          {/* Striped back arches */}
          <path
            d="M2.2,1.0 Q4.2,2.0 3.8,3.8 M1.2,-0.8 Q3.4,0.0 3.2,1.8"
            fill="none"
            stroke="#c1702c"
            strokeWidth="0.85"
            strokeLinecap="round"
          />
          {/* Cat round head */}
          <circle cx="-1.6" cy="-1.6" r="4.0" fill="#f2ad65" />
          {/* Pointed orange ears with pink inner triangles */}
          <polygon points="-4.6,-3.6 -4.0,-7.5 -1.6,-4.8" fill="#f2ad65" />
          <polygon points="-4.0,-4.2 -3.7,-6.4 -2.3,-4.8" fill="#f7bbb0" />
          <polygon points="1.4,-3.6 1.8,-7.5 -0.4,-4.8" fill="#f2ad65" />
          <polygon points="1.0,-4.2 1.3,-6.4 0.1,-4.8" fill="#f7bbb0" />
          {/* Forehead tabby stripes */}
          <path
            d="M-2.2,-4.9 L-2.0,-3.7 M-1.2,-5.0 L-1.2,-3.6 M-0.2,-4.9 L-0.4,-3.7"
            stroke="#bd6b28"
            strokeWidth="0.65"
            strokeLinecap="round"
          />
          {/* Cream muzzle, cute eyes & tiny pink nose */}
          <ellipse cx="-1.7" cy="-0.4" rx="2.1" ry="1.45" fill="#fce6c5" />
          <circle cx="-3.0" cy="-1.9" r="0.62" fill="#2b1a10" />
          <circle cx="-0.4" cy="-1.9" r="0.62" fill="#2b1a10" />
          <polygon points="-2.1,-0.9 -1.3,-0.9 -1.7,-0.3" fill="#eb828c" />
          {/* Cute little front paws resting on the windowsill */}
          <ellipse
            cx="-4.2"
            cy="5.5"
            rx="1.65"
            ry="1.2"
            fill="#fae0b8"
            stroke="#c07b3e"
            strokeWidth="0.4"
          />
          <ellipse
            cx="1.6"
            cy="5.5"
            rx="1.65"
            ry="1.2"
            fill="#fae0b8"
            stroke="#c07b3e"
            strokeWidth="0.4"
          />
        </g>

        {/* Projecting warm cedar windowsill */}
        <polygon
          points={winSillTop}
          fill="#d4a064"
          stroke="#69401f"
          strokeWidth="0.65"
        />
        <polygon
          points={winSillFront}
          fill="#8a562c"
          stroke="#573417"
          strokeWidth="0.6"
        />
      </g>

      {/* Under-eave cast shadows */}
      <polygon
        points={polyPts([
          isoPt(0, -CABIN_W, CABIN_H),
          isoPt(0, 0, CABIN_H),
          isoPt(0, 0, CABIN_H - 3.6),
          isoPt(0, -CABIN_W, CABIN_H - 3.6),
        ])}
        fill="#2b1507"
        opacity="0.3"
      />
      <polygon
        points={polyPts([
          isoPt(0, 0, CABIN_H),
          isoPt(CABIN_L, 0, CABIN_H),
          isoPt(CABIN_L, 0, CABIN_H - 3.6),
          isoPt(0, 0, CABIN_H - 3.6),
        ])}
        fill="#2b1507"
        opacity="0.24"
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
        stroke="#432814"
        strokeWidth="1.05"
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
        stroke="#4c2e18"
        strokeWidth="1.15"
      />

      {/* Scalloped overlapping cedar shingle courses */}
      <g>
        {CABIN_SHINGLE_PATHS.map(({ row, shadowD, bodyD, dividers }) => (
          <g key={row.rowIdx}>
            <path
              d={shadowD}
              fill="none"
              stroke="#3f2411"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.55"
            />
            <path
              d={bodyD}
              fill={row.fill}
              stroke="#54331b"
              strokeWidth="0.75"
            />
            <path
              d={bodyD}
              fill="none"
              stroke={row.highlight}
              strokeWidth="0.6"
              opacity="0.5"
            />
            {dividers.map((d, di) => (
              <path
                key={di}
                d={d}
                stroke="#503018"
                strokeWidth="0.7"
                opacity="0.6"
              />
            ))}
          </g>
        ))}
      </g>

      {/* Chunky warm timber gable fascia & ridge cap */}
      <path
        d={`M ${fmtPt(ROOF_BACK_EAVE_START)} L ${fmtPt(ROOF_RIDGE_START)} L ${fmtPt(ROOF_EAVE_START)}`}
        fill="none"
        stroke="#754927"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M ${fmtPt(ROOF_BACK_EAVE_START)} L ${fmtPt(ROOF_RIDGE_START)} L ${fmtPt(ROOF_EAVE_START)}`}
        fill="none"
        stroke="#b57d4b"
        strokeWidth="2.0"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1={ROOF_EAVE_START.x}
        y1={ROOF_EAVE_START.y}
        x2={ROOF_EAVE_END.x}
        y2={ROOF_EAVE_END.y}
        stroke="#a36e40"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <line
        x1={ROOF_RIDGE_START.x}
        y1={ROOF_RIDGE_START.y}
        x2={ROOF_RIDGE_END.x}
        y2={ROOF_RIDGE_END.y}
        stroke="#523119"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <line
        x1={ROOF_RIDGE_START.x}
        y1={ROOF_RIDGE_START.y - 0.3}
        x2={ROOF_RIDGE_END.x}
        y2={ROOF_RIDGE_END.y - 0.3}
        stroke="#b88150"
        strokeWidth="3.4"
        strokeLinecap="round"
      />

      {/* 40.24°-aligned chunky bevelled stone chimney + gentle rising smoke */}
      <g
        transform={`translate(${chimneyAnchor.x.toFixed(1)}, ${chimneyAnchor.y.toFixed(1)})`}
      >
        {/* Core faces */}
        <polygon
          points={polyPts([
            isoPt(0, -8.4, 15.6, 0),
            isoPt(0, 0, 15.6, 0),
            isoPt(0, 0, -2, 0),
            isoPt(0, -8.4, -2, 0),
          ])}
          fill="#68727b"
        />
        <polygon
          points={polyPts([
            isoPt(0, 0, 15.6, 0),
            isoPt(8.4, 0, 15.6, 0),
            isoPt(8.4, 0, -2, 0),
            isoPt(0, 0, -2, 0),
          ])}
          fill="#7c8690"
        />
        {CHIMNEY_BLOCKS.map((b, idx) => (
          <polygon
            key={idx}
            points={chimneyBlockPts(b)}
            fill={b.fill}
            stroke="#5b646d"
            strokeWidth="0.45"
          />
        ))}
        {/* Overhanging stone chimney crown */}
        <polygon
          points={polyPts([
            isoPt(-1.4, -9.8, 18.4, 0),
            isoPt(-1.4, 1.4, 18.4, 0),
            isoPt(-1.4, 1.4, 15.2, 0),
            isoPt(-1.4, -9.8, 15.2, 0),
          ])}
          fill="#929ca6"
          stroke="#59626b"
          strokeWidth="0.55"
        />
        <polygon
          points={polyPts([
            isoPt(-1.4, 1.4, 18.4, 0),
            isoPt(9.8, 1.4, 18.4, 0),
            isoPt(9.8, 1.4, 15.2, 0),
            isoPt(-1.4, 1.4, 15.2, 0),
          ])}
          fill="#b1bbc4"
          stroke="#59626b"
          strokeWidth="0.55"
        />
        <polygon
          points={polyPts([
            isoPt(-1.4, -9.8, 18.4, 0),
            isoPt(9.8, -9.8, 18.4, 0),
            isoPt(9.8, 1.4, 18.4, 0),
            isoPt(-1.4, 1.4, 18.4, 0),
          ])}
          fill="#d9e1e7"
          stroke="#7f8a94"
          strokeWidth="0.6"
        />
        <polygon
          points={polyPts([
            isoPt(1.0, -7.4, 18.4, 0),
            isoPt(7.4, -7.4, 18.4, 0),
            isoPt(7.4, -1.0, 18.4, 0),
            isoPt(1.0, -1.0, 18.4, 0),
          ])}
          fill="#373d42"
        />

        {/* Soft animated rising smoke wisps */}
        <circle
          className="puzzle-smoke-puff puff-1"
          cx="4.5"
          cy="-23"
          r="4.2"
          fill="url(#oc-cabin-smoke)"
          opacity="0.54"
        />
        <circle
          className="puzzle-smoke-puff puff-2"
          cx="7.5"
          cy="-32"
          r="5.6"
          fill="url(#oc-cabin-smoke)"
          opacity="0.44"
        />
        <circle
          className="puzzle-smoke-puff puff-3"
          cx="5.8"
          cy="-41"
          r="7.0"
          fill="url(#oc-cabin-smoke)"
          opacity="0.3"
        />
        <circle
          className="puzzle-smoke-puff puff-4"
          cx="9.2"
          cy="-50"
          r="8.2"
          fill="url(#oc-cabin-smoke)"
          opacity="0.18"
        />
      </g>

      {/* Cute little white bird/chicken perched on the front roof peak */}
      <g
        transform={`translate(${birdAnchor.x.toFixed(1)}, ${birdAnchor.y.toFixed(1)})`}
      >
        <path
          d="M-1.2,1.5 L-1.4,3.6 M1.2,1.3 L1.2,3.4"
          stroke="#e5881a"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <path
          d="M2.2,-1.5 Q6.2,-4.6 5.4,-1.2 Q6.6,-2.2 4.6,0.2 Z"
          fill="#e2e8f0"
          stroke="#9aa7b5"
          strokeWidth="0.5"
        />
        <ellipse
          cx="0.2"
          cy="-0.8"
          rx="4.2"
          ry="2.9"
          fill="#ffffff"
          stroke="#95a2b0"
          strokeWidth="0.6"
        />
        <circle
          cx="-2.8"
          cy="-3.4"
          r="2.25"
          fill="#ffffff"
          stroke="#95a2b0"
          strokeWidth="0.55"
        />
        <path
          d="M-3.9,-5.3 Q-3.5,-7 -2.6,-5.7 Q-1.8,-7.1 -1.5,-5.2 Z"
          fill="#e63b3b"
        />
        <polygon points="-4.9,-3.6 -6.7,-3.1 -4.9,-2.5" fill="#f5a623" />
        <circle cx="-3.4" cy="-3.7" r="0.55" fill="#1e242b" />
      </g>

      {/* Plush green garden bush tucked snugly against the front-right cabin corner */}
      <g
        transform={`translate(${bushAnchor.x.toFixed(1)}, ${bushAnchor.y.toFixed(1)})`}
      >
        <ellipse cx="1" cy="5.5" rx="18" ry="9" fill="rgba(10, 24, 10, 0.24)" />
        <path
          d="M-14,4 C-18,-2 -14,-11 -6,-11 C-3,-17 8,-17 11,-10 C18,-9 20,0 14,5 C8,10 -8,10 -14,4 Z"
          fill="#6ea04c"
        />
        <path
          d="M2,-14 C9,-14 14,-8 12,-2 C18,0 18,5 12,8 C6,10 -2,10 -6,8 C2,6 6,1 5,-5 C6,-9 5,-13 2,-14 Z"
          fill="#528036"
          opacity="0.55"
        />
        <path
          d="M-9,-4 Q-4,-10 3,-8 M-11,2 Q-5,-2 2,0"
          fill="none"
          stroke="#92c268"
          strokeWidth="1.9"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>

      {/* Dainty meadow wildflowers beside the door & bush */}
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
// ParkBenchProp — carved warm-wood bench aligned to 40.24°, crisp 40.24°
// mini chessboard, plump white propeller-beanie pawn & shady leafy tree
// ============================================================================

const BENCH_U0 = -25;
const BENCH_U1 = 25;
const BENCH_V0 = -8.5;
const BENCH_V1 = 9.5;
const BENCH_SEAT_Z = 14;
const BOARD_DIM = 6;

function benchBoardPt(bu: number, bv: number): Pt {
  const u = -20 + bu * 20;
  const v = -5.5 + bv * 13.5;
  return isoPt(u, v, BENCH_SEAT_Z + 0.6, 12);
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

  const treeBase = isoPt(-4, -22, 0, oy);
  const bushBase = isoPt(27, -14, 0, oy);
  const pawnAnchor = isoPt(11, 1.2, BENCH_SEAT_Z + 0.5, oy);

  // Carved warm wooden frame helper for left (u=BENCH_U0) or right (u=BENCH_U1) end
  const renderWoodEndFrame = (u: number, isFar: boolean) => {
    const legStroke = isFar ? '#5d381e' : '#7a4b29';
    const legHi = isFar ? '#7d502d' : '#a97244';
    const topBack = isoPt(u, BENCH_V0 - 2.5, 34, oy);
    const seatBack = isoPt(u, BENCH_V0, BENCH_SEAT_Z, oy);
    const footBack = isoPt(u, BENCH_V0 - 1.2, 0, oy);
    const seatFront = isoPt(u, BENCH_V1, BENCH_SEAT_Z, oy);
    const footFront = isoPt(u, BENCH_V1 + 1.5, 0, oy);
    const armBack = isoPt(u, BENCH_V0 - 0.8, BENCH_SEAT_Z + 9.5, oy);
    const armFront = isoPt(u, BENCH_V1 - 0.5, BENCH_SEAT_Z + 8.5, oy);

    return (
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Foot shadows */}
        <ellipse
          cx={footBack.x}
          cy={footBack.y + 1.2}
          rx="4.2"
          ry="2.4"
          fill="rgba(10, 24, 10, 0.34)"
        />
        <ellipse
          cx={footFront.x}
          cy={footFront.y + 1.2}
          rx="4.6"
          ry="2.6"
          fill="rgba(10, 24, 10, 0.38)"
        />
        {/* Carved rear leg & backrest post */}
        <path
          d={`M ${fmtPt(topBack)} L ${fmtPt(seatBack)} Q ${(seatBack.x - 1).toFixed(1)},${((seatBack.y + footBack.y) / 2).toFixed(1)} ${fmtPt(footBack)}`}
          fill="none"
          stroke="#462814"
          strokeWidth="5.0"
        />
        <path
          d={`M ${fmtPt(topBack)} L ${fmtPt(seatBack)} Q ${(seatBack.x - 1).toFixed(1)},${((seatBack.y + footBack.y) / 2).toFixed(1)} ${fmtPt(footBack)}`}
          fill="none"
          stroke={legStroke}
          strokeWidth="3.4"
        />
        {/* Under-seat wooden stretcher */}
        <line
          x1={seatBack.x}
          y1={seatBack.y + 2}
          x2={seatFront.x}
          y2={seatFront.y + 2}
          stroke="#4b2b15"
          strokeWidth="3.2"
        />
        {/* Sculpted curved wooden armrest & S-curve front leg */}
        <path
          d={`M ${fmtPt(armBack)} Q ${((armBack.x + armFront.x) / 2).toFixed(1)},${(armBack.y - 1.5).toFixed(1)} ${fmtPt(armFront)} Q ${(seatFront.x + 1.2).toFixed(1)},${seatFront.y.toFixed(1)} ${fmtPt(footFront)}`}
          fill="none"
          stroke="#462814"
          strokeWidth="5.2"
        />
        <path
          d={`M ${fmtPt(armBack)} Q ${((armBack.x + armFront.x) / 2).toFixed(1)},${(armBack.y - 1.5).toFixed(1)} ${fmtPt(armFront)} Q ${(seatFront.x + 1.2).toFixed(1)},${seatFront.y.toFixed(1)} ${fmtPt(footFront)}`}
          fill="none"
          stroke={legStroke}
          strokeWidth="3.6"
        />
        {/* Warm sunlit rim highlight along top of carved armrest */}
        <path
          d={`M ${armBack.x.toFixed(1)},${(armBack.y - 0.8).toFixed(1)} Q ${((armBack.x + armFront.x) / 2).toFixed(1)},${(armBack.y - 2.3).toFixed(1)} ${armFront.x.toFixed(1)},${(armFront.y - 0.8).toFixed(1)}`}
          fill="none"
          stroke={legHi}
          strokeWidth="1.2"
          opacity="0.78"
        />
      </g>
    );
  };

  const wildflowers = [
    { p: isoPt(36, 10, 0, oy), petal: '#ffd84d', center: '#d97b14', r: 1.5 },
    { p: isoPt(42, 16, 0, oy), petal: '#ffffff', center: '#f2b728', r: 1.35 },
    { p: isoPt(18, -28, 0, oy), petal: '#ffffff', center: '#f2b728', r: 1.35 },
    { p: isoPt(24, -24, 0, oy), petal: '#ffe366', center: '#d97b14', r: 1.25 },
    { p: isoPt(-28, 22, 0, oy), petal: '#fff2a6', center: '#e59a1e', r: 1.25 },
  ];

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <radialGradient id="oc-bench-tree-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0a1c0b" stopOpacity="0.38" />
          <stop offset="70%" stopColor="#0e2410" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#123015" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oc-bench-bark" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#bd8a52" />
          <stop offset="55%" stopColor="#996839" />
          <stop offset="100%" stopColor="#6f4622" />
        </linearGradient>
        <radialGradient id="oc-bench-canopy-dark" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#62a144" />
          <stop offset="65%" stopColor="#498130" />
          <stop offset="100%" stopColor="#356422" />
        </radialGradient>
        <radialGradient id="oc-bench-canopy-lit" cx="32%" cy="26%" r="68%">
          <stop offset="0%" stopColor="#89ca60" />
          <stop offset="58%" stopColor="#68aa47" />
          <stop offset="100%" stopColor="#4c8733" />
        </radialGradient>
        <linearGradient
          id="oc-bench-wood-back"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#cf975d" />
          <stop offset="58%" stopColor="#b07741" />
          <stop offset="100%" stopColor="#8e5b2e" />
        </linearGradient>
        <linearGradient
          id="oc-bench-wood-seat"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#dca76d" />
          <stop offset="58%" stopColor="#c0874e" />
          <stop offset="100%" stopColor="#9d6837" />
        </linearGradient>
        <radialGradient id="oc-bench-pawn" cx="34%" cy="26%" r="68%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#eef2f6" />
          <stop offset="100%" stopColor="#bfc9d6" />
        </radialGradient>
        <radialGradient id="oc-bench-bush" cx="35%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#7cc458" />
          <stop offset="60%" stopColor="#56983b" />
          <stop offset="100%" stopColor="#3c7227" />
        </radialGradient>
      </defs>

      {/* Lush tall leafy tree rising directly behind the bench */}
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
          d="M-9.5,48 Q-6,34 -6.5,4 L6.5,4 Q6.5,34 11,48 Q1,51.5 -9.5,48 Z"
          fill="url(#oc-bench-bark)"
        />
        <path
          d="M-3,12 L-16,-4 M3,10 L15,-5"
          stroke="#7e5129"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <path
          d="M-2.5,42 Q-2.8,28 -2.2,16 M2.8,43 Q2.4,30 3,19"
          stroke="#5c381a"
          strokeWidth="0.95"
          opacity="0.52"
          fill="none"
        />
        {/* Painterly scalloped olive-woodland canopy matching Chess.com */}
        <path
          d="M-24,4 C-36,2 -42,-9 -36,-18 C-40,-27 -32,-38 -21,-38 C-18,-49 -6,-56 5,-52 C17,-55 28,-46 27,-35 C37,-32 42,-20 35,-11 C39,-1 30,8 19,7 C12,13 3,13 -3,10 C-10,13 -19,11 -24,4 Z"
          fill="#558038"
        />
        <path
          d="M-26,-5 C-35,-9 -37,-21 -29,-28 C-32,-37 -23,-46 -13,-44 C-9,-54 6,-57 15,-49 C25,-49 32,-40 28,-30 C35,-24 34,-12 25,-8 C19,0 7,1 -1,-3 C-10,2 -21,0 -26,-5 Z"
          fill="#6e9a4b"
        />
        <path
          d="M-18,-23 C-24,-30 -21,-41 -12,-44 C-8,-54 7,-56 15,-48 C23,-47 27,-37 22,-29 C25,-21 17,-13 9,-15 C3,-10 -8,-11 -13,-16 C-18,-16 -21,-19 -18,-23 Z"
          fill="#7fa957"
        />
        <path
          d="M-26,-18 Q-18,-26 -8,-23 M-12,-43 Q-1,-51 11,-45 M10,-36 Q20,-38 24,-28"
          fill="none"
          stroke="#98c46a"
          strokeWidth="2.3"
          strokeLinecap="round"
          opacity="0.48"
        />
      </g>

      {/* Rounded garden bush behind-right of bench */}
      <g
        transform={`translate(${bushBase.x.toFixed(1)}, ${bushBase.y.toFixed(1)})`}
      >
        <ellipse cx="0" cy="7" rx="16" ry="7.5" fill="rgba(10, 24, 10, 0.24)" />
        <path
          d="M-13,4 C-17,-2 -13,-11 -5,-11 C-2,-17 8,-17 11,-10 C17,-9 18,0 13,5 C7,9 -7,9 -13,4 Z"
          fill="#6d994a"
        />
        <path
          d="M2,-14 C9,-14 14,-8 12,-2 C17,0 17,5 12,8 C6,10 -2,9 -6,8 C2,6 6,1 5,-5 Z"
          fill="#527b36"
          opacity="0.52"
        />
      </g>

      {/* Bench soft ambient shadow on meadow */}
      <polygon
        points={polyPts([
          isoPt(BENCH_U0 - 2, BENCH_V0 - 2, 0, oy),
          isoPt(BENCH_U1 + 2, BENCH_V0 - 2, 0, oy),
          isoPt(BENCH_U1 + 3, BENCH_V1 + 3, 0, oy),
          isoPt(BENCH_U0 - 2, BENCH_V1 + 3, 0, oy),
        ])}
        fill="rgba(10, 24, 10, 0.26)"
      />

      {/* Far carved wooden side frame */}
      {renderWoodEndFrame(BENCH_U1, true)}

      {/* Backrest cedar slats (2 warm planks aligned to 40.24°) */}
      {[
        { z0: 25.5, z1: 32.5, v: BENCH_V0 - 2.2 },
        { z0: 17.5, z1: 24.0, v: BENCH_V0 - 1.2 },
      ].map((slat, idx) => (
        <g key={idx}>
          <polygon
            points={polyPts([
              isoPt(BENCH_U0 - 1, slat.v, slat.z1, oy),
              isoPt(BENCH_U1 + 1, slat.v, slat.z1, oy),
              isoPt(BENCH_U1 + 1, slat.v + 1.4, slat.z1, oy),
              isoPt(BENCH_U0 - 1, slat.v + 1.4, slat.z1, oy),
            ])}
            fill="#e5bc89"
            stroke="#734722"
            strokeWidth="0.55"
          />
          <polygon
            points={polyPts([
              isoPt(BENCH_U0 - 1, slat.v + 1.4, slat.z1, oy),
              isoPt(BENCH_U1 + 1, slat.v + 1.4, slat.z1, oy),
              isoPt(BENCH_U1 + 1, slat.v + 1.4, slat.z0, oy),
              isoPt(BENCH_U0 - 1, slat.v + 1.4, slat.z0, oy),
            ])}
            fill="url(#oc-bench-wood-back)"
            stroke="#633b1c"
            strokeWidth="0.85"
          />
        </g>
      ))}

      {/* Seat cedar planks (3 parallel 40.24° slats with bevelled front lip) */}
      {[
        { v0: BENCH_V0 + 0.5, v1: BENCH_V0 + 5.6 },
        { v0: BENCH_V0 + 6.4, v1: BENCH_V0 + 11.6 },
        { v0: BENCH_V0 + 12.4, v1: BENCH_V1 },
      ].map((band, idx) => (
        <g key={idx}>
          <polygon
            points={polyPts([
              isoPt(BENCH_U0 - 1, band.v0, BENCH_SEAT_Z, oy),
              isoPt(BENCH_U1 + 1, band.v0, BENCH_SEAT_Z, oy),
              isoPt(BENCH_U1 + 1, band.v1, BENCH_SEAT_Z, oy),
              isoPt(BENCH_U0 - 1, band.v1, BENCH_SEAT_Z, oy),
            ])}
            fill="url(#oc-bench-wood-seat)"
            stroke="#69401f"
            strokeWidth="0.8"
          />
          <polygon
            points={polyPts([
              isoPt(BENCH_U0 - 1, band.v1, BENCH_SEAT_Z, oy),
              isoPt(BENCH_U1 + 1, band.v1, BENCH_SEAT_Z, oy),
              isoPt(BENCH_U1 + 1, band.v1, BENCH_SEAT_Z - 2.3, oy),
              isoPt(BENCH_U0 - 1, band.v1, BENCH_SEAT_Z - 2.3, oy),
            ])}
            fill="#88552b"
            stroke="#593518"
            strokeWidth="0.65"
          />
        </g>
      ))}

      {/* Near carved wooden side frame */}
      {renderWoodEndFrame(BENCH_U0, false)}

      {/* Crisp 40.24° mini 6x6 green-and-cream chessboard flat on bench seat */}
      <g>
        <polygon
          points={polyPts([
            { x: b00.x - 0.5, y: b00.y + 1.8 },
            { x: b10.x + 1.0, y: b10.y + 1.8 },
            { x: b11.x + 1.2, y: b11.y + 2.2 },
            { x: b01.x - 0.4, y: b01.y + 2.2 },
          ])}
          fill="rgba(26, 14, 5, 0.3)"
        />
        <polygon
          points={`${fmtPt(b01)} ${fmtPt(b11)} ${b11.x.toFixed(1)},${(b11.y + 1.8).toFixed(1)} ${b01.x.toFixed(1)},${(b01.y + 1.8).toFixed(1)}`}
          fill="#4b6335"
        />
        <polygon
          points={`${fmtPt(b10)} ${fmtPt(b11)} ${b11.x.toFixed(1)},${(b11.y + 1.8).toFixed(1)} ${b10.x.toFixed(1)},${(b10.y + 1.8).toFixed(1)}`}
          fill="#374b26"
        />
        {MINI_BOARD_SQUARES.map((sq) => (
          <polygon
            key={sq.key}
            points={sq.points}
            fill={sq.isDark ? '#739552' : '#eeeed2'}
          />
        ))}
        <polygon
          points={polyPts([b00, b10, b11, b01])}
          fill="none"
          stroke="#465e30"
          strokeWidth="0.95"
          strokeLinejoin="round"
        />
      </g>

      {/* Plump glossy white chess pawn wearing a colorful propeller beanie */}
      <g
        transform={`translate(${pawnAnchor.x.toFixed(1)}, ${pawnAnchor.y.toFixed(1)})`}
      >
        <ellipse
          cx="0.6"
          cy="2.6"
          rx="8.2"
          ry="4.0"
          fill="rgba(24, 12, 4, 0.34)"
        />
        {/* Pawn base */}
        <ellipse
          cx="0"
          cy="1.8"
          rx="7.6"
          ry="3.7"
          fill="#ccd6e0"
          stroke="#7e8d9c"
          strokeWidth="0.85"
        />
        <ellipse
          cx="0"
          cy="0.4"
          rx="6.8"
          ry="3.1"
          fill="url(#oc-bench-pawn)"
          stroke="#8998a7"
          strokeWidth="0.75"
        />
        {/* Sculpted body */}
        <path
          d="M-5.8,0.1 Q-4.1,-5.5 -2.8,-10.8 L2.8,-10.8 Q4.1,-5.5 5.8,0.1 Q0,2.4 -5.8,0.1 Z"
          fill="url(#oc-bench-pawn)"
          stroke="#8392a2"
          strokeWidth="0.8"
        />
        {/* Collar */}
        <ellipse
          cx="0"
          cy="-11"
          rx="4.8"
          ry="2.0"
          fill="url(#oc-bench-pawn)"
          stroke="#8392a2"
          strokeWidth="0.8"
        />
        {/* Plump spherical head */}
        <circle
          cx="0"
          cy="-16.8"
          r="5.6"
          fill="url(#oc-bench-pawn)"
          stroke="#8392a2"
          strokeWidth="0.85"
        />
        <ellipse
          cx="-2.0"
          cy="-18.3"
          rx="1.7"
          ry="1.1"
          transform="rotate(-25 -2.0 -18.3)"
          fill="#ffffff"
          opacity="0.92"
        />

        {/* Red / Blue / Yellow propeller beanie hat */}
        <g transform="translate(0.2, -21.0) rotate(5)">
          <path
            d="M-5.2,0.8 Q-5.0,-5.4 0,-5.8 Q5.0,-5.4 5.2,0.8 Q0,2.2 -5.2,0.8 Z"
            fill="#f7c427"
            stroke="#5b4310"
            strokeWidth="0.7"
          />
          <path
            d="M-5.2,0.8 Q-5.0,-5.2 0,-5.8 Q-1.8,-2.6 -1.8,1.4 Q-3.8,1.3 -5.2,0.8 Z"
            fill="#e63b35"
          />
          <path
            d="M5.2,0.8 Q5.0,-5.2 0,-5.8 Q1.8,-2.6 1.8,1.4 Q3.8,1.3 5.2,0.8 Z"
            fill="#2779e6"
          />
          <path
            d="M-5.2,0.8 Q-5.0,-5.4 0,-5.8 Q5.0,-5.4 5.2,0.8 Q0,2.2 -5.2,0.8 Z"
            fill="none"
            stroke="#362814"
            strokeWidth="0.65"
          />
          <circle
            cx="0"
            cy="-6.0"
            r="1.15"
            fill="#e63b35"
            stroke="#362814"
            strokeWidth="0.45"
          />
          <line
            x1="0"
            y1="-6.8"
            x2="0"
            y2="-8.3"
            stroke="#c8931a"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
          <ellipse
            cx="-3.2"
            cy="-8.4"
            rx="3.3"
            ry="0.95"
            transform="rotate(-10 -3.2 -8.4)"
            fill="#ffd84d"
            stroke="#a87611"
            strokeWidth="0.45"
          />
          <ellipse
            cx="3.2"
            cy="-8.4"
            rx="3.3"
            ry="0.95"
            transform="rotate(10 3.2 -8.4)"
            fill="#ffe478"
            stroke="#a87611"
            strokeWidth="0.45"
          />
          <circle cx="0" cy="-8.4" r="0.9" fill="#e63b35" />
        </g>
      </g>

      {/* Meadow wildflowers beside the bench */}
      {wildflowers.map((fl, idx) => (
        <g
          key={idx}
          transform={`translate(${fl.p.x.toFixed(1)}, ${fl.p.y.toFixed(1)})`}
        >
          <circle cx="-1.4" cy="0" r={fl.r} fill={fl.petal} />
          <circle cx="1.4" cy="0" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="-1.3" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="1.3" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="0" r={fl.r * 0.65} fill={fl.center} />
        </g>
      ))}
    </g>
  );
}
