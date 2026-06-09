export interface ChatMessage {
  role: "user" | "saku";
  text: string;
  timestamp: number;
}

export interface ChatSession {
  sessionId: string;
  createdAt: number;
  updatedAt: number;
}

export interface MentorResponse {
  visibleMessage: string;
  // Future: controller actions, memory proposals, etc.
}

