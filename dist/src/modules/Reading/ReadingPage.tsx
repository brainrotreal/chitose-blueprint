import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { useUserStore } from "../../store/UserStore";
import { CurriculumCards } from "../../components/work/CurriculumCards";
import { useCurriculum } from "../../components/work/useCurriculum";
import { READING_LESSONS } from "../catalog";
import { ReadingService, shelve } from "./ReadingService";
import { PASS_PERCENT } from "./QuizEngine";
import { BookListDisplay } from "./BookListDisplay";
import { BookReaderSheet } from "./BookReaderSheet";
import { BookQuizSheet } from "./BookQuizSheet";
import type { Book, BookPart } from "./ReadingTypes";

export default function ReadingPage() {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;
  const readingService = useMemo(() => new ReadingService(), []);

  const [currentBookId, setCurrentBookId] = useState<string | undefined>();
  const [best, setBest] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);
  // The part on screen, and which of its two pages is open. They can't be open together.
  const [open, setOpen] = useState<{ book: Book; part: BookPart } | null>(null);
  const [page, setPage] = useState<"reader" | "quiz" | null>(null);

  const loadScores = useCallback(() => {
    if (!uid) return;
    readingService
      .getBestScores(uid)
      .then(setBest, (e) => console.warn("[Reading] scores failed", e))
      .finally(() => setLoaded(true));
  }, [uid, readingService]);

  useEffect(() => {
    if (!uid) return;
    loadScores();
    readingService.getCurrentBookId(uid).then(setCurrentBookId, () => {});
  }, [uid, readingService, loadScores]);

  const { open: lessons, levels, passed, changes, ready } = useCurriculum(uid, "reading", READING_LESSONS, best, loaded, PASS_PERCENT);
  const books = useMemo(() => shelve(lessons), [lessons]);

  const isDone = (part: BookPart) => passed.has(part.id);
  /** First part not passed yet, or the first one again when the book is finished. */
  const nextPart = (book: Book) => book.parts.find((p) => !isDone(p)) ?? book.parts[0];

  const currentBook = books.find((b) => b.id === currentBookId) ?? books[0];
  const current = nextPart(currentBook);

  function read(book: Book, part: BookPart) {
    setOpen({ book, part });
    setPage("reader");
    if (book.id !== currentBookId) {
      setCurrentBookId(book.id);
      if (uid) readingService.setCurrentBookId(uid, book.id).catch((e) => console.warn("[Reading] current book not saved", e));
    }
  }

  function quiz(book: Book, part: BookPart) {
    setOpen({ book, part });
    setPage("quiz");
  }

  const following = open ? open.book.parts[open.book.parts.indexOf(open.part) + 1] : undefined;

  return (
    <ScrollView className="flex-1 bg-background-50">
      <View className="px-4 pt-4 pb-10">
        <VStack space="lg">
          <View>
            <Text className="text-2xl font-bold text-typography-950">Reading Shelf</Text>
            <Text className="text-typography-700 mt-1">Short passages on the ideas of great books. Read one, then quiz it.</Text>
          </View>

          <Card className="p-4 bg-background-100">
            <VStack space="md">
              <Text className="text-sm text-typography-600">Currently reading</Text>
              <View>
                <Text className="text-xl font-bold text-typography-950">{currentBook.title}</Text>
                <Text className="text-typography-700">
                  Part {currentBook.parts.indexOf(current) + 1} of {currentBook.parts.length}: {current.title}
                </Text>
              </View>
              <HStack className="gap-3">
                <Button action="primary" onPress={() => read(currentBook, current)} isDisabled={!ready} className="flex-1">
                  <ButtonText>Read</ButtonText>
                </Button>
                <Button action="secondary" onPress={() => quiz(currentBook, current)} isDisabled={!ready} className="flex-1">
                  <ButtonText>Quiz</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>

          <Text className="text-lg font-bold text-typography-950">Shelf</Text>
          <BookListDisplay disabled={!ready} books={books} currentBookId={currentBook.id} best={best} onRead={read} />
          <CurriculumCards uid={uid} levels={levels} changes={changes} ready={ready} passMark={`${PASS_PERCENT}%`} />
        </VStack>
      </View>

      <BookReaderSheet
        visible={page === "reader"}
        book={open?.book ?? null}
        part={open?.part ?? null}
        onClose={() => setPage(null)}
        onStartQuiz={() => setPage("quiz")}
      />
      <BookQuizSheet
        visible={page === "quiz"}
        uid={uid}
        book={open?.book ?? null}
        part={open?.part ?? null}
        onClose={() => setPage(null)}
        onFinished={loadScores}
        onReread={() => setPage("reader")}
        onNextPart={following ? () => read(open!.book, following) : undefined}
      />
    </ScrollView>
  );
}
