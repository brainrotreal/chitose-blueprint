import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { SakuStore } from "./SakuStore";

// Show Saku's pushes even while the app is open (the nudge card also appears on Home).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/**
 * Lets the cloud sweep reach the user while the app is closed:
 * saves the timezone offset and, if notifications are allowed, the Expo push token in sakuState/main.
 * Safe to call on every app open; it asks for permission only once.
 */
export async function registerSakuPush(uid: string): Promise<void> {
  const store = new SakuStore();
  const tzOffsetMin = new Date().getTimezoneOffset();
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("saku", {
        name: "Saku",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") {
      await store.patchState(uid, { tzOffsetMin, pushEnabled: false });
      return;
    }
    const projectId =
      (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
      Constants.easConfig?.projectId;
    if (!projectId || !/^[0-9a-f-]{36}$/i.test(projectId)) {
      console.warn("[Saku] No EAS projectId in app.json (run `npx eas init`), so no push token.");
      await store.patchState(uid, { tzOffsetMin });
      return;
    }
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await store.patchState(uid, { tzOffsetMin, pushToken: token, pushEnabled: true });
  } catch (e) {
    // Expo Go on Android can't receive remote pushes; a development build can.
    console.warn("[Saku] push registration failed", e);
    await store.patchState(uid, { tzOffsetMin }).catch(() => {});
  }
}

/** Stop the cloud sweep from pushing (proactive mode turned off). */
export async function disableSakuPush(uid: string): Promise<void> {
  await new SakuStore().patchState(uid, { pushEnabled: false });
}
