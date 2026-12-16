import React, { useState } from "react";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { View } from "@/components/ui/view";
import { useUserStore } from "../../store/UserStore";
import { ExerciseRow, ModuleHub } from "../../components/work/ModuleHub";
import { PastWorkSheet } from "../../components/work/PastWorkSheet";
import { RepExercise, RepField, RepSheet } from "../../components/work/RepSheet";
import { nextUp, useExerciseLog } from "../../components/work/useExerciseLog";
import { DEVICES } from "./eloquenceDrills";
import type { EloquenceDrill, RhetoricDevice } from "./EloquenceTypes";

const FIELDS: RepField[] = [{ key: "answer", label: "Your answer", placeholder: "Say it aloud before you submit it.", minChars: 8 }];

const ALL = DEVICES.flatMap((device) => device.drills.map((drill) => ({ device, drill })));

const referenceOf = (device: RhetoricDevice, drill: EloquenceDrill) =>
  `Technique: ${device.name}. ${device.what}\nOne good answer, not the only one: ${drill.model}`;

export default function EloquenceLessonHub({ navigation }: { navigation: any }) {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;
  const { items, best, loaded, reload } = useExerciseLog(uid, "eloquence");

  const [chosen, setChosen] = useState<(typeof ALL)[number] | null>(null);
  const [open, setOpen] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);

  const next = nextUp(ALL, (x) => x.drill.id, items);
  const current = chosen ?? next;

  function start(x: (typeof ALL)[number]) {
    setChosen(x);
    setOpen(true);
  }

  const exercise: RepExercise = {
    promptId: current.drill.id,
    title: current.drill.title,
    promptText: current.drill.prompt,
    reference: referenceOf(current.device, current.drill),
    reveal: (
      <Card className="p-4 bg-background-100">
        <VStack space="sm">
          <Text className="text-sm text-typography-600">One way to do it</Text>
          <Text className="text-typography-950 leading-6">{current.drill.model}</Text>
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
          title: `${next.device.name}: ${next.drill.title}`,
          level: next.drill.difficulty,
          text: next.drill.prompt,
          best: best[next.drill.id],
          action: "Start",
        }}
        onStart={() => start(next)}
        ready={!!uid && loaded}
        past={{ label: "Past drills", hint: "Every answer you've given, with its grading.", onOpen: () => setPastOpen(true) }}
      >
        {DEVICES.map((device) => (
          <Card key={device.id} className="p-4 bg-background-100">
            <VStack space="md">
              <View>
                <Text className="text-lg font-bold text-typography-950">{device.name}</Text>
                <Text className="text-typography-700 mt-1">{device.what}</Text>
                <Text className="text-typography-800 mt-2">{device.example}</Text>
              </View>
              {device.drills.map((drill) => (
                <ExerciseRow
                  key={drill.id}
                  title={drill.title}
                  detail={`Level ${drill.difficulty}/5`}
                  best={best[drill.id]}
                  onOpen={() => start({ device, drill })}
                  disabled={!uid}
                />
              ))}
            </VStack>
          </Card>
        ))}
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
          const x = ALL.find((a) => a.drill.id === id);
          return x && referenceOf(x.device, x.drill);
        }}
      />
    </View>
  );
}
