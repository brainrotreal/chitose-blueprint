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
import { XPRewardService } from "../services/XPRewardService";
import { MODULE_ROUTE } from "../ai/saku/SakuTypes";
import { ModuleProgress } from "../types/DataTypes";

const xp = new XPRewardService();

export default function ModuleSelectionScreen({ navigation }: { navigation: any }) {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;

  const progressService = useMemo(() => new ProgressService(), []);
  const [progressByModule, setProgressByModule] = useState<Record<string, ModuleProgress | null>>({});

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!uid) return;
      try {
        const entries = await Promise.all(
          MODULES.map(async (m) => {
            const p = await progressService.getModuleProgress(uid, m.id);
            return [m.id, p] as const;
          })
        );
        if (!alive) return;
        setProgressByModule(Object.fromEntries(entries));
      } catch (e) {
        console.warn("[Modules] progress failed", e);
      }
    }
    load();
    const unsub = navigation?.addListener?.("focus", load);
    return () => {
      alive = false;
      unsub?.();
    };
  }, [uid, progressService, navigation]);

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
            const last = p?.lastCompletedAt ? new Date(p.lastCompletedAt).toLocaleDateString() : null;

            return (
              <Card key={m.id} className="p-4 bg-background-100">
                <VStack space="md">
                  <HStack className="justify-between items-start">
                    <View className="flex-1 pr-3">
                      <Text className="text-lg font-bold text-typography-950">{m.title}</Text>
                      <Text className="text-typography-700 mt-1">{m.description}</Text>
                    </View>
                    <Text className="text-xs text-typography-600">
                      Difficulty {m.difficulty}/5
                    </Text>
                  </HStack>

                  <View>
                    <Text className="text-xs text-typography-600 mb-2">{p ? `Mastery ${mastery}% • ${p.completedCount} rep${p.completedCount === 1 ? "" : "s"}${last ? ` • Last ${last}` : ""}` : "Not started"}</Text>
                    <View className="h-2 bg-background-200 rounded-full overflow-hidden">
                      <View className="h-2 bg-primary-500 rounded-full" style={{ width: `${mastery}%` }} />
                    </View>
                  </View>

                  <HStack className="justify-between items-center">
                    <Text className="text-sm text-typography-700">Up to {xp.maxFor(m.id)} XP a rep</Text>
                    <Button
                      action="secondary"
                      onPress={() => navigation?.navigate(MODULE_ROUTE[m.id])}
                      isDisabled={!uid}
                    >
                      <ButtonText>Start</ButtonText>
                    </Button>
                  </HStack>
                </VStack>
              </Card>
            );
          })}

        </VStack>
      </View>
    </ScrollView>
  );
}
