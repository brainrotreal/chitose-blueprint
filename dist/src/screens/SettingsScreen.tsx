import React, { useEffect, useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { Input, InputField } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useUserStore } from "../store/UserStore";
import { SettingsService, UserSettings } from "../services/SettingsService";
import { ApiKeyService } from "../services/ApiKeyService";

export default function SettingsScreen() {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;
  const settingsService = useMemo(() => new SettingsService(), []);

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openAIKeyDraft, setOpenAIKeyDraft] = useState("");
  const [hasSessionKey, setHasSessionKey] = useState(ApiKeyService.hasOpenAIKey());

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!uid) return;
      setLoading(true);
      try {
        const s = await settingsService.getSettings(uid);
        if (alive) setSettings(s);
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [uid, settingsService]);

  async function onSave() {
    if (!uid || !settings) return;
    setSaving(true);
    try {
      await settingsService.updateSettings(uid, settings);
    } finally {
      setSaving(false);
    }
  }

  async function onClearMemory() {
    if (!uid) return;
    await settingsService.clearAIMemory(uid);
  }

  async function onResetProgress() {
    if (!uid) return;
    await settingsService.resetProgress(uid);
  }

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <View>
            <Text className="text-2xl font-bold text-typography-950">Settings</Text>
            <Text className="text-typography-700 mt-1">
              OpenAI keys are stored in-memory for this session (not in Firestore). You can also set EXPO_PUBLIC_OPENAI_API_KEY.
            </Text>
          </View>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">AI Provider</Text>
              <Text className="text-xs text-typography-600">
                {loading ? "Loading..." : "Pick provider/model for later backend wiring."}
              </Text>

              <View>
                <Text className="text-sm text-typography-600 mb-2">Provider</Text>
                <Input>
                  <InputField
                    value={settings?.aiProvider ?? ""}
                    placeholder="openai | anthropic | gemini | local"
                    onChangeText={(v) => setSettings((p) => (p ? { ...p, aiProvider: v as any } : p))}
                  />
                </Input>
              </View>

              <View>
                <Text className="text-sm text-typography-600 mb-2">Model</Text>
                <Input>
                  <InputField
                    value={settings?.selectedModel ?? ""}
                    placeholder="model id (placeholder)"
                    onChangeText={(v) => setSettings((p) => (p ? { ...p, selectedModel: v } : p))}
                  />
                </Input>
              </View>

              <HStack className="justify-between items-center">
                <View>
                  <Text className="text-sm text-typography-600">Proactive mode</Text>
                  <Text className="text-xs text-typography-600">Simulated triggers later (app open + daily schedule).</Text>
                </View>
                <Switch
                  value={!!settings?.proactiveModeEnabled}
                  onValueChange={(v) => setSettings((p) => (p ? { ...p, proactiveModeEnabled: v } : p))}
                />
              </HStack>

              <Button action="secondary" onPress={onSave} isDisabled={!uid || !settings || saving}>
                <ButtonText>{saving ? "Saving..." : "Save Settings"}</ButtonText>
              </Button>
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">OpenAI API Key</Text>
              <Text className="text-xs text-typography-600">
                Status: {hasSessionKey ? "key loaded" : "no key loaded"} (session only)
              </Text>

              <View>
                <Text className="text-sm text-typography-600 mb-2">Key</Text>
                <Input>
                  <InputField
                    value={openAIKeyDraft}
                    placeholder="sk-... (kept only for this session)"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onChangeText={setOpenAIKeyDraft}
                  />
                </Input>
              </View>

              <HStack className="justify-between">
                <Button
                  action="secondary"
                  onPress={async () => {
                    if (!uid) return;
                    ApiKeyService.setOpenAISessionKey(openAIKeyDraft);
                    const ok = ApiKeyService.hasOpenAIKey();
                    setHasSessionKey(ok);
                    await settingsService.setHasApiKeyFlag(uid, ok);
                  }}
                  isDisabled={!uid}
                >
                  <ButtonText>Use Key (Session)</ButtonText>
                </Button>
                <Button
                  action="negative"
                  variant="outline"
                  onPress={async () => {
                    if (!uid) return;
                    ApiKeyService.clearOpenAISessionKey();
                    setHasSessionKey(ApiKeyService.hasOpenAIKey());
                    setOpenAIKeyDraft("");
                    await settingsService.setHasApiKeyFlag(uid, false);
                  }}
                  isDisabled={!uid}
                >
                  <ButtonText>Clear</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">Data Controls</Text>
              <Button action="negative" onPress={onClearMemory} isDisabled={!uid}>
                <ButtonText>Delete AI Memory (distilled)</ButtonText>
              </Button>
              <Button action="negative" variant="outline" onPress={onResetProgress} isDisabled={!uid}>
                <ButtonText>Reset Progress</ButtonText>
              </Button>
              <Text className="text-xs text-typography-600">
                Chat transcripts are separate from distilled memory. This clears `aiMemory.*` only.
              </Text>
            </VStack>
          </Card>
        </VStack>
      </View>
    </ScrollView>
  );
}
