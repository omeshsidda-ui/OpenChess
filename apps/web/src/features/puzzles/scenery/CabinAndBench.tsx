/**
 * Handcrafted isometric vector props for the Wood-tier Puzzle Path scenery:
 * - LogCabinProp: Storybook timber-framed cottage measured 1:1 to Chess.com
 *   iOS proportions — steep fairytale gable pitch (44.2° left / 59.9° right),
 *   warm sunlit honey clapboard walls, chunky walnut corner posts & stepped
 *   plinths, 11 staggered rows of scalloped cocoa shingles, stout stone chimney
 *   with animated smoke, tall arched door rising into the gable with bold
 *   cream-trimmed green-pawn stained glass, sleepy ginger tabby cat in the side
 *   window, left-facing white roof bird & lush garden bush.
 * - ParkBenchProp: Ornate scrolled walnut park bench with muted honey-oak slats,
 *   framed 40.24° mini chessboard, plump outline-free 3D white porcelain pawn
 *   with spinning propeller beanie, shady multi-tier oak tree & garden shrub.
 */

interface PropPos {
  x: number;
  y: number;
  reactionTick?: number;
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
// LogCabinProp — 1:1 high-angle fairytale timber cottage (rendered at 1:1 scale
// relative to front-center ground corner C_FC_BOT = (0, 0))
// ============================================================================

const C_FL_BOT: Pt = { x: -57, y: -45 };
const C_FC_BOT: Pt = { x: 0, y: 0 };
const C_FR_BOT: Pt = { x: 67, y: -51 };

const C_FL_TOP: Pt = { x: -57, y: -108 };
const C_FC_TOP: Pt = { x: 0, y: -60 };
const C_FR_TOP: Pt = { x: 67, y: -104 };
const C_GABLE_PEAK: Pt = { x: -38, y: -120 };

const ROOF_RIDGE_START: Pt = { x: -38, y: -129 };
const ROOF_RIDGE_END: Pt = { x: 30, y: -179 };
const ROOF_BACK_EAVE_START: Pt = { x: -74, y: -94 };
const ROOF_BACK_EAVE_END: Pt = { x: -6, y: -144 };
const ROOF_EAVE_START: Pt = { x: 9, y: -48 };
const ROOF_EAVE_END: Pt = { x: 78, y: -103 };

/** Front-left door wall point: t in [0, 1] from left corner to front-center, z = height up. */
function doorWallPt(t: number, z: number): Pt {
  return {
    x: C_FL_BOT.x + (C_FC_BOT.x - C_FL_BOT.x) * t,
    y: C_FL_BOT.y + (C_FC_BOT.y - C_FL_BOT.y) * t - z,
  };
}

/** Front-right cat-window wall point: t in [0, 1] from front-center to far-right, z = height up. */
function sideWallPt(t: number, z: number): Pt {
  return {
    x: C_FC_BOT.x + (C_FR_BOT.x - C_FC_BOT.x) * t,
    y: C_FC_BOT.y + (C_FR_BOT.y - C_FC_BOT.y) * t - z,
  };
}

/** Bilinear roof-plane point: u in [0, 1] front-to-back along ridge, v in [0, 1] ridge-to-eave. */
function roofPt(u: number, v: number): Pt {
  const top = lerpPt(ROOF_RIDGE_START, ROOF_RIDGE_END, u);
  const bot = lerpPt(ROOF_EAVE_START, ROOF_EAVE_END, u);
  return lerpPt(top, bot, v);
}

/** Isometric stone chimney point anchored on upper-right roof slope at (37, -119). */
function chimneyPt(u: number, v: number, z: number): Pt {
  return {
    x: 37 + u - v,
    y: -119 - (u + v) * 0.73 - z,
  };
}

interface ShingleSpec {
  key: string;
  bodyD: string;
  lipD: string;
  fill: string;
  shade: string;
}

const SHINGLE_FILLS = ['#8b5b3c', '#825436', '#916040', '#7c4f32', '#87583a'];

function buildShingles(): ShingleSpec[] {
  const rows = 11;
  const cols = 8;
  const list: ShingleSpec[] = [];

  for (let r = 0; r < rows; r++) {
    const v0 = 0.04 + (r / rows) * 0.91;
    const v1 = 0.04 + ((r + 1.06) / rows) * 0.91;
    const vMid = v0 + (v1 - v0) * 0.56;
    const vCurve = v1 + (v1 - v0) * 0.24;
    const stagger = r % 2 === 1 ? 0.5 : 0;

    for (let c = 0; c < cols; c++) {
      const u0 = Math.max(0.02, (c + stagger - 0.06) / cols);
      const u1 = Math.min(0.985, (c + stagger + 0.96) / cols);
      if (u1 - u0 < 0.05) continue;
      const uMid = (u0 + u1) * 0.5;

      const tl = roofPt(u0, v0);
      const tr = roofPt(u1, v0);
      const ml = roofPt(u0, vMid);
      const mr = roofPt(u1, vMid);
      const tip = roofPt(uMid, vCurve);
      const lipL = roofPt(u0 + (u1 - u0) * 0.08, vMid + (v1 - vMid) * 0.35);
      const lipR = roofPt(u1 - (u1 - u0) * 0.08, vMid + (v1 - vMid) * 0.35);
      const lipTip = roofPt(uMid, vCurve + 0.018);

      const toneIdx = (r * 3 + c * 5) % SHINGLE_FILLS.length;
      list.push({
        key: `${r}-${c}`,
        bodyD: `M ${fmtPt(tl)} L ${fmtPt(tr)} L ${fmtPt(mr)} Q ${fmtPt(tip)} ${fmtPt(ml)} Z`,
        lipD: `M ${fmtPt(lipL)} Q ${fmtPt(lipTip)} ${fmtPt(lipR)}`,
        fill: SHINGLE_FILLS[toneIdx],
        shade: r < 3 ? '#593620' : '#4a2b18',
      });
    }
  }
  return list;
}

const CABIN_SHINGLES = buildShingles();

const CABIN_DOOR_PLANKS = Array.from({ length: 13 }, (_, i) => i);
const CABIN_SIDE_PLANKS = Array.from({ length: 10 }, (_, i) => i);

export function LogCabinProp({ x, y, reactionTick = 0 }: PropPos) {
  // Door outer casing & inner wood panel (spans t in [0.18, 0.72], z in [0, 70])
  const dL0 = doorWallPt(0.18, 0);
  const dR0 = doorWallPt(0.72, 0);
  const dL1 = doorWallPt(0.18, 63);
  const dR1 = doorWallPt(0.72, 63);
  const dTopL = doorWallPt(0.26, 70.5);
  const dTopR = doorWallPt(0.64, 70.5);
  const dArchL = doorWallPt(0.18, 70.5);
  const dArchR = doorWallPt(0.72, 70.5);

  const diL0 = doorWallPt(0.225, 1.5);
  const diR0 = doorWallPt(0.675, 1.5);
  const diL1 = doorWallPt(0.225, 61);
  const diR1 = doorWallPt(0.675, 61);
  const diTopL = doorWallPt(0.295, 67);
  const diTopR = doorWallPt(0.605, 67);
  const diArchL = doorWallPt(0.225, 67);
  const diArchR = doorWallPt(0.675, 67);

  // Cream stained-glass window on upper door (t in [0.27, 0.63], z in [30, 64])
  const gw00 = doorWallPt(0.27, 64);
  const gw10 = doorWallPt(0.63, 64);
  const gw11 = doorWallPt(0.63, 30);
  const gw01 = doorWallPt(0.27, 30);

  const gi00 = doorWallPt(0.325, 58.5);
  const gi10 = doorWallPt(0.575, 58.5);
  const gi11 = doorWallPt(0.575, 35.5);
  const gi01 = doorWallPt(0.325, 35.5);

  const pawnCenter = doorWallPt(0.45, 47);
  const knobPos = doorWallPt(0.615, 22);

  // Recessed cat window on right wall (t in [0.28, 0.72], z in [16, 49])
  const cw00 = sideWallPt(0.28, 49);
  const cw10 = sideWallPt(0.72, 49);
  const cw11 = sideWallPt(0.72, 16);
  const cw01 = sideWallPt(0.28, 16);

  const ci00 = sideWallPt(0.34, 44.5);
  const ci10 = sideWallPt(0.66, 44.5);
  const ci11 = sideWallPt(0.66, 20.5);
  const ci01 = sideWallPt(0.34, 20.5);
  const catCenter = sideWallPt(0.5, 27.5);

  // Snug wooden doorstep tucked neatly between the left and center corner plinths
  const stepA = doorWallPt(0.11, 0);
  const stepB = doorWallPt(0.84, 0);
  const stepTL = { x: stepA.x, y: stepA.y + 0.5 };
  const stepTR = { x: stepB.x, y: stepB.y + 0.5 };
  const stepBL = { x: stepA.x - 6.2, y: stepA.y + 5.2 };
  const stepBR = { x: stepB.x - 6.2, y: stepB.y + 5.2 };

  // Meadow flowers & stepping stone left of the cabin
  const cabinFlowers = [
    { x: -75, y: -81, petal: '#e87898', center: '#f7d164', r: 1.55 },
    { x: -62, y: -83, petal: '#f7f8f4', center: '#e8b63a', r: 1.35 },
    { x: -76, y: -62, petal: '#f5f6f1', center: '#e5b336', r: 1.3 },
  ];

  // Chimney vertices (taller sturdy stone shaft u,v in [0.8, 12.2], z in [0, 14]; crown z in [14, 18.5])
  const chF0 = chimneyPt(0.8, 0.8, 0);
  const chL0 = chimneyPt(0.8, 12.2, 0);
  const chR0 = chimneyPt(12.2, 0.8, 0);
  const chF1 = chimneyPt(0.8, 0.8, 14);
  const chL1 = chimneyPt(0.8, 12.2, 14);
  const chR1 = chimneyPt(12.2, 0.8, 14);

  const crF0 = chimneyPt(-1.4, -1.4, 14);
  const crL0 = chimneyPt(-1.4, 14.4, 14);
  const crR0 = chimneyPt(14.4, -1.4, 14);
  const crF1 = chimneyPt(-1.4, -1.4, 18.5);
  const crL1 = chimneyPt(-1.4, 14.4, 18.5);
  const crR1 = chimneyPt(14.4, -1.4, 18.5);
  const crB1 = chimneyPt(14.4, 14.4, 18.5);

  const flF = chimneyPt(3.0, 3.0, 18.5);
  const flL = chimneyPt(3.0, 10.0, 18.5);
  const flR = chimneyPt(10.0, 3.0, 18.5);
  const flB = chimneyPt(10.0, 10.0, 18.5);

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <clipPath id="oc-cabin-left-wall-clip">
          <polygon
            points={polyPts([
              C_FL_BOT,
              C_FC_BOT,
              C_FC_TOP,
              C_GABLE_PEAK,
              C_FL_TOP,
            ])}
          />
        </clipPath>
        <clipPath id="oc-cabin-right-wall-clip">
          <polygon points={polyPts([C_FC_BOT, C_FR_BOT, C_FR_TOP, C_FC_TOP])} />
        </clipPath>
        <clipPath id="oc-cabin-cat-window-clip">
          <polygon points={polyPts([ci00, ci10, ci11, ci01])} />
        </clipPath>
        <linearGradient
          id="oc-cabin-wall-left"
          x1="0%"
          y1="0%"
          x2="0%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#d5a05a" />
          <stop offset="32%" stopColor="#e2b370" />
          <stop offset="100%" stopColor="#d49e58" />
        </linearGradient>
        <linearGradient
          id="oc-cabin-wall-right"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#ecc07d" />
          <stop offset="55%" stopColor="#e3b26c" />
          <stop offset="100%" stopColor="#d29c55" />
        </linearGradient>
        <linearGradient
          id="oc-cabin-roof-base"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#774b2e" />
          <stop offset="55%" stopColor="#6c4228" />
          <stop offset="100%" stopColor="#5a351f" />
        </linearGradient>
        <linearGradient
          id="oc-cabin-door-wood"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#794c30" />
          <stop offset="52%" stopColor="#694026" />
          <stop offset="100%" stopColor="#55331d" />
        </linearGradient>
        <linearGradient id="oc-cabin-glass" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e6efbc" />
          <stop offset="55%" stopColor="#d3e39b" />
          <stop offset="100%" stopColor="#c0d580" />
        </linearGradient>
        <radialGradient id="oc-cabin-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#091a0a" stopOpacity="0.34" />
          <stop offset="72%" stopColor="#0c220e" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#123015" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft woodland ground contact shadow */}
      <ellipse cx="4" cy="-16" rx="86" ry="42" fill="url(#oc-cabin-shadow)" />

      {/* Tiny white stepping pebble & wildflowers left of cabin */}
      <ellipse cx="-78" cy="-65" rx="5.2" ry="3.1" fill="#d9e0dc" />
      <ellipse cx="-78.5" cy="-66" rx="3.8" ry="2.1" fill="#edf2ef" />
      {cabinFlowers.map((fl, idx) => (
        <g key={idx} transform={`translate(${fl.x}, ${fl.y})`}>
          <circle cx="-1.3" cy="0" r={fl.r} fill={fl.petal} />
          <circle cx="1.3" cy="0" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="-1.2" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="1.2" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="0" r={fl.r * 0.6} fill={fl.center} />
        </g>
      ))}

      {/* Snug wooden doorstep flush against the door base */}
      <polygon
        points={polyPts([stepTL, stepTR, stepBR, stepBL])}
        fill="#d8a763"
      />
      <polygon
        points={polyPts([
          stepBL,
          stepBR,
          { x: stepBR.x, y: stepBR.y + 4.0 },
          { x: stepBL.x, y: stepBL.y + 4.0 },
        ])}
        fill="#9e6d37"
      />
      <polygon
        points={polyPts([
          stepBR,
          stepTR,
          { x: stepTR.x, y: stepTR.y + 4.0 },
          { x: stepBR.x, y: stepBR.y + 4.0 },
        ])}
        fill="#7f5428"
      />

      {/* ================================================================
          1. FRONT-LEFT DOOR & HIGH-GABLE WALL (honey clapboard courses)
         ================================================================ */}
      <polygon
        points={polyPts([C_FL_BOT, C_FC_BOT, C_FC_TOP, C_GABLE_PEAK, C_FL_TOP])}
        fill="url(#oc-cabin-wall-left)"
      />
      <g clipPath="url(#oc-cabin-left-wall-clip)">
        {CABIN_DOOR_PLANKS.map((i) => {
          const z0 = i * 7.2;
          const z1 = z0 + 7.2;
          const p00 = doorWallPt(0, z0);
          const p10 = doorWallPt(1, z0);
          const p01 = doorWallPt(0, z1);
          const p11 = doorWallPt(1, z1);
          return (
            <g key={i}>
              <polygon
                points={polyPts([p00, p10, p11, p01])}
                fill={i % 2 === 0 ? '#e1b16d' : '#d6a35e'}
              />
              <line
                x1={p01.x}
                y1={p01.y + 0.8}
                x2={p11.x}
                y2={p11.y + 0.8}
                stroke="#f2ce90"
                strokeWidth="0.9"
                opacity="0.52"
              />
              <line
                x1={p00.x}
                y1={p00.y}
                x2={p10.x}
                y2={p10.y}
                stroke="#9a6834"
                strokeWidth="1.15"
                opacity="0.72"
              />
            </g>
          );
        })}
        {/* Soft warm overhang shadow cast by the steep gable roof eaves */}
        <polygon
          points={polyPts([
            C_FL_TOP,
            C_GABLE_PEAK,
            C_FC_TOP,
            { x: C_FC_TOP.x, y: C_FC_TOP.y + 10 },
            { x: C_GABLE_PEAK.x, y: C_GABLE_PEAK.y + 10 },
            { x: C_FL_TOP.x, y: C_FL_TOP.y + 11 },
          ])}
          fill="#4a2b14"
          opacity="0.28"
        />
      </g>

      {/* ================================================================
          2. FRONT-RIGHT CAT-WINDOW WALL (sunlit golden clapboard courses)
         ================================================================ */}
      <polygon
        points={polyPts([C_FC_BOT, C_FR_BOT, C_FR_TOP, C_FC_TOP])}
        fill="url(#oc-cabin-wall-right)"
      />
      <g clipPath="url(#oc-cabin-right-wall-clip)">
        {CABIN_SIDE_PLANKS.map((i) => {
          const z0 = i * 6.5;
          const z1 = z0 + 6.5;
          const p00 = sideWallPt(0, z0);
          const p10 = sideWallPt(1, z0);
          const p01 = sideWallPt(0, z1);
          const p11 = sideWallPt(1, z1);
          return (
            <g key={i}>
              <polygon
                points={polyPts([p00, p10, p11, p01])}
                fill={i % 2 === 0 ? '#e9bd7b' : '#dfaf6a'}
              />
              <line
                x1={p01.x}
                y1={p01.y + 0.8}
                x2={p11.x}
                y2={p11.y + 0.8}
                stroke="#f5d59c"
                strokeWidth="0.9"
                opacity="0.58"
              />
              <line
                x1={p00.x}
                y1={p00.y}
                x2={p10.x}
                y2={p10.y}
                stroke="#ab763c"
                strokeWidth="1.1"
                opacity="0.68"
              />
            </g>
          );
        })}
        {/* Deep cozy eave overhang shadow under the right roofline */}
        <polygon
          points={polyPts([
            C_FC_TOP,
            C_FR_TOP,
            { x: C_FR_TOP.x, y: C_FR_TOP.y + 16 },
            { x: C_FC_TOP.x, y: C_FC_TOP.y + 15 },
          ])}
          fill="#462812"
          opacity="0.34"
        />
      </g>

      {/* ================================================================
          3. TALL ARCHED COTTAGE DOOR & GREEN-PAWN STAINED-GLASS PANEL
         ================================================================ */}
      <g>
        {/* Outer dark-walnut arched door casing */}
        <path
          d={`M ${fmtPt(dL0)} L ${fmtPt(dL1)} Q ${fmtPt(dArchL)} ${fmtPt(dTopL)} L ${fmtPt(dTopR)} Q ${fmtPt(dArchR)} ${fmtPt(dR1)} L ${fmtPt(dR0)} Z`}
          fill="#5c3821"
        />
        {/* Sunlit upper rim on the outer door arch */}
        <path
          d={`M ${fmtPt(dL1)} Q ${fmtPt(dArchL)} ${fmtPt(dTopL)} L ${fmtPt(dTopR)} Q ${fmtPt(dArchR)} ${fmtPt(dR1)}`}
          fill="none"
          stroke="#7d5133"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Inner cocoa-plank door leaf */}
        <path
          d={`M ${fmtPt(diL0)} L ${fmtPt(diL1)} Q ${fmtPt(diArchL)} ${fmtPt(diTopL)} L ${fmtPt(diTopR)} Q ${fmtPt(diArchR)} ${fmtPt(diR1)} L ${fmtPt(diR0)} Z`}
          fill="url(#oc-cabin-door-wood)"
        />
        {/* Vertical wooden door plank grooves */}
        {[0.31, 0.4, 0.49, 0.58].map((t) => {
          const b = doorWallPt(t, 2);
          const top = doorWallPt(t, 66);
          return (
            <line
              key={t}
              x1={b.x}
              y1={b.y}
              x2={top.x}
              y2={top.y}
              stroke="#462815"
              strokeWidth="1.15"
              opacity="0.72"
            />
          );
        })}

        {/* Bold cream-framed stained glass panel with stepped corner lattice */}
        <polygon points={polyPts([gw00, gw10, gw11, gw01])} fill="#f5e7b8" />
        {/* Stepped corner dark-walnut inner lattice border matching Chess.com */}
        <polygon
          points={polyPts([
            doorWallPt(0.32, 61.5),
            doorWallPt(0.58, 61.5),
            doorWallPt(0.58, 57.5),
            doorWallPt(0.608, 57.5),
            doorWallPt(0.608, 36.5),
            doorWallPt(0.58, 36.5),
            doorWallPt(0.58, 32.5),
            doorWallPt(0.32, 32.5),
            doorWallPt(0.32, 36.5),
            doorWallPt(0.292, 36.5),
            doorWallPt(0.292, 57.5),
            doorWallPt(0.32, 57.5),
          ])}
          fill="none"
          stroke="#59361f"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <line
          x1={doorWallPt(0.45, 64).x}
          y1={doorWallPt(0.45, 64).y}
          x2={doorWallPt(0.45, 58.2).x}
          y2={doorWallPt(0.45, 58.2).y}
          stroke="#59361f"
          strokeWidth="1.7"
        />
        <line
          x1={doorWallPt(0.45, 35.8).x}
          y1={doorWallPt(0.45, 35.8).y}
          x2={doorWallPt(0.45, 30).x}
          y2={doorWallPt(0.45, 30).y}
          stroke="#59361f"
          strokeWidth="1.7"
        />
        {/* Translucent pale-lime leaded glass pane */}
        <polygon
          points={polyPts([gi00, gi10, gi11, gi01])}
          fill="url(#oc-cabin-glass)"
        />
        {/* Crisp olive-green chess pawn emblem skewed into door plane */}
        <g
          transform={`translate(${pawnCenter.x.toFixed(1)}, ${pawnCenter.y.toFixed(1)}) skewY(38.3) scale(0.84)`}
        >
          <path
            d="M-5.2,9.4 L5.2,9.4 Q5.0,6.6 3.2,5.6 L2.2,-1.2 Q3.6,-2.2 3.2,-3.6 L-3.2,-3.6 Q-3.6,-2.2 -2.2,-1.2 L-3.2,5.6 Q-5.0,6.6 -5.2,9.4 Z"
            fill="#4b8935"
          />
          <circle cx="0" cy="-6.2" r="3.4" fill="#52943b" />
          <path
            d="M0,-9.6 A3.4,3.4 0 0,1 0,-2.8 L2.2,-1.2 L3.2,5.6 Q5.0,6.6 5.2,9.4 L0,9.4 Z"
            fill="#3a6e27"
            opacity="0.55"
          />
          <ellipse cx="-1.1" cy="-7.1" rx="1.0" ry="1.4" fill="#82c45e" />
        </g>

        {/* Chunky brass doorknob */}
        <ellipse
          cx={knobPos.x + 0.6}
          cy={knobPos.y + 1.0}
          rx="3.3"
          ry="3.1"
          fill="#3d2211"
          opacity="0.65"
        />
        <circle cx={knobPos.x} cy={knobPos.y} r="3.1" fill="#d9a544" />
        <circle
          cx={knobPos.x - 0.6}
          cy={knobPos.y - 0.8}
          r="1.4"
          fill="#f6db88"
        />
      </g>

      {/* ================================================================
          4. COZY SIDE WINDOW & SLEEPY GINGER TABBY CAT
         ================================================================ */}
      <g>
        {/* Dark walnut recessed window casing */}
        <polygon points={polyPts([cw00, cw10, cw11, cw01])} fill="#5a371f" />
        {/* Warm sunlit lower window sill */}
        <polygon
          points={polyPts([
            cw01,
            cw11,
            { x: cw11.x, y: cw11.y + 3.2 },
            { x: cw01.x, y: cw01.y + 3.2 },
          ])}
          fill="#805334"
        />
        {/* Deep cozy cottage interior recess */}
        <polygon points={polyPts([ci00, ci10, ci11, ci01])} fill="#392214" />

        {/* Fluffy sandy-ginger tabby cat resting on the windowsill */}
        <g clipPath="url(#oc-cabin-cat-window-clip)">
          <g
            transform={`translate(${catCenter.x.toFixed(1)}, ${catCenter.y.toFixed(1)}) skewY(-37.3) scale(0.8)`}
          >
            {/* Fluffy curled ginger torso */}
            <path
              d="M-10.5,11 C-10.5,1 -5.5,-3 1,-3 C7.5,-3 10.5,1 10.5,11 Z"
              fill="#e4b07c"
            />
            <path
              d="M-6.5,9 C-5.5,3 -1.5,0 3.5,0 C6.5,0 8.5,3 8.5,9 Z"
              fill="#f1cca4"
            />
            {/* Tabby shoulder stripes */}
            <path
              d="M-7.5,3 Q-4.8,1.2 -3,3.8 M-8.5,6.8 Q-5.5,5 -3.8,7.4"
              fill="none"
              stroke="#c6834c"
              strokeWidth="1.35"
              strokeLinecap="round"
            />
            {/* Cute fluffy round ginger head */}
            <ellipse cx="2.0" cy="-3.6" rx="7.2" ry="5.6" fill="#e9b887" />
            {/* Pointed cat ears with soft peach inner triangles */}
            <polygon points="-3.6,-7.2 -1.6,-12.4 1.2,-8.4" fill="#df9f69" />
            <polygon points="-2.4,-7.8 -1.4,-11.0 0.2,-8.5" fill="#f3c4a4" />
            <polygon points="3.6,-8.6 6.8,-12.4 8.2,-6.8" fill="#df9f69" />
            <polygon points="4.6,-8.5 6.6,-11.0 7.4,-7.6" fill="#f3c4a4" />
            {/* Soft cream cheeks & forehead tabby M-stripes */}
            <ellipse cx="2.4" cy="-1.6" rx="4.9" ry="2.9" fill="#f7dec0" />
            <path
              d="M0.2,-8.0 L1.0,-5.8 M2.4,-8.4 L2.4,-5.8 M4.6,-7.8 L3.8,-5.8"
              stroke="#c17d48"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
            {/* Sleepy sage-mint eyes (with periodic gentle blink), pink nose & cozy smile */}
            <g className="puzzle-cat-blink">
              <ellipse cx="-0.2" cy="-3.8" rx="1.6" ry="1.15" fill="#89b59e" />
              <ellipse cx="4.8" cy="-3.8" rx="1.6" ry="1.15" fill="#89b59e" />
              <circle cx="-0.2" cy="-3.8" r="0.65" fill="#2c332e" />
              <circle cx="4.8" cy="-3.8" r="0.65" fill="#2c332e" />
            </g>
            <polygon points="1.6,-2.0 3.2,-2.0 2.4,-1.0" fill="#d98782" />
            <path
              d="M1.0,-0.4 Q2.4,0.4 3.8,-0.4"
              fill="none"
              stroke="#8c5a3c"
              strokeWidth="0.95"
              strokeLinecap="round"
            />
            {/* Two snug cream front paws tucked over the windowsill */}
            <ellipse cx="-3.4" cy="6.6" rx="3.2" ry="2.1" fill="#f7e5cc" />
            <ellipse cx="3.8" cy="6.6" rx="3.0" ry="2.0" fill="#f7e5cc" />
          </g>
        </g>

        {/* Crisp tiny white floating sleep "z"s right outside the window corner */}
        <text
          className="puzzle-cat-zzz-1"
          x={cw10.x + 1.2}
          y={cw10.y + 11.5}
          fill="#ffffff"
          fontSize="6.5"
          fontWeight="800"
          fontFamily="system-ui, sans-serif"
          opacity="0.92"
        >
          z
        </text>
        <text
          className="puzzle-cat-zzz-2"
          x={cw10.x + 4.8}
          y={cw10.y + 6.5}
          fill="#ffffff"
          fontSize="5"
          fontWeight="800"
          fontFamily="system-ui, sans-serif"
          opacity="0.74"
        >
          z
        </text>
      </g>

      {/* ================================================================
          5. CHUNKY WALNUT CORNER POSTS & TWO-PART STEPPED BASE PLINTHS
         ================================================================ */}
      {/* Left corner post & stepped plinth (at x = -57) */}
      <g>
        <polygon
          points={polyPts([
            { x: C_FL_TOP.x - 4.5, y: C_FL_TOP.y + 4 },
            { x: C_FL_TOP.x + 1.5, y: C_FL_TOP.y + 8 },
            { x: C_FL_BOT.x + 1.5, y: C_FL_BOT.y + 1 },
            { x: C_FL_BOT.x - 4.5, y: C_FL_BOT.y - 3 },
          ])}
          fill="#633e25"
        />
        <polygon
          points={polyPts([
            { x: C_FL_TOP.x - 7.5, y: C_FL_TOP.y + 6 },
            { x: C_FL_TOP.x - 4.5, y: C_FL_TOP.y + 4 },
            { x: C_FL_BOT.x - 4.5, y: C_FL_BOT.y - 3 },
            { x: C_FL_BOT.x - 7.5, y: C_FL_BOT.y - 1 },
          ])}
          fill="#4b2d1a"
        />
        {/* Tan wooden pedestal collar */}
        <polygon
          points={polyPts([
            { x: C_FL_BOT.x - 8.5, y: C_FL_BOT.y - 21 },
            { x: C_FL_BOT.x - 3.5, y: C_FL_BOT.y - 24 },
            { x: C_FL_BOT.x + 3.5, y: C_FL_BOT.y - 19 },
            { x: C_FL_BOT.x - 1.5, y: C_FL_BOT.y - 16 },
          ])}
          fill="#e7be7c"
        />
        <polygon
          points={polyPts([
            { x: C_FL_BOT.x - 8.5, y: C_FL_BOT.y - 21 },
            { x: C_FL_BOT.x - 1.5, y: C_FL_BOT.y - 16 },
            { x: C_FL_BOT.x - 1.5, y: C_FL_BOT.y - 6 },
            { x: C_FL_BOT.x - 8.5, y: C_FL_BOT.y - 11 },
          ])}
          fill="#c38e4a"
        />
        <polygon
          points={polyPts([
            { x: C_FL_BOT.x - 1.5, y: C_FL_BOT.y - 16 },
            { x: C_FL_BOT.x + 3.5, y: C_FL_BOT.y - 19 },
            { x: C_FL_BOT.x + 3.5, y: C_FL_BOT.y - 9 },
            { x: C_FL_BOT.x - 1.5, y: C_FL_BOT.y - 6 },
          ])}
          fill="#dfb06a"
        />
        {/* Dark walnut lower plinth */}
        <polygon
          points={polyPts([
            { x: C_FL_BOT.x - 9.5, y: C_FL_BOT.y - 11 },
            { x: C_FL_BOT.x - 1.5, y: C_FL_BOT.y - 5 },
            { x: C_FL_BOT.x - 1.5, y: C_FL_BOT.y + 5 },
            { x: C_FL_BOT.x - 9.5, y: C_FL_BOT.y - 1 },
          ])}
          fill="#4f2f1b"
        />
        <polygon
          points={polyPts([
            { x: C_FL_BOT.x - 1.5, y: C_FL_BOT.y - 5 },
            { x: C_FL_BOT.x + 4.5, y: C_FL_BOT.y - 9 },
            { x: C_FL_BOT.x + 4.5, y: C_FL_BOT.y + 1 },
            { x: C_FL_BOT.x - 1.5, y: C_FL_BOT.y + 5 },
          ])}
          fill="#674128"
        />
      </g>

      {/* Front-center corner post & stepped plinth (at x = 0, y = 0) */}
      <g>
        <polygon
          points={polyPts([
            { x: -5.5, y: C_FC_TOP.y - 2 },
            { x: 0.5, y: C_FC_TOP.y + 2 },
            { x: 0.5, y: -12 },
            { x: -5.5, y: -16 },
          ])}
          fill="#643e25"
        />
        <polygon
          points={polyPts([
            { x: 0.5, y: C_FC_TOP.y + 2 },
            { x: 6.5, y: C_FC_TOP.y - 2 },
            { x: 6.5, y: -16 },
            { x: 0.5, y: -12 },
          ])}
          fill="#7c5033"
        />
        {/* Tan wooden pedestal collar */}
        <polygon
          points={polyPts([
            { x: -7.5, y: -22 },
            { x: 0.5, y: -27 },
            { x: 8.5, y: -22 },
            { x: 0.5, y: -16.5 },
          ])}
          fill="#ecc484"
        />
        <polygon
          points={polyPts([
            { x: -7.5, y: -22 },
            { x: 0.5, y: -16.5 },
            { x: 0.5, y: -6.5 },
            { x: -7.5, y: -12 },
          ])}
          fill="#c99552"
        />
        <polygon
          points={polyPts([
            { x: 0.5, y: -16.5 },
            { x: 8.5, y: -22 },
            { x: 8.5, y: -12 },
            { x: 0.5, y: -6.5 },
          ])}
          fill="#e2b36e"
        />
        {/* Dark walnut lower plinth */}
        <polygon
          points={polyPts([
            { x: -8.5, y: -12 },
            { x: 0.5, y: -5.5 },
            { x: 0.5, y: 4.5 },
            { x: -8.5, y: -2 },
          ])}
          fill="#54331d"
        />
        <polygon
          points={polyPts([
            { x: 0.5, y: -5.5 },
            { x: 9.5, y: -12 },
            { x: 9.5, y: -2 },
            { x: 0.5, y: 4.5 },
          ])}
          fill="#6e462b"
        />
      </g>

      {/* ================================================================
          6. HIGH-ANGLE STORYBOOK ROOF, 11 SCALLOPED SHINGLE ROWS & FASCIA
         ================================================================ */}
      {/* Back-left roof slope peeking past the left gable edge */}
      <polygon
        points={polyPts([
          ROOF_RIDGE_START,
          ROOF_RIDGE_END,
          ROOF_BACK_EAVE_END,
          ROOF_BACK_EAVE_START,
        ])}
        fill="#59351e"
      />

      {/* Main sunlit front-right roof plane */}
      <polygon
        points={polyPts([
          ROOF_RIDGE_START,
          ROOF_RIDGE_END,
          ROOF_EAVE_END,
          ROOF_EAVE_START,
        ])}
        fill="url(#oc-cabin-roof-base)"
      />

      {/* 11 staggered rows of warm handcrafted scalloped cocoa shingles */}
      <g>
        {CABIN_SHINGLES.map((s) => (
          <g key={s.key}>
            <path d={s.bodyD} fill={s.fill} />
            <path
              d={s.lipD}
              fill="none"
              stroke={s.shade}
              strokeWidth="1.45"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>

      {/* Bold wooden roof trim & steep fairytale gable fascia boards */}
      {/* Left-slope fascia (44.2° steep storybook pitch) */}
      <polygon
        points={polyPts([
          ROOF_RIDGE_START,
          { x: ROOF_RIDGE_START.x, y: ROOF_RIDGE_START.y + 6.8 },
          { x: ROOF_BACK_EAVE_START.x, y: ROOF_BACK_EAVE_START.y + 6.8 },
          ROOF_BACK_EAVE_START,
        ])}
        fill="#693f25"
      />
      <polygon
        points={polyPts([
          ROOF_BACK_EAVE_START,
          { x: ROOF_BACK_EAVE_START.x, y: ROOF_BACK_EAVE_START.y + 6.8 },
          { x: ROOF_BACK_EAVE_START.x - 3.6, y: ROOF_BACK_EAVE_START.y + 4.4 },
          { x: ROOF_BACK_EAVE_START.x - 3.6, y: ROOF_BACK_EAVE_START.y - 2.2 },
        ])}
        fill="#4d2d19"
      />
      <line
        x1={ROOF_RIDGE_START.x}
        y1={ROOF_RIDGE_START.y}
        x2={ROOF_BACK_EAVE_START.x}
        y2={ROOF_BACK_EAVE_START.y}
        stroke="#8d5c3a"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Front-right gable fascia (59.9° crisp steep drop from peak to eave) */}
      <polygon
        points={polyPts([
          ROOF_RIDGE_START,
          ROOF_EAVE_START,
          { x: ROOF_EAVE_START.x, y: ROOF_EAVE_START.y + 6.6 },
          { x: ROOF_RIDGE_START.x, y: ROOF_RIDGE_START.y + 6.8 },
        ])}
        fill="#7f5031"
      />
      <line
        x1={ROOF_RIDGE_START.x}
        y1={ROOF_RIDGE_START.y + 0.6}
        x2={ROOF_EAVE_START.x}
        y2={ROOF_EAVE_START.y + 0.6}
        stroke="#a06d46"
        strokeWidth="1.9"
        strokeLinecap="round"
      />

      {/* Right-side lower eave fascia board overhanging above the cat wall */}
      <polygon
        points={polyPts([
          ROOF_EAVE_START,
          ROOF_EAVE_END,
          { x: ROOF_EAVE_END.x, y: ROOF_EAVE_END.y + 6.6 },
          { x: ROOF_EAVE_START.x, y: ROOF_EAVE_START.y + 6.6 },
        ])}
        fill="#6b4126"
      />
      <line
        x1={ROOF_EAVE_START.x}
        y1={ROOF_EAVE_START.y + 6.6}
        x2={ROOF_EAVE_END.x}
        y2={ROOF_EAVE_END.y + 6.6}
        stroke="#462815"
        strokeWidth="1.2"
      />

      {/* Top roof ridge cap beam */}
      <polygon
        points={polyPts([
          { x: ROOF_RIDGE_START.x - 2.2, y: ROOF_RIDGE_START.y - 2.4 },
          { x: ROOF_RIDGE_END.x - 2.2, y: ROOF_RIDGE_END.y - 2.4 },
          { x: ROOF_RIDGE_END.x + 2.4, y: ROOF_RIDGE_END.y + 1.0 },
          { x: ROOF_RIDGE_START.x + 2.4, y: ROOF_RIDGE_START.y + 1.0 },
        ])}
        fill="#8c5c39"
      />
      <line
        x1={ROOF_RIDGE_START.x - 1.5}
        y1={ROOF_RIDGE_START.y - 2.0}
        x2={ROOF_RIDGE_END.x - 1.5}
        y2={ROOF_RIDGE_END.y - 2.0}
        stroke="#ad7a52"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* ================================================================
          7. STOUT STONE CHIMNEY & ANIMATED CURLING SMOKE
         ================================================================ */}
      <g>
        {/* Subtle shadow cast by chimney onto roof shingles */}
        <polygon
          points={polyPts([
            { x: chL0.x - 2, y: chL0.y + 2 },
            { x: chF0.x, y: chF0.y + 3.5 },
            { x: chR0.x + 2, y: chR0.y + 2 },
            { x: chR0.x - 4, y: chR0.y - 4 },
          ])}
          fill="#2d190c"
          opacity="0.34"
        />

        {/* Animated gentle chimney smoke puffs */}
        <g>
          <circle
            className="puzzle-smoke-puff"
            cx="37"
            cy="-155"
            r="5.0"
            fill="#dce6de"
            opacity="0.54"
          />
          <circle
            className="puzzle-smoke-puff puff-2"
            cx="40"
            cy="-165"
            r="6.4"
            fill="#e4ece5"
            opacity="0.42"
          />
          <circle
            className="puzzle-smoke-puff puff-3"
            cx="37"
            cy="-177"
            r="7.6"
            fill="#edf2ee"
            opacity="0.3"
          />
        </g>

        {/* Interactive tap reaction: hearty chimney smoke burst */}
        {reactionTick > 0 && (
          <g key={`cabin-puff-${reactionTick}`} aria-hidden="true">
            <circle
              className="puzzle-scenery-cabin-puff"
              cx="37"
              cy="-147"
              r="6.2"
              fill="#f3f8f4"
            />
            <circle
              className="puzzle-scenery-cabin-puff puff-b"
              cx="42"
              cy="-151"
              r="7.6"
              fill="#ffffff"
            />
            <circle
              className="puzzle-scenery-cabin-puff puff-c"
              cx="33"
              cy="-153"
              r="5.4"
              fill="#e4efe7"
            />
          </g>
        )}

        {/* Left shaded stone shaft face */}
        <polygon points={polyPts([chL0, chF0, chF1, chL1])} fill="#7a8086" />
        {/* Right sunlit stone shaft face */}
        <polygon points={polyPts([chF0, chR0, chR1, chF1])} fill="#8e949a" />
        {/* Ashlar masonry joints */}
        {[4.5, 9.2].map((z) => (
          <g key={z} stroke="#5d6368" strokeWidth="0.9" opacity="0.65">
            <line
              x1={chimneyPt(0.8, 12.2, z).x}
              y1={chimneyPt(0.8, 12.2, z).y}
              x2={chimneyPt(0.8, 0.8, z).x}
              y2={chimneyPt(0.8, 0.8, z).y}
            />
            <line
              x1={chimneyPt(0.8, 0.8, z).x}
              y1={chimneyPt(0.8, 0.8, z).y}
              x2={chimneyPt(12.2, 0.8, z).x}
              y2={chimneyPt(12.2, 0.8, z).y}
            />
          </g>
        ))}
        <line
          x1={chimneyPt(0.8, 6.5, 0).x}
          y1={chimneyPt(0.8, 6.5, 0).y}
          x2={chimneyPt(0.8, 6.5, 4.5).x}
          y2={chimneyPt(0.8, 6.5, 4.5).y}
          stroke="#5d6368"
          strokeWidth="0.9"
          opacity="0.6"
        />
        <line
          x1={chimneyPt(6.5, 0.8, 4.5).x}
          y1={chimneyPt(6.5, 0.8, 4.5).y}
          x2={chimneyPt(6.5, 0.8, 9.2).x}
          y2={chimneyPt(6.5, 0.8, 9.2).y}
          stroke="#5d6368"
          strokeWidth="0.9"
          opacity="0.6"
        />

        {/* Chunky overhanging light-limestone crown */}
        <polygon points={polyPts([crL0, crF0, crF1, crL1])} fill="#b6bcc2" />
        <polygon points={polyPts([crF0, crR0, crR1, crF1])} fill="#c9cfd5" />
        <polygon points={polyPts([crL1, crF1, crR1, crB1])} fill="#dfe4e8" />
        {/* Deep charcoal flue opening */}
        <polygon points={polyPts([flL, flF, flR, flB])} fill="#353a3f" />
        <polyline
          points={polyPts([flL, flB, flR])}
          fill="none"
          stroke="#9aa1a8"
          strokeWidth="1.0"
        />
      </g>

      {/* ================================================================
          8. PLUMP LEFT-FACING WHITE ROOF BIRD PERCHED ON THE RIDGE PEAK
         ================================================================ */}
      <g transform="translate(-35, -135) scale(1.12)">
        <ellipse
          cx="0.5"
          cy="4.2"
          rx="4.4"
          ry="1.7"
          fill="rgba(40, 20, 8, 0.3)"
        />
        {/* Perched little feet */}
        <path
          d="M-1.0,2.7 L-1.8,4.3 M1.3,2.7 L0.8,4.3"
          stroke="#d98c32"
          strokeWidth="0.95"
          strokeLinecap="round"
        />
        <g
          key={reactionTick > 0 ? `cabin-bird-${reactionTick}` : 'cabin-bird'}
          className={
            reactionTick > 0
              ? 'puzzle-bird-bob puzzle-scenery-bird-hop'
              : 'puzzle-bird-bob'
          }
        >
          {/* Chubby rounded snowy body & cute upturned tail */}
          <path
            d="M-5.0,-0.4 C-5.2,-4.2 -2.2,-6.0 0.8,-4.2 C3.4,-2.8 5.2,-3.4 6.6,-5.0 C7.0,-1.8 5.6,2.2 1.2,3.4 C-2.8,4.0 -5.2,2.4 -5.0,-0.4 Z"
            fill="#ffffff"
          />
          {/* Soft cool-pearl belly shading */}
          <path
            d="M-4.2,1.4 C-2.0,3.6 2.2,3.6 4.8,0.8 C2.8,1.8 -1.4,2.2 -4.2,1.4 Z"
            fill="#d2dae0"
          />
          {/* Delicate folded wing crescent */}
          <path
            d="M-0.4,-0.8 C1.6,-1.4 3.4,-0.4 4.2,1.0 C2.2,1.6 0.4,1.2 -0.4,-0.8 Z"
            fill="#e2e8ec"
          />
          {/* Little head tuft, dark bead eye & neat orange beak facing LEFT */}
          <path d="M-2.2,-4.9 L-2.8,-6.5 L-1.0,-5.3 Z" fill="#ffffff" />
          <polygon points="-4.6,-2.1 -6.6,-1.4 -4.5,-0.5" fill="#ea9a38" />
          <circle cx="-2.8" cy="-2.4" r="0.82" fill="#282d32" />
        </g>
      </g>

      {/* ================================================================
          9. LUSH SCALLOPED GARDEN BUSH AT FRONT-RIGHT CORNER
         ================================================================ */}
      <g transform="translate(31, 4)">
        <ellipse
          cx="1"
          cy="10"
          rx="23"
          ry="9.5"
          fill="rgba(10, 24, 10, 0.24)"
        />
        <path
          d="M-21,5 C-26,-1 -24,-10 -16,-13 C-16,-21 -6,-26 3,-23 C12,-26 21,-19 20,-10 C27,-6 27,4 20,9 C15,15 5,15 -2,12 C-10,15 -18,12 -21,5 Z"
          fill="#5c8c3e"
        />
        <path
          d="M-18,2 C-22,-3 -19,-11 -12,-13 C-11,-20 -2,-24 6,-20 C14,-21 19,-14 17,-7 C23,-4 23,5 16,8 C10,13 1,12 -5,9 C-11,11 -16,8 -18,2 Z"
          fill="#71a34e"
        />
        <path
          d="M-12,-5 C-14,-11 -7,-18 2,-17 C9,-18 15,-12 13,-5 C15,0 9,5 2,3 C-4,5 -11,1 -12,-5 Z"
          fill="#82b45a"
        />
      </g>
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

export function ParkBenchProp({ x, y, reactionTick = 0 }: PropPos) {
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

      <g
        key={reactionTick > 0 ? `bench-bounce-${reactionTick}` : 'bench-idle'}
        className={reactionTick > 0 ? 'puzzle-scenery-bench-bounce' : undefined}
      >
        {/* Far carved walnut side frame */}
        {renderWoodEndFrame(BENCH_U1, true)}

        {/* 3 refined honey-oak backrest slats */}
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

          {/* Cheerful sky-blue / coral-red / butter-yellow propeller beanie with spinning blades */}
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
            <g className="puzzle-propeller-blades">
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
            </g>
            <circle cx="0" cy="-8.4" r="1.0" fill="#ffffff" />
          </g>
        </g>
      </g>

      {/* Interactive tap reaction: fluttering oak leaves drifting past the bench */}
      {reactionTick > 0 && (
        <g key={`bench-leaves-${reactionTick}`} aria-hidden="true">
          <path
            className="puzzle-scenery-leaf"
            d="M -22,-32 C -17,-36 -11,-34 -13,-28 C -17,-26 -21,-28 -22,-32 Z"
            fill="#a4d95c"
          />
          <path
            className="puzzle-scenery-leaf leaf-b"
            d="M 8,-38 C 13,-42 19,-39 16,-33 C 12,-32 9,-34 8,-38 Z"
            fill="#f2d062"
          />
        </g>
      )}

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
