import { BaseAdapter, events, send } from "../provider-adapter";
import type { AIRequestOptions } from "../types";

export class OpenAIAdapter extends BaseAdapter {
  constructor(private providerId = "openai") { super(); }

  async *chatStream(options: AIRequestOptions) {
    const headers: Record<string, string> = {};
    if (options.apiKey) headers.Authorization = "Bearer " + options.apiKey;
    if (this.providerId === "openrouter") headers["X-Title"] = "EzNotes";
    const response = await send((options.baseUrl ?? "https://api.openai.com/v1") + "/chat/completions", {
      model: options.model, messages: options.messages, temperature: options.temperature ?? 0.4,
      max_tokens: options.maxTokens ?? 1200, stream: true,
    }, headers, options.signal);

    if (response.headers.get("content-type")?.includes("application/json")) {
      const data = await response.json();
      yield { text: data.choices?.[0]?.message?.content ?? "", done: true };
      return;
    }
    for await (const event of events(response)) {
      if (event.error) throw new Error("The provider interrupted this response.");
      const text = event.choices?.[0]?.delta?.content;
      if (typeof text === "string" && text) yield { text, done: false };
    }
    yield { text: "", done: true };
  }
}
