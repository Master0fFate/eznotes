export interface AIProvider {
  id: string;
  name: string;
  icon: string;
  models: AIModel[];
  requiresKey: boolean;
  baseUrlConfigurable: boolean;
  defaultBaseUrl: string;
  supportsVision: boolean;
  supportsStreaming: boolean;
}

export interface AIModel {
  id: string;
  name: string;
  provider: string;
  contextWindow: number;
  supportsVision: boolean;
  supportsStreaming: boolean;
}

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string | AIContentPart[];
}

export type AIContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export interface AIRequestOptions {
  model: string;
  messages: AIMessage[];
  stream?: boolean;
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
  apiKey?: string;
  baseUrl?: string;
}

export interface AIStreamChunk {
  text: string;
  done: boolean;
}

export interface NormalizedAIError {
  status: number;
  provider: string;
  message: string;
}
