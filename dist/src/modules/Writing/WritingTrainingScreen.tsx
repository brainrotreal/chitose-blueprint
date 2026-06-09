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
import { WritingService } from "./WritingService";
import { WritingPrompt, WritingSubmission } from "./WritingTypes";
import { XPRewardService } from "../../services/XPRewardService";
import { ProgressService } from "../../services/ProgressService";

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function gradePlaceholder(text: string) {
  const len = text.trim().length;
  const base = len < 80 ? 35 : len < 200 ? 55 : len < 500 ? 72 : 82;
  const clarity = base;
  const vividness = clampScore(base - 8 + (text.includes(",") ? 6 : 0));
  const eloquence = clampScore(base - 5 + (text.split(" ").length > 120 ? 6 : 0));
  const precision = clampScore(base - 10 + (text.includes("because") ? 8 : 0));
  const rhetoricalStrength = clampScore(base - 8 + (text.includes("yet") ? 5 : 0));
  const total = clampScore((clarity + vividness + eloquence + precision + rhetoricalStrength) / 5);

  return { clarity, vividness, eloquence, precision, rhetoricalStrength, total };
}

export default function WritingTrainingScreen() {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;

  const writingService = useMemo(() => new WritingService(), []);
  const xpService = useMemo(() => new XPRewardService(), []);
  const progressService = useMemo(() => new ProgressService(), []);

  const prompt: WritingPrompt = useMemo(() => writingService.getDefaultPrompt(), [writingService]);
  const [userText, setUserText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<WritingSubmission | null>(null);

  async function onSubmit() {
    if (!uid) return;
    const trimmed = userText.trim();
    if (trimmed.length < 40) return;

    setSubmitting(true);
    try {
      const scores = gradePlaceholder(trimmed);
      const xpAwarded = xpService.calculateWritingXP(scores.total);

      const submission: WritingSubmission = {
        promptId: prompt.promptId,
        timestamp: Date.now(),
        promptText: prompt.promptText,
        userText: trimmed,
        criteriaScores: {
          vividness: scores.vividness,
          eloquence: scores.eloquence,
          clarity: scores.clarity,
          precision: scores.precision,
          rhetoricalStrength: scores.rhetoricalStrength,
        },
        totalGrade: scores.total,
        xpAwarded,
        feedback: {
          summary:
            "Direct, useful start. Next: add one concrete sensory detail and cut one vague adjective.",
          strengths: ["Clear intent", "Readable structure"],
          weaknesses: ["Needs more concrete imagery", "One sentence could be tighter"],
          nextExerciseSuggestion: "Rewrite the final sentence in 3 sharper variants.",
        },
        detectedWeaknesses: ["concrete_imagery", "concision"],
        suggestedNextExercise: "3-variant rewrite drill",
      };

      await writingService.createSubmission(uid, submission);
      await progressService.recordModuleCompletion(uid, "writing", xpAwarded, submission.detectedWeaknesses);
      await progressService.appendBehaviorLog(uid, {
        eventType: "writing_submission",
        userInput: "submitted writing exercise",
        interpretedPattern: "writing_rep_completed",
        outcome: `grade:${submission.totalGrade}`,
      });

      setLastResult(submission);
      setUserText("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-8">
        <VStack space="lg">
          <View>
            <Text className="text-2xl font-bold text-typography-950">Writing Mastery</Text>
            <Text className="text-typography-700 mt-1">
              One clean rep: clarity, imagery, and persuasive structure.
            </Text>
          </View>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-sm text-typography-600">Prompt</Text>
              <Text className="text-typography-950">{prompt.promptText}</Text>
              <Text className="text-xs text-typography-600">
                Purpose: {prompt.purpose} • Difficulty: {prompt.difficulty}/5
              </Text>
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-sm text-typography-600">Your response</Text>
              <Textarea size="md">
                <TextareaInput
                  value={userText}
                  onChangeText={setUserText}
                  placeholder="Write with concrete details. Minimum ~40 characters."
                />
              </Textarea>
              <HStack className="justify-end">
                <Button
                  action="secondary"
                  onPress={onSubmit}
                  isDisabled={!uid || submitting || userText.trim().length < 40}
                >
                  <ButtonText>{submitting ? "Submitting..." : "Submit"}</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>

          {lastResult ? (
            <Card className="p-4 bg-background-100">
              <VStack space="md">
                <Text className="text-lg font-bold text-typography-950">Saku-style feedback</Text>
                <Text className="text-typography-800">{lastResult.feedback.summary}</Text>
                <Text className="text-sm text-typography-700">
                  Scores • Clarity {lastResult.criteriaScores.clarity}/100 • Vividness{" "}
                  {lastResult.criteriaScores.vividness}/100 • Eloquence {lastResult.criteriaScores.eloquence}/100 • Precision{" "}
                  {lastResult.criteriaScores.precision}/100 • Rhetoric {lastResult.criteriaScores.rhetoricalStrength}/100
                </Text>
                <Text className="text-sm text-typography-700">
                  Total {lastResult.totalGrade}/100 • XP +{lastResult.xpAwarded}
                </Text>
              </VStack>
            </Card>
          ) : null}
        </VStack>
      </View>
    </ScrollView>
  );
}

