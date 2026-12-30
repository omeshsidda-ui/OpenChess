export type SynthCue =
  | 'premove'
  | 'illegal'
  | 'game-win'
  | 'game-lose'
  | 'draw-offer'
  | 'low-time'
  | 'puzzle-correct'
  | 'puzzle-wrong'
  | 'coin-hit'
  | 'hop-land'
  | 'level-up'
  | 'skill-unlock'
  | 'scenery-tap'
  | 'ui-click';

export type SceneryVariant = 'cabin' | 'pond' | 'bench' | 'tree';
export type LevelUpVariant = 'level' | 'tier' | 'prestige';

export interface SoundPlayOptions {
  pitchStep?: number;
  variant?: LevelUpVariant | SceneryVariant;
}

const SYNTH_CUES = new Set<string>([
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
]);

export function isSynthCue(cue: string): cue is SynthCue {
  return SYNTH_CUES.has(cue);
}

const MIN_GAIN = 0.0001;

interface ToneSpec {
  type: OscillatorType;
  freqStart: number;
  freqEnd?: number;
  delay?: number;
  duration: number;
  peakGain: number;
  attack?: number;
}

function scheduleTone(
  ctx: AudioContext,
  now: number,
  spec: ToneSpec,
  voices: AudioScheduledSourceNode[],
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = now + (spec.delay ?? 0);
  const attack = Math.min(spec.attack ?? 0.006, spec.duration * 0.4);
  const end = start + spec.duration;
  const peak = Math.max(MIN_GAIN, Math.min(0.42, spec.peakGain));

  osc.type = spec.type;
  osc.frequency.setValueAtTime(spec.freqStart, start);
  if (spec.freqEnd !== undefined && spec.freqEnd !== spec.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, spec.freqEnd), end);
  }

  gain.gain.setValueAtTime(MIN_GAIN, start);
  gain.gain.linearRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(MIN_GAIN, end);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
    } catch {
      /* Ignore disconnect errors on closed contexts. */
    }
  };
  osc.start(start);
  osc.stop(end + 0.01);
  voices.push(osc);
}

function scheduleNoiseBurst(
  ctx: AudioContext,
  now: number,
  {
    delay = 0,
    duration,
    peakGain,
    filterType,
    filterFreq,
    filterQ = 2,
  }: {
    delay?: number;
    duration: number;
    peakGain: number;
    filterType: BiquadFilterType;
    filterFreq: number;
    filterQ?: number;
  },
  voices: AudioScheduledSourceNode[],
): void {
  if (
    typeof ctx.createBuffer !== 'function' ||
    typeof ctx.createBufferSource !== 'function'
  ) {
    return;
  }
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  // Deterministic linear-congruential noise so output is crisp and reproducible.
  let seed = 0x51a7c3;
  for (let i = 0; i < length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  const start = now + delay;
  const end = start + duration;
  const peak = Math.max(MIN_GAIN, Math.min(0.35, peakGain));

  gain.gain.setValueAtTime(MIN_GAIN, start);
  gain.gain.linearRampToValueAtTime(
    peak,
    start + Math.min(0.004, duration * 0.3),
  );
  gain.gain.exponentialRampToValueAtTime(MIN_GAIN, end);

  let filter: BiquadFilterNode | null = null;
  if (typeof ctx.createBiquadFilter === 'function') {
    filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, start);
    filter.Q.setValueAtTime(filterQ, start);
    src.connect(filter);
    filter.connect(gain);
  } else {
    src.connect(gain);
  }
  gain.connect(ctx.destination);
  src.onended = () => {
    try {
      src.disconnect();
      filter?.disconnect();
      gain.disconnect();
    } catch {
      /* Ignore disconnect errors on closed contexts. */
    }
  };
  src.start(start);
  src.stop(end + 0.01);
  voices.push(src);
}

/**
 * Synthesizes an original, zero-asset Web Audio micro-cue.
 * Returns every scheduled source node so the mixer can track & cancel active voices.
 */
export function playSynthCue(
  ctx: AudioContext,
  cue: SynthCue,
  options?: SoundPlayOptions,
): AudioScheduledSourceNode[] {
  const voices: AudioScheduledSourceNode[] = [];
  const now = ctx.currentTime;

  try {
    switch (cue) {
      case 'premove':
        scheduleNoiseBurst(
          ctx,
          now,
          {
            duration: 0.032,
            peakGain: 0.22,
            filterType: 'bandpass',
            filterFreq: 1450,
            filterQ: 4.2,
          },
          voices,
        );
        scheduleTone(
          ctx,
          now,
          {
            type: 'sine',
            freqStart: 540,
            freqEnd: 270,
            duration: 0.026,
            peakGain: 0.14,
          },
          voices,
        );
        break;

      case 'illegal':
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 155,
            freqEnd: 88,
            duration: 0.078,
            peakGain: 0.22,
          },
          voices,
        );
        break;

      case 'game-win':
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 523.25,
            duration: 0.16,
            peakGain: 0.22,
          },
          voices,
        );
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 659.25,
            delay: 0.075,
            duration: 0.18,
            peakGain: 0.24,
          },
          voices,
        );
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 783.99,
            delay: 0.15,
            duration: 0.28,
            peakGain: 0.26,
          },
          voices,
        );
        scheduleTone(
          ctx,
          now,
          {
            type: 'sine',
            freqStart: 1046.5,
            delay: 0.155,
            duration: 0.29,
            peakGain: 0.12,
          },
          voices,
        );
        break;

      case 'game-lose':
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 329.63,
            freqEnd: 311.13,
            duration: 0.18,
            peakGain: 0.2,
          },
          voices,
        );
        scheduleTone(
          ctx,
          now,
          {
            type: 'sine',
            freqStart: 261.63,
            freqEnd: 246.94,
            delay: 0.12,
            duration: 0.26,
            peakGain: 0.22,
          },
          voices,
        );
        break;

      case 'draw-offer':
        scheduleTone(
          ctx,
          now,
          {
            type: 'sine',
            freqStart: 659.25,
            duration: 0.095,
            peakGain: 0.18,
          },
          voices,
        );
        scheduleTone(
          ctx,
          now,
          {
            type: 'sine',
            freqStart: 880,
            delay: 0.085,
            duration: 0.135,
            peakGain: 0.2,
          },
          voices,
        );
        break;

      case 'low-time':
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 987.77,
            freqEnd: 880,
            duration: 0.045,
            peakGain: 0.25,
          },
          voices,
        );
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 987.77,
            freqEnd: 880,
            delay: 0.135,
            duration: 0.045,
            peakGain: 0.25,
          },
          voices,
        );
        break;

      case 'puzzle-correct':
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 783.99,
            duration: 0.11,
            peakGain: 0.22,
          },
          voices,
        );
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 1318.51,
            delay: 0.072,
            duration: 0.19,
            peakGain: 0.24,
          },
          voices,
        );
        break;

      case 'puzzle-wrong':
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 311.13,
            freqEnd: 280,
            duration: 0.08,
            peakGain: 0.22,
          },
          voices,
        );
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 220,
            freqEnd: 196,
            delay: 0.068,
            duration: 0.1,
            peakGain: 0.2,
          },
          voices,
        );
        break;

      case 'coin-hit': {
        const step = Math.max(
          0,
          Math.min(3, Math.floor(options?.pitchStep ?? 0)),
        );
        const freqs = [880, 1108.73, 1318.51, 1567.98];
        const base = freqs[step];
        scheduleTone(
          ctx,
          now,
          {
            type: 'sine',
            freqStart: base,
            duration: 0.15,
            peakGain: 0.2,
          },
          voices,
        );
        scheduleTone(
          ctx,
          now,
          {
            type: 'sine',
            freqStart: base * 2,
            duration: 0.09,
            peakGain: 0.08,
          },
          voices,
        );
        break;
      }

      case 'hop-land':
        scheduleTone(
          ctx,
          now,
          {
            type: 'sine',
            freqStart: 220,
            freqEnd: 105,
            duration: 0.068,
            peakGain: 0.24,
          },
          voices,
        );
        scheduleTone(
          ctx,
          now,
          {
            type: 'triangle',
            freqStart: 420,
            freqEnd: 520,
            delay: 0.025,
            duration: 0.042,
            peakGain: 0.1,
          },
          voices,
        );
        break;

      case 'level-up': {
        const isBig =
          options?.variant === 'tier' || options?.variant === 'prestige';
        const notes = isBig
          ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
          : [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          const isLast = idx === notes.length - 1;
          scheduleTone(
            ctx,
            now,
            {
              type: isLast ? 'sine' : 'triangle',
              freqStart: freq,
              delay: idx * 0.068,
              duration: isLast ? 0.34 : 0.14,
              peakGain: isLast ? 0.24 : 0.2,
            },
            voices,
          );
        });
        break;
      }

      case 'skill-unlock':
        [587.33, 739.99, 880].forEach((freq, idx) => {
          scheduleTone(
            ctx,
            now,
            {
              type: 'sine',
              freqStart: freq,
              delay: idx * 0.06,
              duration: idx === 2 ? 0.22 : 0.12,
              peakGain: 0.2,
            },
            voices,
          );
        });
        break;

      case 'scenery-tap': {
        const kind = options?.variant ?? 'cabin';
        if (kind === 'pond') {
          scheduleTone(
            ctx,
            now,
            {
              type: 'sine',
              freqStart: 340,
              freqEnd: 740,
              duration: 0.11,
              peakGain: 0.18,
            },
            voices,
          );
        } else if (kind === 'bench') {
          scheduleTone(
            ctx,
            now,
            {
              type: 'triangle',
              freqStart: 280,
              freqEnd: 540,
              duration: 0.085,
              peakGain: 0.18,
            },
            voices,
          );
          scheduleTone(
            ctx,
            now,
            {
              type: 'sine',
              freqStart: 540,
              freqEnd: 410,
              delay: 0.075,
              duration: 0.085,
              peakGain: 0.14,
            },
            voices,
          );
        } else if (kind === 'tree') {
          scheduleNoiseBurst(
            ctx,
            now,
            {
              duration: 0.13,
              peakGain: 0.14,
              filterType: 'highpass',
              filterFreq: 2400,
              filterQ: 1.2,
            },
            voices,
          );
          scheduleTone(
            ctx,
            now,
            {
              type: 'sine',
              freqStart: 310,
              freqEnd: 180,
              delay: 0.06,
              duration: 0.07,
              peakGain: 0.16,
            },
            voices,
          );
        } else {
          // Cabin warm wooden chime
          [523.25, 659.25, 1046.5].forEach((freq, idx) => {
            scheduleTone(
              ctx,
              now,
              {
                type: 'sine',
                freqStart: freq,
                delay: idx * 0.055,
                duration: 0.16,
                peakGain: 0.15,
              },
              voices,
            );
          });
        }
        break;
      }

      case 'ui-click':
        scheduleTone(
          ctx,
          now,
          {
            type: 'sine',
            freqStart: 1500,
            freqEnd: 950,
            duration: 0.018,
            peakGain: 0.1,
          },
          voices,
        );
        break;
    }
  } catch {
    /* Audio synthesis is purely progressive enhancement. */
  }

  return voices;
}
