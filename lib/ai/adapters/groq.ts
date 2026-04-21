import { OpenAIAdapter } from "./openai";

export class GroqAdapter extends OpenAIAdapter {
  constructor() {
    super("groq");
  }
}
