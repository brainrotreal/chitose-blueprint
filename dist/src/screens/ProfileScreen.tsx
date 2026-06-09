import React, { useEffect, useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { Input, InputField } from "@/components/ui/input";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { useUserStore } from "../store/UserStore";
import { MemoryService } from "../ai/memory/MemoryService";
import { ProfileService } from "../services/ProfileService";
import { IdentityProfile } from "../types/DataTypes";

export default function ProfileScreen({ navigation }: { navigation: any }) {
  const { user, logout } = useUserStore();
  const uid = user?.auth?.uid;
  const progress = user?.progress;

  const memoryService = useMemo(() => new MemoryService(), []);
  const profileService = useMemo(() => new ProfileService(memoryService), [memoryService]);

  const [loading, setLoading] = useState(false);
  const [identity, setIdentity] = useState<IdentityProfile | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!uid) return;
      setLoading(true);
      try {
        const { identityProfile } = await profileService.getIdentityAndMetrics(uid);
        if (alive) setIdentity(identityProfile);
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [uid, profileService]);

  async function onSave() {
    if (!uid || !identity) return;
    setSaving(true);
    try {
      await profileService.updateIdentityProfile(uid, {
        preferredTone: identity.preferredTone,
        currentSelfConcept: identity.currentSelfConcept,
        idealSelfConcept: identity.idealSelfConcept,
        growthStage: identity.growthStage,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <HStack className="justify-between items-center">
            <View>
              <Text className="text-2xl font-bold text-typography-950">Profile</Text>
              <Text className="text-typography-700 mt-1">User-owned identity, editable memory, visible metrics.</Text>
            </View>
            <Button action="secondary" onPress={() => navigation?.navigate("Settings")} isDisabled={!uid}>
              <ButtonText>Settings</ButtonText>
            </Button>
          </HStack>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">Progress</Text>
              <HStack className="justify-between">
                <Text className="text-typography-700">XP</Text>
                <Text className="text-typography-950 font-bold">{progress?.xp ?? 0}</Text>
              </HStack>
              <HStack className="justify-between">
                <Text className="text-typography-700">Level</Text>
                <Text className="text-typography-950 font-bold">{progress?.level ?? 1}</Text>
              </HStack>
              <HStack className="justify-between">
                <Text className="text-typography-700">Streak</Text>
                <Text className="text-typography-950 font-bold">{progress?.streak ?? 0}</Text>
              </HStack>
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">Identity Profile</Text>
              <Text className="text-xs text-typography-600">
                {loading ? "Loading..." : "These fields are yours. AI can propose updates later, but you can edit/delete."}
              </Text>

              <View>
                <Text className="text-sm text-typography-600 mb-2">Preferred tone</Text>
                <Input>
                  <InputField
                    value={identity?.preferredTone ?? ""}
                    placeholder="calm_direct | warm_strict | concise"
                    onChangeText={(v) => setIdentity((prev) => (prev ? { ...prev, preferredTone: v } : prev))}
                  />
                </Input>
              </View>

              <View>
                <Text className="text-sm text-typography-600 mb-2">Growth stage</Text>
                <Input>
                  <InputField
                    value={identity?.growthStage ?? ""}
                    placeholder="starting | building | sharpening | mastery"
                    onChangeText={(v) => setIdentity((prev) => (prev ? { ...prev, growthStage: v } : prev))}
                  />
                </Input>
              </View>

              <View>
                <Text className="text-sm text-typography-600 mb-2">Current self-concept</Text>
                <Textarea>
                  <TextareaInput
                    value={identity?.currentSelfConcept ?? ""}
                    onChangeText={(v) => setIdentity((prev) => (prev ? { ...prev, currentSelfConcept: v } : prev))}
                    placeholder="What do you believe you are like, today?"
                  />
                </Textarea>
              </View>

              <View>
                <Text className="text-sm text-typography-600 mb-2">Ideal self-concept</Text>
                <Textarea>
                  <TextareaInput
                    value={identity?.idealSelfConcept ?? ""}
                    onChangeText={(v) => setIdentity((prev) => (prev ? { ...prev, idealSelfConcept: v } : prev))}
                    placeholder="What kind of person are you training to become?"
                  />
                </Textarea>
              </View>

              <HStack className="justify-end">
                <Button action="secondary" onPress={onSave} isDisabled={!uid || !identity || saving}>
                  <ButtonText>{saving ? "Saving..." : "Save"}</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">Account</Text>
              <Button action="negative" onPress={logout} isDisabled={!uid}>
                <ButtonText>Logout</ButtonText>
              </Button>
            </VStack>
          </Card>
        </VStack>
      </View>
    </ScrollView>
  );
}
