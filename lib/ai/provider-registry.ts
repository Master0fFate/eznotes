import { AnthropicAdapter } from "./adapters/anthropic";
import { GeminiAdapter } from "./adapters/gemini";
import { GroqAdapter } from "./adapters/groq";
import { MistralAdapter } from "./adapters/mistral";
import { OllamaAdapter } from "./adapters/ollama";
import { OpenAIAdapter } from "./adapters/openai";
import { BaseAdapter } from "./provider-adapter";
import { AIProvider } from "./types";

export const providers: AIProvider[] = [
  {
    id: "openai",
    name: "OpenAI",
    icon: "OpenAI",
    models: [
      { id: "gpt-4o", name: "GPT-4o", provider: "openai", contextWindow: 128000, supportsVision: true, supportsStreaming: true },
      { id: "gpt-4o-mini", name: "GPT-4o Mini", provider: "openai", contextWindow: 128000, supportsVision: true, supportsStreaming: true }
    ],
    requiresKey: true,
    baseUrlConfigurable: true,
    defaultBaseUrl: "https://api.openai.com/v1",
    supportsVision: true,
    supportsStreaming: true,
  },
  {
    id: "anthropic",
    name: "Anthropic",
    icon: "Claude",
    models: [
      { id: "claude-3-7-sonnet-latest", name: "Claude 3.7 Sonnet", provider: "anthropic", contextWindow: 200000, supportsVision: true, supportsStreaming: true },
      { id: "claude-3-5-haiku-latest", name: "Claude 3.5 Haiku", provider: "anthropic", contextWindow: 200000, supportsVision: true, supportsStreaming: true }
    ],
    requiresKey: true,
    baseUrlConfigurable: true,
    defaultBaseUrl: "https://api.anthropic.com/v1",
    supportsVision: true,
    supportsStreaming: true,
  },
  {
    id: "gemini",
    name: "Google Gemini",
    icon: "Gemini",
    models: [
      { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", provider: "gemini", contextWindow: 1000000, supportsVision: true, supportsStreaming: true },
      { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", provider: "gemini", contextWindow: 2000000, supportsVision: true, supportsStreaming: true }
    ],
    requiresKey: true,
    baseUrlConfigurable: true,
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",  
    supportsVision: true,
    supportsStreaming: true,
  },
  {
    id: "mistral",
    name: "Mistral",
    icon: "Mistral",
    models: [
      { id: "mistral-large-latest", name: "Mistral Large", provider: "mistral", contextWindow: 131000, supportsVision: false, supportsStreaming: true },
      { id: "mistral-small-latest", name: "Mistral Small", provider: "mistral", contextWindow: 32000, supportsVision: false, supportsStreaming: true }
    ],
    requiresKey: true,
    baseUrlConfigurable: true,
    defaultBaseUrl: "https://api.mistral.ai/v1",
    supportsVision: false,
    supportsStreaming: true,
  },
  {
    id: "groq",
    name: "Groq",
    icon: "Groq",
    models: [
      { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B", provider: "groq", contextWindow: 131072, supportsVision: true, supportsStreaming: true },
      { id: "llama-3.1-8b-instant", name: "Llama 3.1 8B", provider: "groq", contextWindow: 131072, supportsVision: false, supportsStreaming: true },
      { id: "mixtral-8x7b-32768", name: "Mixtral 8x7b", provider: "groq", contextWindow: 32000, supportsVision: false, supportsStreaming: true }
    ],
    requiresKey: true,
    baseUrlConfigurable: true,
    defaultBaseUrl: "https://api.groq.com/openai/v1",
    supportsVision: false,
    supportsStreaming: true,
  },
  {
    id: "ollama",
    name: "Ollama",
    icon: "Ollama",
    models: [{ id: "llama3.2", name: "llama3.2", provider: "ollama", contextWindow: 8192, supportsVision: false, supportsStreaming: true }],
    requiresKey: false,
    baseUrlConfigurable: true,
    defaultBaseUrl: "http://localhost:11434",
    supportsVision: false,
    supportsStreaming: true,
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    icon: "OpenRouter",
    models: [{ id: "anthropic/claude-3.7-sonnet", name: "Claude 3.7 Sonnet (OR)", provider: "openrouter", contextWindow: 200000, supportsVision: true, supportsStreaming: true }],
    requiresKey: true,
    baseUrlConfigurable: true,
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    supportsVision: true,
    supportsStreaming: true,
  },
  {
    id: "openai-compatible",
    name: "OpenAI Compatible",
    icon: "Custom",
    models: [{ id: "custom-model", name: "Custom Model", provider: "openai-compatible", contextWindow: 32000, supportsVision: true, supportsStreaming: true }],
    requiresKey: false,
    baseUrlConfigurable: true,
    defaultBaseUrl: "https://api.openai.com/v1",
    supportsVision: true,
    supportsStreaming: true,
  }
];

export function getAdapter(providerId: string): BaseAdapter {
  switch (providerId) {
    case "anthropic":
      return new AnthropicAdapter();
    case "gemini":
      return new GeminiAdapter();
    case "mistral":
      return new MistralAdapter();
    case "groq":
      return new GroqAdapter();
    case "ollama":
      return new OllamaAdapter();
    case "openrouter":
      return new OpenAIAdapter("openrouter");
    case "openai-compatible":
      return new OpenAIAdapter("openai-compatible");
    case "openai":
    default:
      return new OpenAIAdapter();
  }
}
