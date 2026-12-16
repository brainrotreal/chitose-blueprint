// Takes background noise out of a recording, on the device. No audio APIs, no React.
import { RNNOISE_WASM } from "./rnnoiseWasm";

/** What RNNoise was trained on. */
export const RATE = 48_000;
const LEVEL_SAMPLES = RATE * 0.08;
/** The loud parts are brought to this level, because RNNoise misses voices that arrive very quietly. */
const TARGET_DB = -20;
/** Quieter than this there is no signal to work with. */
const SILENT_DB = -80;
/** How sure RNNoise must be that a moment holds a voice, and for how long in all. */
const VOICE_CHANCE = 0.6;
const MIN_VOICE_MS = 2000;
/** Moments with no likely voice this close by are turned right down. That removes what RNNoise leaves of clicks and typing. */
const GAP_CHANCE = 0.4;
const NEARBY_FRAMES = 8;
const GAP_GAIN = 0.03;

const web = globalThis as any;

const toDb = (rms: number) => 20 * Math.log10(rms || 1e-5);

/** Loudness in dBFS, one value for every 80 ms. */
export function levelsOf(pcm: Float32Array): number[] {
  const levels: number[] = [];
  for (let i = 0; i + LEVEL_SAMPLES <= pcm.length; i += LEVEL_SAMPLES) {
    let sum = 0;
    for (let j = i; j < i + LEVEL_SAMPLES; j++) sum += pcm[j] * pcm[j];
    levels.push(toDb(Math.sqrt(sum / LEVEL_SAMPLES)));
  }
  return levels;
}

const loudest = (levels: number[]) => [...levels].sort((a, b) => a - b)[Math.floor(levels.length * 0.95)] ?? -100;

/** Brings the loud parts to TARGET_DB. Peaks are rounded off instead of cut. */
function normalise(pcm: Float32Array): Float32Array {
  const gain = 10 ** ((TARGET_DB - loudest(levelsOf(pcm))) / 20);
  return pcm.map((x) => {
    const y = x * gain;
    const size = Math.abs(y);
    return size <= 0.7 ? y : Math.sign(y) * (0.7 + 0.3 * Math.tanh((size - 0.7) / 0.3));
  });
}

async function load() {
  const bytes = Uint8Array.from(web.atob(RNNOISE_WASM), (c: string) => c.charCodeAt(0));
  let x: any;
  const { instance } = await web.WebAssembly.instantiate(bytes, {
    env: {
      // Must return nothing: WebAssembly would convert a returned array to a number, which takes a second for each call.
      emscripten_memcpy_big: (to: number, from: number, n: number) => {
        new Uint8Array(x.memory.buffer).copyWithin(to, from, from + n);
      },
      // It never needs more memory than it starts with.
      emscripten_resize_heap: () => 0,
      __assert_fail: () => {
        throw new Error("RNNoise failed");
      },
    },
  });
  x = instance.exports;
  x.__wasm_call_ctors();
  x.emscripten_stack_init();
  return x;
}

/**
 * The recording without its background noise, or null when there's no voice in it to keep.
 * `pcm` is one channel at RATE.
 */
export async function removeNoise(pcm: Float32Array): Promise<Float32Array | null> {
  if (loudest(levelsOf(pcm)) < SILENT_DB) return null;
  const input = normalise(pcm);
  const out = new Float32Array(pcm.length);
  const x = await load();
  const size: number = x.rnnoise_get_frame_size();
  const state = x.rnnoise_create(0);
  const buffer = x.malloc(size * 4);
  if (!state || !buffer) throw new Error("RNNoise couldn't start");
  const frame = new Float32Array(x.memory.buffer, buffer, size);
  const chances: number[] = [];
  let breathe = Date.now();
  // The whole instance is dropped afterwards, so nothing has to be freed.
  for (let i = 0; i + size <= input.length; i += size) {
    // RNNoise counts in 16-bit steps.
    for (let j = 0; j < size; j++) frame[j] = input[i + j] * 32768;
    chances.push(x.rnnoise_process_frame(state, buffer, buffer));
    for (let j = 0; j < size; j++) out[i + j] = frame[j] / 32768;
    if (Date.now() - breathe > 30) {
      await new Promise<void>((r) => setTimeout(() => r(), 0)); // keeps the screen responsive
      breathe = Date.now();
    }
  }
  const voiceMs = (chances.filter((c) => c > VOICE_CHANCE).length * size * 1000) / RATE;
  if (voiceMs < MIN_VOICE_MS) return null;

  let gain = 1;
  for (let f = 0; f < chances.length; f++) {
    const nearby = chances.slice(Math.max(0, f - NEARBY_FRAMES), f + NEARBY_FRAMES + 1);
    const wanted = Math.max(...nearby) > GAP_CHANCE ? 1 : GAP_GAIN;
    // Fades over one frame, so the change doesn't click.
    const step = (wanted - gain) / size;
    for (let j = 0; j < size; j++) out[f * size + j] *= gain += step;
    gain = wanted;
  }
  return normalise(out);
}

/** One channel of 16-bit sound as a WAV file. */
export function toWav(pcm: Float32Array): ArrayBuffer {
  const file = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(file);
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  v.setUint32(4, 36 + pcm.length * 2, true);
  text(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  text(36, "data");
  v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
  return file;
}
