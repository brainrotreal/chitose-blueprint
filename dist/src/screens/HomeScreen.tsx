import React, { useEffect, useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { useUserStore } from "../store/UserStore";
import { ProgressService } from "../services/ProgressService";
import { DailyDirective } from "../types/DataTypes";
import { MODULE_ROUTE } from "../ai/saku/SakuTypes";
import { liveStreak } from "../services/streak";
import { useSaku } from "../ai/saku/SakuRuntime";

function clampPercent(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export default function HomeScreen({ navigation }: { navigation: any }) {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;
  const progress = user?.progress;

  const progressService = useMemo(() => new ProgressService(), []);
  const [directive, setDirective] = useState<DailyDirective | null>(null);
  const [loading, setLoading] = useState(false);
  const { nudge, acceptNudge, dismissNudge } = useSaku();

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!uid) return;
      setLoading(true);
      try {
        const d = await progressService.ensureDailyDirective(uid);
        if (alive) setDirective(d);
      } catch (e) {
        console.warn("[Home] directive failed", e);
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    // Saku can rewrite today's directive, so refresh whenever Home comes back into view.
    const unsub = navigation?.addListener?.("focus", load);
    return () => {
      alive = false;
      unsub?.();
    };
  }, [uid, progressService, navigation]);

  const recommendedRoute = MODULE_ROUTE[directive?.recommendedModuleId ?? "writing"];

  const xp = progress?.xp ?? 0;
  const level = progress?.level ?? 1;
  const streak = liveStreak(progress);
  const chitoseBar = clampPercent((xp % 100) / 1);

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <View>
            <Text className="text-2xl font-bold text-typography-950">Command Center</Text>
            <Text className="text-typography-700 mt-1">Measure progress. Choose the next rep.</Text>
          </View>

          {nudge ? (
            <Card className="p-4 bg-secondary-500/20">
              <VStack space="md">
                <Text className="text-xs text-typography-600">Saku</Text>
                <Text className="text-typography-950">{nudge.text}</Text>
                <HStack className="justify-between items-center">
                  <Button action="primary" variant="outline" size="sm" onPress={dismissNudge}>
                    <ButtonText>Not now</ButtonText>
                  </Button>
                  <Button
                    action="secondary"
                    size="sm"
                    onPress={async () => {
                      const route = nudge.route;
                      await acceptNudge();
                      if (route && route !== "Home") navigation?.navigate(route);
                    }}
                  >
                    <ButtonText>{nudge.actionLabel ?? "Go"}</ButtonText>
                  </Button>
                </HStack>
              </VStack>
            </Card>
          ) : null}

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <HStack className="justify-between items-center">
                <Text className="text-typography-700">XP</Text>
                <Text className="text-typography-950 font-bold">{xp}</Text>
              </HStack>
              <HStack className="justify-between items-center">
                <Text className="text-typography-700">Level</Text>
                <Text className="text-typography-950 font-bold">{level}</Text>
              </HStack>
              <HStack className="justify-between items-center">
                <Text className="text-typography-700">Streak</Text>
                <Text className="text-typography-950 font-bold">{streak} day{streak === 1 ? "" : "s"}</Text>
              </HStack>

              <View className="mt-2">
                <Text className="text-sm text-typography-600 mb-2">Chitose Bar (to next level)</Text>
                <View className="h-3 bg-background-200 rounded-full overflow-hidden">
                  <View
                    className="h-3 bg-primary-500 rounded-full"
                    style={{ width: `${chitoseBar}%` }}
                  />
                </View>
              </View>
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">Today’s Directive</Text>
              <Text className="text-typography-800">
                {loading ? "Loading directive..." : directive?.directive ?? "No directive yet."}
              </Text>
              <HStack className="flex-wrap justify-between items-center gap-2">
                <Button
                  action="secondary"
                  onPress={() => navigation?.navigate("Modules")}
                  isDisabled={!uid}
                >
                  <ButtonText>Choose Module</ButtonText>
                </Button>
                <Button
                  action="primary"
                  onPress={() => navigation?.navigate(recommendedRoute)}
                  isDisabled={!uid}
                >
                  <ButtonText>Start Recommended</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>
        </VStack>
      </View>
    </ScrollView>
  );
}
