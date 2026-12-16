import { useCallback, useEffect, useRef } from "react";
import type { VoiceTake } from "./CadenceTypes";
import type { VoiceRecorder } from "./useVoiceRecorder";

const SAMPLE_MS = 80;

export class MicDenied extends Error {}

// The project's TypeScript setup has no browser types.
const web = globalThis as any;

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
    let stream: any;
    try {
      // Automatic gain would flatten exactly what is being measured.
      stream = await media.getUserMedia({ audio: { autoGainControl: false, echoCancellation: false, noiseSuppression: false } });
    } catch (e: any) {
      if (e?.name === "NotAllowedError" || e?.name === "SecurityError") throw new MicDenied();
      throw e;
    }
    const context = new web.AudioContext();
    await context.resume();
    const analyser = context.createAnalyser();
    analyser.fftSize = 4096;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);

    const recorder = new web.MediaRecorder(stream);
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
    lastUri.current = web.URL.createObjectURL(new web.Blob(s.chunks, { type: s.recorder.mimeType }));
    return { uri: lastUri.current, durationMs, levels: s.levels };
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

  return { start, stop, cancel };
}
