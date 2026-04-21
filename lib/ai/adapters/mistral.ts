import { OpenAIAdapter } from "./openai";

export class MistralAdapter extends OpenAIAdapter {
  constructor() {
    super("mistral");
  }
}
