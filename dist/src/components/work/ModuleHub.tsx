import React, { ReactNode } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";

interface ModuleHubProps {
  title: string;
  intro: string;
  onBack: () => void;
  /** The exercise to do now. */
  next: { title: string; level: number; text: string; best?: number; action: string };
  onStart: () => void;
  ready: boolean;
  past: { label: string; hint: string; onOpen: () => void };
  /** The rest of the exercises. */
  children: ReactNode;
}

/** Front page shared by the modules that are opened from the Modules tab. */
export function ModuleHub({ title, intro, onBack, next, onStart, ready, past, children }: ModuleHubProps) {
  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <HStack className="justify-between items-start">
            <View className="flex-1 pr-3">
              <Text className="text-2xl font-bold text-typography-950">{title}</Text>
              <Text className="text-typography-700 mt-1">{intro}</Text>
            </View>
            <Button action="secondary" variant="outline" size="sm" onPress={onBack}>
              <ButtonText>Back</ButtonText>
            </Button>
          </HStack>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <HStack className="justify-between items-start">
                <Text className="flex-1 pr-3 text-lg font-bold text-typography-950">{next.title}</Text>
                <Text className="text-xs text-typography-600">Level {next.level}/5</Text>
              </HStack>
              <Text className="text-typography-950 leading-6">{next.text}</Text>
              <HStack className="justify-between items-center">
                <Text className="text-xs text-typography-600">{next.best !== undefined ? `Your best: ${next.best}/100` : "Not done yet"}</Text>
                <Button action="secondary" onPress={onStart} isDisabled={!ready}>
                  <ButtonText>{next.action}</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <HStack className="justify-between items-center">
              <View className="flex-1 pr-3">
                <Text className="text-lg font-bold text-typography-950">{past.label}</Text>
                <Text className="text-xs text-typography-600">{past.hint}</Text>
              </View>
              <Button action="secondary" variant="outline" size="sm" onPress={past.onOpen} isDisabled={!ready}>
                <ButtonText>View</ButtonText>
              </Button>
            </HStack>
          </Card>

          {children}
        </VStack>
      </View>
    </ScrollView>
  );
}

/** One exercise in a list. */
export function ExerciseRow({ title, detail, best, onOpen, disabled }: {
  title: string;
  detail: string;
  best?: number;
  onOpen: () => void;
  disabled?: boolean;
}) {
  return (
    <HStack className="items-center justify-between">
      <View className="flex-1 pr-3">
        <Text className="text-typography-950">{title}</Text>
        <Text className="text-xs text-typography-600">
          {detail}
          {best !== undefined ? ` • Best ${best}/100` : ""}
        </Text>
      </View>
      <Button action="primary" variant="outline" size="sm" onPress={onOpen} isDisabled={disabled}>
        <ButtonText>Open</ButtonText>
      </Button>
    </HStack>
  );
}
