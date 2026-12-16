import React, { useEffect, useMemo, useRef, useState } from "react";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { SheetScreen } from "../../components/ui/SheetScreen";
import { GradeCard } from "../../components/work/GradeCard";
import { CurriculumCards } from "../../components/work/CurriculumCards";
import { useCurriculum } from "../../components/work/useCurriculum";
import { useExerciseLog } from "../../components/work/useExerciseLog";
import { WorkService } from "../../services/WorkService";
import { cloudModel, cloudRehearse } from "../../ai/saku/SakuCloud";
import { REHEARSAL_MAX_LINES, REHEARSALS, RehearsalScenario } from "../../ai/saku/RehearsalScenarios";
import { REHEARSAL_USER, WorkItem } from "../../ai/saku/SakuWork";

const MIN_LINES = 3;

interface RehearsalSheetProps {
  visible: boolean;
  uid?: string;
  onClose: () => void;
  onOpenPast: () => void;
}

type Line = { role: "user" | "saku"; text: string };

const briefOf = (s: RehearsalScenario) => `${s.setup}\nTalking to: ${s.who}.\nYour goal: ${s.goal}`;

/** Practise a hard conversation: Saku plays the other person, then marks the user's side of it. */
export function RehearsalSheet({ visible, uid, onClose, onOpenPast }: RehearsalSheetProps) {
  const work = useMemo(() => new WorkService(), []);
  const { best, loaded, reload } = useExerciseLog(uid, "mentor");
  const { open, levels, changes, ready } = useCurriculum(uid, "mentor", REHEARSALS, best, loaded);
  const [scenario, setScenario] = useState<RehearsalScenario | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<"reply" | "grade" | null>(null);
  const [result, setResult] = useState<WorkItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const workId = useRef<string | null>(null);
  // Goes up whenever a conversation starts or is left, so a late reply can't land in another one.
  const take = useRef(0);

  function begin(s: RehearsalScenario | null) {
    take.current++;
    setScenario(s);
    setLines(s ? [{ role: "saku", text: s.opening }] : []);
    setDraft("");
    setBusy(null);
    setResult(null);
    setNotice(null);
    workId.current = null;
  }

  useEffect(() => {
    // Keep an unfinished conversation when the sheet closes, but not a finished one.
    if (!visible && result) begin(null);
  }, [visible]);

  const said = lines.filter((l) => l.role === "user").length;
  const full = said >= REHEARSAL_MAX_LINES;

  async function say() {
    const text = draft.trim();
    if (!uid || !scenario || !text || busy) return;
    const mine = take.current;
    const history: Line[] = [...lines, { role: "user", text }];
    setLines(history);
    setDraft("");
    setBusy("reply");
    setNotice(null);
    try {
      const model = await cloudModel(uid);
      if (!model) throw new Error("offline brain selected");
      const reply = await cloudRehearse({ scenarioId: scenario.id, history, model });
      if (!reply) throw new Error("empty reply");
      if (take.current === mine) setLines([...history, { role: "saku", text: reply }]);
    } catch (e) {
      console.warn("[Rehearsal] reply failed", e);
      if (take.current !== mine) return;
      setLines(lines);
      setDraft(text);
      setNotice("Rehearsals need my full brain, and I can't reach it right now. Check your connection, and that Settings isn't set to Offline.");
    } finally {
      if (take.current === mine) setBusy(null);
    }
  }

  async function finish() {
    if (!uid || !scenario || busy) return;
    const mine = take.current;
    setBusy("grade");
    setNotice(null);
    const name = scenario.who.split(",")[0];
    try {
      workId.current ??= work.newId(uid, "mentor");
      const saved = await work.save(uid, workId.current, {
        module: "mentor",
        promptId: scenario.id,
        title: scenario.title,
        promptText: briefOf(scenario),
        // One line of text per turn, so the two voices stay apart.
        userText: lines.map((l) => `${l.role === "user" ? REHEARSAL_USER : `${name}: `}${l.text.replace(/\s*\n+\s*/g, " ")}`).join("\n"),
      });
      const graded = await work.grade(uid, saved);
      reload();
      if (take.current === mine) setResult(graded);
    } catch (e) {
      console.warn("[Rehearsal] save failed", e);
      if (take.current === mine) setNotice("Couldn't save this conversation. It's still here, so try again in a moment.");
    } finally {
      if (take.current === mine) setBusy(null);
    }
  }

  const footer = !scenario ? undefined : result ? (
    <HStack className="justify-between">
      <Button action="primary" variant="outline" onPress={() => begin(scenario)}>
        <ButtonText>Try again</ButtonText>
      </Button>
      <Button action="secondary" onPress={() => begin(null)}>
        <ButtonText>Other conversations</ButtonText>
      </Button>
    </HStack>
  ) : (
    <VStack space="sm">
      {full ? null : (
        <Textarea size="md" isDisabled={!!busy}>
          <TextareaInput value={draft} onChangeText={setDraft} placeholder="What do you say?" accessibilityLabel="Your line" />
        </Textarea>
      )}
      <HStack className="justify-between">
        <Button action="primary" variant="outline" onPress={finish} isDisabled={!!busy || said < MIN_LINES}>
          <ButtonText>{busy === "grade" ? "Saku is reading..." : "End and grade"}</ButtonText>
        </Button>
        {full ? null : (
          <Button action="secondary" onPress={say} isDisabled={!uid || !!busy || !draft.trim()}>
            <ButtonText>Say it</ButtonText>
          </Button>
        )}
      </HStack>
    </VStack>
  );

  return (
    <SheetScreen
      visible={visible}
      title={scenario?.title ?? "Rehearse a conversation"}
      subtitle={result ? "Saved to your past work" : scenario ? `You: ${said} of ${REHEARSAL_MAX_LINES} lines` : undefined}
      page={result ? "result" : scenario?.id ?? "list"}
      followEnd={said > 0 && !result}
      onClose={onClose}
      footer={footer}
    >
      {!scenario ? (
        <VStack space="md">
          <HStack className="justify-between items-center">
            <Text className="flex-1 pr-3 text-typography-700">Saku plays the other person. You get {REHEARSAL_MAX_LINES} lines, then an honest verdict.</Text>
            <Button action="secondary" variant="outline" size="sm" onPress={onOpenPast}>
              <ButtonText>Past</ButtonText>
            </Button>
          </HStack>
          {open.map((s) => (
            <Card key={s.id} className="p-4 bg-background-100">
              <VStack space="sm">
                <HStack className="justify-between items-start">
                  <Text className="flex-1 pr-3 font-bold text-typography-950">{s.title}</Text>
                  <Text className="text-xs text-typography-600">Level {s.difficulty}/5{best[s.id] !== undefined ? ` • Best ${best[s.id]}/100` : ""}</Text>
                </HStack>
                <Text className="text-typography-800 leading-6">{s.setup}</Text>
                <HStack className="justify-end">
                  <Button action="secondary" size="sm" onPress={() => begin(s)} isDisabled={!ready}>
                    <ButtonText>Start</ButtonText>
                  </Button>
                </HStack>
              </VStack>
            </Card>
          ))}
          <CurriculumCards uid={uid} levels={levels} changes={changes} ready={ready} />
        </VStack>
      ) : (
        <VStack space="md">
          {notice ? (
            <Card className="p-4 bg-background-100">
              <Text className="text-typography-950">{notice}</Text>
            </Card>
          ) : null}
          {result?.grade ? <GradeCard grade={result.grade} xpAwarded={result.xpAwarded} /> : null}
          <Card className="p-4 bg-background-100">
            <VStack space="sm">
              <Text className="text-typography-800 leading-6">{scenario.setup}</Text>
              <Text className="text-typography-950">Your goal: {scenario.goal}</Text>
            </VStack>
          </Card>
          {lines.map((l, i) => (
            <Card key={i} className={`p-3 ${l.role === "user" ? "bg-background-100" : "bg-secondary-500/20"}`}>
              <Text className="text-xs text-typography-600 mb-1">{l.role === "user" ? "You" : scenario.who}</Text>
              <Text className="text-typography-950">{l.text}</Text>
            </Card>
          ))}
          {busy === "reply" ? <Text className="text-xs text-typography-600">{scenario.who.split(",")[0]} is thinking...</Text> : null}
          {result ? null : (
            <HStack>
              <Button action="primary" variant="outline" size="sm" onPress={() => begin(null)} isDisabled={busy === "grade"}>
                <ButtonText>Leave this conversation</ButtonText>
              </Button>
            </HStack>
          )}
        </VStack>
      )}
    </SheetScreen>
  );
}
