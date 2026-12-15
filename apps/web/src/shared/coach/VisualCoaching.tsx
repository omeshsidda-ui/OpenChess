import { useEffect, useState } from 'react';
import type { TeachingMark } from '@openchess/review-engine';
import './visual-coaching.css';

type Layer = 'coach' | 'best';
const key = (layer: Layer) => 'openchess-layer-' + layer;
function enabled(layer: Layer) {
  try {
    return localStorage.getItem(key(layer)) !== 'off';
  } catch {
    return true;
  }
}

export function useVisualCoaching(position: string) {
  const [layers, setLayers] = useState(() => ({
    coach: enabled('coach'),
    best: enabled('best'),
  }));
  const [focus, setFocus] = useState<string>();
  useEffect(() => setFocus(undefined), [position]);
  function toggle(layer: Layer) {
    const on = !layers[layer];
    setLayers({ ...layers, [layer]: on });
    setFocus(undefined);
    try {
      localStorage.setItem(key(layer), on ? 'on' : 'off');
    } catch {
      /* session only */
    }
  }
  return {
    layers,
    toggle,
    focus: layers.coach ? focus : undefined,
    select: (square: string) =>
      setFocus((old) => (old === square ? undefined : square)),
  };
}

export type Visuals = ReturnType<typeof useVisualCoaching> & {
  marks: TeachingMark[];
};

export function LayerOptions({ visuals }: { visuals: Visuals }) {
  return (
    <div className="layer-options">
      {(['coach', 'best'] as const).map((layer) => (
        <label key={layer}>
          <input
            type="checkbox"
            role="switch"
            checked={visuals.layers[layer]}
            onChange={() => visuals.toggle(layer)}
          />
          {layer === 'coach' ? 'Coach marks' : 'Best move arrow'}
        </label>
      ))}
    </div>
  );
}

// Only standalone square references are interactive. SAN, move numbers
// and opening names retain their existing meaning.
export function CoachText({
  text,
  visuals,
}: {
  text: string;
  visuals?: Visuals;
}) {
  if (!visuals?.layers.coach) return <>{text}</>;
  return (
    <>
      {text.split(/\b([a-h][1-8])\b/g).map((part, i) =>
        i % 2 === 0 ? (
          part
        ) : (
          <button
            type="button"
            key={i}
            className="coach-square"
            aria-label={`Highlight ${part}`}
            aria-pressed={visuals.focus === part}
            onClick={() => visuals.select(part)}
          >
            {part}
          </button>
        ),
      )}
    </>
  );
}
