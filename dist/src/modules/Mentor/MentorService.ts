import { db } from "../../services/FirebaseConfig";
import { addDoc, collection, doc, getDocs, limit, orderBy, query, serverTimestamp, setDoc } from "firebase/firestore";
import { SakuBrain } from "../../ai/saku/SakuBrain";
import { ChatMessage, MentorResponse } from "./MentorTypes";

export class MentorService {
  private brain = new SakuBrain();

  async ensureSession(uid: string, sessionId: string): Promise<void> {
    await setDoc(
      doc(db, "users", uid, "chatSessions", sessionId),
      { updatedAt: Date.now(), createdAt: Date.now() },
      { merge: true }
    );
  }

  async saveMessage(uid: string, sessionId: string, message: ChatMessage): Promise<void> {
    // Firestore rejects undefined fields, so drop them.
    const clean = Object.fromEntries(Object.entries(message).filter(([, v]) => v !== undefined));
    await addDoc(collection(db, "users", uid, "chatSessions", sessionId, "messages"), {
      ...clean,
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, "users", uid, "chatSessions", sessionId), { updatedAt: Date.now() }, { merge: true });
  }

  /** Oldest first, so the chat can render it directly. */
  async loadRecentMessages(uid: string, sessionId: string, max = 60): Promise<ChatMessage[]> {
    const q = query(
      collection(db, "users", uid, "chatSessions", sessionId, "messages"),
      orderBy("timestamp", "desc"),
      limit(max)
    );
    const snaps = await getDocs(q);
    return snaps.docs
      .map((d) => {
        const x = d.data() as ChatMessage;
        return { role: x.role, text: x.text, timestamp: x.timestamp, unprompted: x.unprompted, links: x.links };
      })
      .reverse();
  }

  /** One mentor turn through Saku's brain: recall memories, answer, and act (remember, schedule follow-ups, set today's directive). */
  async sendMessage(uid: string, userText: string, history: ChatMessage[] = []): Promise<MentorResponse> {
    const trimmed = userText.trim();
    if (!trimmed) return { visibleMessage: "Say something concrete: a situation, a goal, or a problem." };

    const turn = await this.brain.respond(
      uid,
      trimmed,
      history.map((h) => ({ role: h.role, text: h.text }))
    );
    return { visibleMessage: turn.reply, links: turn.links, actions: turn.actions, looked: turn.looked, changed: turn.changed };
  }
}
