import React, { useState } from "react";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { useUserStore } from "../../store/UserStore";
import { ExerciseRow, ModuleHub } from "../../components/work/ModuleHub";
import { PastWorkSheet } from "../../components/work/PastWorkSheet";
import { CurriculumCards } from "../../components/work/CurriculumCards";
import { useCurriculum } from "../../components/work/useCurriculum";
import { nextUp, useExerciseLog } from "../../components/work/useExerciseLog";
import { SCRIPTS } from "./cadenceScripts";
import { RecordSheet } from "./RecordSheet";
import type { CadenceExercise } from "./CadenceTypes";

export default function CadenceLessonHub({ navigation }: { navigation: any }) {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;
  const { items, best, loaded, reload } = useExerciseLog(uid, "cadence");
  const { open: lessons, levels, passed, changes, ready } = useCurriculum(uid, "cadence", SCRIPTS, best, loaded);

  const [chosen, setChosen] = useState<CadenceExercise | null>(null);
  const [open, setOpen] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);

  const next = nextUp(lessons, items, passed);

  function start(script: CadenceExercise) {
    setChosen(script);
    setOpen(true);
  }

  return (
    <View className="flex-1">
      <ModuleHub
        title="Cadence Voice Training"
        intro="Read a script aloud. I measure your pace, your pauses, how even you are and whether you fade."
        onBack={() => navigation?.navigate("Modules")}
        next={{ title: next.title, level: next.difficulty, text: next.purpose, best: best[next.id], action: "Open script" }}
        onStart={() => start(next)}
        ready={ready}
        past={{ label: "Past recordings", hint: "The measurements of every take. The audio itself isn't kept.", onOpen: () => setPastOpen(true) }}
      >
        <Card className="p-4 bg-background-100">
          <VStack space="md">
            <Text className="text-lg font-bold text-typography-950">Open scripts</Text>
            {lessons.map((script) => (
              <ExerciseRow
                key={script.id}
                title={script.title}
                detail={`Level ${script.difficulty}/5`}
                best={best[script.id]}
                onOpen={() => start(script)}
                disabled={!ready}
              />
            ))}
          </VStack>
        </Card>
        <CurriculumCards uid={uid} levels={levels} changes={changes} ready={ready} />
      </ModuleHub>

      <RecordSheet
        visible={open}
        uid={uid}
        exercise={chosen ?? next}
        onClose={() => setOpen(false)}
        onChanged={reload}
        onNext={() => setChosen(next)}
      />
      <PastWorkSheet visible={pastOpen} uid={uid} module="cadence" title="Past recordings" onClose={() => setPastOpen(false)} />
    </View>
  );
}
