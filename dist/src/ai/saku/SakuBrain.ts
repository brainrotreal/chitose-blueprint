import { ProgressService } from "../../services/ProgressService";
import { SakuStore } from "./SakuStore";
import { SakuAction, SakuMemory, SakuTurnResult } from "./SakuTypes";
import { clamp, parseWhen } from "./SakuText";
import { dedupeActions, extractHeuristicActions, linksFrom, validateActions } from "./SakuPolicy";
import { cloudModel, cloudTurn, cloudVoice } from "./SakuCloud";
import { containsText, WorkModule } from "./SakuWork";
import { WorkService } from "../../services/WorkService";
import type { ImpulseCandidate } from "./ImpulseEngine";

export { validateActions, extractHeuristicActions } from "./SakuPolicy";

/**
 * Saku's thinking layer. Talks to Claude through the Cloudflare Worker in dist/worker,
 * and falls back to a rule-based brain (offline, or before the Worker is deployed)
 * so memory, follow-ups and nudges always work.
 */
export class SakuBrain {
  private store = new SakuStore();
  private progress = new ProgressService();
  private work = new WorkService();

  /** One chat turn: recall, think, act, answer. */
  async respond(uid: string, userText: string, history: { role: "user" | "saku"; text: string }[]): Promise<SakuTurnResult> {
    const memories = await this.store.listMemories(uid);
    const recalled = this.store.recall(memories, userText, 10);

    let result: SakuTurnResult;
    const model = await cloudModel(uid).catch(() => null);
    if (model) {
      try {
        const res = await cloudTurn({
          text: userText,
          history: history.slice(-12).map((h) => ({ role: h.role, text: h.text.slice(0, 2000) })),
          localTime: new Date().toString(),
          tzOffsetMin: new Date().getTimezoneOffset(),
          model,
        });
        if (!res.reply) throw new Error("empty reply");
        const actions = validateActions(res.actions);
        result = { reply: res.reply, actions, links: linksFrom(actions), usedModel: true, looked: res.looked ?? 0, changed: res.changed ?? [] };
      } catch (e) {
        console.warn("[Saku] cloud turn failed, using local brain", e);
        result = await this.localTurn(uid, userText, recalled);
      }
    } else {
      result = await this.localTurn(uid, userText, recalled);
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

  /** Offline version of Saku's lookup: opens the latest matching exercise and quotes it. Null when not asked for. */
  private async lookUpWork(uid: string, text: string): Promise<string | null> {
    if (!/\b(i wrote|did i write|i've written|my (last|latest|previous|old|past|recent)|last time|past (work|writing|exercises?))\b/.test(text)) return null;
    const module: WorkModule = /\b(rehears|conversation)/.test(text)
      ? "mentor"
      : /\b(eloquen|rhetoric|drill|metaphor)/.test(text)
      ? "eloquence"
      : /\b(scene|observation|social)/.test(text)
      ? "social"
      : /\b(voice|cadence|recording)/.test(text)
      ? "cadence"
      : "writing";
    const about = /\babout (?:the |a |an |my )?([\p{L}' -]{3,40})/u.exec(text)?.[1]?.trim();
    const items = await this.work.list(uid, module, 30);
    const found = about ? items.find((w) => containsText(w, about)) : items[0];
    if (!found) return items.length ? `I looked through your last ${items.length} and found nothing about "${about}".` : "Nothing saved there yet. Do one rep and I'll have something to work with.";
    const day = new Date(found.timestamp).toLocaleDateString();
    const opening = found.userText.replace(/\s+/g, " ").slice(0, 160);
    const g = found.grade;
    return `${day}, "${found.title}"${g ? `, ${g.total}/100` : ""}. ${module === "cadence" ? opening : `It opens: "${opening}${found.userText.length > 160 ? "…" : ""}"`}${
      g?.weaknesses[0] ? ` What to fix: ${g.weaknesses[0]}` : ""
    }`;
  }

  /** Offline brain: short, memory-aware answers in Saku's voice. */
  private async localTurn(uid: string, userText: string, recalled: SakuMemory[]): Promise<SakuTurnResult> {
    const t = userText.toLowerCase();
    const goal = recalled.find((m) => m.kind === "goal");
    const actions: SakuAction[] = [];
    let reply: string;

    const past = await this.lookUpWork(uid, t).catch(() => null);
    if (past) return { reply: past, actions, links: [], usedModel: false, looked: 1, changed: [] };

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
    return { reply, actions, links: linksFrom(actions), usedModel: false, looked: 0, changed: [] };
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
    const model = await cloudModel(uid).catch(() => null);
    if (!model) return c.text;
    try {
      const text = await cloudVoice({ why: c.why, text: c.text });
      return text && text.length < 400 ? text : c.text;
    } catch {
      return c.text;
    }
  }
}

