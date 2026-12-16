import { useCallback, useEffect, useRef } from "react";
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import type { VoiceTake } from "./CadenceTypes";

const SAMPLE_MS = 80;

export class MicDenied extends Error {}

export interface Mic {
  id: string;
  name: string;
}

export interface VoiceRecorder {
  /** Throws MicDenied when the user doesn't allow the microphone. Resolves to the name of the one in use, when it's known. */
  start(onLevel: (db: number) => void): Promise<string | undefined>;
  /** The microphones to choose from. Empty where the system decides, as on phones. */
  mics(): Promise<Mic[]>;
  /** Used from the next recording on, and remembered. */
  chooseMic(id: string): void;
  /** On the web this also takes out background noise, which can take a few seconds for a long take. */
  stop(): Promise<VoiceTake>;
  /** Stops and throws the recording away. Safe to call at any time. */
  cancel(): void;
}

const noMics = async (): Promise<Mic[]> => [];
const noChoice = () => {};

/** Records on iOS and Android. The web version is in useVoiceRecorder.web.ts. */
export function useVoiceRecorder(): VoiceRecorder {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, isMeteringEnabled: true });
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const levels = useRef<number[]>([]);

  const endSampling = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const start = useCallback(
    async (onLevel: (db: number) => void) => {
      if (!(await requestRecordingPermissionsAsync()).granted) throw new MicDenied();
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      levels.current = [];
      recorder.record();
      timer.current = setInterval(() => {
        const db = recorder.getStatus().metering ?? -90;
        levels.current.push(db);
        onLevel(db);
      }, SAMPLE_MS);
      return undefined;
    },
    [recorder]
  );

  const stop = useCallback(async () => {
    endSampling();
    const durationMs = recorder.getStatus().durationMillis;
    await recorder.stop();
    // Otherwise iOS plays the take back through the earpiece.
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    return { uri: recorder.uri, durationMs, levels: levels.current };
  }, [recorder, endSampling]);

  const cancel = useCallback(() => {
    if (!timer.current) return;
    endSampling();
    recorder.stop().catch(() => {});
  }, [recorder, endSampling]);

  // The recorder itself is released by useAudioRecorder.
  useEffect(() => endSampling, [endSampling]);

  return { start, stop, cancel, mics: noMics, chooseMic: noChoice };
}
