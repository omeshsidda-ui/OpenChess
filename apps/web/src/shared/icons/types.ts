export interface IconProps {
  size?: number;
  className?: string;
}

export interface PlayerAvatarProps {
  /** Pixel size or `'100%'` to fill a responsive/sized avatar frame. */
  size?: number | '100%';
  /** Corner radius in px (scaled into the 64×64 viewBox). */
  radius?: number;
  /** Render the subtle outer tile border stroke (set false inside bordered frames). */
  framed?: boolean;
  className?: string;
}

export type RatingIconKind =
  | 'rapid'
  | 'bullet'
  | 'blitz'
  | 'correspondence'
  | 'classical'
  | 'puzzle'
  | 'stats';
