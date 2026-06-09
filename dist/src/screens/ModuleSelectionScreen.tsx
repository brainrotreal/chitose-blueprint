import React, { useEffect, useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { useUserStore } from "../store/UserStore";
import { MODULES } from "../modules/ModuleRegistry";
import { ProgressService } from "../services/ProgressService";
import { ModuleId, ModuleProgress } from "../types/DataTypes";

export default function ModuleSelectionScreen({ navigation }: { navigation: any }) {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;

  const progressService = useMemo(() => new ProgressService(), []);
  const [progressByModule, setProgressByModule] = useState<Record<string, ModuleProgress | null>>({});

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!uid) return;
      const entries = await Promise.all(
        MODULES.map(async (m) => {
          const p = await progressService.getModuleProgress(uid, m.id as ModuleId);
          return [m.id, p] as const;
        })
      );
      if (!alive) return;
      setProgressByModule(Object.fromEntries(entries));
    }
    load();
    return () => {
      alive = false;
    };
  }, [uid, progressService]);

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <View>
            <Text className="text-2xl font-bold text-typography-950">Module Selection</Text>
            <Text className="text-typography-700 mt-1">Choose the next training rep.</Text>
          </View>

          {MODULES.map((m) => {
            const p = progressByModule[m.id];
            const mastery = p?.masteryPercent ?? 0;
            const last = p?.lastCompletedAt ? new Date(p.lastCompletedAt).toLocaleDateString() : "—";

            return (
              <Card key={m.id} className="p-4 bg-background-100">
                <VStack space="md">
                  <HStack className="justify-between items-start">
                    <View className="flex-1 pr-3">
                      <Text className="text-lg font-bold text-typography-950">{m.title}</Text>
                      <Text className="text-typography-700 mt-1">{m.description}</Text>
                    </View>
                    <Text className="text-xs text-typography-600">
                      Diff {m.difficulty}/5{m.isFuture ? " • Future" : ""}
                    </Text>
                  </HStack>

                  <View>
                    <Text className="text-xs text-typography-600 mb-2">Mastery {mastery}% • Last {last}</Text>
                    <View className="h-2 bg-background-200 rounded-full overflow-hidden">
                      <View className="h-2 bg-secondary-500" style={{ width: `${mastery}%` }} />
                    </View>
                  </View>

                  <HStack className="justify-between items-center">
                    <Text className="text-sm text-typography-700">XP hint: {m.xpAvailableHint}</Text>
                    <Button
                      action="secondary"
                      onPress={() => navigation?.navigate(m.routeName)}
                      isDisabled={!uid || !!m.isFuture}
                    >
                      <ButtonText>{m.isFuture ? "Soon" : "Start"}</ButtonText>
                    </Button>
                  </HStack>
                </VStack>
              </Card>
            );
          })}

          <Text className="text-xs text-typography-600">
            Later: the AI controller marks a recommended module based on `metrics` + `aiMemory` and writes a daily directive.
          </Text>
        </VStack>
      </View>
    </ScrollView>
  );
}
