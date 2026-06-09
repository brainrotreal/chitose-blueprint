let openAISessionKey: string | null = null;

function normalizeKey(key: string): string {
  return key.trim();
}

export class ApiKeyService {
  /**
   * Sets the OpenAI key for the current app session (in-memory only).
   * This avoids storing secrets in Firestore.
   */
  static setOpenAISessionKey(key: string): void {
    const normalized = normalizeKey(key);
    openAISessionKey = normalized ? normalized : null;
  }

  static clearOpenAISessionKey(): void {
    openAISessionKey = null;
  }

  /**
   * Returns the OpenAI key from (1) in-memory session override, then (2) Expo public env.
   *
   * For Expo, you can set `EXPO_PUBLIC_OPENAI_API_KEY` in your `.env` / build config.
   */
  static getOpenAIKey(): string | null {
    if (openAISessionKey) return openAISessionKey;

    // Expo will inline EXPO_PUBLIC_* vars at build time.
    const env = (globalThis as any)?.process?.env as Record<string, unknown> | undefined;
    const envKey = env?.EXPO_PUBLIC_OPENAI_API_KEY ?? env?.OPENAI_API_KEY; // convenience for local web builds

    const normalized = typeof envKey === "string" ? normalizeKey(envKey) : "";
    return normalized ? normalized : null;
  }

  static hasOpenAIKey(): boolean {
    return !!this.getOpenAIKey();
  }
}
