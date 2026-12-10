import React from 'react';
const paths: Record<string, React.ReactNode> = {
  p: (
    <>
      <circle cx="24" cy="13" r="5" />
      <path d="M18 19 Q14 25 16 30 L12 36 Q11 39 14 40 H34 Q37 39 36 36 L32 30 Q34 25 30 19 Q24 22 18 19Z" />
    </>
  ),
  r: (
    <>
      <path d="M12 8 H17 V13 H21 V8 H27 V13 H31 V8 H36 V18 L32 22 L33 34 L36 37 V40 H12 V37 L15 34 L16 22 L12 18Z" />
      <path d="M16 22 H32 M15 34 H33" />
    </>
  ),
  n: (
    <>
      <path d="M12 40 H37 L35 34 Q36 23 30 15 Q27 11 22 9 L19 5 L16 13 L11 18 L9 25 Q10 28 14 27 L19 24 L22 25 Q19 31 15 34Z" />
      <circle cx="20" cy="16" r="1" fill="currentColor" />
      <path d="M15 34 H35" />
    </>
  ),
  b: (
    <>
      <path d="M24 7 Q29 11 29 15 Q29 18 27 20 Q33 24 31 31 L35 36 L36 40 H12 L13 36 L17 31 Q15 24 21 20 Q19 18 19 15 Q19 11 24 7Z" />
      <circle cx="24" cy="6" r="2" />
      <path d="M21 15 L27 20 M17 31 H31 M13 36 H35" />
    </>
  ),
  q: (
    <>
      <path d="M13 15 L17 29 H31 L35 15 L28 22 L24 12 L20 22Z M17 29 L14 36 V40 H34 V36 L31 29Z" />
      <circle cx="12" cy="13" r="2.5" />
      <circle cx="24" cy="9" r="2.5" />
      <circle cx="36" cy="13" r="2.5" />
      <path d="M15 35 H33" />
    </>
  ),
  k: (
    <>
      <path d="M24 4 V13 M20 8 H28 M24 17 Q17 10 13 16 Q8 23 16 30 L14 36 V40 H34 V36 L32 30 Q40 23 35 16 Q31 10 24 17Z" />
      <path d="M16 30 H32 M14 36 H34" />
    </>
  ),
};
export function Piece({ type, color }: { type: string; color: string }) {
  return (
    <svg className={`piece ${color}`} viewBox="0 0 48 48" aria-hidden="true">
      <g strokeLinejoin="round" strokeLinecap="round" strokeWidth="2">
        {paths[type]}
      </g>
    </svg>
  );
}
