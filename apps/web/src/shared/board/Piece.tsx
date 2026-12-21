/// <reference types="vite/client" />
import bB from '@/shared/assets/pieces/spatial/bB.svg?inline';
import bK from '@/shared/assets/pieces/spatial/bK.svg?inline';
import bN from '@/shared/assets/pieces/spatial/bN.svg?inline';
import bP from '@/shared/assets/pieces/spatial/bP.svg?inline';
import bQ from '@/shared/assets/pieces/spatial/bQ.svg?inline';
import bR from '@/shared/assets/pieces/spatial/bR.svg?inline';
import wB from '@/shared/assets/pieces/spatial/wB.svg?inline';
import wK from '@/shared/assets/pieces/spatial/wK.svg?inline';
import wN from '@/shared/assets/pieces/spatial/wN.svg?inline';
import wP from '@/shared/assets/pieces/spatial/wP.svg?inline';
import wQ from '@/shared/assets/pieces/spatial/wQ.svg?inline';
import wR from '@/shared/assets/pieces/spatial/wR.svg?inline';

const pieceSources: Record<string, string> = {
  bB,
  bK,
  bN,
  bP,
  bQ,
  bR,
  wB,
  wK,
  wN,
  wP,
  wQ,
  wR,
};

export function Piece({ type, color }: { type: string; color: string }) {
  const code = color + type.toUpperCase();
  return (
    <img
      className={`piece ${color}`}
      src={pieceSources[code]}
      data-piece-code={code}
      alt=""
      aria-hidden="true"
      decoding="sync"
      draggable={false}
    />
  );
}
