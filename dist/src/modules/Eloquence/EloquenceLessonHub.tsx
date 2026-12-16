import React, { useState } from "react";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { View } from "@/components/ui/view";
import { useUserStore } from "../../store/UserStore";
import { ExerciseRow, ModuleHub } from "../../components/work/ModuleHub";
import { PastWorkSheet } from "../../components/work/PastWorkSheet";
import { RepExercise, RepField, RepSheet } from "../../components/work/RepSheet";
import { CurriculumCards } from "../../components/work/CurriculumCards";
import { useCurriculum } from "../../components/work/useCurriculum";
import { nextUp, useExerciseLog } from "../../components/work/useExerciseLog";
import { ELOQUENCE_LESSONS } from "../catalog";
import { DEVICES } from "./eloquenceDrills";

const FIELDS: RepField[] = [{ key: "answer", label: "Your answer", placeholder: "Say it aloud before you submit it.", minChars: 8 }];

type Drill = (typeof ELOQUENCE_LESSONS)[number];

const deviceOf = (drill: Drill) => DEVICES.find((d) => d.id === drill.deviceId) ?? DEVICES[0];

const referenceOf = (drill: Drill) => {
  const device = deviceOf(drill);
  return `Technique: ${device.name}. ${device.what}\nOne good answer, not the only one: ${drill.model}`;
};

export default function EloquenceLessonHub({ navigation }: { navigation: any }) {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;
  const { items, best, loaded, reload } = useExerciseLog(uid, "eloquence");
  const { open: lessons, all, levels, passed, changes, ready } = useCurriculum(uid, "eloquence", ELOQUENCE_LESSONS, best, loaded);

  const [chosen, setChosen] = useState<Drill | null>(null);
  const [open, setOpen] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);

  const next = nextUp(lessons, items, passed);
  const current = chosen ?? next;

  function start(drill: Drill) {
    setChosen(drill);
    setOpen(true);
  }

  const exercise: RepExercise = {
    promptId: current.id,
    title: current.title,
    promptText: current.prompt,
    reference: referenceOf(current),
    reveal: (
      <Card className="p-4 bg-background-100">
        <VStack space="sm">
          <Text className="text-sm text-typography-600">One way to do it</Text>
          <Text className="text-typography-950 leading-6">{current.model}</Text>
        </VStack>
      </Card>
    ),
  };

  return (
    <View className="flex-1">
      <ModuleHub
        title="Eloquence Drills"
        intro="One technique, one answer, worked until it sounds inevitable."
        onBack={() => navigation?.navigate("Modules")}
        next={{
          title: `${deviceOf(next).name}: ${next.title}`,
          level: next.difficulty,
          text: next.prompt,
          best: best[next.id],
          action: "Start",
        }}
        onStart={() => start(next)}
        ready={ready}
        past={{ label: "Past drills", hint: "Every answer you've given, with its grading.", onOpen: () => setPastOpen(true) }}
      >
        {/* A technique appears once one of its drills is open. */}
        {DEVICES.filter((d) => lessons.some((l) => l.deviceId === d.id)).map((device) => (
          <Card key={device.id} className="p-4 bg-background-100">
            <VStack space="md">
              <View>
                <Text className="text-lg font-bold text-typography-950">{device.name}</Text>
                <Text className="text-typography-700 mt-1">{device.what}</Text>
                <Text className="text-typography-800 mt-2">{device.example}</Text>
              </View>
              {lessons.filter((l) => l.deviceId === device.id).map((drill) => (
                <ExerciseRow
                  key={drill.id}
                  title={drill.title}
                  detail={`Level ${drill.difficulty}/5`}
                  best={best[drill.id]}
                  onOpen={() => start(drill)}
                  disabled={!ready}
                />
              ))}
            </VStack>
          </Card>
        ))}
        <CurriculumCards uid={uid} levels={levels} changes={changes} ready={ready} />
      </ModuleHub>

      <RepSheet
        visible={open}
        uid={uid}
        module="eloquence"
        exercise={exercise}
        fields={FIELDS}
        onClose={() => setOpen(false)}
        onChanged={reload}
        onNext={() => setChosen(next)}
      />
      <PastWorkSheet
        visible={pastOpen}
        uid={uid}
        module="eloquence"
        title="Past drills"
        onClose={() => setPastOpen(false)}
        referenceFor={(id) => {
          const x = all.find((l) => l.id === id);
          return x && referenceOf(x);
        }}
      />
    </View>
  );
}
