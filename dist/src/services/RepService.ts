import { ProgressService } from "./ProgressService";
import { SakuEvents } from "../ai/saku/SakuEvents";
import { PASS_MARK } from "../ai/saku/SakuWork";
import { ModuleId } from "../types/DataTypes";

export interface FinishedRep {
  moduleId: ModuleId;
  /** 0..100 */
  score: number;
  xp: number;
  tags: string[];
  title: string;
  /** Defaults to score >= PASS_MARK. */
  passed?: boolean;
}

/** Everything that happens when a rep is done: XP, streak, module progress, the log Saku reads, and waking Saku. */
export class RepService {
  private progress = new ProgressService();

  async complete(uid: string, rep: FinishedRep): Promise<void> {
    const passed = rep.passed ?? rep.score >= PASS_MARK;
    await this.progress.recordRep(uid, rep.moduleId, rep.xp, rep.score, rep.tags);
    await this.progress.appendBehaviorLog(uid, {
      // Reading and writing keep the names a Worker deployed before this version looks for.
      eventType: rep.moduleId === "reading" ? "reading_quiz" : rep.moduleId === "writing" ? "writing_submission" : "rep_completed",
      userInput: rep.title,
      interpretedPattern: `${rep.moduleId}_rep_${passed ? "passed" : "failed"}`,
      outcome: `grade:${rep.score}`,
      moduleId: rep.moduleId,
      passed,
    });
    SakuEvents.emit({ type: "activity", moduleId: rep.moduleId, passed, score: rep.score, detail: rep.title });
  }
}
