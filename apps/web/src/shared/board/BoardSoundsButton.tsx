import { Volume2, VolumeX } from 'lucide-react';
import type { BoardSoundsApi } from './boardSounds';

export type BoardSoundsControl = {
  enabled: boolean;
  toggle: () => void;
} & Partial<BoardSoundsApi>;

export function BoardSoundsButton({
  sounds,
  className,
  showLabel,
}: {
  sounds: BoardSoundsControl;
  className?: string;
  showLabel?: boolean;
}) {
  const Icon = sounds.enabled ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      data-board-sounds-toggle
      className={className}
      aria-label="Board sounds"
      aria-pressed={sounds.enabled}
      title={sounds.enabled ? 'Mute board sounds' : 'Enable board sounds'}
      onClick={sounds.toggle}
    >
      <Icon size={17} aria-hidden="true" /> {showLabel && 'Board sounds'}
    </button>
  );
}
