import React, { ReactNode, useRef } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { GluestackUIProvider } from "@/components/ui/gluestack-ui-provider";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonText } from "@/components/ui/button";

interface SheetScreenProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  /** Pinned under the scrolling content, e.g. a Submit button. */
  footer?: ReactNode;
  /** Set false for content that manages its own scrolling (lists, chat). */
  scroll?: boolean;
  /** Changes when the sheet moves on to other content, which then starts at the top. */
  page?: string;
  /** Keeps the newest content in view as it grows, for conversations. */
  followEnd?: boolean;
  children: ReactNode;
}

/**
 * Full-screen page that slides up over the current tab.
 * Used for anything that is a separate step (quiz, editor, reader) so tab screens stay light.
 */
export function SheetScreen({ visible, title, subtitle, onClose, footer, scroll = true, page, followEnd, children }: SheetScreenProps) {
  const scrollRef = useRef<ScrollView>(null);
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <GluestackUIProvider mode="dark">
        <SafeAreaProvider>
          <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1 }}>
            <View className="flex-1 bg-background-50">
              <HStack className="items-center justify-between px-4 pt-3 pb-3 border-b border-gray-600 bg-background-100">
                <View className="flex-1 pr-3">
                  <Text className="text-xl font-bold text-typography-950" numberOfLines={1}>
                    {title}
                  </Text>
                  {subtitle ? (
                    <Text className="text-xs text-typography-600" numberOfLines={1}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
                <Button action="secondary" variant="outline" size="sm" onPress={onClose}>
                  <ButtonText>Close</ButtonText>
                </Button>
              </HStack>

              <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
              >
                {scroll ? (
                  <ScrollView
                    key={page}
                    ref={scrollRef}
                    className="flex-1"
                    keyboardShouldPersistTaps="handled"
                    onContentSizeChange={() => followEnd && scrollRef.current?.scrollToEnd({ animated: true })}
                  >
                    <View className="px-4 pt-4 pb-8">{children}</View>
                  </ScrollView>
                ) : (
                  <View className="flex-1">{children}</View>
                )}

                {footer ? (
                  <View className="px-4 pt-3 pb-3 border-t border-gray-600 bg-background-100">{footer}</View>
                ) : null}
              </KeyboardAvoidingView>
            </View>
          </SafeAreaView>
        </SafeAreaProvider>
      </GluestackUIProvider>
    </Modal>
  );
}
