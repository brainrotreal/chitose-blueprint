import React, { useMemo, useState } from "react";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { confirmAction } from "../ui/confirm";
import type { LevelState, StoredLesson } from "../../ai/saku/Lessons";
import { LessonService } from "../../services/LessonService";

interface CurriculumCardsProps {
  uid?: string;
  levels: LevelState;
  changes: StoredLesson[];
  ready: boolean;
  /** What a pass takes, e.g. "60/100". */
  passMark?: string;
}

/** Closes a module's list: what opens the next level, and what Saku has changed here. */
export function CurriculumCards({ uid, levels, changes, ready, passMark = "60/100" }: CurriculumCardsProps) {
  const lessons = useMemo(() => new LessonService(), []);
  const [failed, setFailed] = useState(false);
  if (!ready) return null;

  const { next, locked, unlocked } = levels;

  function undo(s: StoredLesson) {
    setFailed(false);
    confirmAction(
      s.isNew ? "Remove this lesson?" : "Bring back the original?",
      s.isNew ? `"${s.lesson.title}" will be deleted. The work you did on it stays.` : `Saku's version of "${s.lesson.title}" will be deleted.`,
      s.isNew ? "Remove" : "Restore",
      () => {
        lessons.undo(uid!, s.lesson.id).catch((e) => {
          console.warn("[Lessons] undo failed", e);
          setFailed(true);
        });
      }
    );
  }

  return (
    <>
      {next ? (
        <Card className="p-4 bg-background-100">
          <VStack space="sm">
            <Text className="text-lg font-bold text-typography-950">Level {next.level} is locked</Text>
            <Text className="text-typography-700">
              Pass {next.missing} more at level {unlocked} to open it. A pass is {passMark} or better.
              {changes.some((s) => s.isNew) ? " Lessons Saku made are extra, so they don't count here." : ""}
            </Text>
            {locked.length > 1 ? (
              <Text className="text-xs text-typography-600">
                {locked.length === 2 ? `Level ${locked[1]} comes` : `Levels ${locked.slice(1).join(", ").replace(/, (\d)$/, " and $1")} come`} after that.
              </Text>
            ) : null}
          </VStack>
        </Card>
      ) : null}

      {changes.length ? (
        <Card className="p-4 bg-background-100">
          <VStack space="md">
            <Text className="text-lg font-bold text-typography-950">Saku's changes</Text>
            {failed ? <Text className="text-typography-950">That didn't go through. Check your connection and try again.</Text> : null}
            {changes.map((s) => (
              <HStack key={s.lesson.id} className="items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-typography-950">{s.lesson.title}</Text>
                  <Text className="text-xs text-typography-600">
                    {s.isNew ? "Made for you" : "Rewritten for you"}, {new Date(s.updatedAt).toLocaleDateString()}
                  </Text>
                </View>
                <Button action="primary" variant="outline" size="sm" onPress={() => undo(s)}>
                  <ButtonText>{s.isNew ? "Remove" : "Restore original"}</ButtonText>
                </Button>
              </HStack>
            ))}
          </VStack>
        </Card>
      ) : null}
    </>
  );
}
