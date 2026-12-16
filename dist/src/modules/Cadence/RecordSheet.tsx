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
import { DEAD_MIC_DB, describeTake, gradeTake, measure } from "./cadenceMetrics";
import { wordsIn } from "./cadenceScripts";
import type { CadenceExercise, VoiceTake } from "./CadenceTypes";
import { Mic, MicDenied, useVoiceRecorder } from "./useVoiceRecorder";

const MAX_MS = 120_000;
/** Long enough to have started speaking. */
const LISTEN_MS = 3000;
/** A voice rises at least this far above the room. */
const VOICE_DB = 6;

interface RecordSheetProps {
  visible: boolean;
  uid?: string;
  exercise: CadenceExercise;
  onClose: () => void;
  onChanged: () => void;
  onNext: () => void;
}

type Phase = "ready" | "starting" | "recording" | "cleaning" | "recorded" | "saving" | "done";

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
  const { start, stop, cancel, mics, chooseMic } = useVoiceRecorder();

  const [phase, setPhase] = useState<Phase>("ready");
  const [level, setLevel] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [guide, setGuide] = useState(true);
  const [take, setTake] = useState<VoiceTake | null>(null);
  const [item, setItem] = useState<WorkItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [micName, setMicName] = useState<string | undefined>();
  const [micList, setMicList] = useState<Mic[] | null>(null);
  const [unheard, setUnheard] = useState<"dead" | "faint" | null>(null);

  // The quietest and loudest moments so far: the level bar is drawn between them, so it works at any input volume.
  const range = useRef({ low: 0, high: -100 });
  const startedAt = useRef(0);
  const shown = useRef(false);
  const takes = useRef(0);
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
      takes.current++;
      cancel();
      stopPlayback();
    };
  }, [visible, exercise.id, cancel]);

  useEffect(() => {
    if (phase !== "recording") return;
    const timer = setInterval(() => {
      const ms = Date.now() - startedAt.current;
      setElapsed(ms);
      const { low, high } = range.current;
      setUnheard(ms < LISTEN_MS ? null : high < DEAD_MIC_DB ? "dead" : high - low < VOICE_DB ? "faint" : null);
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
      range.current = { low: 0, high: -100 };
      setUnheard(null);
      setMicList(null);
      const name = await start((raw) => {
        const db = Math.max(-100, Math.min(0, raw));
        const r = range.current;
        r.low = Math.min(r.low, db);
        r.high = Math.max(r.high, db);
        // At least 25 dB wide, so that room noise alone doesn't fill the bar.
        const top = Math.max(r.high, r.low + 25);
        const bottom = Math.max(r.low, top - 40);
        setLevel(r.high < DEAD_MIC_DB ? 0 : Math.max(0, Math.min(100, ((db - bottom) / (top - bottom)) * 100)));
      });
      setMicName(name);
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
    const mine = ++takes.current;
    setPhase("cleaning");
    try {
      const done = await stop();
      if (mine !== takes.current) return; // the sheet was closed or moved to another script meanwhile
      setTake(done);
      setPhase("recorded");
    } catch (e) {
      if (mine !== takes.current) return;
      console.warn("[Cadence] stop failed", e);
      setPhase("ready");
      setNotice("The recording was lost. Try once more.");
    }
  }

  /** Drops the take that isn't working and shows the microphones to choose from. */
  async function changeMic() {
    if (phase === "recording") {
      cancel();
      setPhase("ready");
    }
    const list = await mics().catch(() => []);
    setMicList(list);
    if (!list.length) setNotice("I can't see any other microphone. Check that it's plugged in, not muted, and allowed for this app.");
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
        <Button action="secondary" onPress={phase === "recording" ? finish : record} isDisabled={!uid || phase === "starting" || phase === "cleaning"}>
          <ButtonText>{phase === "recording" ? "Stop" : phase === "starting" ? "Starting..." : phase === "cleaning" ? "Removing noise..." : "Record"}</ButtonText>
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
              <VStack space="sm">
                <View className="h-2 bg-background-200 rounded-full overflow-hidden">
                  <View className="h-2 bg-primary-500 rounded-full" style={{ width: `${level}%` }} />
                </View>
                {micName ? <Text className="text-xs text-typography-600">Listening to {micName}</Text> : null}
                {unheard ? (
                  <Text className="text-typography-950">
                    {unheard === "dead"
                      ? "No sound is coming through. This microphone may be muted, or it's the wrong one."
                      : "I can't make out a voice yet. Speak up, or try another microphone."}
                  </Text>
                ) : null}
              </VStack>
            ) : (
              <Text className="text-typography-700">{exercise.tip}</Text>
            )}
            {micName && phase !== "starting" && phase !== "cleaning" && phase !== "saving" && !micList ? (
              <HStack>
                <Button action="primary" variant="outline" size="sm" onPress={changeMic}>
                  <ButtonText>Change microphone</ButtonText>
                </Button>
              </HStack>
            ) : null}
            {micList?.length && phase !== "recording" && phase !== "cleaning" ? (
              <VStack space="sm">
                <Text className="text-sm text-typography-600">Choose a microphone, then record.</Text>
                {micList.map((m) => (
                  <Button
                    key={m.id}
                    action="primary"
                    variant={m.name === micName ? "solid" : "outline"}
                    size="sm"
                    className="h-auto min-h-9 py-2"
                    onPress={() => {
                      chooseMic(m.id);
                      setMicName(m.name);
                    }}
                  >
                    <ButtonText className="flex-1 text-center">{m.name}</ButtonText>
                  </Button>
                ))}
              </VStack>
            ) : null}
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
            {phase === "recorded" && take?.cleaned ? (
              <Text className="text-sm text-typography-600">I took out the background noise. Press Listen to hear it.</Text>
            ) : null}
            <Text className="text-xs text-typography-600">
              Read the whole script once and pause after each line. The recording stays on this device. Only the measurements are saved.
            </Text>
          </>
        )}
      </VStack>
    </SheetScreen>
  );
}
