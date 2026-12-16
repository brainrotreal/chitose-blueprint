import React, { useState } from "react";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { useUserStore } from "../../store/UserStore";
import { ExerciseRow, ModuleHub } from "../../components/work/ModuleHub";
import { PastWorkSheet } from "../../components/work/PastWorkSheet";
import { RepExercise, RepField, RepSheet } from "../../components/work/RepSheet";
import { CurriculumCards } from "../../components/work/CurriculumCards";
import { useCurriculum } from "../../components/work/useCurriculum";
import { nextUp, useExerciseLog } from "../../components/work/useExerciseLog";
import { SCENES } from "./socialScenes";
import type { SocialScene } from "./SocialTypes";

const FIELDS: RepField[] = [
  { key: "seen", label: "What you observed", placeholder: "Only what a camera would have caught.", minChars: 20 },
  { key: "reading", label: "Your best reading, and how sure you are", placeholder: "I think... because... I'd say it's about 60% likely.", minChars: 20 },
  { key: "other", label: "What else could explain it", placeholder: "Another reading that fits the same facts.", minChars: 15 },
  { key: "caution", label: "What you should not assume", placeholder: "The conclusion that comes too easily.", minChars: 10 },
];

const referenceOf = (s: SocialScene) =>
  [
    `Observable signals: ${s.signals.join("; ")}.`,
    `Readings that fit: ${s.readings.join("; ")}.`,
    `Common trap: ${s.trap}`,
    "Other well-supported readings are just as good.",
  ].join("\n");

const Points = ({ label, items }: { label: string; items: string[] }) => (
  <View>
    <Text className="text-sm text-typography-600 mb-1">{label}</Text>
    {items.map((line) => (
      <Text key={line} className="text-typography-950 mb-1">
        {line}
      </Text>
    ))}
  </View>
);

export default function SocialObservationScreen({ navigation }: { navigation: any }) {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;
  const { items, best, loaded, reload } = useExerciseLog(uid, "social");
  const { open: lessons, all, levels, passed, changes, ready } = useCurriculum(uid, "social", SCENES, best, loaded);

  const [chosen, setChosen] = useState<SocialScene | null>(null);
  const [open, setOpen] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);

  const next = nextUp(lessons, items, passed);
  const current = chosen ?? next;

  function start(scene: SocialScene) {
    setChosen(scene);
    setOpen(true);
  }

  const exercise: RepExercise = {
    promptId: current.id,
    title: current.title,
    promptText: current.scene,
    reference: referenceOf(current),
    reveal: (
      <Card className="p-4 bg-background-100">
        <VStack space="md">
          <Text className="text-lg font-bold text-typography-950">What the scene holds</Text>
          <Points label="Signals" items={current.signals} />
          <Points label="Readings that all fit" items={current.readings} />
          <Points label="The trap" items={[current.trap]} />
          <Points label="How you could find out" items={[current.test]} />
        </VStack>
      </Card>
    ),
  };

  return (
    <View className="flex-1">
      <ModuleHub
        title="Social Observation"
        intro="Read a scene. Separate what you saw from what you think it means."
        onBack={() => navigation?.navigate("Modules")}
        next={{ title: next.title, level: next.difficulty, text: next.scene, best: best[next.id], action: "Read the room" }}
        onStart={() => start(next)}
        ready={ready}
        past={{ label: "Past observations", hint: "Every scene you've read, with its grading.", onOpen: () => setPastOpen(true) }}
      >
        <Card className="p-4 bg-background-100">
          <VStack space="md">
            <Text className="text-lg font-bold text-typography-950">Open scenes</Text>
            {lessons.map((scene) => (
              <ExerciseRow
                key={scene.id}
                title={scene.title}
                detail={`Level ${scene.difficulty}/5`}
                best={best[scene.id]}
                onOpen={() => start(scene)}
                disabled={!ready}
              />
            ))}
          </VStack>
        </Card>
        <CurriculumCards uid={uid} levels={levels} changes={changes} ready={ready} />
      </ModuleHub>

      <RepSheet
        visible={open}
        uid={uid}
        module="social"
        exercise={exercise}
        fields={FIELDS}
        onClose={() => setOpen(false)}
        onChanged={reload}
        onNext={() => setChosen(next)}
      />
      <PastWorkSheet
        visible={pastOpen}
        uid={uid}
        module="social"
        title="Past observations"
        onClose={() => setPastOpen(false)}
        referenceFor={(id) => {
          const scene = all.find((s) => s.id === id);
          return scene && referenceOf(scene);
        }}
      />
    </View>
  );
}
