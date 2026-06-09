import React, { useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { Button, ButtonText } from "@/components/ui/button";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { EloquenceService } from "./EloquenceService";

export default function EloquenceLessonHub() {
  const eloqService = useMemo(() => new EloquenceService(), []);
  const ex = useMemo(() => eloqService.getStarterExercise(), [eloqService]);
  const [answer, setAnswer] = useState("");

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <Text className="text-2xl font-bold text-typography-950">Eloquence (Future)</Text>
          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-sm text-typography-600">Exercise • {ex.exerciseType}</Text>
              <Text className="text-typography-950">{ex.prompt}</Text>
            </VStack>
          </Card>
          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Textarea>
                <TextareaInput value={answer} onChangeText={setAnswer} placeholder="Your rewrite..." />
              </Textarea>
              <Button action="secondary" isDisabled>
                <ButtonText>Grade (soon)</ButtonText>
              </Button>
            </VStack>
          </Card>
        </VStack>
      </View>
    </ScrollView>
  );
}

