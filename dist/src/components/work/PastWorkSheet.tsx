import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { SheetScreen } from "../ui/SheetScreen";
import { WorkService } from "../../services/WorkService";
import type { WorkItem, WorkModule } from "../../ai/saku/SakuWork";
import { GradeCard } from "./GradeCard";

const PAGE = 20;

interface PastWorkSheetProps {
  visible: boolean;
  uid?: string;
  module: WorkModule;
  title: string;
  onClose: () => void;
  /** Finds the grader's notes for an exercise, so grading it again uses the same standard. */
  referenceFor?: (promptId: string) => string | undefined;
}

/** Every rep the user has finished in a module, newest first. Tap one to read it in full. */
export function PastWorkSheet({ visible, uid, module, title, onClose, referenceFor }: PastWorkSheetProps) {
  const work = useMemo(() => new WorkService(), []);
  const [items, setItems] = useState<WorkItem[]>([]);
  const [more, setMore] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [openId, setOpenId] = useState<string | null>(null);
  const [grading, setGrading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(
    async (before?: number) => {
      if (!uid) return;
      setState("loading");
      try {
        const page = await work.list(uid, module, PAGE, before);
        setItems((old) => (before ? [...old, ...page] : page));
        setMore(page.length === PAGE);
        setState("ready");
      } catch (e) {
        console.warn("[PastWork] load failed", e);
        setState("failed");
      }
    },
    [uid, module, work]
  );

  useEffect(() => {
    if (!visible) return;
    setOpenId(null);
    setNotice(null);
    setItems([]);
    load();
  }, [visible, load]);

  const open = items.find((i) => i.id === openId) ?? null;

  async function gradeAgain(item: WorkItem) {
    if (!uid) return;
    setGrading(true);
    setNotice(null);
    try {
      const graded = await work.grade(uid, item, referenceFor?.(item.promptId));
      setItems((all) => all.map((i) => (i.id === item.id ? graded : i)));
      if (graded.grade?.gradedBy !== "claude") setNotice("Saku's full judgement isn't reachable right now. Try again later.");
    } catch (e) {
      console.warn("[PastWork] grading failed", e);
      setNotice("The grading didn't go through. Try again in a moment.");
    } finally {
      setGrading(false);
    }
  }

  const canGrade = open && module !== "cadence" && open.grade?.gradedBy !== "claude";

  return (
    <SheetScreen
      visible={visible}
      title={open ? open.title : title}
      subtitle={open ? new Date(open.timestamp).toLocaleString() : undefined}
      page={open?.id ?? "list"}
      onClose={onClose}
      footer={
        open ? (
          <HStack className="justify-between">
            <Button action="primary" variant="outline" onPress={() => setOpenId(null)}>
              <ButtonText>Back to list</ButtonText>
            </Button>
            {canGrade ? (
              <Button action="secondary" onPress={() => gradeAgain(open)} isDisabled={grading}>
                <ButtonText>{grading ? "Saku is reading..." : "Grade with Saku"}</ButtonText>
              </Button>
            ) : null}
          </HStack>
        ) : undefined
      }
    >
      {open ? (
        <VStack space="lg">
          {notice ? <Text className="text-typography-700">{notice}</Text> : null}
          <View>
            <Text className="text-sm text-typography-600 mb-1">Exercise</Text>
            <Text className="text-typography-800 leading-6">{open.promptText}</Text>
          </View>
          <View>
            <Text className="text-sm text-typography-600 mb-1">{module === "cadence" ? "Your reading" : "Your work"}</Text>
            <Text className="text-typography-950 leading-6">{open.userText}</Text>
          </View>
          {open.grade ? (
            <GradeCard grade={open.grade} xpAwarded={open.xpAwarded} />
          ) : (
            <Text className="text-typography-700">Saved, not graded yet.</Text>
          )}
        </VStack>
      ) : (
        <VStack space="md">
          {items.map((item) => (
            <Card key={item.id} className="p-4 bg-background-100">
              <VStack space="sm">
                <HStack className="justify-between items-start">
                  <View className="flex-1 pr-3">
                    <Text className="font-bold text-typography-950">{item.title}</Text>
                    <Text className="text-xs text-typography-600">{new Date(item.timestamp).toLocaleDateString()}</Text>
                  </View>
                  <Text className="text-typography-950">{item.grade ? `${item.grade.total}/100` : "Not graded"}</Text>
                </HStack>
                <Text className="text-typography-700" numberOfLines={2}>
                  {item.userText.replace(/\s+/g, " ")}
                </Text>
                <HStack className="justify-end">
                  <Button action="secondary" variant="outline" size="sm" onPress={() => setOpenId(item.id)}>
                    <ButtonText>Read</ButtonText>
                  </Button>
                </HStack>
              </VStack>
            </Card>
          ))}

          {state === "loading" ? <Text className="text-typography-700">Loading...</Text> : null}
          {state === "ready" && !items.length ? (
            <Text className="text-typography-700">Nothing here yet. Every exercise you finish is kept on this page.</Text>
          ) : null}
          {state === "failed" ? (
            <VStack space="md">
              <Text className="text-typography-700">Couldn't load your past work. Check your connection.</Text>
              <Button action="secondary" onPress={() => load(items[items.length - 1]?.timestamp)}>
                <ButtonText>Try again</ButtonText>
              </Button>
            </VStack>
          ) : null}
          {state === "ready" && more ? (
            <Button action="primary" variant="outline" onPress={() => load(items[items.length - 1].timestamp)}>
              <ButtonText>Show older</ButtonText>
            </Button>
          ) : null}
        </VStack>
      )}
    </SheetScreen>
  );
}
