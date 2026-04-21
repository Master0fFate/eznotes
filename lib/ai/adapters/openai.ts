import { BaseAdapter, normalizeMessageContent, parseOpenAIStream } from "../provider-adapter";
import { AIRequestOptions } from "../types";

export class OpenAIAdapter extends BaseAdapter {
  constructor(private providerId = "openai") {
    super();
  }

  async chat(options: AIRequestOptions): Promise<string> {
    const baseUrl = options.baseUrl ?? "https://api.openai.com/v1";
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.apiKey ? { Authorization: `Bearer ${options.apiKey}` } : {}),
    };

    if (baseUrl.includes("openrouter")) {
      headers["HTTP-Referer"] = "app://eznotes.local";
      headers["X-Title"] = "EzNotes";
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: options.model,
        messages: options.messages.map((m) => ({ role: m.role, content: normalizeMessageContent(m.content) })),
        temperature: options.temperature ?? 0.5,
        max_tokens: options.maxTokens ?? 1200,
        stream: false,
      }),
      signal: options.signal,
    });

    if (!response.ok) {
      throw new Error(`${this.providerId} request failed (${response.status})`);
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    return json.choices?.[0]?.message?.content ?? "";
  }

  async *chatStream(options: AIRequestOptions) {
    const baseUrl = options.baseUrl ?? "https://api.openai.com/v1";
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.apiKey ? { Authorization: `Bearer ${options.apiKey}` } : {}),
    };

    if (baseUrl.includes("openrouter")) {
      headers["HTTP-Referer"] = "app://eznotes.local";
      headers["X-Title"] = "EzNotes";
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: options.model,
        messages: options.messages.map((m) => ({ role: m.role, content: normalizeMessageContent(m.content) })),
        temperature: options.temperature ?? 0.5,
        max_tokens: options.maxTokens ?? 1200,
        stream: true,
      }),
      signal: options.signal,
    });

    if (!response.ok) {
      throw new Error(`${this.providerId} stream failed (${response.status})`);
    }

    const text = await parseOpenAIStream(response);
    yield* this.streamText(text);
  }
}
