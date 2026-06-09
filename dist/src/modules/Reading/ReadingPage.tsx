import React, { useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { Button, ButtonText } from "@/components/ui/button";
import { useUserStore } from "../../store/UserStore";
import { ReadingService } from "./ReadingService";
import { gradeQuiz } from "./QuizEngine";
import { XPRewardService } from "../../services/XPRewardService";
import { ProgressService } from "../../services/ProgressService";
import { ReadingQuizAttempt } from "./ReadingTypes";

export default function ReadingPage() {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;

  const readingService = useMemo(() => new ReadingService(), []);
  const xpService = useMemo(() => new XPRewardService(), []);
  const progressService = useMemo(() => new ProgressService(), []);

  const material = useMemo(() => readingService.getStarterMaterial(), [readingService]);
  const questions = useMemo(() => readingService.getStarterQuestions(), [readingService]);

  const [userAnswers, setUserAnswers] = useState<(number | boolean)[]>(Array(questions.length).fill(null));
  const [result, setResult] = useState<ReadingQuizAttempt | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function setAnswer(index: number, answer: number | boolean) {
    setUserAnswers((prev) => {
      const next = [...prev];
      next[index] = answer;
      return next;
    });
  }

  async function onSubmit() {
    if (!uid) return;
    if (userAnswers.some((a) => a === null)) return;

    setSubmitting(true);
    try {
      const grade = gradeQuiz(questions, userAnswers);
      const xpAwarded = xpService.calculateReadingXP(grade.scorePercent);
      const attempt: ReadingQuizAttempt = {
        materialId: material.id,
        title: material.title,
        timestamp: Date.now(),
        scorePercent: grade.scorePercent,
        passed: grade.passed,
        xpAwarded,
        questions,
        userAnswers,
        insightExplanation:
          grade.passed ? "Good extraction. Next time, summarize the passage in one sentence." : "Re-read once and answer again with evidence.",
      };

      await readingService.saveQuizAttempt(uid, attempt);
      await progressService.recordModuleCompletion(uid, "reading", xpAwarded, grade.passed ? [] : ["inference"]);
      await progressService.appendBehaviorLog(uid, {
        eventType: "reading_quiz",
        userInput: "completed reading quiz",
        interpretedPattern: grade.passed ? "reading_rep_passed" : "reading_rep_failed",
        outcome: `score:${attempt.scorePercent}`,
      });

      setResult(attempt);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-8">
        <VStack space="lg">
          <View>
            <Text className="text-2xl font-bold text-typography-950">Reading Quests</Text>
            <Text className="text-typography-700 mt-1">Extract meaning, then prove it with answers.</Text>
          </View>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-sm text-typography-600">Passage</Text>
              <Text className="text-typography-950">{material.passage}</Text>
              <Text className="text-xs text-typography-600">Difficulty: {material.difficulty}/5</Text>
            </VStack>
          </Card>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg font-bold text-typography-950">Quiz</Text>
              {questions.map((q, idx) => (
                <View key={q.questionId} className="mb-3">
                  <Text className="text-typography-950">{idx + 1}. {q.text}</Text>
                  {q.type === "multiple_choice" ? (
                    <VStack space="sm" className="mt-2">
                      {(q.options ?? []).map((opt, optIdx) => (
                        <Button
                          key={optIdx}
                          action={userAnswers[idx] === optIdx ? "secondary" : "primary"}
                          variant={userAnswers[idx] === optIdx ? "solid" : "outline"}
                          onPress={() => setAnswer(idx, optIdx)}
                        >
                          <ButtonText>{opt}</ButtonText>
                        </Button>
                      ))}
                    </VStack>
                  ) : (
                    <VStack space="sm" className="mt-2">
                      <Button
                        action={userAnswers[idx] === true ? "secondary" : "primary"}
                        variant={userAnswers[idx] === true ? "solid" : "outline"}
                        onPress={() => setAnswer(idx, true)}
                      >
                        <ButtonText>True</ButtonText>
                      </Button>
                      <Button
                        action={userAnswers[idx] === false ? "secondary" : "primary"}
                        variant={userAnswers[idx] === false ? "solid" : "outline"}
                        onPress={() => setAnswer(idx, false)}
                      >
                        <ButtonText>False</ButtonText>
                      </Button>
                    </VStack>
                  )}
                </View>
              ))}

              <Button action="secondary" onPress={onSubmit} isDisabled={!uid || submitting || userAnswers.some((a) => a === null)}>
                <ButtonText>{submitting ? "Grading..." : "Submit Quiz"}</ButtonText>
              </Button>
            </VStack>
          </Card>

          {result ? (
            <Card className="p-4 bg-background-100">
              <VStack space="md">
                <Text className="text-lg font-bold text-typography-950">Result</Text>
                <Text className="text-typography-800">
                  Score {result.scorePercent}% • {result.passed ? "Passed" : "Not yet"} • XP +{result.xpAwarded}
                </Text>
                <Text className="text-typography-700">{result.insightExplanation}</Text>
              </VStack>
            </Card>
          ) : null}
        </VStack>
      </View>
    </ScrollView>
  );
}

