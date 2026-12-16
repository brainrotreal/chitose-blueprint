import React, { useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { useUserStore } from "../../store/UserStore";
import { PastWorkSheet } from "../../components/work/PastWorkSheet";
import { RepField, RepSheet } from "../../components/work/RepSheet";
import { nextUp, useExerciseLog } from "../../components/work/useExerciseLog";
import { WRITING_PROMPTS } from "./writingPrompts";
import type { WritingPrompt } from "./WritingTypes";

const FIELDS: RepField[] = [
  { key: "text", label: "Your piece", placeholder: "Start with something we can see or hear.", minChars: 40, tall: true },
];

export default function WritingTrainingScreen() {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;

  const { items, best, loaded, reload } = useExerciseLog(uid, "writing");
  const [chosen, setChosen] = useState<WritingPrompt | null>(null);
  const [writing, setWriting] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);

  const prompt = chosen ?? nextUp(WRITING_PROMPTS, (p) => p.promptId, items);

  function another() {
    setChosen(WRITING_PROMPTS[(WRITING_PROMPTS.indexOf(prompt) + 1) % WRITING_PROMPTS.length]);
  }

  const latest = items[0];

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <View>
            <Text className="text-2xl font-bold text-typography-950">Writing Mastery</Text>
            <Text className="text-typography-700 mt-1">One clean rep: clarity, imagery, and persuasive structure.</Text>
          </View>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <HStack className="justify-between items-start">
                <Text className="flex-1 pr-3 text-lg font-bold text-typography-950">{prompt.title}</Text>
                <Text className="text-xs text-typography-600">Level {prompt.difficulty}/5</Text>
              </HStack>
              <Text className="text-typography-950 leading-6">{prompt.promptText}</Text>
              <Text className="text-xs text-typography-600">
                Trains: {prompt.purpose}
                {best[prompt.promptId] ? ` • Your best: ${best[prompt.promptId]}/100` : ""}
              </Text>
              <HStack className="justify-between">
                <Button action="primary" variant="outline" onPress={another}>
                  <ButtonText>Another prompt</ButtonText>
                </Button>
                <Button
                  action="secondary"
                  onPress={() => {
                    setChosen(prompt); // stays put while the rep is being graded
                    setWriting(true);
                  }}
                  isDisabled={!uid || !loaded}
                >
                  <ButtonText>Write</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <HStack className="justify-between items-center">
                <View className="flex-1 pr-3">
                  <Text className="text-lg font-bold text-typography-950">Past writing</Text>
                  <Text className="text-xs text-typography-600">
                    {latest
                      ? `Last: ${latest.title}${latest.grade ? `, ${latest.grade.total}/100` : ""}`
                      : "Every piece is kept in full, and Saku can look back at it."}
                  </Text>
                </View>
                <Button action="secondary" variant="outline" size="sm" onPress={() => setPastOpen(true)} isDisabled={!uid}>
                  <ButtonText>View</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>
        </VStack>
      </View>

      <RepSheet
        visible={writing}
        uid={uid}
        module="writing"
        exercise={prompt}
        fields={FIELDS}
        onClose={() => setWriting(false)}
        onChanged={reload}
        onNext={() => {
          setChosen(null);
          setWriting(false);
        }}
      />
      <PastWorkSheet visible={pastOpen} uid={uid} module="writing" title="Past writing" onClose={() => setPastOpen(false)} />
    </ScrollView>
  );
}
