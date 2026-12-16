import { SettingsService } from "../../services/SettingsService";
import { ProgressService } from "../../services/ProgressService";
import { SakuStore } from "./SakuStore";
import { SakuAction, SakuMemory, SakuTurnResult } from "./SakuTypes";
import { clamp, parseWhen } from "./SakuText";
import { dedupeActions, extractHeuristicActions, linksFrom, validateActions } from "./SakuPolicy";
import { cloudTurn, cloudVoice, CLAUDE_MODELS, DEFAULT_CLAUDE_MODEL } from "./SakuCloud";
import type { ImpulseCandidate } from "./ImpulseEngine";

export { validateActions, extractHeuristicActions } from "./SakuPolicy";

/**
 * Saku's thinking layer. Talks to Claude through the Cloudflare Worker in dist/worker,
 * and falls back to a rule-based brain (offline, or before the Worker is deployed)
 * so memory, follow-ups and nudges always work.
 */
export class SakuBrain {
  private store = new SakuStore();
  private settings = new SettingsService();
  private progress = new ProgressService();

  /** Claude model to use, or null when the user picked the offline brain. */
  async cloudModel(uid: string): Promise<string | null> {
    const s = await this.settings.getSettings(uid);
    if (s.aiProvider === "local") return null;
    return CLAUDE_MODELS.some((m) => m.id === s.selectedModel) ? s.selectedModel : DEFAULT_CLAUDE_MODEL;
  }

  /** One chat turn: recall, think, act, answer. */
  async respond(uid: string, userText: string, history: { role: "user" | "saku"; text: string }[]): Promise<SakuTurnResult> {
    const memories = await this.store.listMemories(uid);
    const recalled = this.store.recall(memories, userText, 10);

    let result: SakuTurnResult;
    const model = await this.cloudModel(uid).catch(() => null);
    if (model) {
      try {
        const res = await cloudTurn({
          text: userText,
          history: history.slice(-12).map((h) => ({ role: h.role, text: h.text.slice(0, 2000) })),
          localTime: new Date().toString(),
          model,
        });
        if (!res.reply) throw new Error("empty reply");
        const actions = validateActions(res.actions);
        result = { reply: res.reply, actions, links: linksFrom(actions), usedModel: true };
      } catch (e) {
        console.warn("[Saku] cloud turn failed, using local brain", e);
        result = this.localTurn(userText, recalled);
      }
    } else {
      result = this.localTurn(userText, recalled);
    }

    // Heuristic extraction runs either way, so obvious goals and dates are never lost.
    const heuristic = extractHeuristicActions(userText);
    const merged = dedupeActions([...result.actions, ...heuristic]);
    await this.applyActions(uid, merged, memories);

    // Touch recalled memories so recency reflects what actually comes up.
    await Promise.all(
      recalled
        .filter((m) => userText.toLowerCase().split(/\W+/).some((w) => w.length > 3 && m.text.toLowerCase().includes(w)))
        .slice(0, 3)
        .map((m) => this.store.remember(uid, { text: m.text, kind: m.kind, importance: m.importance, source: m.source }, memories))
    );

    return { ...result, actions: merged };
  }

  /** Offline brain: short, memory-aware answers in Saku's voice. */
  private localTurn(userText: string, recalled: SakuMemory[]): SakuTurnResult {
    const t = userText.toLowerCase();
    const goal = recalled.find((m) => m.kind === "goal");
    const actions: SakuAction[] = [];
    let reply: string;

    if (/\b(nervous|anxious|scared|afraid)\b/.test(t)) {
      reply =
        "Nerves mean it matters. Two moves: write the one sentence you most need to say, then say it out loud three times today. Tell me when it's done.";
    } else if (/\b(write|essay|writing)\b/.test(t)) {
      reply = "Then let's write, not talk about writing. One prompt, ten minutes, concrete details only.";
      actions.push({ type: "suggest_route", route: "Writing", label: "Open writing" });
    } else if (/\b(read|book|reading)\b/.test(t)) {
      reply = "Pick up where you left off, then quiz it while it's fresh. Understanding shows in the answers, not the pages.";
      actions.push({ type: "suggest_route", route: "Reading", label: "Open shelf" });
    } else if (/\b(tired|lazy|unmotivated|can't be bothered|procrastinat)/.test(t)) {
      reply = "Motivation follows action, not the other way round. Do the smallest rep that still counts: five minutes. Then decide if you continue.";
      actions.push({ type: "suggest_route", route: "Modules", label: "Smallest rep" });
    } else if (goal) {
      reply = `You told me you want to ${goal.text.replace(/^(i want to|i'd like to|my goal is to)\s*/i, "")}. What is the next concrete move, and when will you do it?`;
    } else {
      reply = "Give me three things: the situation, the outcome you want, and what you tried last time. Then we choose one clean next move.";
    }
    return { reply, actions, links: linksFrom(actions), usedModel: false };
  }

  /** Write the validated actions. Returns nothing: effects are visible in memory, intents and the directive. */
  async applyActions(uid: string, actions: SakuAction[], memories: SakuMemory[]): Promise<void> {
    for (const a of actions) {
      try {
        if (a.type === "remember") {
          await this.store.remember(uid, { text: a.text, kind: a.kind, importance: a.importance, source: "chat" }, memories);
        } else if (a.type === "forget") {
          if (memories.some((m) => m.id === a.memoryId)) await this.store.forget(uid, a.memoryId);
        } else if (a.type === "schedule_follow_up") {
          const dueAt =
            (a.when ? parseWhen(a.when) : null) ??
            (typeof a.inHours === "number" ? Date.now() + clamp(a.inHours, 1, 24 * 30) * 3600_000 : null) ??
            Date.now() + 24 * 3600_000;
          await this.store.addIntent(uid, {
            kind: "follow_up",
            message: a.message,
            reason: a.reason,
            dueAt,
            route: a.route ?? "Chatbot",
          });
        } else if (a.type === "set_directive") {
          await this.progress.setTodayDirective(uid, {
            title: a.title,
            directive: a.directive,
            recommendedModuleId: a.moduleId,
          });
        }
      } catch (e) {
        console.warn("[Saku] action failed", a.type, e);
      }
    }
  }

  /** Rephrase an impulse in Saku's voice using what it remembers. Falls back to the template text. */
  async voiceImpulse(uid: string, c: ImpulseCandidate, _memories: SakuMemory[]): Promise<string> {
    const model = await this.cloudModel(uid).catch(() => null);
    if (!model) return c.text;
    try {
      const text = await cloudVoice({ why: c.why, text: c.text });
      return text && text.length < 400 ? text : c.text;
    } catch {
      return c.text;
    }
  }
}

