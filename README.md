## AI setup (OpenAI)

This app can call OpenAI directly from the client for the Mentor chat.

- In the app: `Settings` → set `AI Provider` to `openai`, optionally set `Model` (defaults to `gpt-4.1-mini`), then paste your key in **OpenAI API Key** and press **Use Key (Session)**.
- Or via env: set `EXPO_PUBLIC_OPENAI_API_KEY` in your Expo environment.

Notes:
- The key is kept **in-memory** for the current session when entered in-app (not stored in Firestore).
- Client-side keys are suitable for prototyping; for production, proxy requests through your own backend.
