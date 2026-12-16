import React, { useEffect, useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { useUserStore } from "../store/UserStore";
import { MemoryService } from "../ai/memory/MemoryService";
import { ProfileService } from "../services/ProfileService";
import { IdentityProfile } from "../types/DataTypes";
import { SheetScreen } from "../components/ui/SheetScreen";
import { liveStreak } from "../services/streak";
import { SakuMemorySheet } from "../ai/saku/SakuMemorySheet";

const TONES = [
  ["calm_direct", "Calm and direct"],
  ["warm_strict", "Warm but strict"],
  ["concise", "Concise"],
];
const STAGES = [
  ["starting", "Starting"],
  ["building", "Building"],
  ["sharpening", "Sharpening"],
  ["mastery", "Mastery"],
];

/** Older profiles can hold free text, which is shown as it is. */
const labelOf = (options: string[][], value?: string) => options.find(([v]) => v === value)?.[1] ?? value;

export default function ProfileScreen({ navigation }: { navigation: any }) {
  const { user, logout } = useUserStore();
  const uid = user?.auth?.uid;
  const progress = user?.progress;

  const memoryService = useMemo(() => new MemoryService(), []);
  const profileService = useMemo(() => new ProfileService(memoryService), [memoryService]);

  const [loading, setLoading] = useState(false);
  const [identity, setIdentity] = useState<IdentityProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState<IdentityProfile | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!uid) return;
      setLoading(true);
      try {
        const { identityProfile } = await profileService.getIdentityAndMetrics(uid);
        if (alive) setIdentity(identityProfile);
      } catch (e) {
        console.warn("[Profile] load failed", e);
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [uid, profileService]);

  function openEditor() {
    setDraft(identity);
    setSaveFailed(false);
    setEditOpen(true);
  }

  async function onSave() {
    if (!uid || !draft) return;
    setSaving(true);
    try {
      await profileService.updateIdentityProfile(uid, {
        preferredTone: draft.preferredTone,
        currentSelfConcept: draft.currentSelfConcept,
        idealSelfConcept: draft.idealSelfConcept,
        growthStage: draft.growthStage,
      });
      setIdentity(draft);
      setEditOpen(false);
    } catch (e) {
      console.warn("[Profile] save failed", e);
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  const summaryRow = (label: string, value?: string) => (
    <View>
      <Text className="text-sm text-typography-600">{label}</Text>
      <Text className="text-typography-950">{value?.trim() ? value : "—"}</Text>
    </View>
  );

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <HStack className="justify-between items-center">
            <View className="flex-1 pr-3">
              <Text className="text-2xl font-bold text-typography-950">Profile</Text>
              <Text className="text-typography-700 mt-1">Who you are, who you're becoming, and what Saku knows.</Text>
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
                <Text className="text-typography-950 font-bold">{liveStreak(progress)}</Text>
              </HStack>
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <HStack className="justify-between items-center">
                <Text className="text-lg font-bold text-typography-950">Identity Profile</Text>
                <Button
                  action="secondary"
                  variant="outline"
                  size="sm"
                  onPress={openEditor}
                  isDisabled={!uid || !identity}
                >
                  <ButtonText>Edit</ButtonText>
                </Button>
              </HStack>
              {loading ? (
                <Text className="text-xs text-typography-600">Loading...</Text>
              ) : (
                <VStack space="sm">
                  {summaryRow("Preferred tone", labelOf(TONES, identity?.preferredTone))}
                  {summaryRow("Growth stage", labelOf(STAGES, identity?.growthStage))}
                  {summaryRow("Current self-concept", identity?.currentSelfConcept)}
                  {summaryRow("Ideal self-concept", identity?.idealSelfConcept)}
                </VStack>
              )}
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <HStack className="justify-between items-center">
                <View className="flex-1 pr-3">
                  <Text className="text-lg font-bold text-typography-950">What Saku remembers</Text>
                  <Text className="text-xs text-typography-600">
                    Goals, patterns and plans Saku picked up. You can delete any of it.
                  </Text>
                </View>
                <Button
                  action="secondary"
                  variant="outline"
                  size="sm"
                  onPress={() => setMemoryOpen(true)}
                  isDisabled={!uid}
                >
                  <ButtonText>View</ButtonText>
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

      <SheetScreen
        visible={editOpen}
        title="Identity Profile"
        subtitle="These fields are yours. Saku reads them, you own them."
        onClose={() => setEditOpen(false)}
        footer={
          <HStack className="justify-end">
            <Button action="secondary" onPress={onSave} isDisabled={!uid || !draft || saving}>
              <ButtonText>{saving ? "Saving..." : "Save"}</ButtonText>
            </Button>
          </HStack>
        }
      >
        <VStack space="md">
          {saveFailed ? <Text className="text-typography-950">Couldn't save. Check your connection and try again.</Text> : null}
          <View>
            <Text className="text-sm text-typography-600 mb-2">Preferred tone</Text>
            <HStack className="flex-wrap gap-2">
              {TONES.map(([value, label]) => (
                <Button
                  key={value}
                  size="sm"
                  action="primary"
                  variant={draft?.preferredTone === value ? "solid" : "outline"}
                  onPress={() => setDraft((prev) => (prev ? { ...prev, preferredTone: value } : prev))}
                >
                  <ButtonText>{label}</ButtonText>
                </Button>
              ))}
            </HStack>
          </View>

          <View>
            <Text className="text-sm text-typography-600 mb-2">Growth stage</Text>
            <HStack className="flex-wrap gap-2">
              {STAGES.map(([value, label]) => (
                <Button
                  key={value}
                  size="sm"
                  action="primary"
                  variant={draft?.growthStage === value ? "solid" : "outline"}
                  onPress={() => setDraft((prev) => (prev ? { ...prev, growthStage: value } : prev))}
                >
                  <ButtonText>{label}</ButtonText>
                </Button>
              ))}
            </HStack>
          </View>

          <View>
            <Text className="text-sm text-typography-600 mb-2">Current self-concept</Text>
            <Textarea>
              <TextareaInput
                value={draft?.currentSelfConcept ?? ""}
                onChangeText={(v) => setDraft((prev) => (prev ? { ...prev, currentSelfConcept: v } : prev))}
                placeholder="What do you believe you are like, today?"
              />
            </Textarea>
          </View>

          <View>
            <Text className="text-sm text-typography-600 mb-2">Ideal self-concept</Text>
            <Textarea>
              <TextareaInput
                value={draft?.idealSelfConcept ?? ""}
                onChangeText={(v) => setDraft((prev) => (prev ? { ...prev, idealSelfConcept: v } : prev))}
                placeholder="What kind of person are you training to become?"
              />
            </Textarea>
          </View>
        </VStack>
      </SheetScreen>

      <SakuMemorySheet visible={memoryOpen} uid={uid} onClose={() => setMemoryOpen(false)} />
    </ScrollView>
  );
}
