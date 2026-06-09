import React, { useMemo } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { CadenceService } from "./CadenceService";

export default function CadenceLessonHub() {
  const cadenceService = useMemo(() => new CadenceService(), []);
  const ex = useMemo(() => cadenceService.getStarterExercise(), [cadenceService]);

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <Text className="text-2xl font-bold text-typography-950">Cadence (Future)</Text>
          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">{ex.title}</Text>
              <Text className="text-typography-700">{ex.purpose}</Text>
              <Text className="text-typography-950">{ex.script}</Text>
            </VStack>
          </Card>
        </VStack>
      </View>
    </ScrollView>
  );
}

