import { BaseAdapter } from "../provider-adapter";
import { AIRequestOptions } from "../types";

export class OllamaAdapter extends BaseAdapter {
  async chat(options: AIRequestOptions): Promise<string> {
    const baseUrl = options.baseUrl ?? "http://localhost:11434";
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: options.model,
        messages: options.messages,
        stream: false,
      }),
      signal: options.signal,
    });

    if (!response.ok) throw new Error(`ollama request failed (${response.status})`);
    const json = (await response.json()) as { message?: { content?: string } };
    return json.message?.content ?? "";
  }

  async *chatStream(options: AIRequestOptions) {
    const full = await this.chat(options);
    yield* this.streamText(full);
  }
}
