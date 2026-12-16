import React, { ReactNode, useMemo, useRef, useState } from "react";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { SheetScreen } from "../ui/SheetScreen";
import { WorkService } from "../../services/WorkService";
import type { GradedModule, WorkItem } from "../../ai/saku/SakuWork";
import { GradeCard } from "./GradeCard";

export interface RepField {
  key: string;
  label: string;
  placeholder: string;
  minChars: number;
  tall?: boolean;
}

export interface RepExercise {
  promptId: string;
  title: string;
  promptText: string;
  /** What a good answer contains. Only the grader sees it. */
  reference?: string;
  /** Shown under the grading, e.g. a model answer. */
  reveal?: ReactNode;
}

interface RepSheetProps {
  visible: boolean;
  uid?: string;
  module: GradedModule;
  exercise: RepExercise | null;
  fields: RepField[];
  onClose: () => void;
  /** A rep was saved or graded. */
  onChanged?: () => void;
  /** Adds a "Next" button after grading. */
  onNext?: () => void;
}

interface Run {
  /** Reserved once, so retrying a failed save never makes a second copy. */
  id?: string;
  phase: "writing" | "saving" | "grading" | "done";
  item?: WorkItem;
  error?: string;
}

const IDLE: Run = { phase: "writing" };

export const draftKey = (promptId: string, field: string) => `${promptId}/${field}`;

/**
 * One written rep from start to finish: write, save, grade, read the grading.
 * Drafts and results are kept per exercise, so closing the sheet or switching exercise loses nothing.
 */
export function RepSheet({ visible, uid, module, exercise, fields, onClose, onChanged, onNext }: RepSheetProps) {
  const work = useMemo(() => new WorkService(), []);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [runs, setRuns] = useState<Record<string, Run>>({});
  const active = useRef(new Set<string>());

  if (!exercise) return null;
  const { promptId } = exercise;
  const run = runs[promptId] ?? IDLE;
  const value = (f: RepField) => drafts[draftKey(promptId, f.key)] ?? "";
  const ready = fields.every((f) => value(f).trim().length >= f.minChars);

  const update = (patch: Partial<Run>) =>
    setRuns((all) => ({ ...all, [promptId]: { ...(all[promptId] ?? IDLE), ...patch } }));

  async function gradeItem(item: WorkItem) {
    update({ phase: "grading", item, error: undefined });
    try {
      update({ phase: "done", item: await work.grade(uid!, item, exercise!.reference) });
    } catch (e) {
      console.warn("[Rep] grading failed", e);
      update({ phase: "done", item, error: "Your work is saved, but the grading didn't go through." });
    }
    onChanged?.();
  }

  async function submit() {
    if (!uid || !ready || active.current.has(promptId)) return;
    active.current.add(promptId);
    const id = run.id ?? work.newId(uid, module);
    update({ phase: "saving", id, error: undefined });
    try {
      const userText =
        fields.length === 1
          ? value(fields[0]).trim()
          : fields
              .filter((f) => value(f).trim())
              .map((f) => `${f.label}:\n${value(f).trim()}`)
              .join("\n\n");
      const item = await work.save(uid, id, {
        module,
        promptId,
        title: exercise!.title,
        promptText: exercise!.promptText,
        userText,
      });
      await gradeItem(item);
    } catch (e) {
      console.warn("[Rep] save failed", e);
      update({ phase: "writing", error: "Couldn't save. Your text is still here. Check your connection and try again." });
    } finally {
      active.current.delete(promptId);
    }
  }

  /** Starts over on this exercise. Keeping the text lets the user revise it. */
  function restart(keepText: boolean) {
    setRuns(({ [promptId]: _, ...rest }) => rest);
    if (!keepText) {
      setDrafts((all) => Object.fromEntries(Object.entries(all).filter(([k]) => !k.startsWith(`${promptId}/`))));
    }
  }

  function close() {
    onClose();
    if (run.phase === "done" && run.item?.grade) restart(false);
  }

  const busy = run.phase === "saving" || run.phase === "grading";
  const footer =
    run.phase === "done" ? (
      <HStack className="justify-between">
        <Button action="primary" variant="outline" onPress={() => restart(true)}>
          <ButtonText>Revise</ButtonText>
        </Button>
        {run.item && !run.item.grade ? (
          <Button action="secondary" onPress={() => gradeItem(run.item!)}>
            <ButtonText>Grade again</ButtonText>
          </Button>
        ) : (
          <Button
            action="secondary"
            onPress={() => {
              if (!onNext) return close();
              restart(false);
              onNext();
            }}
          >
            <ButtonText>{onNext ? "Next" : "Done"}</ButtonText>
          </Button>
        )}
      </HStack>
    ) : (
      <HStack className="justify-end">
        <Button action="secondary" onPress={submit} isDisabled={!uid || !ready || busy}>
          <ButtonText>{run.phase === "saving" ? "Saving..." : run.phase === "grading" ? "Saku is reading..." : "Submit"}</ButtonText>
        </Button>
      </HStack>
    );

  const words = fields.map(value).join(" ").split(/\s+/).filter(Boolean).length;
  const subtitle =
    run.phase === "grading" ? "Saved" : run.phase === "done" ? "Saved to your past work" : `${words} word${words === 1 ? "" : "s"}`;

  return (
    <SheetScreen visible={visible} title={exercise.title} subtitle={subtitle} page={run.phase === "done" ? "done" : "write"} onClose={close} footer={footer}>
      <VStack space="lg">
        {run.error ? (
          <Card className="p-4 bg-background-100">
            <Text className="text-typography-950">{run.error}</Text>
          </Card>
        ) : null}

        {run.phase === "done" && run.item?.grade ? (
          <>
            <GradeCard grade={run.item.grade} xpAwarded={run.item.xpAwarded} />
            {exercise.reveal}
            <View>
              <Text className="text-sm text-typography-600 mb-1">Your answer</Text>
              <Text className="text-typography-800 leading-6">{run.item.userText}</Text>
            </View>
          </>
        ) : (
          <>
            <Text className="text-typography-950 leading-6">{exercise.promptText}</Text>
            {fields.map((f, i) => {
              const missing = f.minChars - value(f).trim().length;
              return (
                <View key={f.key}>
                  <HStack className="justify-between mb-2">
                    <Text className="text-sm text-typography-600">{f.label}</Text>
                    {missing > 0 ? (
                      <Text className="text-xs text-typography-600">
                        {missing} more character{missing === 1 ? "" : "s"}
                      </Text>
                    ) : null}
                  </HStack>
                  <Textarea size="md" className={f.tall ? "h-72" : undefined} isDisabled={busy || run.phase === "done"}>
                    <TextareaInput
                      value={value(f)}
                      onChangeText={(t) => setDrafts((all) => ({ ...all, [draftKey(promptId, f.key)]: t }))}
                      placeholder={f.placeholder}
                      accessibilityLabel={f.label}
                      autoFocus={i === 0}
                    />
                  </Textarea>
                </View>
              );
            })}
          </>
        )}
      </VStack>
    </SheetScreen>
  );
}
