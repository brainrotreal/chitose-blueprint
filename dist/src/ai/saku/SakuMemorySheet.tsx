import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { Input, InputField } from "@/components/ui/input";
import { SheetScreen } from "../../components/ui/SheetScreen";
import { SakuStore } from "./SakuStore";
import { SakuIntent, SakuMemory, SakuMemoryKind } from "./SakuTypes";

const KIND_LABEL: Record<SakuMemoryKind, string> = {
  goal: "Goals",
  commitment: "Promises",
  event: "Coming up",
  pattern: "Patterns",
  preference: "Preferences",
  fact: "About you",
};
const ORDER: SakuMemoryKind[] = ["goal", "commitment", "event", "pattern", "preference", "fact"];

interface Props {
  visible: boolean;
  uid?: string;
  onClose: () => void;
}

/** Everything Saku knows and plans, visible and deletable by the user. */
export function SakuMemorySheet({ visible, uid, onClose }: Props) {
  const store = useMemo(() => new SakuStore(), []);
  const [memories, setMemories] = useState<SakuMemory[]>([]);
  const [intents, setIntents] = useState<SakuIntent[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const [m, i] = await Promise.all([store.listMemories(uid), store.pendingIntents(uid)]);
      setMemories(m);
      setIntents(i);
    } finally {
      setLoading(false);
    }
  }, [uid, store]);

  useEffect(() => {
    if (visible) load();
  }, [visible, load]);

  async function forget(id: string) {
    if (!uid) return;
    setMemories((prev) => prev.filter((m) => m.id !== id));
    await store.forget(uid, id);
  }

  async function cancelIntent(id: string) {
    if (!uid) return;
    setIntents((prev) => prev.filter((i) => i.id !== id));
    await store.setIntentStatus(uid, id, "dismissed");
  }

  async function addNote() {
    if (!uid || note.trim().length < 4) return;
    await store.remember(uid, { text: note.trim(), kind: "fact", importance: 4, source: "user" });
    setNote("");
    setAdding(false);
    load();
  }

  return (
    <SheetScreen
      visible={visible}
      title="What Saku remembers"
      subtitle={loading ? "Loading..." : `${memories.length} memories • ${intents.length} planned follow-ups`}
      onClose={onClose}
      footer={
        adding ? (
          <VStack space="sm">
            <Input>
              <InputField value={note} onChangeText={setNote} placeholder="Something Saku should always keep in mind" autoFocus />
            </Input>
            <HStack className="justify-between">
              <Button action="primary" variant="outline" onPress={() => setAdding(false)}>
                <ButtonText>Cancel</ButtonText>
              </Button>
              <Button action="secondary" onPress={addNote} isDisabled={note.trim().length < 4}>
                <ButtonText>Save</ButtonText>
              </Button>
            </HStack>
          </VStack>
        ) : (
          <HStack className="justify-end">
            <Button action="secondary" onPress={() => setAdding(true)} isDisabled={!uid}>
              <ButtonText>Tell Saku something</ButtonText>
            </Button>
          </HStack>
        )
      }
    >
      <VStack space="lg">
        {intents.length ? (
          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">Saku will follow up</Text>
              {intents.map((i) => (
                <HStack key={i.id} className="justify-between items-start gap-3">
                  <View className="flex-1">
                    <Text className="text-typography-950">{i.message}</Text>
                    <Text className="text-xs text-typography-600">{new Date(i.dueAt).toLocaleString()}</Text>
                  </View>
                  <Button action="negative" variant="outline" size="sm" onPress={() => cancelIntent(i.id)}>
                    <ButtonText>Cancel</ButtonText>
                  </Button>
                </HStack>
              ))}
            </VStack>
          </Card>
        ) : null}

        {ORDER.map((kind) => {
          const items = memories.filter((m) => m.kind === kind);
          if (!items.length) return null;
          return (
            <Card key={kind} className="p-4 bg-background-100">
              <VStack space="md">
                <Text className="text-lg font-bold text-typography-950">{KIND_LABEL[kind]}</Text>
                {items.map((m) => (
                  <HStack key={m.id} className="justify-between items-start gap-3">
                    <Text className="flex-1 text-typography-900">{m.text}</Text>
                    <Button action="negative" variant="outline" size="sm" onPress={() => forget(m.id)}>
                      <ButtonText>Forget</ButtonText>
                    </Button>
                  </HStack>
                ))}
              </VStack>
            </Card>
          );
        })}

        {!loading && !memories.length && !intents.length ? (
          <Text className="text-typography-700">
            Nothing yet. Talk to Saku about what you want and what's coming up, and it will start keeping track.
          </Text>
        ) : null}
      </VStack>
    </SheetScreen>
  );
}
