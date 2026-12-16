import React from "react";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";
import { minutesToRead } from "./ReadingService";
import type { Book, BookPart } from "./ReadingTypes";

interface BookListDisplayProps {
  books: Book[];
  disabled: boolean;
  currentBookId: string;
  /** Best quiz score per part id. */
  best: Record<string, number>;
  onRead: (book: Book, part: BookPart) => void;
}

export function BookListDisplay({ books, disabled, currentBookId, best, onRead }: BookListDisplayProps) {
  return (
    <VStack space="md">
      {books.map((book) => (
        <Card key={book.id} className={`p-4 ${book.id === currentBookId ? "bg-secondary-100" : "bg-background-100"}`}>
          <VStack space="md">
            <HStack className="items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-lg font-bold text-typography-950">{book.title}</Text>
                <Text className="text-sm text-typography-600">{book.author}</Text>
              </View>
              <Text className="text-xs text-typography-600">Level {book.difficulty}/5</Text>
            </HStack>

            <Text className="text-typography-800 leading-6">{book.synopsis}</Text>

            {book.parts.map((part, i) => (
              <HStack key={part.id} className="items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-typography-950">
                    {i + 1}. {part.title}
                  </Text>
                  <Text className="text-xs text-typography-600">
                    {minutesToRead(part)} min{best[part.id] !== undefined ? ` • Best quiz ${best[part.id]}%` : ""}
                  </Text>
                </View>
                <Button action="primary" variant="outline" size="sm" onPress={() => onRead(book, part)} isDisabled={disabled}>
                  <ButtonText>Read</ButtonText>
                </Button>
              </HStack>
            ))}
          </VStack>
        </Card>
      ))}
    </VStack>
  );
}
