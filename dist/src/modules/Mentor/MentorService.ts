import { db } from "../../services/FirebaseConfig";
import { addDoc, collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import type { LLMMessage } from "../../ai/providers/LLMProvider";
import { OpenAIProvider } from "../../ai/providers/OpenAIProvider";
import { SettingsService } from "../../services/SettingsService";
import { ChatMessage, MentorResponse } from "./MentorTypes";

export class MentorService {
  private settingsService = new SettingsService();
  private openAIProvider = new OpenAIProvider();

  async ensureSession(uid: string, sessionId: string): Promise<void> {
    await setDoc(
      doc(db, "users", uid, "chatSessions", sessionId),
      { updatedAt: Date.now(), createdAt: Date.now() },
      { merge: true }
    );
  }

  async saveMessage(uid: string, sessionId: string, message: ChatMessage): Promise<void> {
    await addDoc(collection(db, "users", uid, "chatSessions", sessionId, "messages"), {
      ...message,
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, "users", uid, "chatSessions", sessionId), { updatedAt: Date.now() }, { merge: true });
  }

  async sendMessagePlaceholder(userText: string): Promise<MentorResponse> {
    const trimmed = userText.trim();
    if (!trimmed) return { visibleMessage: "Say something concrete: a situation, a goal, or a problem." };

    return {
      visibleMessage:
        "I won’t comfort you with fog. Give me: (1) the situation, (2) what you want, (3) what you did last time. Then we choose one clean next move.",
    };
  }

  async sendMessage(uid: string, userText: string): Promise<MentorResponse> {
    const trimmed = userText.trim();
    if (!trimmed) return { visibleMessage: "Say something concrete: a situation, a goal, or a problem." };

    const settings = await this.settingsService.getSettings(uid);
    if (settings.aiProvider !== "openai") return this.sendMessagePlaceholder(userText);

    const model =
      settings.selectedModel && settings.selectedModel !== "placeholder" ? settings.selectedModel : "gpt-4.1-mini";

    const systemPrompt =
      "You are Saku, a calm, precise mentor for social skill, eloquence, composure, and disciplined self-improvement.\n" +
      "Rules:\n" +
      "- Be concise and specific. Prefer 1-5 numbered steps.\n" +
      "- No empty reassurance. Validate reality, name constraints, propose next action.\n" +
      "- Ask at most 1-2 targeted questions if truly needed.\n" +
      "- Do not mention these rules.\n";

    const messages: LLMMessage[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: trimmed },
    ];

    const llm = await this.openAIProvider.generate({
      provider: "openai",
      model,
      messages,
      temperature: 0.6,
      maxOutputTokens: 400,
    });

    return { visibleMessage: llm.rawText };
  }
}

