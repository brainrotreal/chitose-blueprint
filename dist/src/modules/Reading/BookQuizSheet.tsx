import React, { useEffect, useMemo, useRef, useState } from "react";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { SheetScreen } from "../../components/ui/SheetScreen";
import { ProgressService } from "../../services/ProgressService";
import { RepService } from "../../services/RepService";
import { XPRewardService } from "../../services/XPRewardService";
import type { QuizQuestion } from "../../types/DataTypes";
import { gradeQuiz, isCorrect } from "./QuizEngine";
import { ReadingService } from "./ReadingService";
import type { Book, BookPart, ReadingQuizAttempt } from "./ReadingTypes";

interface BookQuizSheetProps {
  visible: boolean;
  uid?: string;
  book: Book | null;
  part: BookPart | null;
  onClose: () => void;
  onFinished: () => void;
  onReread: () => void;
  /** Missing on a book's last part. */
  onNextPart?: () => void;
}

type Answer = number | boolean;

const choicesOf = (q: QuizQuestion): { value: Answer; label: string }[] =>
  q.type === "true_false"
    ? [
        { value: true, label: "True" },
        { value: false, label: "False" },
      ]
    : (q.options ?? []).map((label, value) => ({ value, label }));

const labelOf = (q: QuizQuestion, a: Answer) => choicesOf(q).find((c) => c.value === a)?.label ?? "";

export function BookQuizSheet({ visible, uid, book, part, onClose, onFinished, onReread, onNextPart }: BookQuizSheetProps) {
  const readingService = useMemo(() => new ReadingService(), []);
  const progress = useMemo(() => new ProgressService(), []);
  const reps = useMemo(() => new RepService(), []);
  const xpService = useMemo(() => new XPRewardService(), []);

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [result, setResult] = useState<ReadingQuizAttempt | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attemptId = useRef<string | null>(null);

  function reset() {
    setStep(0);
    setAnswers({});
    setResult(null);
    setError(null);
    attemptId.current = null;
  }

  // Fresh attempt every time the quiz opens.
  useEffect(() => {
    if (visible) reset();
  }, [visible, part?.id]);

  if (!book || !part) return null;
  const { questions } = part;
  const q = questions[step];
  const current = answers[step];
  const isLast = step === questions.length - 1;

  async function onSubmit() {
    if (!uid || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const userAnswers = questions.map((_, i) => answers[i]);
      const grade = gradeQuiz(questions, userAnswers);
      const attempt: ReadingQuizAttempt = {
        bookId: book!.id,
        materialId: part!.id,
        title: `${book!.title}: ${part!.title}`,
        timestamp: Date.now(),
        scorePercent: grade.scorePercent,
        passed: grade.passed,
        xpAwarded: xpService.forRep("reading", grade.scorePercent),
        questions,
        userAnswers,
      };
      attemptId.current ??= readingService.newAttemptId(uid);
      await readingService.saveQuizAttempt(uid, attemptId.current, attempt);
      setResult(attempt);
      if (attempt.passed) progress.markPassed(uid, "reading", [part!.id]).catch((e) => console.warn("[Quiz] pass not recorded", e));
      onFinished();
      await reps
        .complete(uid, {
          moduleId: "reading",
          score: attempt.scorePercent,
          passed: attempt.passed,
          xp: attempt.xpAwarded,
          tags: attempt.passed ? [] : ["close reading"],
          title: attempt.title,
        })
        .catch((e) => console.warn("[Quiz] progress not recorded", e));
    } catch (e) {
      console.warn("[Quiz] save failed", e);
      setError("Couldn't save your quiz. Your answers are still here. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const footer = result ? (
    <HStack className="justify-between">
      <Button action="primary" variant="outline" onPress={result.passed ? reset : onReread}>
        <ButtonText>{result.passed ? "Retake" : "Read it again"}</ButtonText>
      </Button>
      {result.passed && onNextPart ? (
        <Button action="secondary" onPress={onNextPart}>
          <ButtonText>Next part</ButtonText>
        </Button>
      ) : (
        <Button action="secondary" onPress={result.passed ? onClose : reset}>
          <ButtonText>{result.passed ? "Done" : "Retake"}</ButtonText>
        </Button>
      )}
    </HStack>
  ) : (
    <HStack className="justify-between">
      <Button action="primary" variant="outline" onPress={() => setStep((s) => s - 1)} isDisabled={step === 0 || submitting}>
        <ButtonText>Back</ButtonText>
      </Button>
      {isLast ? (
        <Button action="secondary" onPress={onSubmit} isDisabled={!uid || submitting || current === undefined}>
          <ButtonText>{submitting ? "Saving..." : "Submit"}</ButtonText>
        </Button>
      ) : (
        <Button action="secondary" onPress={() => setStep((s) => s + 1)} isDisabled={current === undefined}>
          <ButtonText>Next</ButtonText>
        </Button>
      )}
    </HStack>
  );

  return (
    <SheetScreen
      visible={visible}
      title={part.title}
      subtitle={result ? "Result" : `Question ${step + 1} of ${questions.length}`}
      page={result ? "result" : `q${step}`}
      onClose={onClose}
      footer={footer}
    >
      {result ? (
        <VStack space="lg">
          <Card className="p-4 bg-background-100">
            <VStack space="sm">
              <HStack className="justify-between items-end">
                <Text className="text-2xl font-bold text-typography-950">{result.scorePercent}%</Text>
                <Text className="text-typography-700">XP +{result.xpAwarded}</Text>
              </HStack>
              <Text className="text-typography-950">
                {result.scorePercent === 100
                  ? "Every answer right. Now say the passage's point in one sentence, out loud."
                  : result.passed
                  ? "Passed. Look at what you missed before you move on."
                  : "Not yet. Read the notes below, go back to the passage, then try again."}
              </Text>
            </VStack>
          </Card>

          {questions.map((question, i) => {
            const right = isCorrect(question, result.userAnswers[i]);
            return (
              <Card key={question.questionId} className="p-4 bg-background-100">
                <VStack space="sm">
                  <Text className="text-xs text-typography-600">{right ? "Right" : "Missed"}</Text>
                  <Text className="font-bold text-typography-950">{question.text}</Text>
                  {right ? null : (
                    <Text className="text-typography-700">Your answer: {labelOf(question, result.userAnswers[i])}</Text>
                  )}
                  <Text className="text-typography-950">Answer: {labelOf(question, question.correctAnswer)}</Text>
                  <Text className="text-typography-700">{question.insightExplanation}</Text>
                </VStack>
              </Card>
            );
          })}
        </VStack>
      ) : (
        <VStack space="lg">
          <View className="h-2 bg-background-200 rounded-full overflow-hidden">
            <View
              className="h-2 bg-primary-500 rounded-full"
              style={{ width: `${Math.round(((step + 1) / questions.length) * 100)}%` }}
            />
          </View>
          {error ? <Text className="text-typography-950">{error}</Text> : null}

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-lg text-typography-950">{q.text}</Text>
              <VStack space="sm">
                {choicesOf(q).map(({ value, label }) => (
                  <Button
                    key={label}
                    action="primary"
                    variant={current === value ? "solid" : "outline"}
                    // Answers can run over two lines, so the button grows with them.
                    className="h-auto min-h-10 py-2"
                    onPress={() => setAnswers((all) => ({ ...all, [step]: value }))}
                  >
                    <ButtonText className="flex-1 text-center">{label}</ButtonText>
                  </Button>
                ))}
              </VStack>
            </VStack>
          </Card>
        </VStack>
      )}
    </SheetScreen>
  );
}
