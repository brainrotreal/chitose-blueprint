export interface Env {
  FIREBASE_PROJECT_ID: string;
  /** Secret. Key from platform.claude.com. */
  ANTHROPIC_API_KEY: string;
  /** Secret. The service account JSON key from Firebase console > Project settings > Service accounts. */
  FIREBASE_SERVICE_ACCOUNT: string;
}
