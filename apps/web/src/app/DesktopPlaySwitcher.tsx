import { PLAY_HUB_MODES } from './navConfig';

export type DesktopPlayModeId = 'play-online' | 'play-bots' | 'pass-and-play';

const SHORT_LABELS: Record<DesktopPlayModeId, string> = {
  'play-online': 'Online',
  'play-bots': 'Bots',
  'pass-and-play': 'Pass & Play',
};

export function DesktopPlaySwitcher({
  active,
  onSelect,
}: {
  active: DesktopPlayModeId;
  onSelect: (mode: DesktopPlayModeId) => void;
}) {
  return (
    <div
      className="desktop-play-switcher"
      role="tablist"
      aria-label="Play mode"
    >
      {PLAY_HUB_MODES.map((mode) => (
        <button
          key={mode.id}
          type="button"
          role="tab"
          aria-selected={active === mode.id}
          onClick={() => {
            if (mode.id !== active) onSelect(mode.id);
          }}
        >
          {SHORT_LABELS[mode.id]}
        </button>
      ))}
    </div>
  );
}
