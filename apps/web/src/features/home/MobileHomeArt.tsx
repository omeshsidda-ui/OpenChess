import { useId } from 'react';
import {
  BotMonitorIcon,
  ChallengeHandPawnIcon,
  DailyPuzzleCalendarIcon,
  FindFriendsIcon,
  FriendsDuoIcon,
  NeutralPawnAvatar,
  OpeningsBoardIcon,
  PassAndPlayPhoneIcon,
  PlayBotsCharacterIcon,
  Puzzles3DIcon,
  RatingCategoryIcon,
  ShareQrIcon,
  StreakFlameIcon,
  WoodTierPuzzleBadge,
  type RatingIconKind,
} from '@/shared/icons';

export {
  ChallengeHandPawnIcon,
  DailyPuzzleCalendarIcon,
  FindFriendsIcon,
  FriendsDuoIcon,
  NeutralPawnAvatar,
  OpeningsBoardIcon,
  PlayBotsCharacterIcon,
  Puzzles3DIcon,
  RatingCategoryIcon,
  ShareQrIcon,
  StreakFlameIcon,
  WoodTierPuzzleBadge,
  type RatingIconKind,
};

/**
 * Rich isometric woodland diorama for the Signed-In Puzzles Hero card.
 * Self-contained inline SVG — zero lazy `puzzles` chunk or Stockfish requests.
 */
export function PuzzlesWoodlandScene({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 292 142"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-meadow`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3c1b" />
          <stop offset="48%" stopColor="#2e5c27" />
          <stop offset="100%" stopColor="#172c15" />
        </linearGradient>
        <radialGradient id={`${uid}-sun`} cx="68%" cy="22%" r="60%">
          <stop offset="0%" stopColor="#a9e26e" stopOpacity="0.34" />
          <stop offset="52%" stopColor="#5fa339" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#172c15" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-tile-top`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#77a751" />
          <stop offset="100%" stopColor="#568236" />
        </linearGradient>
        <linearGradient id={`${uid}-wood-top`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d39652" />
          <stop offset="100%" stopColor="#a7692c" />
        </linearGradient>
        <linearGradient id={`${uid}-pawn`} x1="0.18" y1="0.06" x2="0.88" y2="1">
          <stop offset="0%" stopColor="#caf689" />
          <stop offset="44%" stopColor="#7ac043" />
          <stop offset="100%" stopColor="#41751f" />
        </linearGradient>
        <linearGradient id={`${uid}-canopy`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#659e40" />
          <stop offset="56%" stopColor="#3e6e27" />
          <stop offset="100%" stopColor="#254818" />
        </linearGradient>
        <linearGradient id={`${uid}-scrim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a1609" stopOpacity="0.38" />
          <stop offset="42%" stopColor="#0a1609" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#081208" stopOpacity="0.62" />
        </linearGradient>
      </defs>

      {/* Deep woodland meadow backdrop + warm sunlight */}
      <rect width="292" height="142" fill={`url(#${uid}-meadow)`} />
      <rect width="292" height="142" fill={`url(#${uid}-sun)`} />

      {/* Subtle isometric meadow checker lines */}
      <g stroke="#8bc85b" strokeOpacity="0.12" strokeWidth="1">
        <path d="M -20 82 L 150 -8 M 10 112 L 210 6 M 54 142 L 268 28 M 120 148 L 306 50" />
        <path d="M 30 -8 L 240 112 M 94 -12 L 298 102 M 164 -10 L 310 72" />
      </g>

      {/* Upper-center mossy stepping stone */}
      <g transform="translate(154, 18)">
        <polygon
          points="0,12 24,0 48,12 24,24"
          fill={`url(#${uid}-tile-top)`}
          stroke="#9ed26f"
          strokeWidth="0.9"
        />
        <polygon points="0,12 24,24 24,34 0,22" fill="#3a6024" />
        <polygon points="48,12 24,24 24,34 48,22" fill="#2c4a1b" />
        {/* Concentric wood-ring detail */}
        <ellipse
          cx="24"
          cy="12"
          rx="11"
          ry="5.5"
          fill="none"
          stroke="#9dd06d"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
      </g>

      {/* Far-right lower stepping tile */}
      <g transform="translate(242, 92)">
        <polygon
          points="0,13 26,0 52,13 26,26"
          fill={`url(#${uid}-tile-top)`}
          stroke="#9ed26f"
          strokeWidth="0.9"
        />
        <polygon points="0,13 26,26 26,38 0,25" fill="#3a6024" />
        <polygon points="52,13 26,26 26,38 52,25" fill="#2c4a1b" />
      </g>

      {/* Cozy woodland tree on left */}
      <g transform="translate(38, 12)">
        <ellipse
          cx="44"
          cy="108"
          rx="36"
          ry="12"
          fill="#0d1b0c"
          opacity="0.48"
        />
        <path d="M 38 64 L 50 64 L 53 106 Q 44 111 35 106 Z" fill="#5e3e22" />
        <path d="M 44 64 L 50 64 L 53 106 Q 48 109 44 108 Z" fill="#442c16" />
        <circle cx="24" cy="48" r="21" fill="#2f5a20" />
        <circle cx="62" cy="50" r="22" fill="#2a511c" />
        <circle cx="43" cy="36" r="26" fill={`url(#${uid}-canopy)`} />
        <ellipse cx="35" cy="24" rx="13" ry="8" fill="#82bd55" opacity="0.28" />
      </g>

      {/* Woodland wooden bench & miniature visitor pawn */}
      <g transform="translate(76, 86)">
        <ellipse cx="32" cy="34" rx="28" ry="8" fill="#0b160a" opacity="0.45" />
        <polygon
          points="2,24 34,8 46,14 14,30"
          fill="#7d522c"
          stroke="#9e6d3d"
          strokeWidth="0.7"
        />
        <polygon points="14,30 46,14 46,20 14,36" fill="#53341a" />
        {/* Miniature companion pawn */}
        <g transform="translate(24, 0)">
          <ellipse
            cx="10"
            cy="24"
            rx="7"
            ry="2.6"
            fill="#2a352a"
            opacity="0.45"
          />
          <path
            d="M 5 23 C 5.5 16 7.5 12 10 12 C 12.5 12 14.5 16 15 23 Z"
            fill="#d9deda"
            stroke="#768078"
            strokeWidth="0.8"
          />
          <circle
            cx="10"
            cy="9.5"
            r="4.6"
            fill="#eef1ee"
            stroke="#768078"
            strokeWidth="0.8"
          />
          {/* Little explorer cap */}
          <path d="M 6 8 C 7 4.8 13 4.8 14 8 Z" fill="#4c84c4" />
        </g>
      </g>

      {/* Tiny meadow wildflowers */}
      <g opacity="0.9">
        <circle cx="118" cy="68" r="2.2" fill="#f7f5da" />
        <circle cx="126" cy="75" r="1.8" fill="#ffe078" />
        <circle cx="120" cy="83" r="1.6" fill="#f7f5da" />
        <circle cx="144" cy="96" r="1.8" fill="#f7f5da" />
      </g>

      {/* Foreground wooden puzzle pedestal */}
      <g transform="translate(178, 60)">
        <ellipse
          cx="36"
          cy="40"
          rx="34"
          ry="15"
          fill="#0b170a"
          opacity="0.52"
        />
        <polygon
          points="0,18 36,0 72,18 36,36"
          fill={`url(#${uid}-wood-top)`}
          stroke="#ecc289"
          strokeWidth="1.1"
        />
        <polygon points="0,18 36,36 36,52 0,34" fill="#824c1b" />
        <polygon points="72,18 36,36 36,52 72,34" fill="#5d3410" />
        <polygon
          points="10,18 36,5.5 62,18 36,30.5"
          fill="none"
          stroke="#f7d6a5"
          strokeOpacity="0.42"
          strokeWidth="1"
        />
      </g>

      {/* Glossy 3D emerald hero pawn */}
      <g transform="translate(188, 12)">
        <ellipse
          cx="26"
          cy="65"
          rx="18"
          ry="6.5"
          fill="#2c1707"
          opacity="0.42"
        />
        <path
          d="M 10 61 C 10 51 16 44.5 19.5 40 L 17.5 34.5 L 34.5 34.5 L 32.5 40 C 36 44.5 42 51 42 61 C 42 65.5 35 68 26 68 C 17 68 10 65.5 10 61 Z"
          fill={`url(#${uid}-pawn)`}
          stroke="#3b641c"
          strokeWidth="1.2"
        />
        <ellipse
          cx="26"
          cy="34"
          rx="11.5"
          ry="4.4"
          fill="#98d65e"
          stroke="#426e20"
          strokeWidth="1.1"
        />
        <circle
          cx="26"
          cy="20"
          r="12.6"
          fill={`url(#${uid}-pawn)`}
          stroke="#3c661d"
          strokeWidth="1.2"
        />
        <ellipse
          cx="20.8"
          cy="15.2"
          rx="4.2"
          ry="5.8"
          transform="rotate(-24 20.8 15.2)"
          fill="#e7fcc9"
          opacity="0.58"
        />
      </g>

      <rect width="292" height="142" fill={`url(#${uid}-scrim)`} />
    </svg>
  );
}

/** Adapter for Friends carousel utility cards (backed by shared 3D icon pack). */
export function FriendActionIcon({
  kind,
  size = 68,
}: {
  kind: 'add' | 'challenge' | 'share';
  size?: number;
}) {
  if (kind === 'add') return <FindFriendsIcon size={size} />;
  if (kind === 'challenge') return <ChallengeHandPawnIcon size={size} />;
  return <ShareQrIcon size={size} />;
}

/** Adapter for Play page centered-row icons (backed by shared 3D icon pack). */
export function PlayModeRowIcon({
  kind,
  size = 28,
}: {
  kind: 'friend' | 'bots' | 'person';
  size?: number;
}) {
  if (kind === 'friend') return <FriendsDuoIcon size={size} />;
  if (kind === 'bots') return <BotMonitorIcon size={size} />;
  return <PassAndPlayPhoneIcon size={size} />;
}
