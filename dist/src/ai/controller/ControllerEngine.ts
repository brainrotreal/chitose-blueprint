import { buildControllerPrompt } from "../personality/PromptBuilder";
import { SakuPersonality } from "../personality/SakuPersonalitySpec";
import { MemoryService } from "../memory/MemoryService";
import {
  ControllerOutput,
  ControllerOutputJsonSchema,
  parseControllerOutputJson,
} from "./ControllerSchemas";
import { LLMProvider } from "../providers/LLMProvider";

export interface ControllerEngineDeps {
  llmProvider: LLMProvider;
  memoryService: MemoryService;
}

export interface ControllerRunRequest {
  uid: string;
  userMessage: string;
  model: string;
  provider: "openai" | "anthropic" | "gemini" | "local";
  temperature?: number;
}

export interface ControllerRunResult {
  controllerOutput: ControllerOutput;
  rawModelText: string;
}

export class ControllerEngine {
  constructor(private deps: ControllerEngineDeps) {}

  async run(request: ControllerRunRequest): Promise<ControllerRunResult> {
    const { uid, userMessage } = request;

    const { identityProfile, metrics, aiMemory } = await this.deps.memoryService.getOrInitUserMemory(uid);
    const recentBehaviorLogs = await this.deps.memoryService.getRecentBehaviorLogs(uid, 20);

    const prompt = buildControllerPrompt({
      nowISO: new Date().toISOString(),
      userId: uid,
      userMessage,
      identityProfile,
      metrics,
      aiMemory,
      recentBehaviorLogs,
      personality: SakuPersonality,
      controllerSchema: ControllerOutputJsonSchema,
    });

    const llmResponse = await this.deps.llmProvider.generate({
      provider: request.provider,
      model: request.model,
      temperature: request.temperature ?? 0.4,
      responseFormat: "json",
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
    });

    const rawModelText = llmResponse.rawText;
    const controllerOutput = parseControllerOutputJson(rawModelText);

    return { controllerOutput, rawModelText };
  }
}

