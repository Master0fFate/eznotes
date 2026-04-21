import { BaseAdapter } from "../provider-adapter";
import { AIRequestOptions } from "../types";

export class AnthropicAdapter extends BaseAdapter {
  async chat(options: AIRequestOptions): Promise<string> {
    const baseUrl = options.baseUrl ?? "https://api.anthropic.com/v1";
    const response = await fetch(`${baseUrl}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01",
        ...(options.apiKey ? { "x-api-key": options.apiKey } : {}),
      },
      body: JSON.stringify({
        model: options.model,
        messages: options.messages.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: typeof m.content === "string" ? m.content : "[multipart]" })),
        max_tokens: options.maxTokens ?? 1200,
      }),
      signal: options.signal,
    });

    if (!response.ok) throw new Error(`anthropic request failed (${response.status})`);
    const json = (await response.json()) as { content?: Array<{ text?: string }> };
    return json.content?.[0]?.text ?? "";
  }

  async *chatStream(options: AIRequestOptions) {
    const full = await this.chat(options);
    yield* this.streamText(full);
  }
}
