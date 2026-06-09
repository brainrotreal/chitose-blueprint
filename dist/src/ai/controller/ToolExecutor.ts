import { ControllerAction, MemoryUpdate } from "./ControllerSchemas";
import { MemoryService } from "../memory/MemoryService";

export interface ToolExecutorDeps {
  memoryService: MemoryService;
}

export interface ToolExecutionResult {
  executedActions: string[];
  appliedMemoryUpdates: string[];
  rejected: { kind: "action" | "memory"; reason: string }[];
}

function isSafePath(path: string): boolean {
  return (
    path.startsWith("identityProfile.") ||
    path.startsWith("metrics.") ||
    path.startsWith("aiMemory.")
  );
}

export class ToolExecutor {
  constructor(private deps: ToolExecutorDeps) {}

  async execute(uid: string, actions: ControllerAction[], memoryUpdates: MemoryUpdate[]): Promise<ToolExecutionResult> {
    const result: ToolExecutionResult = {
      executedActions: [],
      appliedMemoryUpdates: [],
      rejected: [],
    };

    for (const action of actions) {
      const ok = await this.executeAction(uid, action, result);
      if (ok) result.executedActions.push(action.type);
    }

    for (const update of memoryUpdates) {
      const ok = await this.applyMemoryUpdate(uid, update, result);
      if (ok) result.appliedMemoryUpdates.push(`${update.type}:${update.path}`);
    }

    return result;
  }

  private async executeAction(
    uid: string,
    action: ControllerAction,
    result: ToolExecutionResult
  ): Promise<boolean> {
    switch (action.type) {
      case "update_metric": {
        const patch = action.payload?.patch;
        if (!patch || typeof patch !== "object") {
          this.reject(result, "action", "update_metric requires payload.patch object");
          return false;
        }
        await this.deps.memoryService.updateMetrics(uid, patch as Record<string, unknown>);
        return true;
      }
      case "store_memory": {
        const patch = action.payload?.patch;
        if (!patch || typeof patch !== "object") {
          this.reject(result, "action", "store_memory requires payload.patch object");
          return false;
        }
        await this.deps.memoryService.updateAIMemory(uid, patch as Record<string, unknown>);
        return true;
      }
      case "create_challenge":
      case "generate_lesson":
      case "schedule_reflection":
      case "adjust_learning_path":
        this.reject(result, "action", `Action not implemented yet: ${action.type}`);
        return false;
      default:
        this.reject(result, "action", `Unknown action: ${(action as any)?.type}`);
        return false;
    }
  }

  private async applyMemoryUpdate(
    uid: string,
    update: MemoryUpdate,
    result: ToolExecutionResult
  ): Promise<boolean> {
    if (!isSafePath(update.path)) {
      this.reject(result, "memory", `Unsafe memory path: ${update.path}`);
      return false;
    }

    const [root, ...rest] = update.path.split(".");
    if (rest.length !== 1) {
      this.reject(
        result,
        "memory",
        "Memory update path must be exactly two segments, e.g. aiMemory.patternsDetected"
      );
      return false;
    }
    const field = rest[0];

    if (root === "metrics") {
      if (update.type === "delete") {
        this.reject(result, "memory", "Deleting metrics fields is not allowed.");
        return false;
      }
      await this.deps.memoryService.updateMetrics(uid, { [field]: update.value } as any);
      return true;
    }

    if (root === "identityProfile") {
      if (update.type === "delete") {
        this.reject(result, "memory", "Deleting identityProfile fields is not allowed.");
        return false;
      }
      await this.deps.memoryService.updateIdentityProfile(uid, { [field]: update.value } as any);
      return true;
    }

    if (root === "aiMemory") {
      if (update.type === "delete") {
        this.reject(result, "memory", "Use update with an empty value instead of delete for aiMemory fields.");
        return false;
      }
      await this.deps.memoryService.updateAIMemory(uid, { [field]: update.value } as any);
      return true;
    }

    this.reject(result, "memory", `Unsupported root path: ${root}`);
    return false;
  }

  private reject(result: ToolExecutionResult, kind: "action" | "memory", reason: string) {
    result.rejected.push({ kind, reason });
  }
}
