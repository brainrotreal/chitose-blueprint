import React, { useEffect, useMemo, useRef, useState } from "react";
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
import { useSaku } from "../../ai/saku/SakuRuntime";
import { PastWorkSheet } from "../../components/work/PastWorkSheet";
import { RehearsalSheet } from "./RehearsalSheet";
import type { SakuAction } from "../../ai/saku/SakuTypes";
import type { LessonChange } from "../../ai/saku/Lessons";
import { MODULES } from "../ModuleRegistry";

const SESSION_ID = "default";

const OPENER: ChatMessage = {
  role: "saku",
  text: "State your situation in one sentence. Then tell me the outcome you want.",
  timestamp: 0,
};

const STARTERS = [
  "Look at my recent writing. What keeps going wrong?",
  "I have a hard conversation coming up.",
  "What should I train today, and why?",
];

/** One short line describing what Saku did on its own this turn, so its autonomy is visible. */
function describeActions(actions: SakuAction[] = [], looked = 0, changed: LessonChange[] = []): string | null {
  const parts: string[] = [];
  if (looked) parts.push("looked through your past work");
  for (const c of changed) {
    const where = MODULES.find((m) => m.id === c.module)?.title ?? c.module;
    parts.push(c.locked ? `prepared something for a locked level of ${where}` : `${c.isNew ? "added" : "rewrote"} "${c.title}" in ${where}`);
  }
  const remembered = actions.filter((a) => a.type === "remember").length;
  if (remembered) parts.push(`remembered ${remembered} thing${remembered === 1 ? "" : "s"}`);
  if (actions.some((a) => a.type === "schedule_follow_up")) parts.push("scheduled a follow-up");
  if (actions.some((a) => a.type === "set_directive")) parts.push("updated today's directive");
  if (actions.some((a) => a.type === "forget")) parts.push("forgot something you corrected");
  return parts.length ? `Saku ${parts.join(", ")}.` : null;
}

export default function ChatbotScreen({ navigation }: { navigation: any }) {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;
  const { chatVersion } = useSaku();

  const mentorService = useMemo(() => new MentorService(), []);
  const progressService = useMemo(() => new ProgressService(), []);
  const scrollRef = useRef<ScrollView>(null);

  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([OPENER]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [sending, setSending] = useState(false);
  const [sheet, setSheet] = useState<"rehearse" | "past" | null>(null);

  // Load the conversation, and reload when Saku posts something on its own.
  useEffect(() => {
    let alive = true;
    async function load() {
      if (!uid) return;
      try {
        const history = await mentorService.loadRecentMessages(uid, SESSION_ID);
        if (alive) setMessages(history.length ? history : [OPENER]);
      } catch (e) {
        console.warn("[Chat] history load failed", e);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [uid, mentorService, chatVersion]);

  async function onSend(text = draft.trim()) {
    if (!uid || !text || sending) return;

    setSending(true);
    try {
      const userMsg: ChatMessage = { role: "user", text, timestamp: Date.now() };
      const history = messages.filter((m) => m !== OPENER);
      setMessages((prev) => [...prev, userMsg]);
      setDraft("");
      await mentorService.ensureSession(uid, SESSION_ID);
      await mentorService.saveMessage(uid, SESSION_ID, userMsg);

      const resp = await mentorService.sendMessage(uid, text, history);
      const sakuMsg: ChatMessage = {
        role: "saku",
        text: resp.visibleMessage,
        timestamp: Date.now(),
        links: resp.links?.length ? resp.links : undefined,
      };
      setMessages((prev) => [...prev, sakuMsg]);
      const note = describeActions(resp.actions, resp.looked, resp.changed);
      if (note) setNotes((n) => ({ ...n, [sakuMsg.timestamp]: note }));
      await mentorService.saveMessage(uid, SESSION_ID, sakuMsg);

      // The answer is already on screen, so a failed log entry must not look like a failed message.
      progressService.appendBehaviorLog(uid, {
        eventType: "mentor_message",
        userInput: "mentor chat turn",
        interpretedPattern: "seeking_guidance",
        outcome: "response_delivered",
      }).catch((e) => console.warn("[Chat] log failed", e));
    } catch (e) {
      console.warn("[Chat] send failed", e);
      setMessages((prev) => [
        ...prev,
        { role: "saku", text: "I couldn't think that through just now. Your message is back in the box, so try again in a moment.", timestamp: Date.now() },
      ]);
      setDraft((d) => d || text);
    } finally {
      setSending(false);
    }
  }

  return (
    <View className="flex-1 bg-background-50">
      <HStack className="justify-between items-center px-4 pt-4">
        <Text className="text-2xl font-bold text-typography-950">Saku Mentor</Text>
        <Button action="secondary" variant="outline" size="sm" onPress={() => setSheet("rehearse")} isDisabled={!uid}>
          <ButtonText>Rehearse</ButtonText>
        </Button>
      </HStack>
      <ScrollView
        ref={scrollRef}
        className="flex-1 px-4 pt-4"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        <VStack space="md">
          {messages.map((m, idx) => (
            <View key={`${m.timestamp}-${idx}`}>
              <Card className={`p-3 ${m.role === "user" ? "bg-background-100" : "bg-secondary-500/20"}`}>
                <Text className="text-xs text-typography-600 mb-1">
                  {m.role === "user" ? "You" : m.unprompted ? "Saku • reached out" : "Saku"}
                </Text>
                <Text className="text-typography-950">{m.text}</Text>
                {m.links?.length ? (
                  <HStack className="gap-2 mt-3 flex-wrap">
                    {m.links.map((l) => (
                      <Button key={l.route + l.label} action="secondary" size="sm" onPress={() => navigation?.navigate(l.route)}>
                        <ButtonText>{l.label}</ButtonText>
                      </Button>
                    ))}
                  </HStack>
                ) : null}
              </Card>
              {notes[m.timestamp] ? <Text className="text-xs text-typography-600 mt-1 ml-1">{notes[m.timestamp]}</Text> : null}
            </View>
          ))}
          {messages.length === 1 && messages[0] === OPENER && !sending
            ? STARTERS.map((s) => (
                <Button key={s} action="primary" variant="outline" size="sm" className="self-start" onPress={() => onSend(s)} isDisabled={!uid}>
                  <ButtonText>{s}</ButtonText>
                </Button>
              ))
            : null}
          {sending ? <Text className="text-xs text-typography-600 ml-1">Saku is thinking...</Text> : null}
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
                placeholder="The situation, the outcome you want, what you tried."
              />
            </Textarea>
            <HStack className="justify-end">
              <Button action="secondary" onPress={() => onSend()} isDisabled={!uid || sending || !draft.trim()}>
                <ButtonText>{sending ? "Sending..." : "Send"}</ButtonText>
              </Button>
            </HStack>
          </VStack>
        </Card>
      </View>

      <RehearsalSheet visible={sheet === "rehearse"} uid={uid} onClose={() => setSheet(null)} onOpenPast={() => setSheet("past")} />
      <PastWorkSheet visible={sheet === "past"} uid={uid} module="mentor" title="Past rehearsals" onClose={() => setSheet(null)} />
    </View>
  );
}
