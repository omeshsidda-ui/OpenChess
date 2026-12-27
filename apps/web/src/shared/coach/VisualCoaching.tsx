import { useState, useSyncExternalStore } from 'react';
import type { TeachingMark } from '@openchess/review-engine';
import './visual-coaching.css';

type Layer = 'coach' | 'best';
type LayerState = { coach: boolean; best: boolean };
const key = (layer: Layer) => 'openchess-layer-' + layer;
const layerListeners = new Set<() => void>();
let cachedLayers: LayerState | null = null;

function readLayer(layer: Layer) {
  try {
    return localStorage.getItem(key(layer)) !== 'off';
  } catch {
    return true;
  }
}

export function getVisualLayerState(): LayerState {
  if (!cachedLayers) {
    cachedLayers = { coach: readLayer('coach'), best: readLayer('best') };
  }
  return cachedLayers;
}

export function toggleVisualLayer(layer: Layer): void {
  const current = getVisualLayerState();
  const on = !current[layer];
  setVisualLayers({ ...current, [layer]: on });
}

export function setVisualLayers(next: LayerState): void {
  const current = getVisualLayerState();
  if (current.coach === next.coach && current.best === next.best) return;
  cachedLayers = { coach: next.coach, best: next.best };
  try {
    localStorage.setItem(key('coach'), next.coach ? 'on' : 'off');
    localStorage.setItem(key('best'), next.best ? 'on' : 'off');
  } catch {
    /* session only */
  }
  for (const listener of layerListeners) listener();
}

function subscribeLayers(listener: () => void): () => void {
  layerListeners.add(listener);
  return () => layerListeners.delete(listener);
}

const DEFAULT_LAYERS: LayerState = { coach: true, best: true };

export function useVisualLayers() {
  const layers = useSyncExternalStore(
    subscribeLayers,
    getVisualLayerState,
    () => DEFAULT_LAYERS,
  );
  return { layers, toggle: toggleVisualLayer };
}

export function useVisualCoaching(position: string) {
  const { layers, toggle: toggleGlobal } = useVisualLayers();
  const [focusState, setFocusState] = useState<{
    position: string;
    square: string;
  }>();
  const focus =
    focusState?.position === position ? focusState.square : undefined;
  function toggle(layer: Layer) {
    toggleGlobal(layer);
    setFocusState(undefined);
  }
  return {
    layers,
    toggle,
    focus: layers.coach ? focus : undefined,
    select: (square: string) =>
      setFocusState((old) =>
        old?.position === position && old.square === square
          ? undefined
          : { position, square },
      ),
  };
}

export type Visuals = ReturnType<typeof useVisualCoaching> & {
  marks: TeachingMark[];
};

export function LayerOptions({
  visuals,
}: {
  visuals?: Pick<Visuals, 'layers' | 'toggle'>;
}) {
  const fallback = useVisualLayers();
  const active = visuals ?? fallback;
  return (
    <div className="layer-options">
      {(['coach', 'best'] as const).map((layer) => (
        <label key={layer}>
          <input
            type="checkbox"
            role="switch"
            checked={active.layers[layer]}
            onChange={() => active.toggle(layer)}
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
