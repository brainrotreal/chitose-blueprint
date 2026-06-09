import React, { useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { Button, ButtonText } from "@/components/ui/button";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { SocialService } from "./SocialService";

export default function ObservationExercise() {
  const socialService = useMemo(() => new SocialService(), []);
  const prompt = socialService.getPrompts()[0];

  const [hypothesis, setHypothesis] = useState("");
  const [evidence, setEvidence] = useState("");

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <Text className="text-2xl font-bold text-typography-950">Social Observation (Future)</Text>
          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">{prompt.title}</Text>
              <Text className="text-typography-950">{prompt.scenario}</Text>
            </VStack>
          </Card>
          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-sm text-typography-600">Hypothesis</Text>
              <Textarea>
                <TextareaInput value={hypothesis} onChangeText={setHypothesis} placeholder="What is happening? Keep it plausible." />
              </Textarea>
              <Text className="text-sm text-typography-600">Evidence cited</Text>
              <Textarea>
                <TextareaInput value={evidence} onChangeText={setEvidence} placeholder="What did you observe? Avoid mind-reading." />
              </Textarea>
              <Button action="secondary" isDisabled>
                <ButtonText>Submit (soon)</ButtonText>
              </Button>
            </VStack>
          </Card>
        </VStack>
      </View>
    </ScrollView>
  );
}

