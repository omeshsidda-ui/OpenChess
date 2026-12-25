import { Piece } from './Piece';

export function renderSanWithFigurine(san: string, theme: 'dark' | 'light') {
  if (/^[KQRBN]/.test(san)) {
    return (
      <span className="guided-san">
        <span className="guided-figurine">
          {san[0]}
          <Piece type={san[0]} color={theme === 'dark' ? 'w' : 'b'} />
        </span>
        {san.slice(1)}
      </span>
    );
  }
  return san;
}
