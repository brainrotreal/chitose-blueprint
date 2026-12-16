import { useCallback, useEffect, useRef } from "react";
import type { VoiceTake } from "./CadenceTypes";
import type { Mic, VoiceRecorder } from "./useVoiceRecorder";

const SAMPLE_MS = 80;
const MIC_KEY = "cadence.mic";

export class MicDenied extends Error {}

// The project's TypeScript setup has no browser types.
const web = globalThis as any;

// Storage can be blocked, for example in private windows. The default microphone is used then.
const savedMic = (): string | null => {
  try {
    return web.localStorage.getItem(MIC_KEY);
  } catch {
    return null;
  }
};

async function openMic(media: any) {
  // Automatic gain would flatten exactly what is being measured.
  const audio = { autoGainControl: false, echoCancellation: false, noiseSuppression: false };
  const id = savedMic();
  try {
    return await media.getUserMedia({ audio: id ? { ...audio, deviceId: { exact: id } } : audio });
  } catch (e: any) {
    if (e?.name === "NotAllowedError" || e?.name === "SecurityError") throw new MicDenied();
    if (!id) throw e;
    // The chosen microphone was unplugged.
    return media.getUserMedia({ audio });
  }
}

/** The take without background noise, or null when it has to be used as it was recorded. */
async function clean(recording: any): Promise<Pick<VoiceTake, "durationMs" | "levels"> & { audio: any } | null> {
  try {
    // Loaded on first use, so the rest of the app doesn't carry it.
    const { RATE, levelsOf, removeNoise, toWav } = await import("./noiseReduction");
    const decoder = new web.OfflineAudioContext(1, 1, RATE);
    const sound = await decoder.decodeAudioData(await recording.arrayBuffer());
    const pcm = await removeNoise(sound.getChannelData(0));
    if (!pcm) return null;
    return { durationMs: (pcm.length / RATE) * 1000, levels: levelsOf(pcm), audio: new web.Blob([toWav(pcm)], { type: "audio/wav" }) };
  } catch (e) {
    console.warn("[Cadence] noise reduction failed", e);
    return null;
  }
}

interface Session {
  recorder: any;
  context: any;
  stream: any;
  timer: ReturnType<typeof setInterval>;
  chunks: any[];
  levels: number[];
  startedAt: number;
}

/**
 * Records in the browser. expo-audio's web recorder doesn't report loudness,
 * so this reads it from the same microphone stream with an AnalyserNode.
 */
export function useVoiceRecorder(): VoiceRecorder {
  const session = useRef<Session | null>(null);
  const lastUri = useRef<string | null>(null);

  const release = useCallback((s: Session) => {
    clearInterval(s.timer);
    s.stream.getTracks().forEach((t: any) => t.stop());
    s.context.close().catch(() => {});
    session.current = null;
  }, []);

  const start = useCallback(async (onLevel: (db: number) => void) => {
    const media = web.navigator?.mediaDevices;
    if (!media || !web.MediaRecorder) throw new Error("This browser can't record audio");
    const stream = await openMic(media);
    const context = new web.AudioContext();
    await context.resume();
    const analyser = context.createAnalyser();
    analyser.fftSize = 4096;
    const source = context.createMediaStreamSource(stream);
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);

    // Recorded untouched. Noise reduction evens out the loudness afterwards.
    const recorder = new web.MediaRecorder(stream, { audioBitsPerSecond: 128_000 });
    const chunks: any[] = [];
    const levels: number[] = [];
    recorder.ondataavailable = (e: any) => chunks.push(e.data);
    recorder.start();
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const x of samples) sum += x * x;
      const db = 20 * Math.log10(Math.sqrt(sum / samples.length) || 1e-5);
      levels.push(db);
      onLevel(db);
    }, SAMPLE_MS);
    session.current = { recorder, context, stream, timer, chunks, levels, startedAt: Date.now() };
    return stream.getAudioTracks()[0]?.label || undefined;
  }, []);

  const mics = useCallback(async (): Promise<Mic[]> => {
    const all: any[] = (await web.navigator?.mediaDevices?.enumerateDevices()) ?? [];
    // Windows lists its default devices a second time under these two ids.
    return all
      .filter((d) => d.kind === "audioinput" && d.label && d.deviceId !== "default" && d.deviceId !== "communications")
      .map((d) => ({ id: d.deviceId, name: d.label }));
  }, []);

  const chooseMic = useCallback((id: string) => {
    try {
      web.localStorage.setItem(MIC_KEY, id);
    } catch {}
  }, []);

  const stop = useCallback(async (): Promise<VoiceTake> => {
    const s = session.current;
    if (!s) throw new Error("Not recording");
    const durationMs = Date.now() - s.startedAt;
    clearInterval(s.timer);
    await new Promise<void>((resolve) => {
      s.recorder.onstop = () => resolve();
      s.recorder.stop();
    });
    release(s);
    if (lastUri.current) web.URL.revokeObjectURL(lastUri.current);
    const recording = new web.Blob(s.chunks, { type: s.recorder.mimeType });
    const cleaned = await clean(recording);
    lastUri.current = web.URL.createObjectURL(cleaned?.audio ?? recording);
    return {
      uri: lastUri.current,
      durationMs: cleaned?.durationMs ?? durationMs,
      levels: cleaned?.levels ?? s.levels,
      cleaned: !!cleaned,
    };
  }, [release]);

  const cancel = useCallback(() => {
    const s = session.current;
    if (!s) return;
    if (s.recorder.state !== "inactive") s.recorder.stop();
    release(s);
  }, [release]);

  useEffect(
    () => () => {
      cancel();
      if (lastUri.current) web.URL.revokeObjectURL(lastUri.current);
    },
    [cancel]
  );

  return { start, stop, cancel, mics, chooseMic };
}
