import React, { useMemo } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { WritingService } from "./WritingService";

export default function WritingPromptScreen() {
  const writingService = useMemo(() => new WritingService(), []);
  const prompt = useMemo(() => writingService.getDefaultPrompt(), [writingService]);

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <Text className="text-2xl font-bold text-typography-950">Writing Prompt</Text>
          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-typography-950">{prompt.promptText}</Text>
              <Text className="text-xs text-typography-600">
                Purpose: {prompt.purpose} • Difficulty: {prompt.difficulty}/5
              </Text>
            </VStack>
          </Card>
          <Text className="text-xs text-typography-600">
            Later: this screen becomes a step in a nested Writing flow (Prompt → Draft → Grade → Review).
          </Text>
        </VStack>
      </View>
    </ScrollView>
  );
}

