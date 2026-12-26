import { BaseAdapter, events, send } from "../provider-adapter";
import type { AIRequestOptions, AIContentPart } from "../types";

function convert(part: AIContentPart) {
  if (part.type === "text") return part;
  const image = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(part.image_url.url);
  if (!image) throw new Error("Choose a PNG, JPEG or WebP image.");
  return { type: "image", source: { type: "base64", media_type: image[1], data: image[2] } };
}

export class AnthropicAdapter extends BaseAdapter {
  async *chatStream(options: AIRequestOptions) {
    const headers: Record<string, string> = {
      "anthropic-version": "2023-06-01", "x-api-key": options.apiKey ?? "",
    };
    if (typeof window !== "undefined") headers["anthropic-dangerous-direct-browser-access"] = "true";
    const response = await send((options.baseUrl ?? "https://api.anthropic.com/v1") + "/messages", {
      model: options.model,
      system: options.messages.filter((m) => m.role === "system").map((m) => m.content).join("\n"),
      messages: options.messages.filter((m) => m.role !== "system").map((m) => ({
        role: m.role, content: typeof m.content === "string" ? m.content : m.content.map(convert),
      })),
      max_tokens: options.maxTokens ?? 1200, stream: true,
    }, headers, options.signal);

    for await (const event of events(response)) {
      if (event.type === "error") throw new Error("Anthropic interrupted this response.");
      const text = event.delta?.text;
      if (typeof text === "string" && text) yield { text, done: false };
    }
    yield { text: "", done: true };
  }
}
