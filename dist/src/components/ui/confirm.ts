import { Alert, Platform } from "react-native";

/** Asks before doing something. React Native's Alert does nothing on web, so use the browser's dialog there. */
export function confirmAction(title: string, message: string, yes: string, onYes: () => void) {
  if (Platform.OS === "web") {
    if ((globalThis as unknown as { confirm(m: string): boolean }).confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: yes, style: "destructive", onPress: onYes },
  ]);
}
