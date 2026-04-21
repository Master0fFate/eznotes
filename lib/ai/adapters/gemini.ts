import { OpenAIAdapter } from "./openai";

// Gemini can be used via OpenAI compatibility endpoints in this implementation.
export class GeminiAdapter extends OpenAIAdapter {
  constructor() {
    super("gemini");
  }
}
