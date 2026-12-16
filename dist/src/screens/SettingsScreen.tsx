import React, { useEffect, useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useUserStore } from "../store/UserStore";
import { SettingsService, UserSettings } from "../services/SettingsService";
import { confirmAction } from "../components/ui/confirm";
import { SheetScreen } from "../components/ui/SheetScreen";
import { CLAUDE_MODELS, DEFAULT_CLAUDE_MODEL } from "../ai/saku/SakuCloud";
import { disableSakuPush, registerSakuPush } from "../ai/saku/SakuPush";

const PROVIDERS: { id: UserSettings["aiProvider"]; label: string }[] = [
  { id: "anthropic", label: "Claude" },
  { id: "local", label: "Offline" },
];

export default function SettingsScreen({ navigation }: { navigation: any }) {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;
  const settingsService = useMemo(() => new SettingsService(), []);

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiDraft, setAiDraft] = useState<UserSettings | null>(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!uid) return;
      setLoading(true);
      try {
        const s = await settingsService.getSettings(uid);
        if (alive) setSettings(s);
      } catch (e) {
        console.warn("[Settings] load failed", e);
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [uid, settingsService]);

  async function run(action: () => Promise<void>, done: string) {
    try {
      await action();
      setNotice(done);
    } catch (e) {
      console.warn("[Settings] action failed", e);
      setNotice("That didn't go through. Check your connection and try again.");
    }
  }

  async function saveAI() {
    if (!uid || !aiDraft) return;
    setSaving(true);
    try {
      await settingsService.updateSettings(uid, aiDraft);
      setSettings(aiDraft);
      setAiOpen(false);
    } catch (e) {
      console.warn("[Settings] save failed", e);
      setNotice("Couldn't save Saku's settings. Check your connection and try again.");
      setAiOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function toggleProactive(v: boolean) {
    if (!uid || !settings) return;
    setSettings({ ...settings, sakuProactive: v });
    try {
      await settingsService.updateSettings(uid, { sakuProactive: v });
    } catch (e) {
      console.warn("[Settings] toggle failed", e);
      setSettings(settings);
      return;
    }
    if (v) registerSakuPush(uid);
    else disableSakuPush(uid).catch(() => {});
  }

  // Anything but "local" runs on Claude (older accounts may still say "gemini" or "openai").
  const isOffline = (x: UserSettings | null) => x?.aiProvider === "local";
  const modelId = (x: UserSettings | null) =>
    CLAUDE_MODELS.some((m) => m.id === x?.selectedModel) ? (x?.selectedModel as string) : DEFAULT_CLAUDE_MODEL;
  const providerLabel = isOffline(settings) ? "Offline" : "Claude";
  const modelLabel = isOffline(settings)
    ? "built-in"
    : CLAUDE_MODELS.find((m) => m.id === modelId(settings))?.label ?? DEFAULT_CLAUDE_MODEL;

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <HStack className="justify-between items-center">
            <Text className="text-2xl font-bold text-typography-950">Settings</Text>
            <Button action="secondary" variant="outline" size="sm" onPress={() => navigation?.navigate("Profile")}>
              <ButtonText>Back</ButtonText>
            </Button>
          </HStack>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <HStack className="justify-between items-center">
                <Text className="text-lg font-bold text-typography-950">Saku's brain</Text>
                <Button
                  action="secondary"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    setAiDraft(settings);
                    setAiOpen(true);
                  }}
                  isDisabled={!uid || !settings}
                >
                  <ButtonText>Edit</ButtonText>
                </Button>
              </HStack>
              <Text className="text-typography-800">
                {loading ? "Loading..." : `${providerLabel} • ${modelLabel}`}
              </Text>
              <HStack className="justify-between items-center">
                <View className="flex-1 pr-3">
                  <Text className="text-sm text-typography-600">Saku reaches out on its own</Text>
                  <Text className="text-xs text-typography-600">Follow-ups, streak saves and nudges when it judges the moment is right.</Text>
                </View>
                <Switch value={settings?.sakuProactive !== false} onValueChange={toggleProactive} isDisabled={!settings} />
              </HStack>
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">Data Controls</Text>
              <Button
                action="negative"
                onPress={() =>
                  confirmAction("Delete AI memory?", "Saku forgets everything it has learned about you. Chats and past work stay.", "Delete", () =>
                    run(() => settingsService.clearAIMemory(uid!), "Saku's memory is empty.")
                  )
                }
                isDisabled={!uid}
              >
                <ButtonText>Delete AI Memory</ButtonText>
              </Button>
              <Button
                action="negative"
                variant="outline"
                onPress={() =>
                  confirmAction("Reset progress?", "XP, level and streak go back to zero. Your past work stays.", "Reset", () =>
                    run(() => settingsService.resetProgress(uid!), "XP, level and streak are back to zero.")
                  )
                }
                isDisabled={!uid}
              >
                <ButtonText>Reset Progress</ButtonText>
              </Button>
              <Text className="text-xs text-typography-600">{notice ?? "Chats and past exercises are kept separately from Saku's memory."}</Text>
            </VStack>
          </Card>
        </VStack>
      </View>

      <SheetScreen
        visible={aiOpen}
        title="Saku's brain"
        onClose={() => setAiOpen(false)}
        footer={
          <HStack className="justify-end">
            <Button action="secondary" onPress={saveAI} isDisabled={!uid || !aiDraft || saving}>
              <ButtonText>{saving ? "Saving..." : "Save Settings"}</ButtonText>
            </Button>
          </HStack>
        }
      >
        <VStack space="lg">
          <View>
            <Text className="text-sm text-typography-600 mb-2">Provider</Text>
            <HStack className="gap-3">
              {PROVIDERS.map((p) => (
                <Button
                  key={p.id}
                  className="flex-1"
                  action="primary"
                  variant={(p.id === "local") === isOffline(aiDraft) ? "solid" : "outline"}
                  onPress={() => setAiDraft((d) => (d ? { ...d, aiProvider: p.id } : d))}
                >
                  <ButtonText>{p.label}</ButtonText>
                </Button>
              ))}
            </HStack>
            <Text className="text-xs text-typography-600 mt-2">
              Offline uses Saku's built-in rules: it still remembers, follows up and nudges, but replies are simpler.
            </Text>
          </View>

          {!isOffline(aiDraft) ? (
            <View>
              <Text className="text-sm text-typography-600 mb-2">Model</Text>
              <HStack className="gap-3">
                {CLAUDE_MODELS.map((m) => (
                  <Button
                    key={m.id}
                    className="flex-1"
                    action="primary"
                    variant={modelId(aiDraft) === m.id ? "solid" : "outline"}
                    onPress={() => setAiDraft((d) => (d ? { ...d, selectedModel: m.id } : d))}
                  >
                    <ButtonText>{m.label}</ButtonText>
                  </Button>
                ))}
              </HStack>
              <Text className="text-xs text-typography-600 mt-2">
                Sonnet thinks deeper; Haiku answers faster and costs less. Nudges always use Haiku.
              </Text>
            </View>
          ) : null}
        </VStack>
      </SheetScreen>

    </ScrollView>
  );
}
