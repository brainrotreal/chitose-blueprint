import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { useUserStore } from "../../store/UserStore";
import { BOOKS } from "./bookContent";
import { ReadingService } from "./ReadingService";
import { PASS_PERCENT } from "./QuizEngine";
import { BookListDisplay } from "./BookListDisplay";
import { BookReaderSheet } from "./BookReaderSheet";
import { BookQuizSheet } from "./BookQuizSheet";
import type { Book, BookPart } from "./ReadingTypes";

export default function ReadingPage() {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;
  const readingService = useMemo(() => new ReadingService(), []);

  const [currentBookId, setCurrentBookId] = useState(BOOKS[0].id);
  const [best, setBest] = useState<Record<string, number>>({});
  // The part on screen, and which of its two pages is open. They can't be open together.
  const [open, setOpen] = useState<{ book: Book; part: BookPart } | null>(null);
  const [page, setPage] = useState<"reader" | "quiz" | null>(null);

  const loadScores = useCallback(() => {
    if (!uid) return;
    readingService.getBestScores(uid).then(setBest, (e) => console.warn("[Reading] scores failed", e));
  }, [uid, readingService]);

  useEffect(() => {
    if (!uid) return;
    loadScores();
    readingService.getCurrentBookId(uid).then(setCurrentBookId, () => {});
  }, [uid, readingService, loadScores]);

  const isDone = (part: BookPart) => (best[part.id] ?? 0) >= PASS_PERCENT;
  /** First part not passed yet, or the first one again when the book is finished. */
  const nextPart = (book: Book) => book.parts.find((p) => !isDone(p)) ?? book.parts[0];

  const currentBook = readingService.getBook(currentBookId);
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
                <Button action="primary" onPress={() => read(currentBook, current)} className="flex-1">
                  <ButtonText>Read</ButtonText>
                </Button>
                <Button action="secondary" onPress={() => quiz(currentBook, current)} className="flex-1">
                  <ButtonText>Quiz</ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>

          <Text className="text-lg font-bold text-typography-950">Shelf</Text>
          <BookListDisplay books={BOOKS} currentBookId={currentBook.id} best={best} onRead={read} />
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
