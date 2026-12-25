import type { NeuralBackendConfig } from './deviceProfile';
import {
  KITTEN_MODEL_BYTES,
  KITTEN_MODEL_FILE,
  KITTEN_MODEL_SHA256,
  KITTEN_REPO,
  KITTEN_REVISION,
  KITTEN_SAMPLE_RATE,
  KITTEN_TOTAL_BYTES,
  KITTEN_VOICES_BYTES,
  KITTEN_VOICES_FILE,
  KITTEN_VOICE_FOR_CURATED,
  buildKittenInputs,
  parseVoicesNpz,
  resolveKittenVoice,
  splitForPhonemizer,
  trimKittenTail,
  type VoiceMatrix,
} from './kittenTts';
import type { SynthesizedAudio, TtsBackend } from './ttsBackend';
import type { KokoroVoiceId } from './voicePreferences';

const CACHE_NAME = 'kitten-tts-nano-0.8-int8';
type Ort = typeof import('onnxruntime-web/wasm');

function fileUrl(file: string): string {
  return `https://huggingface.co/${KITTEN_REPO}/resolve/${KITTEN_REVISION}/${file}`;
}

async function sha256Hex(buffer: ArrayBuffer): Promise<string | null> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return null; // Insecure LAN dev origin: skip, cache stays local.
  const digest = new Uint8Array(await subtle.digest('SHA-256', buffer));
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Downloads a model file with byte-accurate progress and stores it in the
 * Cache API so later visits (and offline use) never touch the network.
 */
async function fetchCached(
  file: string,
  expectedBytes: number,
  onBytes: (loaded: number) => void,
  expectedSha256?: string,
): Promise<ArrayBuffer> {
  const url = fileUrl(file);
  let cache: Cache | undefined;
  try {
    cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(url);
    if (hit) {
      const buffer = await hit.arrayBuffer();
      onBytes(buffer.byteLength);
      return buffer;
    }
  } catch {
    /* Cache API unavailable: fall through to a plain fetch. */
  }

  const response = await fetch(url);
  if (!response.ok || !response.body) {
    throw new Error(`Voice download failed (${response.status})`);
  }
  const reader = response.body.getReader();
  const parts: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    onBytes(Math.min(loaded, expectedBytes));
  }
  const bytes = new Uint8Array(loaded);
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.length;
  }
  if (loaded !== expectedBytes) {
    throw new Error(`Voice download was incomplete (${loaded}/${expectedBytes})`);
  }
  if (expectedSha256) {
    const actual = await sha256Hex(bytes.buffer);
    if (actual && actual !== expectedSha256) {
      throw new Error('Voice download failed its integrity check');
    }
  }
  try {
    await cache?.put(url, new Response(bytes.slice().buffer));
  } catch {
    /* Quota or private browsing: the session still works. */
  }
  return bytes.buffer;
}

/**
 * KittenTTS v0.8 Nano (INT8, ~25 MB, Apache-2.0). Runs on single-threaded
 * WASM, so it needs no cross-origin isolation headers and works on phones.
 */
export class KittenTtsBackend implements TtsBackend {
  readonly engine = 'kitten' as const;
  readonly id = 'kitten-tts-nano-0.8-int8';
  private ort: Ort | null = null;
  private session: import('onnxruntime-web/wasm').InferenceSession | null =
    null;
  private voices: Map<string, VoiceMatrix> | null = null;
  private phonemize:
    | ((text: string, language?: string) => Promise<string[]>)
    | null = null;

  async init(
    _config: NeuralBackendConfig,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    if (this.session && this.voices) {
      onProgress?.(1);
      return;
    }
    this.dispose();

    let modelLoaded = 0;
    let voicesLoaded = 0;
    const report = () =>
      onProgress?.(
        Math.min(0.99, (modelLoaded + voicesLoaded) / KITTEN_TOTAL_BYTES),
      );

    const [ort, phonemizer, modelBytes, voiceBytes] = await Promise.all([
      import('onnxruntime-web/wasm'),
      import('phonemizer'),
      fetchCached(
        KITTEN_MODEL_FILE,
        KITTEN_MODEL_BYTES,
        (n) => {
          modelLoaded = n;
          report();
        },
        KITTEN_MODEL_SHA256,
      ),
      fetchCached(KITTEN_VOICES_FILE, KITTEN_VOICES_BYTES, (n) => {
        voicesLoaded = n;
        report();
      }),
    ]);

    ort.env.wasm.numThreads = 1;
    ort.env.wasm.proxy = false;
    this.ort = ort;
    this.phonemize = phonemizer.phonemize;
    this.voices = parseVoicesNpz(voiceBytes);
    this.session = await ort.InferenceSession.create(
      new Uint8Array(modelBytes),
      { executionProviders: ['wasm'], graphOptimizationLevel: 'all' },
    );
    onProgress?.(1);
  }

  private async toPhonemes(text: string): Promise<string> {
    const phonemize = this.phonemize;
    if (!phonemize) throw new Error('Neural voice model is not initialized');
    let phonemes = '';
    for (const piece of splitForPhonemizer(text)) {
      phonemes += piece.match
        ? piece.text
        : (await phonemize(piece.text, 'en-us')).join(' ');
    }
    return phonemes;
  }

  async synthesize(
    text: string,
    voice: KokoroVoiceId,
    speed: number,
  ): Promise<SynthesizedAudio> {
    const { ort, session, voices } = this;
    if (!ort || !session || !voices) {
      throw new Error('Neural voice model is not initialized');
    }
    const alias = KITTEN_VOICE_FOR_CURATED[voice] ?? 'Leo';
    const matrix = voices.get(resolveKittenVoice(alias));
    if (!matrix) throw new Error(`Voice ${alias} is missing from voices.npz`);

    const inputs = buildKittenInputs(
      text,
      await this.toPhonemes(text),
      alias,
      matrix,
      speed,
    );
    const output = await session.run({
      input_ids: new ort.Tensor('int64', inputs.inputIds, [
        1,
        inputs.inputIds.length,
      ]),
      style: new ort.Tensor('float32', inputs.style, [1, matrix.cols]),
      speed: new ort.Tensor('float32', inputs.speed, [1]),
    });
    const waveform = output[session.outputNames[0]].data as Float32Array;
    return {
      pcm: trimKittenTail(new Float32Array(waveform)),
      sampleRate: KITTEN_SAMPLE_RATE,
    };
  }

  dispose(): void {
    void this.session?.release();
    this.session = null;
    this.voices = null;
    this.phonemize = null;
    this.ort = null;
  }
}
