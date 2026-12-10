/// <reference types="vite/client" />
const pieceSet = import.meta.env.BASE_URL + 'pieces/spatial/';

export function Piece({ type, color }: { type: string; color: string }) {
  return (
    <img
      className={`piece ${color}`}
      src={`${pieceSet}${color}${type.toUpperCase()}.svg`}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  );
}
