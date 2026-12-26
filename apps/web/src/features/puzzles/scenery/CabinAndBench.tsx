/**
 * Isometric vector props for the Wood-tier Puzzle Path scenery:
 * - LogCabinProp: Cozy log cabin with scalloped cedar shingles, chimney smoke,
 *   stained-glass pawn door, sleeping window cat, and roof-peak bird.
 * - ParkBenchProp: Shady tree, wrought-iron & cedar park bench, mini isometric
 *   chessboard, and a propeller-beanie chess pawn spectator.
 */

interface PropPos {
  x: number;
  y: number;
}

interface Pt {
  x: number;
  y: number;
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

// ============================================================================
// LogCabinProp
// ============================================================================

const CABIN_LOG_LEVELS = [0, 1, 2, 3, 4] as const;

// Front-left wall corners: (-46,6)-(0,32) bottom, (-46,-34)-(0,-8) top (height 40, 5 logs of 8px)
// Front-right wall corners: (0,32)-(46,6) bottom, (0,-8)-(46,-34) top
const GABLE_LOG_COURSES = [
  { t: 0.24, yBot: -8, yTop: -15.5 },
  { t: 0.48, yBot: -15.5, yTop: -23 },
  { t: 0.72, yBot: -23, yTop: -30.5 },
] as const;

// Roof slope corners:
// Ridge: (-23, -60) -> (27, -88), Eaves: (4, -5) -> (54, -33)
const ROOF_RIDGE_START: Pt = { x: -23, y: -60 };
const ROOF_RIDGE_END: Pt = { x: 27, y: -88 };
const ROOF_EAVE_START: Pt = { x: 4, y: -5 };
const ROOF_EAVE_END: Pt = { x: 54, y: -33 };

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
    rowIdx: 4,
    sTop: 0.77,
    sBot: 0.99,
    count: 7,
    stagger: 0.0,
    fill: '#6c4024',
    highlight: '#8e5734',
  },
  {
    rowIdx: 3,
    sTop: 0.58,
    sBot: 0.8,
    count: 7,
    stagger: 0.5,
    fill: '#754627',
    highlight: '#99603a',
  },
  {
    rowIdx: 2,
    sTop: 0.39,
    sBot: 0.61,
    count: 7,
    stagger: 0.0,
    fill: '#7f4c2b',
    highlight: '#a36841',
  },
  {
    rowIdx: 1,
    sTop: 0.2,
    sBot: 0.42,
    count: 7,
    stagger: 0.5,
    fill: '#885330',
    highlight: '#ad7047',
  },
  {
    rowIdx: 0,
    sTop: 0.02,
    sBot: 0.23,
    count: 7,
    stagger: 0.0,
    fill: '#915a35',
    highlight: '#b87a50',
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
  const scallopDrop = { x: 1.4, y: 2.8 };

  const spans: Array<{ u0: number; u1: number }> = [];
  if (offset > 0.001) {
    spans.push({ u0: 0, u1: Math.min(1, offset) });
  }
  for (let i = 0; i < spec.count; i++) {
    const u0 = offset + i * step;
    if (u0 >= 1) break;
    const u1 = Math.min(1, u0 + step);
    spans.push({ u0, u1 });
  }

  let bodyD = `M ${fmtPt(topL)} L ${fmtPt(topR)} L ${fmtPt(botR)}`;
  let shadowD = `M ${botR.x.toFixed(1)},${(botR.y + 1.5).toFixed(1)}`;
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
    shadowD += ` Q ${ctrlX.toFixed(1)},${(ctrlY + 1.7).toFixed(1)} ${pStart.x.toFixed(1)},${(pStart.y + 1.5).toFixed(1)}`;

    if (i > 0) {
      const tDiv = lerpPt(topL, topR, u0);
      dividers.push(`M ${fmtPt(tDiv)} L ${fmtPt(pStart)}`);
    }
  }

  bodyD += ' Z';
  return { shadowD, bodyD, dividers };
}

interface ChimneyStoneSpec {
  face: 'left' | 'right';
  row: number;
  u0: number;
  u1: number;
  fill: string;
}

const CHIMNEY_STONES: ChimneyStoneSpec[] = [
  // Left shaded face (4 courses)
  { face: 'left', row: 0, u0: 0.04, u1: 0.54, fill: '#747e88' },
  { face: 'left', row: 0, u0: 0.58, u1: 0.96, fill: '#86919b' },
  { face: 'left', row: 1, u0: 0.04, u1: 0.36, fill: '#828d97' },
  { face: 'left', row: 1, u0: 0.4, u1: 0.96, fill: '#6d7781' },
  { face: 'left', row: 2, u0: 0.04, u1: 0.6, fill: '#7d8892' },
  { face: 'left', row: 2, u0: 0.64, u1: 0.96, fill: '#8c96a0' },
  { face: 'left', row: 3, u0: 0.04, u1: 0.44, fill: '#707a84' },
  { face: 'left', row: 3, u0: 0.48, u1: 0.96, fill: '#838e98' },
  // Right lit face (4 courses)
  { face: 'right', row: 0, u0: 0.04, u1: 0.46, fill: '#9ca7b1' },
  { face: 'right', row: 0, u0: 0.5, u1: 0.96, fill: '#adb7c1' },
  { face: 'right', row: 1, u0: 0.04, u1: 0.62, fill: '#a8b2bc' },
  { face: 'right', row: 1, u0: 0.66, u1: 0.96, fill: '#949fa9' },
  { face: 'right', row: 2, u0: 0.04, u1: 0.38, fill: '#9aa5af' },
  { face: 'right', row: 2, u0: 0.42, u1: 0.96, fill: '#b1bbc5' },
  { face: 'right', row: 3, u0: 0.04, u1: 0.56, fill: '#a2acb6' },
  { face: 'right', row: 3, u0: 0.6, u1: 0.96, fill: '#929da7' },
];

function chimneyStonePolygon(s: ChimneyStoneSpec): string {
  const rowH = 5.2;
  const yBase = -14.2 + s.row * rowH;
  const yTop = yBase + 0.5;
  const yBot = yBase + rowH - 0.8;

  if (s.face === 'left') {
    const x0 = -8.2 + s.u0 * 8.2;
    const x1 = -8.2 + s.u1 * 8.2;
    const dy0 = s.u0 * 4.7;
    const dy1 = s.u1 * 4.7;
    return `${x0.toFixed(1)},${(yTop + dy0).toFixed(1)} ${x1.toFixed(1)},${(yTop + dy1).toFixed(1)} ${x1.toFixed(1)},${(yBot + dy1).toFixed(1)} ${x0.toFixed(1)},${(yBot + dy0).toFixed(1)}`;
  }

  const x0 = s.u0 * 8.4;
  const x1 = s.u1 * 8.4;
  const dy0 = 4.7 - s.u0 * 4.7;
  const dy1 = 4.7 - s.u1 * 4.7;
  return `${x0.toFixed(1)},${(yTop + dy0).toFixed(1)} ${x1.toFixed(1)},${(yTop + dy1).toFixed(1)} ${x1.toFixed(1)},${(yBot + dy1).toFixed(1)} ${x0.toFixed(1)},${(yBot + dy0).toFixed(1)}`;
}

const CABIN_WILDFLOWERS = [
  { x: -39, y: 18, petal: '#fff7ba', center: '#f2a922', r: 1.4 },
  { x: -46, y: 13.5, petal: '#ff9ab5', center: '#fff08a', r: 1.25 },
  { x: -33.5, y: 23, petal: '#ffffff', center: '#f5be35', r: 1.2 },
  { x: 31, y: 27, petal: '#ffe46b', center: '#e58e1a', r: 1.3 },
  { x: 50, y: 15, petal: '#ffffff', center: '#f5be35', r: 1.25 },
] as const;

export function LogCabinProp({ x, y }: PropPos) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <radialGradient id="oc-cabin-ground-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0a1c0b" stopOpacity="0.44" />
          <stop offset="65%" stopColor="#0e2610" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#123015" stopOpacity="0" />
        </radialGradient>

        <linearGradient
          id="oc-cabin-wall-left"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#ad7342" />
          <stop offset="55%" stopColor="#945e32" />
          <stop offset="100%" stopColor="#7b4a24" />
        </linearGradient>

        <linearGradient
          id="oc-cabin-wall-right"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#cb9561" />
          <stop offset="55%" stopColor="#b57d4b" />
          <stop offset="100%" stopColor="#966135" />
        </linearGradient>

        <linearGradient id="oc-cabin-gable" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#bc8451" />
          <stop offset="100%" stopColor="#8c572d" />
        </linearGradient>

        <radialGradient id="oc-cabin-log-end" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#f0ca96" />
          <stop offset="65%" stopColor="#d7a76f" />
          <stop offset="100%" stopColor="#a77543" />
        </radialGradient>

        <linearGradient
          id="oc-cabin-door-wood"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#6c4121" />
          <stop offset="55%" stopColor="#563218" />
          <stop offset="100%" stopColor="#422410" />
        </linearGradient>

        <linearGradient
          id="oc-cabin-pawn-glass"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#f4fce9" />
          <stop offset="60%" stopColor="#def0cb" />
          <stop offset="100%" stopColor="#c5dfa9" />
        </linearGradient>

        <radialGradient id="oc-cabin-brass" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fff0a8" />
          <stop offset="60%" stopColor="#e5b84b" />
          <stop offset="100%" stopColor="#9d731f" />
        </radialGradient>

        <linearGradient
          id="oc-cabin-stone-top"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#cdd6dd" />
          <stop offset="100%" stopColor="#a9b4bd" />
        </linearGradient>

        <linearGradient
          id="oc-cabin-window-glow"
          x1="10%"
          y1="0%"
          x2="90%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#fff7c8" />
          <stop offset="48%" stopColor="#ffd470" />
          <stop offset="100%" stopColor="#eb9528" />
        </linearGradient>

        <linearGradient
          id="oc-cabin-roof-back"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#6b4428" />
          <stop offset="100%" stopColor="#462a16" />
        </linearGradient>

        <linearGradient
          id="oc-cabin-roof-front"
          x1="0%"
          y1="0%"
          x2="80%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#945d37" />
          <stop offset="60%" stopColor="#774727" />
          <stop offset="100%" stopColor="#5b341b" />
        </linearGradient>

        <linearGradient id="oc-cabin-ridge" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#b57d4e" />
          <stop offset="100%" stopColor="#8d5a33" />
        </linearGradient>

        <radialGradient id="oc-cabin-smoke" cx="45%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="65%" stopColor="#eef4f7" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="oc-cabin-bush" cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#74bf52" />
          <stop offset="60%" stopColor="#4e9135" />
          <stop offset="100%" stopColor="#356b23" />
        </radialGradient>
      </defs>

      {/* Soft ambient isometric ground shadow */}
      <ellipse
        cx="2"
        cy="22"
        rx="64"
        ry="30"
        fill="url(#oc-cabin-ground-shadow)"
      />
      <polygon points="-49,8 0,35 49,8 0,-18" fill="rgba(8,20,10,0.22)" />

      {/* Front-left shaded timber wall */}
      <polygon
        points="-46,6 0,32 0,-8 -46,-34"
        fill="url(#oc-cabin-wall-left)"
      />
      {/* Front-right sunlit timber wall */}
      <polygon
        points="0,32 46,6 46,-34 0,-8"
        fill="url(#oc-cabin-wall-right)"
      />

      {/* Horizontal rounded log shading on both walls */}
      {CABIN_LOG_LEVELS.map((idx) => {
        const yTopL = -34 + idx * 8;
        const yTopC = -8 + idx * 8;
        const yTopR = -34 + idx * 8;
        return (
          <g key={idx}>
            {/* Left wall log cylindrical highlight + underside shadow + seam */}
            <polygon
              points={`-46,${yTopL + 1.2} 0,${yTopC + 1.2} 0,${yTopC + 3.4} -46,${yTopL + 3.4}`}
              fill="#c88d57"
              opacity="0.34"
            />
            <polygon
              points={`-46,${yTopL + 5.5} 0,${yTopC + 5.5} 0,${yTopC + 7.8} -46,${yTopL + 7.8}`}
              fill="#492810"
              opacity="0.28"
            />
            {idx > 0 && (
              <line
                x1="-46"
                y1={yTopL}
                x2="0"
                y2={yTopC}
                stroke="#4a2a12"
                strokeWidth="1.2"
                opacity="0.82"
              />
            )}

            {/* Right wall log cylindrical highlight + underside shadow + seam */}
            <polygon
              points={`0,${yTopC + 1.2} 46,${yTopR + 1.2} 46,${yTopR + 3.4} 0,${yTopC + 3.4}`}
              fill="#e4b37e"
              opacity="0.36"
            />
            <polygon
              points={`0,${yTopC + 5.5} 46,${yTopR + 5.5} 46,${yTopR + 7.8} 0,${yTopC + 7.8}`}
              fill="#5d3618"
              opacity="0.25"
            />
            {idx > 0 && (
              <line
                x1="0"
                y1={yTopC}
                x2="46"
                y2={yTopR}
                stroke="#6b3f1e"
                strokeWidth="1.2"
                opacity="0.82"
              />
            )}
          </g>
        );
      })}

      {/* Subtle wood grain lines on select logs */}
      <g stroke="#5a3418" strokeWidth="0.7" fill="none" opacity="0.45">
        <path d="M-40,-15 Q-35,-13 -31,-10" />
        <path d="M-10,16 Q-6,19 -2,20" />
        <path d="M5,11 Q10,9 14,6" />
        <path d="M35,-16 Q40,-18 43,-21" />
      </g>

      {/* Front gable triangle with tapering horizontal log courses */}
      <polygon points="-46,-34 0,-8 -23,-58" fill="url(#oc-cabin-gable)" />
      {GABLE_LOG_COURSES.map((g) => {
        const xL = -46 + g.t * 23;
        const xR = 0 - g.t * 23;
        const yL = -34 - g.t * 24;
        const yR = -8 - g.t * 50;
        return (
          <g key={g.t}>
            <line
              x1={xL}
              y1={yL}
              x2={xR}
              y2={yR}
              stroke="#5c361a"
              strokeWidth="1.15"
              opacity="0.8"
            />
            <line
              x1={xL + 2}
              y1={yL + 1.5}
              x2={xR - 2}
              y2={yR + 1.5}
              stroke="#d6a06b"
              strokeWidth="1"
              opacity="0.32"
            />
          </g>
        );
      })}

      {/* Notched protruding corner log ends with end-grain growth rings & pith dots */}
      {CABIN_LOG_LEVELS.map((idx) => {
        const ly = -30 + idx * 8;
        const cy = -4 + idx * 8;
        const ry = -30 + idx * 8;
        return (
          <g key={idx}>
            {/* Left protruding log end */}
            <g transform={`translate(-47.4, ${ly})`}>
              <ellipse cx="0" cy="0" rx="3.3" ry="3.8" fill="#5e381c" />
              <ellipse
                cx="-0.4"
                cy="0"
                rx="2.7"
                ry="3.2"
                fill="url(#oc-cabin-log-end)"
                stroke="#4c2b13"
                strokeWidth="0.8"
              />
              <circle
                cx="-0.5"
                cy="0"
                r="1.4"
                fill="none"
                stroke="#9e6d3d"
                strokeWidth="0.55"
                opacity="0.7"
              />
              <circle cx="-0.5" cy="-0.2" r="0.55" fill="#704622" />
              <circle cx="0.6" cy="1.1" r="0.35" fill="#7d5029" opacity="0.8" />
            </g>

            {/* Front-center protruding corner log end */}
            <g transform={`translate(0, ${cy})`}>
              <ellipse cx="0" cy="0" rx="3.4" ry="3.9" fill="#5e381c" />
              <ellipse
                cx="0"
                cy="0"
                rx="2.8"
                ry="3.3"
                fill="url(#oc-cabin-log-end)"
                stroke="#4c2b13"
                strokeWidth="0.85"
              />
              <circle
                cx="0"
                cy="0"
                r="1.5"
                fill="none"
                stroke="#9e6d3d"
                strokeWidth="0.55"
                opacity="0.75"
              />
              <circle cx="0" cy="-0.2" r="0.6" fill="#6b411e" />
              <circle cx="-0.9" cy="1" r="0.35" fill="#7d5029" opacity="0.8" />
            </g>

            {/* Right protruding log end */}
            <g transform={`translate(47.4, ${ry})`}>
              <ellipse cx="0" cy="0" rx="3.2" ry="3.7" fill="#6a4021" />
              <ellipse
                cx="0.4"
                cy="0"
                rx="2.6"
                ry="3.1"
                fill="url(#oc-cabin-log-end)"
                stroke="#5c361a"
                strokeWidth="0.8"
              />
              <circle
                cx="0.5"
                cy="0"
                r="1.35"
                fill="none"
                stroke="#9e6d3d"
                strokeWidth="0.55"
                opacity="0.7"
              />
              <circle cx="0.5" cy="-0.2" r="0.55" fill="#704622" />
              <circle cx="-0.4" cy="1" r="0.35" fill="#7d5029" opacity="0.8" />
            </g>
          </g>
        );
      })}

      {/* Small bevelled stone doorstep */}
      <g>
        <polygon
          points="-37.5,19.5 -20,29.5 -10.5,24 -28,14"
          fill="rgba(12,24,12,0.28)"
        />
        <polygon
          points="-36.5,17 -20.5,26.2 -12.8,21.8 -28.8,12.6"
          fill="url(#oc-cabin-stone-top)"
          stroke="#6a747d"
          strokeWidth="0.85"
        />
        <polygon
          points="-36.5,17 -20.5,26.2 -20.5,29.2 -36.5,20"
          fill="#7f8992"
          stroke="#5a636b"
          strokeWidth="0.7"
        />
        <polygon
          points="-20.5,26.2 -12.8,21.8 -12.8,24.8 -20.5,29.2"
          fill="#9aa4ad"
          stroke="#5a636b"
          strokeWidth="0.7"
        />
        <line
          x1="-29"
          y1="17.5"
          x2="-23.5"
          y2="20.7"
          stroke="#eef3f7"
          strokeWidth="0.7"
          opacity="0.65"
        />
      </g>

      {/* Front wooden door with brass knob & stained-glass green pawn plaque */}
      <g>
        {/* Outer timber door frame */}
        <polygon
          points="-31.8,14.2 -12.2,25.3 -12.2,-4.6 -31.8,-15.7"
          fill="#41220e"
        />
        {/* Planked door leaf */}
        <polygon
          points="-30.2,13.6 -13.8,23 -13.8,-3.3 -30.2,-12.7"
          fill="url(#oc-cabin-door-wood)"
          stroke="#2f1708"
          strokeWidth="0.9"
        />
        {/* Vertical plank seams */}
        <line
          x1="-24.8"
          y1="-9.6"
          x2="-24.8"
          y2="16.7"
          stroke="#361c0b"
          strokeWidth="0.8"
        />
        <line
          x1="-19.3"
          y1="-6.4"
          x2="-19.3"
          y2="19.8"
          stroke="#361c0b"
          strokeWidth="0.8"
        />

        {/* Crisp stained-glass green pawn plaque */}
        <polygon
          points="-27.2,-0.6 -16.8,5.4 -16.8,-6.2 -27.2,-12.2"
          fill="#351c0b"
          stroke="#754a29"
          strokeWidth="0.75"
        />
        <polygon
          points="-26.3,-1.2 -17.7,3.8 -17.7,-5.6 -26.3,-10.6"
          fill="url(#oc-cabin-pawn-glass)"
        />
        {/* Lead glass corner accent lines */}
        <path
          d="M-26.3,-1.2 L-17.7,3.8 M-26.3,-10.6 L-17.7,-5.6"
          stroke="#9cb984"
          strokeWidth="0.45"
          opacity="0.7"
        />
        {/* Green chess pawn emblem inside stained glass */}
        <g transform="translate(-22, -3.5) skewY(29.5)">
          <ellipse cx="0" cy="4.1" rx="2.7" ry="0.9" fill="#3a7229" />
          <path d="M-2.2,3.8 L2.2,3.8 L1.1,-0.2 L-1.1,-0.2 Z" fill="#478933" />
          <ellipse cx="0" cy="-0.4" rx="1.6" ry="0.65" fill="#5aa243" />
          <circle
            cx="0"
            cy="-2.2"
            r="1.75"
            fill="#4d9237"
            stroke="#346724"
            strokeWidth="0.35"
          />
          <circle cx="-0.55" cy="-2.75" r="0.5" fill="#9be07a" opacity="0.8" />
        </g>

        {/* Brass doorknob & escutcheon plate */}
        <ellipse
          cx="-16.2"
          cy="10.2"
          rx="1"
          ry="2.2"
          fill="#9a7220"
          stroke="#4d3508"
          strokeWidth="0.4"
        />
        <circle
          cx="-16.4"
          cy="9.9"
          r="1.45"
          fill="url(#oc-cabin-brass)"
          stroke="#5c3e0a"
          strokeWidth="0.45"
        />
        <circle cx="-16.8" cy="9.4" r="0.45" fill="#fff8c8" />
      </g>

      {/* Cozy side window with golden-amber glow & sleeping cat silhouette */}
      <g>
        {/* Outer timber window trim */}
        <polygon
          points="13.5,10.5 34.5,-1.5 34.5,-18.5 13.5,-6.5"
          fill="#4f2c15"
        />
        {/* Warm golden-amber interior glow */}
        <polygon
          points="15.2,8.4 32.8,-1.7 32.8,-16.2 15.2,-6.1"
          fill="url(#oc-cabin-window-glow)"
          stroke="#3b1f0d"
          strokeWidth="0.75"
        />
        {/* Subtle warm light rays inside glass */}
        <polygon
          points="15.2,-6.1 24,-11.1 20,5.6 15.2,8.4"
          fill="#fff9d6"
          opacity="0.32"
        />

        {/* Window muntins (drawn behind the sleeping cat on sill) */}
        <line
          x1="24"
          y1="-11.2"
          x2="24"
          y2="3.4"
          stroke="#5a341a"
          strokeWidth="1.25"
        />
        <line
          x1="15.2"
          y1="1.1"
          x2="32.8"
          y2="-9"
          stroke="#5a341a"
          strokeWidth="1.05"
        />

        {/* Cute sleeping cat silhouette curled on the sill */}
        <g transform="translate(26.5, -0.5) skewY(-29.5)">
          {/* Curled cat body */}
          <ellipse cx="0.6" cy="0.2" rx="4.6" ry="2.6" fill="#3a2115" />
          {/* Tucked sleeping head */}
          <circle cx="-2.4" cy="-0.8" r="2.2" fill="#3a2115" />
          {/* Pointed triangular ears */}
          <polygon points="-3.9,-2.2 -3.3,-4.5 -1.9,-2.6" fill="#3a2115" />
          <polygon points="-2.1,-2.6 -1.1,-4.7 -0.4,-2.2" fill="#3a2115" />
          {/* Cozy curved tail wrapped around front */}
          <path
            d="M4.6,0.5 Q5.6,2.3 1.8,2.5 Q-1,2.6 -2.6,1.8"
            fill="none"
            stroke="#3a2115"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          {/* Subtle warm amber rim highlight along cat back & ear */}
          <path
            d="M-1.2,-2.2 Q1.4,-2.6 4,-1"
            fill="none"
            stroke="#ffd885"
            strokeWidth="0.55"
            opacity="0.65"
          />
        </g>

        {/* Projecting wooden windowsill */}
        <polygon
          points="12.2,10.2 35.6,-3.2 37.2,-2.1 13.8,11.3"
          fill="#b77f4c"
          stroke="#563218"
          strokeWidth="0.7"
        />
        <polygon
          points="13.8,11.3 37.2,-2.1 37.2,-0.3 13.8,13.1"
          fill="#6f4120"
          stroke="#472710"
          strokeWidth="0.65"
        />
      </g>

      {/* Under-eave cast shadow on walls */}
      <polygon
        points="-46,-34 0,-8 0,-3.5 -46,-29.5"
        fill="#2c1607"
        opacity="0.34"
      />
      <polygon
        points="0,-8 46,-34 46,-29.5 0,-3.5"
        fill="#2c1607"
        opacity="0.28"
      />

      {/* Overhanging back-left roof slope */}
      <polygon
        points="-52,-33 -23,-60 27,-88 -2,-61"
        fill="url(#oc-cabin-roof-back)"
        stroke="#3b2211"
        strokeWidth="1.1"
      />

      {/* Overhanging front-right roof slope */}
      <polygon
        points="-23,-60 27,-88 54,-33 4,-5"
        fill="url(#oc-cabin-roof-front)"
        stroke="#462915"
        strokeWidth="1.2"
      />

      {/* Layered scalloped cedar-shingle rows (drawn bottom-to-top for authentic overlap) */}
      <g>
        {SHINGLE_ROWS.map((row) => {
          const { shadowD, bodyD, dividers } = buildScallopRowPath(row);
          return (
            <g key={row.rowIdx}>
              <path
                d={shadowD}
                fill="none"
                stroke="#3b200e"
                strokeWidth="2.1"
                strokeLinecap="round"
                opacity="0.6"
              />
              <path
                d={bodyD}
                fill={row.fill}
                stroke="#4e2d17"
                strokeWidth="0.8"
              />
              <path
                d={bodyD}
                fill="none"
                stroke={row.highlight}
                strokeWidth="0.65"
                opacity="0.55"
              />
              {dividers.map((d, di) => (
                <path
                  key={di}
                  d={d}
                  stroke="#4a2b16"
                  strokeWidth="0.75"
                  opacity="0.65"
                />
              ))}
            </g>
          );
        })}
      </g>

      {/* Eaves trim & bargeboard */}
      <path
        d="M-52,-33 L-23,-60 L4,-5"
        fill="none"
        stroke="#a67144"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M-52,-33 L-23,-60 L4,-5"
        fill="none"
        stroke="#5b371d"
        strokeWidth="0.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="4"
        y1="-5"
        x2="54"
        y2="-33"
        stroke="#99643a"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Timber ridge cap */}
      <line
        x1="-24.5"
        y1="-60"
        x2="27.5"
        y2="-88.8"
        stroke="#472914"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <line
        x1="-24.5"
        y1="-60.3"
        x2="27.5"
        y2="-89.1"
        stroke="url(#oc-cabin-ridge)"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <line
        x1="-23.5"
        y1="-61.2"
        x2="26.5"
        y2="-89.2"
        stroke="#d8a26d"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Stone-brick textured chimney with individual bevelled blocks & smoke puffs */}
      <g transform="translate(18, -77)">
        {/* Chimney shadow on roof */}
        <polygon points="-7,5 1,9 11,4 4,0" fill="#2c1709" opacity="0.45" />

        {/* Chimney mortar core */}
        <polygon points="-8.2,4.2 0,8.9 0,-14.2 -8.2,-18.9" fill="#515a63" />
        <polygon points="0,8.9 8.4,4.2 8.4,-18.9 0,-14.2" fill="#636d77" />

        {/* Individual bevelled stone blocks */}
        {CHIMNEY_STONES.map((stone, idx) => (
          <polygon
            key={idx}
            points={chimneyStonePolygon(stone)}
            fill={stone.fill}
            stroke="#4c555e"
            strokeWidth="0.45"
          />
        ))}

        {/* Overhanging bevelled stone crown */}
        <polygon
          points="-9.8,-18.5 0,-13 0,-15.6 -9.8,-21.1"
          fill="#77828c"
          stroke="#4b535c"
          strokeWidth="0.6"
        />
        <polygon
          points="0,-13 10,-18.5 10,-21.1 0,-15.6"
          fill="#95a0aa"
          stroke="#4b535c"
          strokeWidth="0.6"
        />
        <polygon
          points="-9.8,-21.1 0,-26.6 10,-21.1 0,-15.6"
          fill="#c2ccd4"
          stroke="#6d7781"
          strokeWidth="0.65"
        />
        <ellipse
          cx="0.1"
          cy="-21.1"
          rx="4.5"
          ry="2.2"
          fill="#2d3338"
          stroke="#7d8892"
          strokeWidth="0.6"
        />

        {/* Soft rising smoke puffs */}
        <circle
          className="puzzle-smoke-puff puff-1"
          cx="1.5"
          cy="-27"
          r="4.8"
          fill="url(#oc-cabin-smoke)"
          opacity="0.62"
        />
        <circle
          className="puzzle-smoke-puff puff-2"
          cx="4.8"
          cy="-36"
          r="6.5"
          fill="url(#oc-cabin-smoke)"
          opacity="0.52"
        />
        <circle
          className="puzzle-smoke-puff puff-3"
          cx="3.2"
          cy="-46"
          r="8"
          fill="url(#oc-cabin-smoke)"
          opacity="0.38"
        />
        <circle
          className="puzzle-smoke-puff puff-4"
          cx="7.2"
          cy="-56"
          r="9.2"
          fill="url(#oc-cabin-smoke)"
          opacity="0.24"
        />
      </g>

      {/* Cute tiny white chicken/bird perched on the roof peak */}
      <g transform="translate(-3, -75.5)">
        {/* Tiny orange legs gripping ridge */}
        <path
          d="M-1.2,1.5 L-1.4,3.6 M1.2,1.3 L1.2,3.4"
          stroke="#e5881a"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        {/* Tail feathers */}
        <path
          d="M2.2,-1.5 Q6.2,-4.6 5.4,-1.2 Q6.6,-2.2 4.6,0.2 Z"
          fill="#e2e8f0"
          stroke="#9aa7b5"
          strokeWidth="0.55"
        />
        {/* Plump white body */}
        <ellipse
          cx="0.2"
          cy="-0.8"
          rx="4.2"
          ry="2.9"
          fill="#ffffff"
          stroke="#95a2b0"
          strokeWidth="0.65"
        />
        {/* Wing accent */}
        <path
          d="M-1,-1.4 Q1.6,-1.6 2.6,-0.2 Q0.6,1 -1,-0.3 Z"
          fill="#edf2f7"
          stroke="#b3bfcc"
          strokeWidth="0.45"
        />
        {/* Round head */}
        <circle
          cx="-2.8"
          cy="-3.4"
          r="2.25"
          fill="#ffffff"
          stroke="#95a2b0"
          strokeWidth="0.6"
        />
        {/* Red comb & tiny wattle */}
        <path
          d="M-3.9,-5.3 Q-3.5,-7 -2.6,-5.7 Q-1.8,-7.1 -1.5,-5.2 Z"
          fill="#e63b3b"
        />
        <circle cx="-4.3" cy="-2.2" r="0.65" fill="#e63b3b" />
        {/* Golden beak & dark eye */}
        <polygon points="-4.9,-3.6 -6.7,-3.1 -4.9,-2.5" fill="#f5a623" />
        <circle cx="-3.4" cy="-3.7" r="0.55" fill="#1e242b" />
      </g>

      {/* Leafy corner bush */}
      <g transform="translate(40, 17)">
        <ellipse cx="0" cy="6" rx="16" ry="7.5" fill="rgba(10,24,10,0.28)" />
        <circle cx="-6" cy="2" r="8" fill="#3b7328" />
        <circle cx="8" cy="2.5" r="8.5" fill="#468330" />
        <circle cx="0" cy="-2" r="10.5" fill="url(#oc-cabin-bush)" />
        <circle cx="-3.5" cy="-5.5" r="5" fill="#82cf5f" opacity="0.65" />
        <circle cx="5.5" cy="-2" r="4" fill="#77c355" opacity="0.55" />
      </g>

      {/* Tiny colorful wildflowers */}
      {CABIN_WILDFLOWERS.map((fl, idx) => (
        <g key={idx} transform={`translate(${fl.x}, ${fl.y})`}>
          <circle cx="-1.3" cy="0" r={fl.r} fill={fl.petal} />
          <circle cx="1.3" cy="0" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="-1.2" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="1.2" r={fl.r} fill={fl.petal} />
          <circle cx="0" cy="0" r={fl.r * 0.7} fill={fl.center} />
        </g>
      ))}
    </g>
  );
}

// ============================================================================
// ParkBenchProp
// ============================================================================

const BENCH_FLOWERS = [
  { x: 38, y: 1, petal: '#ffd84d', center: '#d97b14', r: 1.55 },
  { x: 45.5, y: 4.5, petal: '#ffffff', center: '#f2b728', r: 1.4 },
  { x: 17, y: -33, petal: '#ffffff', center: '#f2b728', r: 1.35 },
  { x: 23.5, y: -35.5, petal: '#ffe366', center: '#d97b14', r: 1.25 },
  { x: -37, y: 21, petal: '#fff2a6', center: '#e59a1e', r: 1.25 },
] as const;

// Mini 6x6 green-and-cream chessboard aligned to bench seat isometric axes:
// Origin near (-23.5, 2.2), axis U = (18.5, -10.35), axis V = (11.5, 6.6)
const BOARD_ORIGIN: Pt = { x: -24, y: 2.5 };
const BOARD_AXIS_U: Pt = { x: 18.5, y: -10.35 };
const BOARD_AXIS_V: Pt = { x: 11.4, y: 6.55 };
const BOARD_DIM = 6;

function boardPt(u: number, v: number): Pt {
  return {
    x: BOARD_ORIGIN.x + BOARD_AXIS_U.x * u + BOARD_AXIS_V.x * v,
    y: BOARD_ORIGIN.y + BOARD_AXIS_U.y * u + BOARD_AXIS_V.y * v,
  };
}

function buildMiniBoardSquares(): Array<{
  key: string;
  points: string;
  isDark: boolean;
}> {
  const squares: Array<{ key: string; points: string; isDark: boolean }> = [];
  for (let r = 0; r < BOARD_DIM; r++) {
    for (let c = 0; c < BOARD_DIM; c++) {
      const u0 = c / BOARD_DIM;
      const u1 = (c + 1) / BOARD_DIM;
      const v0 = r / BOARD_DIM;
      const v1 = (r + 1) / BOARD_DIM;
      const p00 = boardPt(u0, v0);
      const p10 = boardPt(u1, v0);
      const p11 = boardPt(u1, v1);
      const p01 = boardPt(u0, v1);
      squares.push({
        key: `${r}-${c}`,
        points: `${fmtPt(p00)} ${fmtPt(p10)} ${fmtPt(p11)} ${fmtPt(p01)}`,
        isDark: (r + c) % 2 === 1,
      });
    }
  }
  return squares;
}

const MINI_BOARD_SQUARES = buildMiniBoardSquares();

// 3 seat planks along V direction (back-to-front across bench depth)
const SEAT_PLANK_BANDS = [
  { v0: 0.04, v1: 0.32 },
  { v0: 0.36, v1: 0.64 },
  { v0: 0.68, v1: 0.97 },
] as const;

function benchSeatPt(u: number, v: number): Pt {
  return {
    x: -34 + u * 50 + v * 20,
    y: 4 - u * 28 + v * 11.5,
  };
}

function benchBackPt(u: number, yOff: number): Pt {
  return {
    x: -34 + u * 50,
    y: 4 - u * 28 + yOff,
  };
}

export function ParkBenchProp({ x, y }: PropPos) {
  const b00 = boardPt(0, 0);
  const b10 = boardPt(1, 0);
  const b11 = boardPt(1, 1);
  const b01 = boardPt(0, 1);

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <radialGradient id="oc-bench-tree-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0a1c0b" stopOpacity="0.38" />
          <stop offset="70%" stopColor="#0e2410" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#123015" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="oc-bench-ground-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#081709" stopOpacity="0.45" />
          <stop offset="68%" stopColor="#0c200d" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#102b12" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="oc-bench-bark" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#9c673d" />
          <stop offset="55%" stopColor="#7c4e2b" />
          <stop offset="100%" stopColor="#5a361a" />
        </linearGradient>

        <radialGradient id="oc-bench-canopy-dark" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#5da340" />
          <stop offset="65%" stopColor="#457f2d" />
          <stop offset="100%" stopColor="#31601f" />
        </radialGradient>

        <radialGradient id="oc-bench-canopy-lit" cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#8bd463" />
          <stop offset="58%" stopColor="#63ab44" />
          <stop offset="100%" stopColor="#46832e" />
        </radialGradient>

        <linearGradient
          id="oc-bench-wood-back"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#bf834e" />
          <stop offset="60%" stopColor="#9d6435" />
          <stop offset="100%" stopColor="#7f4c23" />
        </linearGradient>

        <linearGradient
          id="oc-bench-wood-seat"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#cf935c" />
          <stop offset="60%" stopColor="#b47844" />
          <stop offset="100%" stopColor="#915a2d" />
        </linearGradient>

        <linearGradient id="oc-bench-iron" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4e5660" />
          <stop offset="50%" stopColor="#2e343b" />
          <stop offset="100%" stopColor="#1b1f24" />
        </linearGradient>

        <radialGradient id="oc-bench-pawn-body" cx="34%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#ecf1f6" />
          <stop offset="100%" stopColor="#bdcad8" />
        </radialGradient>

        <radialGradient id="oc-bench-bush" cx="35%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#77c355" />
          <stop offset="60%" stopColor="#4e9135" />
          <stop offset="100%" stopColor="#366b24" />
        </radialGradient>
      </defs>

      {/* Shady multi-lobe leafy tree behind the bench */}
      <g transform="translate(-18, -56)">
        <ellipse
          cx="2"
          cy="48"
          rx="28"
          ry="13"
          fill="url(#oc-bench-tree-shadow)"
        />

        {/* Flared trunk & branches */}
        <path
          d="M-8,47 Q-5,34 -5.5,6 L5.5,6 Q5.5,34 9.5,47 Q1,50 -8,47 Z"
          fill="url(#oc-bench-bark)"
        />
        <path
          d="M-3,12 L-15,-4 M3,10 L14,-5"
          stroke="#6d4323"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {/* Subtle bark ridges */}
        <path
          d="M-2.2,42 Q-2.5,28 -2,16 M2.6,43 Q2.2,30 2.8,19"
          stroke="#4a2b13"
          strokeWidth="0.9"
          opacity="0.55"
          fill="none"
        />

        {/* Multi-lobe leafy canopy */}
        <circle cx="-18" cy="-3" r="17.5" fill="url(#oc-bench-canopy-dark)" />
        <circle cx="17" cy="-2" r="16.5" fill="url(#oc-bench-canopy-dark)" />
        <circle cx="0" cy="4" r="17" fill="#46832e" />
        <circle cx="-11" cy="-20" r="18.5" fill="url(#oc-bench-canopy-lit)" />
        <circle cx="11" cy="-18" r="17.5" fill="url(#oc-bench-canopy-lit)" />
        <circle cx="0" cy="-28" r="18" fill="url(#oc-bench-canopy-lit)" />
        <circle cx="-1" cy="-8" r="19" fill="#5da642" />

        {/* Dappled sunlit canopy highlights */}
        <circle cx="-8" cy="-30" r="9.5" fill="#8fd669" opacity="0.72" />
        <circle cx="9" cy="-21" r="7" fill="#85ce5e" opacity="0.55" />
        <circle cx="-16" cy="-12" r="7.5" fill="#7fc758" opacity="0.58" />
        <circle cx="-3" cy="-14" r="6" fill="#95dc6e" opacity="0.45" />
      </g>

      {/* Small bush behind-right of bench */}
      <g transform="translate(38, -22)">
        <ellipse cx="0" cy="7" rx="15" ry="6.5" fill="rgba(10,24,10,0.26)" />
        <circle cx="-7" cy="2" r="7.5" fill="#3b7227" />
        <circle cx="7.5" cy="2.5" r="8" fill="#488631" />
        <circle cx="0" cy="-2" r="10.5" fill="url(#oc-bench-bush)" />
        <circle cx="-3.5" cy="-5.5" r="4.8" fill="#86d164" opacity="0.65" />
      </g>

      {/* Bench soft ambient ground shadow & leg contact shadows */}
      <ellipse
        cx="1"
        cy="14"
        rx="50"
        ry="20"
        fill="url(#oc-bench-ground-shadow)"
      />
      <ellipse cx="-14.5" cy="31" rx="4.5" ry="2.2" fill="rgba(8,18,8,0.42)" />
      <ellipse cx="35" cy="3" rx="4.5" ry="2.2" fill="rgba(8,18,8,0.42)" />
      <ellipse cx="-34" cy="21" rx="4" ry="2" fill="rgba(8,18,8,0.36)" />

      {/* Far (back-right) wrought-iron side frame & legs */}
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Back upright post & rear leg */}
        <path
          d="M16,-45 L16,-22 L15,-9"
          fill="none"
          stroke="url(#oc-bench-iron)"
          strokeWidth="3.2"
        />
        {/* Under-seat cross bar */}
        <path
          d="M16,-22 L35,-11"
          fill="none"
          stroke="#22262b"
          strokeWidth="2.6"
        />
        {/* Curved wrought-iron armrest & C-scroll front leg */}
        <path
          d="M16,-31 Q27,-27 36,-18 Q39,-15 35.5,-11 Q33,-7 35,3"
          fill="none"
          stroke="url(#oc-bench-iron)"
          strokeWidth="3.1"
        />
        {/* Decorative scroll curl */}
        <path
          d="M34.5,-13 Q30.5,-13.5 31,-9.5"
          fill="none"
          stroke="#3c434c"
          strokeWidth="1.6"
        />
      </g>

      {/* Backrest wooden slats (2 bevelled warm cedar planks with wood-grain) */}
      {[
        { yOff: -18, h: 8.5 },
        { yOff: -7.5, h: 8.5 },
      ].map((slat, idx) => {
        const yL = 4 + slat.yOff;
        const yR = -24 + slat.yOff;
        const g1A = benchBackPt(0.14, slat.yOff + 3.6);
        const g1B = benchBackPt(0.58, slat.yOff + 3.6);
        const g2A = benchBackPt(0.7, slat.yOff + 5.8);
        const g2B = benchBackPt(0.94, slat.yOff + 5.8);
        return (
          <g key={idx}>
            {/* Top bevel edge */}
            <polygon
              points={`-34,${yL} 16,${yR} 17.5,${yR + 1} -32.5,${yL + 1}`}
              fill="#ddb17e"
              stroke="#6c401d"
              strokeWidth="0.6"
            />
            {/* Plank front face */}
            <polygon
              points={`-34,${yL + 0.8} 16,${yR + 0.8} 16,${yR + slat.h} -34,${yL + slat.h}`}
              fill="url(#oc-bench-wood-back)"
              stroke="#5b3518"
              strokeWidth="0.9"
            />
            {/* Wood-grain lines */}
            <line
              x1={g1A.x}
              y1={g1A.y}
              x2={g1B.x}
              y2={g1B.y}
              stroke="#6b3e1d"
              strokeWidth="0.7"
              opacity="0.55"
            />
            <line
              x1={g2A.x}
              y1={g2A.y}
              x2={g2B.x}
              y2={g2B.y}
              stroke="#6b3e1d"
              strokeWidth="0.65"
              opacity="0.5"
            />
            {/* Iron rivet dots */}
            <circle cx="-30.5" cy={yL + 4.4} r="0.85" fill="#272c33" />
            <circle cx="13" cy={yR + 4.4} r="0.85" fill="#272c33" />
          </g>
        );
      })}

      {/* Seat wooden planks (3 parallel isometric cedar planks with bevelled front lip) */}
      {SEAT_PLANK_BANDS.map((band, idx) => {
        const pBL = benchSeatPt(0, band.v0);
        const pBR = benchSeatPt(1, band.v0);
        const pFR = benchSeatPt(1, band.v1);
        const pFL = benchSeatPt(0, band.v1);
        const gA = benchSeatPt(0.14, (band.v0 + band.v1) * 0.5);
        const gB = benchSeatPt(0.56, (band.v0 + band.v1) * 0.5);
        return (
          <g key={idx}>
            <polygon
              points={`${fmtPt(pBL)} ${fmtPt(pBR)} ${fmtPt(pFR)} ${fmtPt(pFL)}`}
              fill="url(#oc-bench-wood-seat)"
              stroke="#5c3618"
              strokeWidth="0.85"
            />
            {/* Front plank thickness bevel */}
            <polygon
              points={`${fmtPt(pFL)} ${fmtPt(pFR)} ${pFR.x.toFixed(1)},${(pFR.y + 2.4).toFixed(1)} ${pFL.x.toFixed(1)},${(pFL.y + 2.4).toFixed(1)}`}
              fill="#7c4b25"
              stroke="#4d2c12"
              strokeWidth="0.7"
            />
            {/* Subtle wood grain */}
            <line
              x1={gA.x}
              y1={gA.y}
              x2={gB.x}
              y2={gB.y}
              stroke="#7a4923"
              strokeWidth="0.7"
              opacity="0.5"
            />
          </g>
        );
      })}

      {/* Near (front-left) wrought-iron side frame & legs */}
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Back upright post & rear leg */}
        <path
          d="M-34,-17 L-34,6 L-34.5,20.5"
          fill="none"
          stroke="url(#oc-bench-iron)"
          strokeWidth="3.3"
        />
        {/* Under-seat cross bar */}
        <path
          d="M-34,5 L-15,16"
          fill="none"
          stroke="#23282e"
          strokeWidth="2.8"
        />
        {/* Curved wrought-iron armrest & C-scroll front leg */}
        <path
          d="M-34,-3.5 Q-23,1 -14,10 Q-11,13 -14.5,17.5 Q-17,21 -14.5,31"
          fill="none"
          stroke="url(#oc-bench-iron)"
          strokeWidth="3.3"
        />
        {/* Metallic highlight on top of armrest */}
        <path
          d="M-32.5,-3 Q-23,1.2 -15,9.5"
          fill="none"
          stroke="#717b87"
          strokeWidth="0.9"
          opacity="0.75"
        />
        {/* Decorative scroll curl */}
        <path
          d="M-15.5,15.5 Q-19.5,15 -19,19"
          fill="none"
          stroke="#454d57"
          strokeWidth="1.7"
        />
      </g>

      {/* Tilted isometric mini green-and-cream chessboard on left side of bench seat */}
      <g>
        {/* Contact shadow on seat planks */}
        <polygon
          points={`${(b00.x - 0.5).toFixed(1)},${(b00.y + 1.8).toFixed(1)} ${(b10.x + 1.2).toFixed(1)},${(b10.y + 1.8).toFixed(1)} ${(b11.x + 1.4).toFixed(1)},${(b11.y + 2.2).toFixed(1)} ${(b01.x - 0.3).toFixed(1)},${(b01.y + 2.2).toFixed(1)}`}
          fill="rgba(22,12,4,0.34)"
        />
        {/* Board wooden rim thickness */}
        <polygon
          points={`${fmtPt(b01)} ${fmtPt(b11)} ${b11.x.toFixed(1)},${(b11.y + 1.8).toFixed(1)} ${b01.x.toFixed(1)},${(b01.y + 1.8).toFixed(1)}`}
          fill="#4a5f34"
        />
        <polygon
          points={`${fmtPt(b10)} ${fmtPt(b11)} ${b11.x.toFixed(1)},${(b11.y + 1.8).toFixed(1)} ${b10.x.toFixed(1)},${(b10.y + 1.8).toFixed(1)}`}
          fill="#374926"
        />
        {/* 6x6 green & cream squares */}
        {MINI_BOARD_SQUARES.map((sq) => (
          <polygon
            key={sq.key}
            points={sq.points}
            fill={sq.isDark ? '#739552' : '#ebecd0'}
          />
        ))}
        {/* Crisp outer board rim */}
        <polygon
          points={`${fmtPt(b00)} ${fmtPt(b10)} ${fmtPt(b11)} ${fmtPt(b01)}`}
          fill="none"
          stroke="#465c30"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>

      {/* Cute white chess pawn sitting on right side of bench wearing a propeller beanie */}
      <g transform="translate(10.5, -10.5)">
        {/* Contact shadow on seat */}
        <ellipse
          cx="0.6"
          cy="2.6"
          rx="7.6"
          ry="3.4"
          fill="rgba(20,10,4,0.34)"
        />

        {/* Pawn base rim */}
        <ellipse
          cx="0"
          cy="1.8"
          rx="7"
          ry="3.2"
          fill="#cad4df"
          stroke="#7d8c9b"
          strokeWidth="0.85"
        />
        <ellipse
          cx="0"
          cy="0.5"
          rx="6.3"
          ry="2.7"
          fill="url(#oc-bench-pawn-body)"
          stroke="#8897a6"
          strokeWidth="0.75"
        />

        {/* Pawn sculpted waist */}
        <path
          d="M-5.4,0.1 Q-3.8,-5 -2.6,-9.8 L2.6,-9.8 Q3.8,-5 5.4,0.1 Q0,2.2 -5.4,0.1 Z"
          fill="url(#oc-bench-pawn-body)"
          stroke="#8291a1"
          strokeWidth="0.8"
        />

        {/* Collar ring */}
        <ellipse
          cx="0"
          cy="-10"
          rx="4.4"
          ry="1.85"
          fill="url(#oc-bench-pawn-body)"
          stroke="#8291a1"
          strokeWidth="0.8"
        />

        {/* Round pawn head */}
        <circle
          cx="0"
          cy="-15.4"
          r="5.1"
          fill="url(#oc-bench-pawn-body)"
          stroke="#8291a1"
          strokeWidth="0.85"
        />
        {/* Glossy specular highlight on pawn head */}
        <ellipse
          cx="-1.9"
          cy="-16.8"
          rx="1.5"
          ry="1"
          transform="rotate(-25 -1.9 -16.8)"
          fill="#ffffff"
          opacity="0.9"
        />

        {/* Colorful red / blue / yellow propeller beanie hat */}
        <g transform="translate(0.2, -19.2) rotate(5)">
          {/* Beanie dome base (yellow center panel) */}
          <path
            d="M-4.8,0.8 Q-4.6,-5 0,-5.3 Q4.6,-5 4.8,0.8 Q0,2 -4.8,0.8 Z"
            fill="#f7c427"
            stroke="#5b4310"
            strokeWidth="0.7"
          />
          {/* Left red panel */}
          <path
            d="M-4.8,0.8 Q-4.6,-4.8 0,-5.3 Q-1.6,-2.4 -1.6,1.3 Q-3.5,1.2 -4.8,0.8 Z"
            fill="#e63b35"
          />
          {/* Right blue panel */}
          <path
            d="M4.8,0.8 Q4.6,-4.8 0,-5.3 Q1.6,-2.4 1.6,1.3 Q3.5,1.2 4.8,0.8 Z"
            fill="#2779e6"
          />
          {/* Beanie seam lines & trim */}
          <path
            d="M-4.8,0.8 Q-4.6,-5 0,-5.3 Q4.6,-5 4.8,0.8 Q0,2 -4.8,0.8 Z"
            fill="none"
            stroke="#362814"
            strokeWidth="0.65"
          />
          <path
            d="M0,-5.3 Q-1.5,-2.2 -1.5,1.3 M0,-5.3 Q1.5,-2.2 1.5,1.3"
            fill="none"
            stroke="#362814"
            strokeWidth="0.5"
            opacity="0.7"
          />
          {/* Little red crown button */}
          <circle
            cx="0"
            cy="-5.5"
            r="1.05"
            fill="#e63b35"
            stroke="#362814"
            strokeWidth="0.45"
          />
          {/* Propeller shaft & blades */}
          <line
            x1="0"
            y1="-6.3"
            x2="0"
            y2="-7.6"
            stroke="#c8931a"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <ellipse
            cx="-2.9"
            cy="-7.7"
            rx="3"
            ry="0.85"
            transform="rotate(-10 -2.9 -7.7)"
            fill="#ffd84d"
            stroke="#a87611"
            strokeWidth="0.45"
          />
          <ellipse
            cx="2.9"
            cy="-7.7"
            rx="3"
            ry="0.85"
            transform="rotate(10 2.9 -7.7)"
            fill="#ffe478"
            stroke="#a87611"
            strokeWidth="0.45"
          />
          <circle
            cx="0"
            cy="-7.7"
            r="0.85"
            fill="#e63b35"
            stroke="#7a1b18"
            strokeWidth="0.4"
          />
        </g>
      </g>

      {/* Small yellow & white wildflowers beside the bench */}
      {BENCH_FLOWERS.map((fl, idx) => (
        <g key={idx} transform={`translate(${fl.x}, ${fl.y})`}>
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
