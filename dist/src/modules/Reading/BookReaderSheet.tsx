import React from "react";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { SheetScreen } from "../../components/ui/SheetScreen";
import { minutesToRead, SAKU_AUTHOR } from "./ReadingService";
import type { Book, BookPart } from "./ReadingTypes";

interface BookReaderSheetProps {
  visible: boolean;
  book: Book | null;
  part: BookPart | null;
  onClose: () => void;
  onStartQuiz: () => void;
}

export function BookReaderSheet({ visible, book, part, onClose, onStartQuiz }: BookReaderSheetProps) {
  if (!book || !part) return null;

  return (
    <SheetScreen
      visible={visible}
      title={part.title}
      subtitle={`${book.title}, part ${book.parts.indexOf(part) + 1} of ${book.parts.length} • ${minutesToRead(part)} min`}
      page={part.id}
      onClose={onClose}
      footer={
        <HStack className="justify-end">
          <Button action="secondary" onPress={onStartQuiz}>
            <ButtonText>Quiz this passage</ButtonText>
          </Button>
        </HStack>
      }
    >
      <VStack space="lg">
        {part.passage.split("\n\n").map((paragraph, i) => (
          <Text key={i} className="text-typography-950 leading-7 text-lg">
            {paragraph}
          </Text>
        ))}

        <Card className="p-4 bg-background-100">
          <VStack space="sm">
            <Text className="font-bold text-typography-950">
              {book.title}, {book.author}
            </Text>
            <Text className="text-typography-800">{book.whyRead}</Text>
            <Text className="text-xs text-typography-600">
              {book.author === SAKU_AUTHOR
                ? "Saku wrote this passage for you."
                : "This passage was written for this app to explore the book's ideas. It isn't an excerpt from the book."}
            </Text>
          </VStack>
        </Card>
      </VStack>
    </SheetScreen>
  );
}
