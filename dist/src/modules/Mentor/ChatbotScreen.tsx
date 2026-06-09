import React, { useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { useUserStore } from "../../store/UserStore";
import { MentorService } from "./MentorService";
import { ChatMessage } from "./MentorTypes";
import { ProgressService } from "../../services/ProgressService";

export default function ChatbotScreen() {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;

  const mentorService = useMemo(() => new MentorService(), []);
  const progressService = useMemo(() => new ProgressService(), []);

  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "saku",
      text: "State your situation in one sentence. Then tell me the outcome you want.",
      timestamp: Date.now(),
    },
  ]);
  const [sending, setSending] = useState(false);

  async function onSend() {
    if (!uid) return;
    const text = draft.trim();
    if (!text) return;

    setSending(true);
    try {
      const sessionId = "default";
      await mentorService.ensureSession(uid, sessionId);

      const userMsg: ChatMessage = { role: "user", text, timestamp: Date.now() };
      setMessages((prev) => [...prev, userMsg]);
      setDraft("");
      await mentorService.saveMessage(uid, sessionId, userMsg);

      const resp = await mentorService.sendMessage(uid, text);
      const sakuMsg: ChatMessage = { role: "saku", text: resp.visibleMessage, timestamp: Date.now() };
      setMessages((prev) => [...prev, sakuMsg]);
      await mentorService.saveMessage(uid, sessionId, sakuMsg);

      await progressService.appendBehaviorLog(uid, {
        eventType: "mentor_message",
        userInput: "mentor chat turn",
        interpretedPattern: "seeking_guidance",
        outcome: "response_delivered",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <View className="flex-1 bg-background-50">
      <ScrollView className="flex-1 px-4 pt-4">
        <VStack space="md">
          <Text className="text-2xl font-bold text-typography-950">Saku Mentor</Text>
          {messages.map((m, idx) => (
            <Card
              key={idx}
              className={`p-3 ${m.role === "user" ? "bg-background-100" : "bg-secondary-500/20"}`}
            >
              <Text className="text-xs text-typography-600 mb-1">{m.role === "user" ? "You" : "Saku"}</Text>
              <Text className="text-typography-950">{m.text}</Text>
            </Card>
          ))}
          <View className="h-24" />
        </VStack>
      </ScrollView>

      <View className="px-4 pb-4 bg-background-50">
        <Card className="p-3 bg-background-100">
          <VStack space="sm">
            <Textarea size="md">
              <TextareaInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Situation → desired outcome → what you tried."
              />
            </Textarea>
            <HStack className="justify-end">
              <Button action="secondary" onPress={onSend} isDisabled={!uid || sending}>
                <ButtonText>{sending ? "Sending..." : "Send"}</ButtonText>
              </Button>
            </HStack>
          </VStack>
        </Card>
      </View>
    </View>
  );
}
