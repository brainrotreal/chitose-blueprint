export type ControllerActionType =
  | "create_challenge"
  | "generate_lesson"
  | "update_metric"
  | "store_memory"
  | "schedule_reflection"
  | "adjust_learning_path";

export interface ControllerAction {
  type: ControllerActionType;
  payload: Record<string, unknown>;
}

export type MemoryUpdateType = "add" | "update" | "delete";

export interface MemoryUpdate {
  type: MemoryUpdateType;
  path: string;
  value?: unknown;
}

export interface ControllerOutput {
  visibleMessage: string;
  analysisSummary: string;
  actions: ControllerAction[];
  memoryUpdates: MemoryUpdate[];
  difficultyAdjustment: number;
  riskFlags: string[];
}

export const ControllerOutputJsonSchema = {
  name: "ControllerOutput",
  json: {
    type: "object",
    additionalProperties: false,
    required: [
      "visibleMessage",
      "analysisSummary",
      "actions",
      "memoryUpdates",
      "difficultyAdjustment",
      "riskFlags",
    ],
    properties: {
      visibleMessage: { type: "string" },
      analysisSummary: { type: "string" },
      actions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["type", "payload"],
          properties: {
            type: {
              type: "string",
              enum: [
                "create_challenge",
                "generate_lesson",
                "update_metric",
                "store_memory",
                "schedule_reflection",
                "adjust_learning_path",
              ],
            },
            payload: { type: "object" },
          },
        },
      },
      memoryUpdates: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["type", "path"],
          properties: {
            type: { type: "string", enum: ["add", "update", "delete"] },
            path: { type: "string" },
            value: {},
          },
        },
      },
      difficultyAdjustment: { type: "number" },
      riskFlags: { type: "array", items: { type: "string" } },
    },
  },
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string");
}

export function parseControllerOutputJson(raw: string): ControllerOutput {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("ControllerOutput is not valid JSON.");
  }

  if (!isRecord(data)) throw new Error("ControllerOutput must be an object.");

  const visibleMessage = data.visibleMessage;
  const analysisSummary = data.analysisSummary;
  const actions = data.actions;
  const memoryUpdates = data.memoryUpdates;
  const difficultyAdjustment = data.difficultyAdjustment;
  const riskFlags = data.riskFlags;

  if (typeof visibleMessage !== "string") {
    throw new Error("ControllerOutput.visibleMessage must be a string.");
  }
  if (typeof analysisSummary !== "string") {
    throw new Error("ControllerOutput.analysisSummary must be a string.");
  }
  if (!Array.isArray(actions)) throw new Error("ControllerOutput.actions must be an array.");
  if (!Array.isArray(memoryUpdates)) {
    throw new Error("ControllerOutput.memoryUpdates must be an array.");
  }
  if (typeof difficultyAdjustment !== "number") {
    throw new Error("ControllerOutput.difficultyAdjustment must be a number.");
  }
  if (!isStringArray(riskFlags)) throw new Error("ControllerOutput.riskFlags must be a string array.");

  const parsedActions: ControllerAction[] = actions.map((a, idx) => {
    if (!isRecord(a)) throw new Error(`Action[${idx}] must be an object.`);
    if (typeof a.type !== "string") throw new Error(`Action[${idx}].type must be a string.`);
    if (!isRecord(a.payload)) throw new Error(`Action[${idx}].payload must be an object.`);
    const allowed: ControllerActionType[] = [
      "create_challenge",
      "generate_lesson",
      "update_metric",
      "store_memory",
      "schedule_reflection",
      "adjust_learning_path",
    ];
    if (!allowed.includes(a.type as ControllerActionType)) {
      throw new Error(`Action[${idx}].type is unsupported: ${a.type}`);
    }
    return { type: a.type as ControllerActionType, payload: a.payload };
  });

  const parsedMemoryUpdates: MemoryUpdate[] = memoryUpdates.map((m, idx) => {
    if (!isRecord(m)) throw new Error(`MemoryUpdate[${idx}] must be an object.`);
    if (typeof m.type !== "string") throw new Error(`MemoryUpdate[${idx}].type must be a string.`);
    if (typeof m.path !== "string") throw new Error(`MemoryUpdate[${idx}].path must be a string.`);
    const allowed: MemoryUpdateType[] = ["add", "update", "delete"];
    if (!allowed.includes(m.type as MemoryUpdateType)) {
      throw new Error(`MemoryUpdate[${idx}].type is unsupported: ${m.type}`);
    }
    if (m.type !== "delete" && !("value" in m)) {
      throw new Error(`MemoryUpdate[${idx}].value is required unless type=delete.`);
    }
    return { type: m.type as MemoryUpdateType, path: m.path, value: m.value };
  });

  return {
    visibleMessage,
    analysisSummary,
    actions: parsedActions,
    memoryUpdates: parsedMemoryUpdates,
    difficultyAdjustment,
    riskFlags,
  };
}

