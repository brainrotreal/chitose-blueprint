import React, { useEffect, useMemo, useRef, useState } from "react";
import { createAudioPlayer } from "expo-audio";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { SheetScreen } from "../../components/ui/SheetScreen";
import { GradeCard } from "../../components/work/GradeCard";
import { WorkService } from "../../services/WorkService";
import type { WorkItem } from "../../ai/saku/SakuWork";
import { describeTake, gradeTake, measure } from "./cadenceMetrics";
import { wordsIn } from "./cadenceScripts";
import type { CadenceExercise, VoiceTake } from "./CadenceTypes";
import { MicDenied, useVoiceRecorder } from "./useVoiceRecorder";

const MAX_MS = 120_000;

interface RecordSheetProps {
  visible: boolean;
  uid?: string;
  exercise: CadenceExercise;
  onClose: () => void;
  onChanged: () => void;
  onNext: () => void;
}

type Phase = "ready" | "starting" | "recording" | "recorded" | "saving" | "done";

/** Which line the reader should be on after `ms`, at the middle of the target pace. */
function lineAt(x: CadenceExercise, ms: number): number {
  const msPerWord = 60_000 / ((x.pace[0] + x.pace[1]) / 2);
  let end = 0;
  for (let i = 0; i < x.lines.length; i++) {
    end += x.lines[i].split(/\s+/).length * msPerWord;
    if (ms < end) return i;
  }
  return x.lines.length - 1;
}

export function RecordSheet({ visible, uid, exercise, onClose, onChanged, onNext }: RecordSheetProps) {
  const work = useMemo(() => new WorkService(), []);
  const { start, stop, cancel } = useVoiceRecorder();

  const [phase, setPhase] = useState<Phase>("ready");
  const [level, setLevel] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [guide, setGuide] = useState(true);
  const [take, setTake] = useState<VoiceTake | null>(null);
  const [item, setItem] = useState<WorkItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const startedAt = useRef(0);
  const shown = useRef(false);
  const workId = useRef<string | null>(null);
  const player = useRef<ReturnType<typeof createAudioPlayer> | null>(null);
  const [playing, setPlaying] = useState(false);

  function stopPlayback() {
    player.current?.remove();
    player.current = null;
    setPlaying(false);
  }

  // A fresh start whenever the sheet opens, closes or moves to another script.
  useEffect(() => {
    shown.current = visible;
    setPhase("ready");
    setTake(null);
    setItem(null);
    setNotice(null);
    workId.current = null;
    return () => {
      shown.current = false;
      cancel();
      stopPlayback();
    };
  }, [visible, exercise.id, cancel]);

  useEffect(() => {
    if (phase !== "recording") return;
    const timer = setInterval(() => {
      const ms = Date.now() - startedAt.current;
      setElapsed(ms);
      if (ms >= MAX_MS) finish();
    }, 200);
    return () => clearInterval(timer);
  }, [phase]);

  async function record() {
    stopPlayback();
    setNotice(null);
    setTake(null);
    setPhase("starting");
    workId.current = null;
    try {
      // -60 dB reads as silence, -10 dB as loud.
      await start((db) => setLevel(Math.max(0, Math.min(100, (db + 60) * 2))));
      if (!shown.current) return cancel(); // closed while the permission prompt was open
      startedAt.current = Date.now();
      setElapsed(0);
      setPhase("recording");
    } catch (e) {
      console.warn("[Cadence] recording failed", e);
      setPhase("ready");
      setNotice(
        e instanceof MicDenied
          ? "I need the microphone to hear you. Allow it for this app in your browser or phone settings, then try again."
          : "Couldn't start recording. Check that a microphone is connected and that no other app is using it."
      );
    }
  }

  async function finish() {
    try {
      setTake(await stop());
      setPhase("recorded");
    } catch (e) {
      console.warn("[Cadence] stop failed", e);
      setPhase("ready");
      setNotice("The recording was lost. Try once more.");
    }
  }

  function togglePlayback() {
    if (playing) return stopPlayback();
    if (!take?.uri) return;
    const p = createAudioPlayer(take.uri);
    player.current = p;
    p.addListener("playbackStatusUpdate", (s) => {
      if (s.didJustFinish && player.current === p) stopPlayback();
    });
    p.play();
    setPlaying(true);
  }

  async function grade() {
    if (!uid || !take) return;
    const measured = measure(take, wordsIn(exercise));
    if (typeof measured === "string") {
      setNotice(measured);
      return;
    }
    stopPlayback();
    setNotice(null);
    setPhase("saving");
    try {
      workId.current ??= work.newId(uid, "cadence");
      const saved = await work.save(uid, workId.current, {
        module: "cadence",
        promptId: exercise.id,
        title: exercise.title,
        promptText: exercise.lines.join("\n"),
        userText: describeTake(exercise, measured),
      });
      setItem(await work.finish(uid, saved, gradeTake(exercise, measured)));
      setPhase("done");
      onChanged();
    } catch (e) {
      console.warn("[Cadence] save failed", e);
      setPhase("recorded");
      setNotice("Couldn't save this take. It's still here, so try again in a moment.");
    }
  }

  const current = phase === "recording" && guide ? lineAt(exercise, elapsed) : -1;
  const clock = `${Math.floor(elapsed / 60_000)}:${String(Math.floor(elapsed / 1000) % 60).padStart(2, "0")}`;

  const footer =
    phase === "done" ? (
      <HStack className="justify-between">
        <Button action="primary" variant="outline" onPress={() => setPhase("ready")}>
          <ButtonText>Read it again</ButtonText>
        </Button>
        <Button action="secondary" onPress={onNext}>
          <ButtonText>Next script</ButtonText>
        </Button>
      </HStack>
    ) : phase === "recorded" || phase === "saving" ? (
      <HStack className="justify-between">
        <HStack className="gap-3">
          <Button action="primary" variant="outline" onPress={record} isDisabled={phase === "saving"}>
            <ButtonText>Redo</ButtonText>
          </Button>
          <Button action="primary" variant="outline" onPress={togglePlayback} isDisabled={!take?.uri || phase === "saving"}>
            <ButtonText>{playing ? "Stop" : "Listen"}</ButtonText>
          </Button>
        </HStack>
        <Button action="secondary" onPress={grade} isDisabled={!uid || phase === "saving"}>
          <ButtonText>{phase === "saving" ? "Saving..." : "Measure it"}</ButtonText>
        </Button>
      </HStack>
    ) : (
      <HStack className="justify-between items-center">
        {phase === "recording" ? (
          <Text className="text-typography-950">{clock}</Text>
        ) : (
          <Button action="primary" variant="outline" onPress={() => setGuide((g) => !g)}>
            <ButtonText>{guide ? "Pace guide on" : "Pace guide off"}</ButtonText>
          </Button>
        )}
        <Button action="secondary" onPress={phase === "recording" ? finish : record} isDisabled={!uid || phase === "starting"}>
          <ButtonText>{phase === "recording" ? "Stop" : phase === "starting" ? "Starting..." : "Record"}</ButtonText>
        </Button>
      </HStack>
    );

  return (
    <SheetScreen
      visible={visible}
      title={exercise.title}
      subtitle={phase === "done" ? "Saved to your past recordings" : `${wordsIn(exercise)} words • ${exercise.pace[0]} to ${exercise.pace[1]} words a minute`}
      page={phase === "done" ? "done" : exercise.id}
      onClose={onClose}
      footer={footer}
    >
      <VStack space="lg">
        {notice ? (
          <Card className="p-4 bg-background-100">
            <Text className="text-typography-950">{notice}</Text>
          </Card>
        ) : null}

        {phase === "done" && item?.grade ? (
          <>
            <GradeCard grade={item.grade} xpAwarded={item.xpAwarded} />
            <Text className="text-typography-700 leading-6">{item.userText}</Text>
          </>
        ) : (
          <>
            {phase === "recording" ? (
              <View className="h-2 bg-background-200 rounded-full overflow-hidden">
                <View className="h-2 bg-primary-500 rounded-full" style={{ width: `${level}%` }} />
              </View>
            ) : (
              <Text className="text-typography-700">{exercise.tip}</Text>
            )}
            <VStack space="md">
              {exercise.lines.map((line, i) => (
                <Text
                  key={i}
                  className={`text-xl leading-8 ${current === -1 || current === i ? "text-typography-950" : "text-typography-500"}`}
                >
                  {line}
                </Text>
              ))}
            </VStack>
            <Text className="text-xs text-typography-600">
              Read the whole script once and pause after each line. The recording stays on this device. Only the measurements are saved.
            </Text>
          </>
        )}
      </VStack>
    </SheetScreen>
  );
}
