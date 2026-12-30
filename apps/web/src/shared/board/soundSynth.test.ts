import { describe, expect, it, vi } from 'vitest';
import { isSynthCue, playSynthCue, type SynthCue } from './soundSynth';

function makeMockAudioContext() {
  const oscillators: Array<{
    type: OscillatorType;
    frequency: {
      setValueAtTime: ReturnType<typeof vi.fn>;
      exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    onended: ((event: Event) => void) | null;
  }> = [];
  const bufferSources: Array<{
    buffer: unknown;
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    onended: ((event: Event) => void) | null;
  }> = [];
  const gains: Array<{
    gain: {
      setValueAtTime: ReturnType<typeof vi.fn>;
      linearRampToValueAtTime: ReturnType<typeof vi.fn>;
      exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }> = [];

  const ctx = {
    currentTime: 10,
    sampleRate: 44100,
    destination: {},
    createOscillator: vi.fn(() => {
      const osc = {
        type: 'sine' as OscillatorType,
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null as ((event: Event) => void) | null,
      };
      oscillators.push(osc);
      return osc;
    }),
    createGain: vi.fn(() => {
      const g = {
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
      gains.push(g);
      return g;
    }),
    createBiquadFilter: vi.fn(() => ({
      type: 'bandpass',
      frequency: { setValueAtTime: vi.fn() },
      Q: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createBuffer: vi.fn((_channels: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    })),
    createBufferSource: vi.fn(() => {
      const src = {
        buffer: null as unknown,
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null as ((event: Event) => void) | null,
      };
      bufferSources.push(src);
      return src;
    }),
  } as unknown as AudioContext;

  return { ctx, oscillators, bufferSources, gains };
}

const ALL_SYNTH_CUES: readonly SynthCue[] = [
  'premove',
  'illegal',
  'game-win',
  'game-lose',
  'draw-offer',
  'low-time',
  'puzzle-correct',
  'puzzle-wrong',
  'coin-hit',
  'hop-land',
  'level-up',
  'skill-unlock',
  'scenery-tap',
  'ui-click',
];

describe('soundSynth', () => {
  it('identifies synth cues vs MP3 clips accurately', () => {
    for (const cue of ALL_SYNTH_CUES) {
      expect(isSynthCue(cue)).toBe(true);
    }
    expect(isSynthCue('move')).toBe(false);
    expect(isSynthCue('capture')).toBe(false);
    expect(isSynthCue('game-end')).toBe(false);
  });

  it('schedules and disconnects Web Audio nodes cleanly for every synth cue', () => {
    for (const cue of ALL_SYNTH_CUES) {
      const { ctx, oscillators, bufferSources, gains } = makeMockAudioContext();
      const voices = playSynthCue(ctx, cue);
      expect(voices.length).toBeGreaterThan(0);
      expect(oscillators.length + bufferSources.length).toBe(voices.length);
      for (const osc of oscillators) {
        expect(osc.start).toHaveBeenCalledOnce();
        expect(osc.stop).toHaveBeenCalledOnce();
        osc.onended?.(new Event('ended'));
        expect(osc.disconnect).toHaveBeenCalledOnce();
      }
      for (const src of bufferSources) {
        expect(src.start).toHaveBeenCalledOnce();
        expect(src.stop).toHaveBeenCalledOnce();
        src.onended?.(new Event('ended'));
        expect(src.disconnect).toHaveBeenCalledOnce();
      }
      expect(gains.every((g) => g.disconnect.mock.calls.length === 1)).toBe(
        true,
      );
    }
  });

  it('supports pitch steps for coin-hit and richer arpeggios for tier/prestige level-up', () => {
    const low = makeMockAudioContext();
    playSynthCue(low.ctx, 'coin-hit', { pitchStep: 0 });
    const high = makeMockAudioContext();
    playSynthCue(high.ctx, 'coin-hit', { pitchStep: 2 });
    const lowFreq =
      low.oscillators[0].frequency.setValueAtTime.mock.calls[0][0];
    const highFreq =
      high.oscillators[0].frequency.setValueAtTime.mock.calls[0][0];
    expect(highFreq).toBeGreaterThan(lowFreq);

    const level = makeMockAudioContext();
    const tier = makeMockAudioContext();
    expect(
      playSynthCue(level.ctx, 'level-up', { variant: 'level' }).length,
    ).toBe(4);
    expect(playSynthCue(tier.ctx, 'level-up', { variant: 'tier' }).length).toBe(
      6,
    );
  });

  it('supports all scenery-tap variants and fails safely if AudioContext throws', () => {
    for (const variant of ['cabin', 'pond', 'bench', 'tree'] as const) {
      const { ctx } = makeMockAudioContext();
      expect(
        playSynthCue(ctx, 'scenery-tap', { variant }).length,
      ).toBeGreaterThan(0);
    }
    const brokenCtx = {
      currentTime: 0,
      createOscillator: () => {
        throw new Error('audio failed');
      },
    } as unknown as AudioContext;
    expect(() => playSynthCue(brokenCtx, 'illegal')).not.toThrow();
  });
});
